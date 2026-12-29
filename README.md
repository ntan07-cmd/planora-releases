# Planora Desktop

Lịch có ngày âm, công việc, mục tiêu, thói quen, tập trung, thẻ ôn, tài chính, ghi chú, sơ đồ và tài liệu trong một ứng dụng cá nhân cho macOS và Windows. Dữ liệu lưu trên máy. Trang giới thiệu có thể thay đổi riêng cho từng người dùng.

## Tải Planora

| Máy | Bộ cài |
| --- | --- |
| Mac Apple Silicon M1 trở lên, macOS 13+ | [Tải cho macOS · DMG](https://github.com/ntan07-cmd/planora-releases/releases/latest/download/Planora-Mac-arm64.dmg) |
| Windows 10/11, Intel hoặc AMD 64 bit | [Tải cho Windows x64 · EXE](https://github.com/ntan07-cmd/planora-releases/releases/latest/download/Planora-Windows-x64.exe) |
| Windows 11 trên ARM, gồm Snapdragon | [Tải cho Windows ARM64 · EXE](https://github.com/ntan07-cmd/planora-releases/releases/latest/download/Planora-Windows-arm64.exe) |

[Tải trang chủ đảo bốn mùa mẫu](https://github.com/ntan07-cmd/planora-releases/releases/latest/download/Planora-Island.html) · [Các phiên bản và mã SHA-256](https://github.com/ntan07-cmd/planora-releases/releases)

Planora 6.7.0 chưa có chứng thư nhà phát hành Windows và chưa qua Apple notarization. Hệ điều hành có thể cảnh báo hoặc chặn. Hãy kiểm tra nguồn tải và mã SHA-256. Giữ các tính năng bảo vệ của hệ điều hành hoạt động.

## Cài đặt

1. Trên Mac, mở DMG, kéo Planora vào Applications, tháo ổ đĩa Planora rồi mở ứng dụng trong Applications. Trên Windows, chọn đúng kiến trúc trong Cài đặt → Hệ thống → Giới thiệu, mở EXE và làm theo hướng dẫn.
2. Bấm **Tạo tài khoản**, hoặc **Xem thử với dữ liệu mẫu** để dạo một vòng trước. Nếu được tặng tệp `.planora`, bấm đúp vào tệp. Trang chủ HTML riêng là tùy chọn: kéo tệp vào cửa sổ, kiểm tra nguồn tệp rồi bấm **Xác nhận**.
3. Lần đầu, chọn tên đăng nhập và mật khẩu từ 8 ký tự. Lần sau chỉ cần nhập mật khẩu. Dùng **Cài đặt → Thay trang chủ** để chọn tệp khác, sau đó đăng xuất để xem.
4. Đóng cửa sổ chỉ ẩn ứng dụng. Chọn **Khóa ngay** trước khi giao máy cho người khác. Phím tắt là ⌘⇧L trên Mac, Ctrl+Shift+L trên Windows. Đăng xuất và thoát hẳn sẽ kết thúc phiên.

## Có gì mới trong 6.7.0

- **Bấm đúp để nhận giao diện**: người nhận bấm đúp tệp `.planora`, Planora tự mở và đổi giao diện ngay, rồi hiện lời nhắn. Nút **Hoàn tác** đưa giao diện cũ trở lại. Nếu tệp có mã, Planora chỉ hỏi mã.
- Khi tạo tệp, Planora soạn sẵn lời nhắn hướng dẫn để sao chép và gửi kèm.
- Bộ cài Windows và ứng dụng Mac nhận tệp `.planora` làm loại tệp của Planora.

## Có gì mới trong 6.6.0

**Giao diện của riêng bạn**
- Mở **Tài khoản → Giao diện** để chọn màu chủ đạo, góc khung, cỡ chữ, ảnh bìa, ảnh đại diện, lời chào. Sắp xếp hoặc ẩn các mục trên thanh và các thẻ ở Tổng quan. Mục đã ẩn vẫn giữ dữ liệu.
- **Người đặc biệt**: soạn giao diện, lời nhắn và ngày kỷ niệm cho tối đa 12 người, rồi tạo tệp `.planora` để gửi. Có thể đặt mã mở.
- Người nhận kéo tệp vào cửa sổ Planora, kể cả trước khi tạo tài khoản. Lịch, ghi chú và số liệu của họ giữ nguyên.

**Ngày đặc biệt**
- Sinh nhật, ngày giỗ theo âm lịch, đếm số ngày đã qua, đếm ngược một lần. Hiện ở Tổng quan và trên lịch, nhắc trước một ngày và trong ngày.

**Dễ bắt đầu hơn**
- Thẻ **Bắt đầu** cho tài khoản mới: chọn mục đích dùng để thanh mục gọn lại. **Hướng dẫn nhanh** nằm trong menu tài khoản.

## Có gì mới trong 6.5.0

**Giao diện căn chỉnh lại**
- Nút, ô nhập, thẻ và khung dùng chung một hệ kích thước và bo góc, ở cả nền sáng và nền tối.
- Thanh điều hướng, tiêu đề trang và nội dung thẳng cùng một mép. Ở màn hình 1280 đến 1390px, thanh điều hướng không còn tràn khỏi khung.

**Học tập**
- Môn học với tín chỉ, học kỳ, cách tính điểm và thời khóa biểu. Buổi học tự hiện trên lịch và được nhắc trước.
- Điểm trung bình hệ 10 và hệ 4. Cho biết cần bao nhiêu điểm ở phần còn lại để đạt mức mong muốn. Quy đổi dùng thang A từ 8,5; B+ từ 8,0; B từ 7,0; C+ từ 6,5; C từ 5,5; D+ từ 5,0; D từ 4,0. Trường của bạn có thể dùng thang khác.

**Nhật ký**
- Ghi tâm trạng bằng một lần bấm ngay ở Tổng quan, thêm vài dòng khi muốn, xem cả năm theo màu.
- So sánh tâm trạng với thói quen và thời gian tập trung. Phần này chỉ tính trên máy.

**Tài chính**
- Hạn chi phí và khoản nợ hiện trên lịch, nhắc trước một ngày và trong ngày. Có thể tắt trong Nhắc việc và lịch.
- Báo cáo năm: thu chi từng tháng, danh mục theo tháng, khoản chi lớn nhất, xuất Excel.
- Chia tiền nhóm: tách phần của bạn thành chi tiêu và ghi phần còn lại vào sổ vay mượn.

## Có gì mới trong 6.4.0

**Lịch và nhắc việc**
- Lịch lặp theo ngày, tuần, tháng, năm, tháng âm và năm âm. Sửa hoặc xóa một lần, từ ngày đó trở đi, hoặc cả chuỗi.
- Ngày âm, ngày rằm, lễ và Tết ngay trên lịch. Việc con trong từng lịch.
- Thông báo của hệ điều hành trước giờ hẹn. Khi ứng dụng đang khóa, thông báo không hiện tên lịch. Ứng dụng cần đang chạy, có thể ẩn cửa sổ, để nhắc.
- Nhập và xuất tệp `.ics`. Liên kết lịch Google, Outlook hoặc trường học bằng địa chỉ iCal bí mật. Lịch liên kết chỉ đọc.

**Rèn luyện**
- Thói quen có mục tiêu mỗi ngày, chuỗi ngày và bản đồ nhiệt.
- Đồng hồ tập trung gắn với công việc, mục tiêu phút mỗi ngày.
- Thẻ ôn lặp lại ngắt quãng, tạo nhanh từ ghi chú bằng dòng `câu hỏi :: trả lời`.
- Tổng kết tuần, lưu được thành ghi chú.

**Tài chính**
- Danh mục tự nhận theo nội dung, ngân sách từng danh mục.
- Nhiều ví, chuyển tiền giữa các ví, theo dõi cho vay và đi mượn theo từng người.
- Nhập sao kê ngân hàng CSV, TSV hoặc XLSX. Có xem trước và bỏ qua giao dịch trùng. Dữ liệu chỉ đọc trên máy.
- Mục tiêu có số tiền, tự tăng khi tiết kiệm.

**Ghi chú và thao tác nhanh**
- Mẫu ghi chú, liên kết `[[Tên ghi chú]]` và danh sách ghi chú nhắc tới nhau.
- Câu tiếng Việt linh hoạt hơn: “mỗi thứ 2, 4, 6 tập gym 18h”, “giỗ ông nội 12/3”, “cho Hùng vay 1tr”.
- Hoàn tác bằng ⌘Z hoặc Ctrl+Z. Phím ⌘⇧Space hoặc Ctrl+Shift+Space để ghi nhanh từ mọi nơi, bật trong **Nhắc việc và lịch**.
- Tự sao lưu mỗi ngày vào `Data/snapshots/auto`, giữ 7 bản gần nhất trên cùng máy. Hãy vẫn giữ một bản `.ntvault` ở nơi khác.
- Có thể ghi nhớ khóa AI trong kho khóa của hệ điều hành.

**Sửa lỗi quan trọng**
- Ở bản 6.3.0, **Khóa ngay** đóng phiên nhưng nội dung vẫn còn trên màn hình. Từ 6.4.0, màn hình được xóa và trở về trang đăng nhập.

## Gói giao diện tặng riêng

Tệp `.planora` chỉ chứa màu, chữ, ảnh, thứ tự mục và ngày đặc biệt. Ứng dụng kiểm tra từng trường và từ chối tệp có nội dung khác, nên gói không chạy được mã và không đọc được dữ liệu của người nhận. Bất kỳ ai dùng Planora đều có thể soạn gói.

Cách gửi: soạn trong **Giao diện → Người đặc biệt**, bấm **Tạo tệp**, rồi gửi tệp qua Zalo, email hoặc liên kết Google Drive. Người nhận cài Planora từ bản 6.7.0, tải tệp về rồi bấm đúp. Kéo tệp vào cửa sổ Planora vẫn dùng được và cho xem trước.

- Khi có mã mở, nội dung được mã hóa bằng AES-256-GCM. Hãy gửi mã ở một nơi khác với tệp và chọn mã khó đoán. Planora không lưu mã.
- Khi không có mã, ai có tệp cũng đọc được lời nhắn và ảnh.
- Gói không tự cập nhật từ xa. Khi muốn đổi, sửa trong **Người đặc biệt** và gửi tệp mới. Ngày đặc biệt trùng sẽ được thay thế.
- Khi dùng giao diện ở màn hình chào, tên, lời chào và ảnh hiện trước bước đăng nhập và nằm ngoài kho mã hóa. Nếu nhận quà trước khi đăng nhập, cả lời nhắn và ngày kèm theo cũng tạm nằm ngoài kho đến lần đăng nhập đầu tiên.

## Trang chủ riêng

Tệp HTML dùng UTF-8, tối đa 16 MiB. Để giữ mẫu đảo, sửa các chuỗi văn bản trong khối JSON mang ID `planora-island-v1` ở đầu tệp. Planora dùng các trường này với phần hiển thị dựng sẵn. Với một giao diện viết hoàn toàn mới, bỏ khối JSON này, nhúng CSS và JS vào tệp và dùng nút đăng nhập của Planora bên ngoài vùng nội dung cách ly. Liên kết mạng và tệp phụ không được hỗ trợ. Việc mở HTML trong trình duyệt chỉ để xem trước.

Không đặt mật khẩu, khóa API hay thông tin cần bảo mật trên trang giới thiệu. Tệp được sao chép vào máy và xuất hiện trước bước đăng nhập.

## Dữ liệu và cập nhật

- Trên Mac, dữ liệu nằm trong `~/Library/Application Support/Planora/Data/`. Trên Windows, mở `%LOCALAPPDATA%\Planora\Data\`.
- Chọn **Cài đặt → Sao lưu kèm tệp** để lưu bản .ntvault. Giữ riêng tệp HTML và mật khẩu tại thời điểm sao lưu. Chuyển từ bản web bằng cách xuất .ntvault rồi dùng **Khôi phục từ bản sao lưu** khi đăng nhập. Khôi phục sẽ thay thế dữ liệu trong kho đích.
- Sau lần đăng nhập thành công, có thể đặt lại mật khẩu bằng xác thực trên chính tài khoản hệ điều hành nếu đã lưu được khóa khôi phục. Windows cần Windows 11 và Windows Hello. Các bản sao lưu cũ vẫn cần mật khẩu cũ.
- Từ 6.2.1, mặc định trong **Cài đặt → Trợ lý AI** là OpenRouter với `qwen/qwen4-35b-a3b`. Cần khóa OpenRouter nếu muốn gọi model này. Planora ưu tiên giá thấp và giới hạn giá mỗi triệu token ở 0,04 USD đầu vào và 0,25 USD đầu ra. Nếu API không đáp ứng, ứng dụng dùng quy tắc trên máy. Bạn vẫn có thể chọn OpenAI, Gemini hoặc model riêng.
- Kết nối AI là tùy chọn. Khi bật, các dữ liệu cần phân tích sẽ được gửi tới nhà cung cấp đã chọn. Ứng dụng không thực hiện chuyển khoản.
- Nếu đang dùng 6.1.1 hoặc cũ hơn, chọn **Sao lưu và xem bản tải**, chọn **Đăng xuất và thoát**, rồi cài 6.2.0 thủ công một lần. Giữ thư mục dữ liệu và trang chủ hiện tại.
- Từ 6.2.0 Stable, chọn **Cập nhật** khi có phiên bản mới. Planora tự tải, kiểm tra SHA-256, sao lưu dữ liệu và trang chủ, cài đặt rồi mở lại. Bạn có thể hủy khi đang tải. Hãy lưu bản nháp và đóng các hộp thoại trước. Khi ứng dụng mở lại, nhập mật khẩu để tiếp tục.
- Ứng dụng kiểm tra sau khi mở, mỗi 6 giờ hoặc khi chọn **Kiểm tra cập nhật**. Chọn **Để sau** nếu chưa sẵn sàng. Hệ điều hành có thể yêu cầu xác nhận hoặc chặn bộ cài. Trên Mac, giữ tên Planora.app và đặt trong thư mục Applications có quyền ghi, chẳng hạn ~/Applications. Không chạy từ ổ DMG.

## Trợ lý đa tác vụ từ phiên bản 6.3.0

Trong **Planora**, mở **Cài đặt → Trợ lý AI**, nhập khóa, bật **Dùng AI cho lịch, công việc, mục tiêu, tài chính, ghi chú và tài liệu** rồi chọn **Kết nối trợ lý**. Có thể tắt tự phân bổ tài chính riêng. Nhập câu ở **Tổng quan** hoặc bấm biểu tượng trợ lý trong từng mục.

- “Mai 8h–9h học SQL. Tạo tệp Học tập/CSDL/Tuần 1/ôn tập.md gồm 5 bài tập JOIN. Tạo ghi chú Ôn SQL và gắn tệp vừa tạo.”
- “Ghi thêm hai ví dụ vào Học tập/CSDL/Tuần 1/ôn tập.md. Tạo bảng Học tập/CSDL/điểm.xlsx có cột Môn và Điểm.”
- “Dời lịch Học SQL sang 14h ngày mai. Cập nhật mục tiêu Học cơ sở dữ liệu lên 60%.”
- “Tạo sơ đồ Quy trình từ Tiếp nhận → Kiểm tra → Hoàn tất.” Để tìm kiếm, gửi một câu riêng như “Tìm tệp ôn tập.md”.

Xem đường dẫn, giờ và nội dung trước khi chọn **Lưu tất cả**. Nếu có lỗi, cả nhóm chưa được ghi. Có thể **Hoàn tác** ở Tổng quan trong cùng phiên khi kho chưa thay đổi. Khi ghi thêm hoặc ghi đè, Planora giữ một bản trước trong cùng thư mục. Muốn thay toàn bộ nội dung, hãy ghi rõ “ghi đè”. Nếu trùng tên, chỉ định đường dẫn đầy đủ.

Mỗi yêu cầu tối đa 5.000 ký tự và 25 thao tác AI. Các tệp nằm trong kho Planora. Dùng dấu / giữa các cấp, ví dụ Học tập/Mạng/Tuần 1. Thư mục cha được tạo khi cần. Đường dẫn tương đối bắt đầu từ thư mục đang mở trong Tài liệu hoặc từ Cá nhân ở các mục khác. Hỗ trợ ghi văn bản UTF-8, Markdown, mã nguồn, JSON, CSV, TSV, Word (.docx) và Excel (.xlsx, ghi nối trên tệp một trang tính). Tệp gốc cần sửa tối đa 8 MiB. Trợ lý không xóa dữ liệu hoặc chạy mã.

Nhà cung cấp AI nhận câu yêu cầu của bạn. Ứng dụng tra cứu tên và đường dẫn ngay trên máy, không tự tải nội dung kho lên để lập kế hoạch. Tự phân bổ tài chính có luồng dữ liệu riêng như mô tả ở trên. Khi chưa kết nối AI, có thể dùng lệnh đơn giản như “Tạo tệp Học tập/SQL/bài.md: Ôn SELECT” để lưu đúng nội dung đã nhập.

## Dev, Beta và Stable

[Chạy kiểm thử và tải bộ cài thử](https://github.com/ntan07-cmd/planora-releases/actions/workflows/planora.yml) · [Hướng dẫn kiểm thử, phát hành, khôi phục](docs/BUILD.md)

Ba ứng dụng **Planora Dev**, **Planora Beta** và **Planora** có thư mục dữ liệu, trang chủ và cấu hình riêng. Dùng Beta để thử bên cạnh bản đang chạy. Bản dựng Stable luôn dùng kho thật của tài khoản hệ điều hành hiện tại.

Đẩy mã chỉ kích hoạt kiểm thử và đóng gói. Tải gói `Planora-<kênh>-<số lần chạy>` sau khi quét thành công. Tệp `unverified-*` chỉ dùng để chuyển giữa các bước. Bản cập nhật chính thức cần chủ kho tạo nháp rồi xác nhận phát hành trong GitHub Releases.

## Mã nguồn và phát hành

Bản 6.1.0 dùng Electron, Node.js, SQLite, NSIS và Zig. Tải mã nguồn từ nhánh main để phát triển. Gói mã nguồn tự động của tag v6.1.0 chỉ chứa tài liệu đi kèm lần tải đầu. Đọc [hướng dẫn đóng gói và phát hành](docs/BUILD.md) trước khi tạo bản mới. Chỉ sử dụng thông tin mẫu trong kho này.
