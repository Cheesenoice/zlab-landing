'use client';

import { Plus, Search, Upload } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { MarkdownView } from '@/components/portal/MarkdownView';
import { Modal } from '@/components/portal/Modal';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Toast } from '@/components/portal/Toast';
import { fold } from '@/lib/public/editorial';
import { localDate } from '@/lib/public/shared';
import type { Post, SessionUser } from '@/lib/types/zlab';

const categories = ['IELTS', 'Speaking', 'Vocabulary', 'Lộ trình học', 'Tin tức ZLAB'] as const;
type Draft = {
  id?: string; title: string; slug: string; category: string; excerpt: string; cover_image: string; content_md: string;
  status: Post['status']; seo_title: string; seo_description: string;
};

function initialDraft(post?: Post): Draft {
  const original = post?.category ?? 'IELTS';
  const category = categories.find((item) => item === original)
    ?? (original.includes('Speaking') ? 'Speaking' : original.includes('Vocabulary') ? 'Vocabulary' : original.includes('IELTS') ? 'IELTS' : 'Tin tức ZLAB');
  return {
    id: post?.id, title: post?.title ?? '', slug: post?.slug ?? '', category, excerpt: post?.excerpt ?? '',
    cover_image: post?.cover_image ?? '', content_md: post?.content_md ?? '', status: post?.status ?? 'DRAFT',
    seo_title: post?.seo_title ?? '', seo_description: post?.seo_description ?? '',
  };
}

function slugFrom(value: string) {
  return value.normalize('NFKD').toLowerCase().replace(/đ/g, 'd')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 150).replace(/^-+|-+$/g, '');
}

function validCover(value: string) {
  if (!value) return true;
  if (/[\u0000-\u0020\\]/.test(value)) return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}

const endpoint = '/api/admin/posts';

export default function PostsPage() {
  const [session, setSession] = useState<SessionUser | null>(null);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Post['status'] | ''>('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<Post | null>(null);
  const [preview, setPreview] = useState(false);
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [coverFileName, setCoverFileName] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState('');
  const dismiss = useCallback(() => setNotice(''), []);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      fetch('/api/auth/me', { signal: controller.signal }),
      fetch(endpoint, { cache: 'no-store', signal: controller.signal }),
    ]).then(async ([auth, response]) => {
      if (!auth.ok || !response.ok) throw new Error();
      const [identity, articles] = await Promise.all([auth.json(), response.json()]) as [{ user: SessionUser }, { posts: Post[] }];
      setSession(identity.user); setPosts(articles.posts);
    }).catch(() => { if (!controller.signal.aborted) setLoadError(true); });
    return () => controller.abort();
  }, [reload]);

  function edit(post?: Post) { setError(''); setPreview(false); setCoverFileName(''); setDraft(initialDraft(post)); }
  function field<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((previous) => previous ? { ...previous, [key]: value } : previous);
  }

  async function upload(file: File | undefined) {
    if (!file || uploading || pending) return;
    setError('');
    if (!file.size || file.size > 10 * 1024 * 1024 || !/\.(?:png|jpe?g|webp)$/i.test(file.name)) {
      setError('Chọn ảnh PNG, JPG hoặc WebP không quá 10 MB.'); return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.set('file', file);
      const response = await fetch('/api/uploads', { method: 'POST', body });
      if (!response.ok) throw new Error();
      const { url } = await response.json() as { url: string };
      field('cover_image', url);
      setCoverFileName(file.name);
      setNotice('Đã tải ảnh bìa.');
    } catch { setError('Chưa thể tải ảnh bìa. Vui lòng thử lại.'); }
    finally { setUploading(false); }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || pending || uploading) return;
    const { id, slug, ...fields } = draft;
    const normalized = slugFrom(slug);
    if (slug.trim() && !normalized) { setError('Slug phải có ít nhất một chữ cái hoặc chữ số.'); return; }
    if (!fields.title.trim() || !fields.content_md.trim()) { setError('Hãy nhập tiêu đề và nội dung bài viết.'); return; }
    const cover = fields.cover_image.trim();
    if (!validCover(cover)) { setError('Ảnh bìa cần có URL HTTP(S) hoặc đường dẫn ảnh đã tải lên.'); return; }
    setPending(true); setError('');
    try {
      const response = await fetch(id ? `${endpoint}/${encodeURIComponent(id)}` : endpoint, {
        method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, cover_image: cover, ...(normalized ? { slug: normalized } : {}) }),
      });
      if (response.status === 409) throw new Error('Slug này đã được sử dụng. Hãy chọn slug khác.');
      if (!response.ok) throw new Error(response.status === 400 ? 'Hãy kiểm tra thông tin bài viết.' : 'Chưa thể lưu bài viết. Vui lòng thử lại.');
      const { post } = await response.json() as { post: Post };
      setPosts((list) => [post, ...(list ?? []).filter(({ id: existingId }) => existingId !== post.id)]);
      setNotice(post.status === 'PUBLISHED' ? 'Đã lưu bài viết công khai.' : 'Đã lưu bản nháp.');
      setDraft(null);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa thể lưu bài viết.'); }
    finally { setPending(false); }
  }

  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!deleting || pending) return;
    setPending(true); setError('');
    try {
      const response = await fetch(`${endpoint}/${encodeURIComponent(deleting.id)}`, { method: 'DELETE' });
      if (!response.ok) throw new Error();
      setPosts((list) => list?.filter(({ id }) => id !== deleting.id) ?? []);
      setDeleting(null); setNotice('Đã xóa bài viết.');
    } catch { setError('Chưa thể xóa bài viết. Vui lòng thử lại.'); }
    finally { setPending(false); }
  }

  const filtered = posts?.filter((post) => (!filter || post.status === filter)
    && fold(`${post.title} ${post.slug} ${post.category} ${post.excerpt ?? ''}`).includes(fold(search.trim()))) ?? [];
  const seoTitle = draft?.seo_title.trim() || draft?.title.trim() || '';
  const seoDescription = draft?.seo_description.trim() || draft?.excerpt.trim() || '';
  const existingSlug = posts?.find(({ id }) => id === draft?.id)?.slug;
  const shownSlug = slugFrom(draft?.slug.trim() || existingSlug || draft?.title || '') || 'bai-viet';
  const titleLength = Array.from(seoTitle).length;
  const descriptionLength = Array.from(seoDescription).length;

  const content = <>
    <PageHeader title="Bài viết SEO" description="Soạn bài, xem trước nội dung và cập nhật thông tin hiển thị trên công cụ tìm kiếm."
      action={<button className="portal-btn portal-btn-primary" type="button" disabled={!posts} onClick={() => edit()}><Plus size={17} /> Tạo bài viết</button>} />
    <div className="portal-filter-row">
      <div className="portal-tabs" role="group" aria-label="Lọc theo trạng thái">
        {([['', 'Tất cả'], ['DRAFT', 'Bản nháp'], ['PUBLISHED', 'Đã đăng']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}
      </div>
      <div className="portal-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Tìm bài viết" placeholder="Tìm tiêu đề, chủ đề…" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
    </div>
    {loadError ? <EmptyState title="Chưa tải được bài viết" action={<button className="portal-btn portal-btn-secondary" type="button" onClick={() => { setLoadError(false); setReload((n) => n + 1); }}>Tải lại</button>} />
      : !posts ? <p role="status" className="portal-muted">Đang tải bài viết…</p>
      : !filtered.length ? <EmptyState title={posts.length ? 'Không tìm thấy bài viết' : 'Chưa có bài viết'} description="Thử đổi từ khóa, bộ lọc hoặc tạo bài mới." />
      : <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Danh sách bài viết"><table className="portal-table">
        <thead><tr><th scope="col">Tiêu đề</th><th scope="col">Chủ đề</th><th scope="col">Trạng thái</th><th scope="col">Cập nhật</th><th scope="col">Thao tác</th></tr></thead>
        <tbody>{filtered.map((post) => <tr key={post.id}>
          <td><strong>{post.title}</strong><small>/blog/{post.slug}</small></td><td>{post.category}</td><td><StatusBadge status={post.status} /></td>
          <td><time dateTime={post.updated_at}>{localDate(post.updated_at)}</time></td>
          <td><div className="portal-actions">
            <button className="portal-btn portal-btn-ghost" type="button" onClick={() => edit(post)}>Sửa</button>
            <button className="portal-btn portal-btn-danger" type="button" onClick={() => { setError(''); setDeleting(post); }}>Xóa</button>
          </div></td>
        </tr>)}</tbody>
      </table></div>}
    {draft && <Modal open onOpenChange={(open) => { if (!open && !pending && !uploading) setDraft(null); }}
      title={draft.id ? 'Sửa bài viết' : 'Tạo bài viết'} description="Bạn có thể lưu bản nháp trước khi đăng lên trang Bài viết.">
      <form className="portal-form" onSubmit={save}>
        <div className="portal-form-grid">
          <div className="portal-field portal-field-wide"><label htmlFor="post-title">Tiêu đề</label><input id="post-title" required maxLength={500} value={draft.title} onChange={(event) => field('title', event.target.value)} /></div>
          <div className="portal-field portal-field-wide"><label htmlFor="post-slug">Slug bài viết</label><input id="post-slug" maxLength={150} value={draft.slug} placeholder={shownSlug}
            onChange={(event) => field('slug', event.target.value)} aria-describedby="slug-help" />
            <small id="slug-help" className="portal-muted">Slug được tạo từ tiêu đề khi bạn để trống lúc tạo bài. Bài đã đăng giữ đường dẫn cũ trừ khi bạn nhập slug mới.</small></div>
          <div className="portal-field"><label htmlFor="post-category">Chủ đề</label><select id="post-category" value={draft.category} onChange={(event) => field('category', event.target.value)}>
            {categories.map((category) => <option key={category}>{category}</option>)}
          </select></div>
          <div className="portal-field"><label htmlFor="post-status">Trạng thái</label><select id="post-status" value={draft.status} onChange={(event) => field('status', event.target.value === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT')}>
            <option value="DRAFT">Bản nháp</option><option value="PUBLISHED">Đã đăng</option>
          </select></div>
          <div className="portal-field portal-field-wide"><label htmlFor="post-excerpt">Tóm tắt</label><textarea id="post-excerpt" rows={2} maxLength={10000} value={draft.excerpt} onChange={(event) => field('excerpt', event.target.value)} /></div>
          <div className="portal-field portal-field-wide"><label htmlFor="post-cover">URL ảnh bìa</label><input id="post-cover" maxLength={2048} value={draft.cover_image} disabled={uploading} onChange={(event) => {
            setCoverFileName(''); field('cover_image', event.target.value);
          }} /></div>
          <div className="portal-field portal-field-wide">
            <div className="portal-actions">
              <input id="post-cover-file" className="sr-only portal-cover-input" type="file" accept=".png,.jpg,.jpeg,.webp"
                aria-describedby="post-cover-status" disabled={uploading || pending} onChange={(event) => {
                  const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; void upload(file);
                }} />
              <label htmlFor="post-cover-file" className="portal-btn portal-button-quiet portal-cover-picker"><Upload size={16} aria-hidden="true" /> Chọn ảnh bìa</label>
              <small id="post-cover-status" className="portal-muted" role="status">
                {uploading ? 'Đang tải ảnh…' : coverFileName || (draft.cover_image.trim() ? 'Đã có ảnh bìa' : 'Chưa chọn ảnh')}
              </small>
            </div>
          </div>
          <div className="portal-field portal-field-wide">
            <div className="portal-actions">
              <span id="post-markdown-label"><strong>Nội dung Markdown</strong></span>
              <div className="portal-tabs portal-editor-tabs" role="group" aria-label="Chế độ soạn nội dung">
                <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Chỉnh sửa</button>
                <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>Xem trước</button>
              </div>
            </div>
            {preview ? <div className="portal-section">{draft.content_md.trim() ? <MarkdownView markdown={draft.content_md} /> : <p className="portal-muted">Chưa có nội dung để xem trước.</p>}</div>
              : <textarea id="post-markdown" aria-labelledby="post-markdown-label" value={draft.content_md} rows={9} required maxLength={100000} onChange={(event) => field('content_md', event.target.value)} />}
          </div>
          <div className="portal-field portal-field-wide"><label htmlFor="post-seo-title">Tiêu đề SEO</label><input id="post-seo-title" maxLength={500} value={draft.seo_title} onChange={(event) => field('seo_title', event.target.value)} /></div>
          <div className="portal-field portal-field-wide"><label htmlFor="post-seo-description">Mô tả SEO</label><textarea id="post-seo-description" rows={2} maxLength={10000} value={draft.seo_description} onChange={(event) => field('seo_description', event.target.value)} /></div>
        </div>
        <section className="portal-serp-preview" aria-labelledby="post-serp-title">
          <h3 id="post-serp-title">Xem trước kết quả trên Google</h3>
          <small>https://zlab.edu.vn/blog/{shownSlug}</small>
          <p className="portal-serp-title">{seoTitle || 'Tiêu đề bài viết'}</p>
          <p>{seoDescription || 'Mô tả bài viết sẽ xuất hiện ở đây.'}</p>
          <div className="portal-actions">
            <span className="portal-counter" data-over={titleLength > 60}>Tiêu đề: {titleLength}/60 ký tự{titleLength > 60 ? ' · Quá dài' : ''}</span>
            <span className="portal-counter" data-over={descriptionLength > 160}>Mô tả: {descriptionLength}/160 ký tự{descriptionLength > 160 ? ' · Quá dài' : ''}</span>
          </div>
        </section>
        {error && <p className="portal-form-error" role="alert">{error}</p>}
        <div className="portal-form-actions"><button className="portal-btn portal-btn-ghost" type="button" disabled={pending || uploading} onClick={() => setDraft(null)}>Hủy</button>
          <button className="portal-btn portal-btn-primary" type="submit" disabled={pending || uploading}>{pending ? 'Đang lưu…' : 'Lưu bài viết'}</button></div>
      </form>
    </Modal>}
    {deleting && <Modal open onOpenChange={(open) => { if (!open && !pending) setDeleting(null); }} title="Xóa bài viết" description={deleting.title}>
      <form className="portal-form" onSubmit={remove}><p>Bạn có muốn xóa bài viết này? Thao tác không thể hoàn tác.</p>
        {error && <p className="portal-form-error" role="alert">{error}</p>}
        <div className="portal-form-actions"><button className="portal-btn portal-btn-ghost" type="button" disabled={pending} onClick={() => setDeleting(null)}>Hủy</button>
          <button className="portal-btn portal-btn-danger" type="submit" disabled={pending}>{pending ? 'Đang xóa…' : 'Xóa bài viết'}</button></div>
      </form>
    </Modal>}
    <Toast message={notice} onDismiss={dismiss} />
  </>;
  return session ? <PortalShell section="ADMIN" user={session}>{content}</PortalShell> : <main className="portal-main">{content}</main>;
}
