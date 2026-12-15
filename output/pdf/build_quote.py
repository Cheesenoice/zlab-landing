from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from pathlib import Path
import textwrap
base=Path("C:/Users/huynh/Desktop/zlab/output/pdf")
pdfmetrics.registerFont(TTFont('Arial','C:/Windows/Fonts/arial.ttf'))
pdfmetrics.registerFont(TTFont('Bold','C:/Windows/Fonts/arialbd.ttf'))
c=canvas.Canvas(str(base/'ZLAB-bao-gia-website.pdf'),pagesize=(595,842))
c.setTitle('Báo giá website và quản lý học tập ZLAB')
blue='#2449E8';ink='#17304F'
def text(x,y,s,size=11,bold=False,color=ink):
 c.setFillColor(HexColor(color));c.setFont('Bold' if bold else 'Arial',size);c.drawString(x,y,s)
def para(s,y,width=88):
 for line in textwrap.wrap(s,width=width):
  text(42,y,line);y-=17
 return y-10
def header(n,title,sub):
 c.setFillColor(HexColor('#F7F9FD'));c.rect(0,0,595,842,fill=1,stroke=0)
 text(42,795,'ZLAB',22,True,blue);text(385,798,'Đề xuất ngày 18/11/2026',10)
 text(42,745,title,23,True);text(42,716,sub,10)
 text(42,29,'Báo giá dự kiến • Phạm vi sẽ được xác nhận trước khi triển khai',9)
 text(532,29,str(n),9)
def block(y,name,price,lines):
 c.setFillColor(HexColor('#FFFFFF'));c.roundRect(36,y-91,523,104,10,fill=1,stroke=0)
 text(48,y-5,name,12,True);text(452,y-5,price,11,True,blue)
 yy=y-28
 for line in lines:text(48,yy,line,10);yy-=16
 return y-113
header(1,'Báo giá website ZLAB','Gửi chị Kim Anh và Trung tâm ZLAB')
y=para('Phương án dành cho trung tâm quy mô nhỏ, ưu tiên giới thiệu khóa IELTS và tiếng Anh THCS, đồng thời hỗ trợ thầy cô quản lý lớp và theo dõi học viên.',677)
c.setFillColor(HexColor(blue));c.roundRect(36,520,523,93,12,fill=1,stroke=0)
text(52,585,'Tổng chi phí triển khai',12,False,'#FFFFFF')
text(52,547,'15.000.000 đồng',29,True,'#FFFFFF')
y=487
for s in ['Chi phí trả một lần cho sáu hạng mục tại trang 2 và 3. Trung tâm có thể chọn triển khai theo giai đoạn.',
'Giai đoạn đầu 10.000.000 đồng gồm website, trang quản trị, tài khoản và quản lý lớp, điểm danh.',
'Giai đoạn tiếp theo 5.000.000 đồng gồm tài liệu, giao bài, nhận bài nộp và kho đề trắc nghiệm.',
'AI hỗ trợ soạn đề là hạng mục nâng cao tùy chọn, dự kiến thêm 3.000.000–5.000.000 đồng sau khi chốt đầu vào.',
'Giao diện ưu tiên điện thoại cho học viên. Giáo viên và học vụ có thể thao tác trên điện thoại hoặc máy tính.']:
 y=para(s,y)
c.showPage()
header(2,'Các hạng mục cơ bản','Phần 1 • Website và quản lý lớp • Tổng 10.000.000 đồng')
y=block(675,'01  Website giới thiệu','3.000.000 đ',['Giới thiệu trung tâm, khóa IELTS và tiếng Anh THCS.','Lịch học, học phí dạng thông tin, thành tích và liên hệ Zalo.','Thiết kế phù hợp điện thoại và máy tính, tối ưu nội dung cơ bản.'])
y=block(y,'02  Trang quản trị nội dung','2.000.000 đ',['Cập nhật khóa học, lịch học, học phí, hình ảnh và thành tích.','Đăng thông báo và chỉnh thông tin liên hệ.','Một ngôn ngữ tiếng Việt và một bộ giao diện cho trung tâm.'])
y=block(y,'03  Tài khoản và quản lý lớp','2.000.000 đ',['Bốn vai trò gồm học viên, giáo viên, học vụ và quản lý.','Danh sách lớp, giáo viên phụ trách, học viên và lịch của lớp.','Một học viên có thể học nhiều lớp, giáo viên theo lớp phụ trách.'])
y=block(y,'04  Điểm danh theo buổi','3.000.000 đ',['Có mặt, đi trễ, vắng phép, vắng không phép và ghi chú.','Lưu theo lớp và ngày, xem lại lịch sử và tổng hợp chuyên cần.','Chốt buổi, sửa có lý do, theo dõi nhật ký và buổi học bù.'])
para('Học vụ theo dõi nghiệp vụ các lớp. Quản lý có quyền cấu hình và quản trị tài khoản. Các quyền chi tiết sẽ được duyệt cùng trung tâm.',185)
c.showPage()
header(3,'Bài tập và hạng mục nâng cao','Phần 2 • Học tập trực tuyến • Tổng cơ bản thêm 5.000.000 đồng')
y=block(675,'05  Tài liệu và giao bài','2.000.000 đ',['Đăng tài liệu theo lớp, giao bài có hạn nộp.','Học viên gửi bài, giáo viên xem bài và ghi nhận xét.','Theo dõi đã nộp, chưa nộp và lịch sử bài tập.'])
y=block(y,'06  Kho đề trắc nghiệm','3.000.000 đ',['Nhập câu hỏi và đáp án thủ công, phân loại theo kỹ năng.','Giao đề cho lớp, quy định số lần làm và hạn nộp.','Tự chấm trắc nghiệm, lưu từng lần làm và xem kết quả.'])
text(42,424,'Tùy chọn nâng cao',17,True)
y=para('AI hỗ trợ soạn đề dự kiến 3.000.000–5.000.000 đồng. Giáo viên nhập yêu cầu hoặc dán văn bản, xem bản nháp câu hỏi, sửa đáp án và lưu vào kho. Chọn một nhà cung cấp AI và thống nhất mẫu đề đầu vào.',393)
y=para('Đọc PDF scan, hình ảnh, công thức, đề nhiều bố cục, chấm tự luận bằng AI và nhận dạng giọng nói cần thử tài liệu thực tế để báo bổ sung. Phí sử dụng AI trả theo dịch vụ được chọn.',y)
text(42,y-12,'Phạm vi báo cáo',17,True)
para('Bao gồm lịch sử kết quả và tổng hợp chuyên cần cơ bản. Mẫu Excel hiện có được dùng để thống nhất tên trường và cách tính. Phiếu báo cáo riêng, nhập toàn bộ Excel cũ và tự động gửi báo cáo cần chốt mẫu và báo bổ sung.',y-43)
c.showPage()
header(4,'Triển khai và bàn giao','Điều kiện đề xuất để hai bên thống nhất phạm vi')
y=677
for title,body in [
('Tiến độ dự kiến','Khoảng 5–7 tuần cho gói 15 triệu, tính từ khi thống nhất phạm vi, nhận nội dung và thanh toán đợt đầu. Lịch cụ thể được xác nhận khi bắt đầu.'),
('Thanh toán đề xuất','40% khi bắt đầu tương đương 6 triệu, 40% khi hoàn thành bản chạy thử tương đương 6 triệu, 20% khi nghiệm thu tương đương 3 triệu.'),
('Góp ý và nghiệm thu','Gồm hai đợt góp ý tổng hợp trong phạm vi đã chốt. Kiểm tra trên điện thoại và máy tính, thử tài khoản theo vai trò, lớp học, điểm danh và bài tập trước khi bàn giao.'),
('Bàn giao và bảo hành','Bàn giao mã nguồn, tài khoản quản trị và hướng dẫn sử dụng. Bảo hành lỗi thuộc phạm vi đã thống nhất trong 60 ngày từ nghiệm thu. Tính năng mới được báo giá riêng.'),
('Chi phí vận hành','Tên miền, máy chủ, lưu trữ, email và phí AI thanh toán riêng theo dịch vụ thực tế. Chốt cấu hình và chi phí vận hành với trung tâm trước khi đăng ký. Bảo trì dài hạn thỏa thuận riêng.'),
('Thông tin cần trung tâm cung cấp','Logo, thông tin khóa học, học phí, lịch, nội dung giới thiệu, ảnh được phép sử dụng và người tổng hợp góp ý. Giá trị thuế, hóa đơn và hình thức hợp đồng sẽ được thống nhất trước khi ký.'),
('Xác nhận lựa chọn','Trung tâm chọn gói 10 triệu hoặc 15 triệu và hạng mục AI nếu cần. Báo giá có hiệu lực 15 ngày từ ngày lập. Các điều kiện tại trang này là đề xuất để hai bên xác nhận.')]:
 text(42,y,title,12,True);y=para(body,y-23,91)-5
c.showPage()
header(5,'Minh họa giao diện dự kiến','Bản phác thảo phục vụ trao đổi • Dữ liệu minh họa')
def panel(x,y,w,h):
 c.setFillColor(HexColor('#FFFFFF'));c.roundRect(x,y,w,h,12,fill=1,stroke=0)
panel(36,400,523,277)
text(53,648,'ZLAB',19,True,blue);text(300,650,'Khóa học    Thành tích    Liên hệ',10)
c.setFillColor(HexColor(blue));c.roundRect(51,434,493,185,10,fill=1,stroke=0)
text(70,583,'Từng bước tiến bộ.',23,True,'#FFFFFF');text(70,548,'Tự tin cùng tiếng Anh.',23,True,'#FFFFFF')
text(70,512,'IELTS và tiếng Anh THCS tại Nhà Bè',11,False,'#FFFFFF')
c.setFillColor(HexColor('#DDF68A'));c.roundRect(70,455,170,35,17,fill=1,stroke=0)
text(85,467,'Tìm lớp phù hợp',12,True)
text(42,375,'Website giới thiệu trên máy tính',11,True)
panel(36,91,523,255);text(53,318,'Điểm danh theo buổi',18,True)
text(53,291,'Pre IELTS A     18/11/2026     Bản nháp',11)
for i,(name,status) in enumerate([('Học viên A','Có mặt'),('Học viên B','Đi trễ'),('Học viên C','Vắng phép')]):
 yy=250-i*42;text(56,yy,name,12);text(330,yy,status,12,True,blue)
text(53,115,'Chốt điểm danh      Sổ chuyên cần      Nhật ký',11,True,blue)
c.showPage()
header(6,'Luồng soạn đề dự kiến','AI tạo bản nháp • Giáo viên kiểm tra và quyết định lưu')
panel(36,397,523,278)
text(53,644,'Tạo đề từ nội dung của thầy cô',18,True)
text(53,609,'Viết yêu cầu      Dán bộ đề      Tải tài liệu',12,True,blue)
text(53,568,'Ôn từ vựng trường học cho lớp 9',12)
text(53,532,'Chọn kỹ năng và trình độ phù hợp với lớp.',11)
text(53,481,'Tạo bản nháp',13,True,blue)
text(53,440,'Bước 1     Cung cấp nội dung',11)
panel(36,99,523,270)
text(53,336,'Duyệt câu hỏi trước khi giao',18,True)
text(53,294,'A person who studies at school is a ___.',12)
text(53,258,'A   teacher       B   student       C   doctor',11)
text(53,220,'Đáp án đúng     B   student',12,True,blue)
text(53,176,'Chỉnh nội dung      Lưu vào kho      Chọn lớp để giao',11)
text(53,128,'Bước 2     Giáo viên duyệt và lưu',11)
c.save()
import fitz
d=fitz.open(base/'ZLAB-bao-gia-website.pdf')
for i,p in enumerate(d):
 p.get_pixmap(matrix=fitz.Matrix(1.25,1.25)).save(base/f'trang-{i+1:02}.png')
assert len(d)==6
print('PDF created',len(d),'pages')
