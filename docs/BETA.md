# Thử Planora Beta trên macOS và Windows

Đăng nhập GitHub rồi vào [Actions của Planora](https://github.com/ntan07-cmd/planora-releases/actions/workflows/planora.yml?query=branch%3Abeta). Chọn lần chạy Beta đã thành công. Trong Artifacts, tải **Planora-beta-N**. Gói ZIP được lưu 14 ngày. Tệp unverified, scanned và antivirus-report dùng để kiểm tra từng bước.

## Giữ riêng kho chính

- Chỉ chạy ứng dụng **Planora Beta**. Đừng cài gói mang tên Planora-stable hoặc thay thế Planora.app. Trước khi thử, có thể sao lưu từ Planora → Cài đặt → Sao lưu kèm tệp và cất riêng bản .ntvault cùng trang HTML.
- Beta có tài khoản, phiên đăng nhập, trang chủ và kho riêng. Không chép hoặc khôi phục dữ liệu thật vào Beta. Nếu máy đã dùng Beta, hãy sao lưu Beta trước khi cài và đừng cài đè phiên bản cũ hơn.
- Trên Mac, kho thử ở `~/Library/Application Support/Planora Beta/Data/`. Trên Windows là `%LOCALAPPDATA%\Planora Beta\Data\`. Kho chính nằm trong thư mục Planora thay vì Planora Beta.
- App chưa có chứng thư nhà phát hành Windows hoặc Apple Developer ID và notarization. Nếu hệ điều hành chặn, hãy kiểm tra nguồn, mã kiểm tra và cảnh báo. Giữ các tính năng bảo vệ hoạt động.

## Cài lần đầu

Giải nén ZIP. Trong thư mục vừa giải nén, trên Mac dùng `shasum -a 256 -c SHA256SUMS.txt`. Trên Windows dùng PowerShell `Get-FileHash -Algorithm SHA256 *.exe` và đối chiếu với SHA256SUMS.txt.

| Máy | Tệp và cách cài |
| --- | --- |
| Mac chip M | Mở Planora-Beta-Mac-arm64.dmg. Kéo Planora Beta.app vào Applications. Tháo ổ đĩa và mở ứng dụng trong Applications. |
| Windows Intel hoặc AMD 64 bit | Chạy Planora-Beta-Windows-x64.exe và làm theo trình cài đặt. |
| Windows 11 ARM64 | Chạy Planora-Beta-Windows-arm64.exe. Kiểm tra kiến trúc tại Settings → System → About → System type. |

Kéo Planora-Island.html từ gói ZIP vào cửa sổ Beta và xác nhận. Bấm Đăng nhập, tạo tài khoản thử. Muốn kiểm tra dữ liệu sau khi nâng cấp, hãy dùng tài khoản này. Chế độ Dùng thử với dữ liệu mẫu chỉ lưu trong phiên.

## Thử nâng cấp

1. Cài [Beta #9](https://github.com/ntan07-cmd/planora-releases/actions/runs/51214019008) nếu chưa từng cài bản Beta mới hơn. Ghi một lịch, giao dịch và ghi chú có tệp thử. Sao lưu kèm tệp.
2. Chọn **Đăng xuất và thoát** từ menu của Planora Beta. Đóng cửa sổ chỉ ẩn ứng dụng.
3. Tải gói Beta mới hơn từ Actions. Cài lại như trên. Trên Mac chỉ đồng ý thay thế **Planora Beta.app**. Trên Windows chạy bộ cài cùng kiến trúc và mở từ lối tắt Planora Beta mới. Không xóa thư mục Data.
4. Kiểm tra số phiên bản ở Cài đặt, đăng nhập bằng tài khoản Beta cũ. Đối chiếu lịch, giao dịch, tệp và trang chủ. Mở riêng Planora để kiểm tra dữ liệu và phiên bản chính vẫn như trước.
5. Đây là thử nâng cấp thủ công. Chỉ Beta đã công bố dưới dạng GitHub pre-release mới xuất hiện qua **Kiểm tra cập nhật**. Các bản dựng trên Actions không làm xuất hiện thông báo trên máy.

## Trợ lý

Dùng ô trợ lý ở Tổng quan hoặc biểu tượng lấp lánh trên Lịch trình, Công việc, Mục tiêu và Tài chính. Khi mở từ các trang chuyên mục, xem trước rồi bấm Lưu. Tại Tổng quan, câu đơn giản có thể ghi ngay và có nút Hoàn tác. Lịch tự xếp, trùng giờ, ngày đã qua, mục tiêu, lịch lặp và kết quả từ API có bước xem trước.

| Câu nhập | Kiểm tra |
| --- | --- |
| Họp nhóm 25/12 từ 8h đến 9h30 | Dùng năm hiện tại theo giờ Việt Nam. Ngày đã qua vẫn giữ năm đó. |
| Mai họp 8h–9h và xếp 90 phút ôn thi sáng mai | Nếu lịch còn trống, buổi ôn bắt đầu lúc 9h. |
| Học mỗi thứ Hai lúc 19h trong 4 tuần | Bốn lịch riêng, có thể kéo dài qua năm mới. |
| Mục tiêu đọc 12 cuốn sách trước ngày 31/12 | Tạo mục tiêu có hạn hoàn thành. |
| Thu 2 triệu, ăn trưa 65k, vốn DevMMO 300k | Ghi thu, chi và vốn dự án riêng. |

Dùng dấu chấm phẩy hoặc xuống dòng để tách nhiều mục. Giới hạn 25 mục mỗi lần. Xếp tự động ưu tiên giờ cố định rồi đến việc ưu tiên cao. Tìm giờ trống theo bước 15 phút, mặc định 60 phút trong các khoảng 8–12h, 13–18h và 18–22h. Công việc chưa hoàn thành có giờ nhưng thiếu giờ kết thúc được tính là 60 phút. Xem lại mọi đề xuất trước khi lưu.

Trong **Cài đặt → Trợ lý AI**, chọn OpenRouter, OpenAI, Gemini hoặc API tương thích đã cấu hình. Có thể đổi model thủ công. Khóa chỉ giữ trong phiên. Bật nhận diện nếu muốn gửi toàn bộ câu phức tạp tới nhà cung cấp. Lịch riêng được đối chiếu trên máy. Khi kết nối, ứng dụng gửi các tổng tài chính và khoản nợ theo mã để phân bổ. Gọi API có thể mất phí. Nếu API lỗi, thử quy tắc cục bộ hoặc nhập rõ hơn. Không có lệnh chuyển tiền.
