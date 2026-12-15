const fallback = 'https://zlab-landing.vercel.app';

export function siteOrigin() {
  try {
    const url = new URL(process.env.ZLAB_SITE_URL || fallback);
    return ['http:', 'https:'].includes(url.protocol) ? url.origin : fallback;
  } catch {
    return fallback;
  }
}
