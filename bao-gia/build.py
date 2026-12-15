import json
from pathlib import Path
from docx import Document
from docx.shared import Inches,Pt,RGBColor
from html import escape
root=Path('bao-gia')
groups=[
('Website giới thiệu', [('Trang chủ','Giới thiệu trung tâm, chương trình học và liên hệ',1200000),('Khóa học','Thông tin IELTS và tiếng Anh THCS',800000),('Lịch học và học phí','Hiển thị theo lớp',500000),('Thành tích','Hình ảnh và kết quả học viên',500000)]),
('Quản trị nội dung',[('Quản lý khóa học','Cập nhật lớp, lịch và học phí',800000),('Quản lý bài viết','Thông báo và thành tích',700000),('Thông tin liên hệ','Địa chỉ, điện thoại và liên kết',500000)]),
('Tài khoản và lớp học',[('Đăng nhập và phân quyền','Học viên, giáo viên, học vụ, quản lý',1200000),('Hồ sơ học viên','Thông tin cơ bản và lớp đang học',800000),('Danh sách lớp','Xếp học viên và phân công giáo viên',1000000)]),
('Điểm danh',[('Điểm danh theo buổi','Có mặt, trễ, vắng phép, vắng không phép',1200000),('Ghi chú và lưu nháp','Lý do nghỉ và số phút trễ',500000),('Chốt và điều chỉnh','Mở sửa có lý do và lịch sử thay đổi',500000),('Lịch sử chuyên cần','Theo học viên, lớp và thời gian',800000),('Xuất tổng hợp','Một mẫu file thống nhất',500000)]),
('Tài liệu và bài tập',[('Tài liệu theo lớp','Đăng file, liên kết và bài học',700000),('Giao bài tập','Chọn lớp, hướng dẫn và hạn nộp',800000),('Nhận bài nộp','Nộp bài, xem và nhận xét',500000)]),
('Kho đề và kết quả',[('Quản lý đề','Trắc nghiệm một đáp án đúng',1200000),('Làm bài và tự chấm','Tính điểm theo đáp án',1000000),('Lịch sử kết quả','Điểm và từng lần làm bài',800000)]),
('Nâng cao tùy chọn',[('AI tạo đề','Nhập yêu cầu hoặc dán văn bản',1500000),('Duyệt đề AI','Sửa câu hỏi, đáp án và lưu',800000),('Báo cáo học tập','Điểm kỹ năng và nhận xét theo một mẫu',700000),('Xuất phiếu kết quả','Bản in hoặc PDF theo mẫu',500000)])]
money=lambda n:f'{n:,}'.replace(',','.')+' đ'
doc=Document()
sec=doc.sections[0];sec.page_width=Inches(8.5);sec.page_height=Inches(11)
sec.top_margin=sec.bottom_margin=Inches(.65)
style=doc.styles['Normal'];style.font.name='Arial';style.font.size=Pt(11)
for n in ['Title','Heading 1','Heading 2']:doc.styles[n].font.color.rgb=RGBColor(0,0,0)
pages=[]
def page(title,paras,subset=None,image=None):
 if pages:doc.add_page_break()
 doc.add_heading(title,0 if not pages else 1)
 content='<h1>'+escape(title)+'</h1>'
 for p in paras:doc.add_paragraph(p);content+='<p>'+escape(p)+'</p>'
 for name,rows in subset or []:
  doc.add_heading(name,2)
  t=doc.add_table(rows=1, cols=3);t.style='Light Shading Accent 1'
  for c,v in zip(t.rows[0].cells,['Hạng mục','Phạm vi','Chi phí']):c.text=v
  content+='<h2>'+name+'</h2><table><tr><th>Hạng mục</th><th>Phạm vi</th><th>Chi phí</th></tr>'
  for a,b,c in rows:
   for cell,v in zip(t.add_row().cells,[a,b,money(c)]):cell.text=v
   content+='<tr><td>'+a+'</td><td>'+b+'</td><td>'+money(c)+'</td></tr>'
  content+='</table>'
 if image:
  doc.add_picture(str(root/'anh-demo'/image),width=Inches(7.1))
  content+='<img src="anh-demo/'+image+'">'
 pages.append(content)
page('Đề xuất thiết kế và báo giá website ZLAB',[
'Kính gửi Trung tâm ZLAB',
'Ngày lập 19/11/2026 • Phiên bản đề xuất 01 • Hiệu lực báo giá 15 ngày',
'Hồ sơ trình bày phạm vi website giới thiệu và hệ thống hỗ trợ học tập cho các lớp IELTS, tiếng Anh THCS. Trung tâm có thể chọn triển khai phần chính trước và bổ sung chức năng nâng cao sau.',
'Chi phí phần chính 16.500.000 đ',
'Chi phí nâng cao tùy chọn 3.500.000 đ',
'Tổng chi phí toàn bộ 20.000.000 đ',
'Định hướng thiết kế là giao diện trẻ trung, chuyên nghiệp, sử dụng nhận diện ZLAB. Bản minh họa trong hồ sơ được chụp ở kích thước laptop 1440 × 1000. Phạm vi triển khai gồm giao diện thích ứng điện thoại.',
'Các hình thể hiện bản frontend đang thiết kế, dùng dữ liệu mẫu. Chức năng máy chủ, cơ sở dữ liệu, phân quyền thực tế và AI được triển khai trong giai đoạn phát triển sau khi thống nhất phạm vi.',
'Đơn vị tiền tệ VND. Chi tiết chức năng và điều kiện triển khai được trình bày ở các trang tiếp theo.'])
page('Chi tiết chức năng cơ bản',[],groups[:3])
page('Điểm danh và hỗ trợ học tập',[],groups[3:6])
page('Chức năng nâng cao và điều kiện đề xuất',[
'Nhóm nâng cao có thể triển khai sau khi hệ thống cơ bản được nghiệm thu. AI tạo bản nháp để giáo viên kiểm tra trước khi lưu và giao bài.'],groups[6:])
page('Phạm vi bàn giao và tiến độ đề xuất',[
'Bàn giao mã nguồn, cấu hình triển khai, tài khoản quản trị và hướng dẫn sử dụng. Nội dung ban đầu dự kiến tối đa 10 khóa học hoặc lớp và 10 bài viết do trung tâm cung cấp. Nhập dữ liệu lịch sử từ Excel được thống nhất sau khi rà soát mẫu.',
'Phạm vi điểm danh dựa theo quy trình ghi nhận theo buổi của trung tâm. Báo cáo và xuất file sử dụng một mẫu được duyệt. Giáo viên phụ trách lớp được phân công. Học vụ theo dõi toàn trung tâm. Quản lý có quyền cấu hình và quản trị tài khoản.',
'Tiến độ dự kiến 5–7 tuần từ khi xác nhận phạm vi, nhận nội dung và thanh toán đợt đầu. Tuần đầu thống nhất thiết kế và dữ liệu. Các tuần tiếp theo phát triển, kiểm thử và chạy thử với đại diện trung tâm. Thời gian được xác nhận trong thỏa thuận.',
'Đề xuất thanh toán theo ba đợt 40% khi bắt đầu, 40% khi bàn giao bản chạy thử và 20% khi nghiệm thu. Với gói 20 triệu, các đợt tương ứng 8 triệu, 8 triệu và 4 triệu.',
'Bao gồm hai đợt góp ý trong phạm vi đã duyệt và bảo hành lỗi 60 ngày từ nghiệm thu. Yêu cầu bổ sung được mô tả và xác nhận chi phí trước khi thực hiện.',
'Tên miền, máy chủ, lưu trữ và phí sử dụng AI do trung tâm thanh toán theo dịch vụ lựa chọn. Điều kiện hóa đơn và thuế được xác nhận trước khi ký thỏa thuận. Tổng 20 triệu là giá phát triển phần mềm đề xuất.',
'Các tác vụ nhận dạng PDF scan, ảnh đề, công thức phức tạp, thanh toán trực tuyến và gửi SMS/Zalo tự động cần khảo sát và báo giá riêng.',
'Các điều kiện trên là đề xuất để hai bên xem xét. Phạm vi và lịch triển khai cuối cùng được xác nhận trong văn bản thống nhất.'])
shots=[
('Không gian học tập của học viên','01-hoc-vien.png','Trang tổng quan giúp học viên chọn lớp, xem thông tin buổi học và truy cập bài được giao.'),
('Điểm danh dành cho giáo viên','02-diem-danh.png','Chọn lớp và ngày, ghi trạng thái từng học viên, bổ sung ghi chú và chốt buổi học.'),
('Kho đề và bài tập','03-kho-de.png','Danh sách đề có bộ lọc kỹ năng, tìm kiếm và thao tác giao bài cho lớp.'),
('Soạn đề với AI','04-soan-de.png','Ba cách nhập liệu gồm yêu cầu bằng văn bản, dán đề và tải tài liệu. Luồng AI trong demo đang được mô phỏng.'),
('Báo cáo kết quả học tập','05-bao-cao.png','Theo dõi điểm kỹ năng và nhận xét qua các đợt báo cáo. Dữ liệu trong hình là dữ liệu mẫu.'),
('Quản lý lớp và học viên','06-quan-ly-lop.png','Theo dõi lớp, giáo viên phụ trách và học viên tham gia nhiều lớp.')]
for title,img,caption in shots:page(title,[caption,'Minh họa frontend đang thiết kế • Giao diện laptop • Nội dung sẽ được hiệu chỉnh khi thống nhất thiết kế'],image=img)
doc.save(root/'Bao-gia-website-ZLAB.docx')
css="""@page{size:letter;margin:18mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#17243b;font-size:11pt;line-height:1.55;margin:0}section{break-after:page}section:last-child{break-after:auto}h1{color:#000;font-size:24pt;line-height:1.2;margin:0 0 24px}h2{color:#000;font-size:13pt;margin:16px 0 8px}p{margin:0 0 16px}table{width:100%;border-collapse:collapse;font-size:10pt;margin-bottom:14px}td,th{border:1px solid #d9d9d9;padding:8px;text-align:left}th{background:#153566;color:white}td:last-child{white-space:nowrap}tr:nth-child(odd) td{background:#f2f5fa}img{width:100%;border:1px solid #d9d9d9}footer{font-size:9pt;color:#637083;margin-top:22px}"""
(root/'Bao-gia-website-ZLAB.html').write_text('<!doctype html><meta charset="utf-8"><style>'+css+'</style>'+''.join('<section>'+p+'<footer>ZLAB • Hồ sơ đề xuất website • '+str(i+1)+'</footer></section>' for i,p in enumerate(pages)),encoding='utf8')
print(len(pages),'pages prepared')
