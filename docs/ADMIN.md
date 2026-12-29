# Soạn trang chủ riêng cho người khác

Chỉ tài khoản có tệp khóa quản trị mới thấy phần này. Người dùng khác không thấy tab, nút hay hướng dẫn nào.

## Bật chế độ quản trị

Đăng nhập Planora, bấm đúp tệp `Planora-Admin.planora`. Mục **Giao diện → Người đặc biệt** sẽ hiện ra.

Giữ tệp này như chìa khóa: không gửi cho ai, không đưa vào kho mã. Ai có tệp đều làm được trang chủ mà app chấp nhận. Mất tệp thì phải đổi `adminKey` trong `frontend/rules.js` và phát hành bản mới.

## Soạn và gửi

Trang chủ riêng là màn hình trước khi đăng nhập. Phần sau đăng nhập không đổi: người nhận tự chọn một trong sáu phong cách ở Cài đặt.

1. **Người đặc biệt → Soạn cho người mới**, nhập tên người nhận.
2. Chọn bố cục: Album ảnh, Đếm ngày, Góc học tập, Tối giản, Ảnh và thư tay, Tạp chí.
3. Thêm tối đa 6 ảnh, chọn kiểu chữ, chuyển động, lời chào theo buổi, câu nhắn mỗi ngày và lời chúc đúng ngày.
4. **Lời nhắn** có thể để trống. Người nhận đọc lại lời nhắn trong menu tài khoản.
5. Bấm **Tạo tệp tặng**, gửi tệp qua Zalo, email hoặc liên kết Drive.

Nếu chưa đăng nhập, người nhận thấy trang chủ mới ngay. Nếu đang đăng nhập, app cho xem trước, và trang hiện ở lần mở sau. Trang chủ đi theo tài khoản khi bật đồng bộ. Bố cục Đếm ngày và Góc học tập cần ít nhất một ngày đặc biệt gửi kèm.

Người nhận cần Planora 7.0 trở lên và chỉ việc bấm đúp vào tệp. App từ chối tệp không có chữ ký của quản trị hoặc đã bị sửa. Tệp chỉ chứa màu, chữ, ảnh và ngày. Tệp tạo bằng bản 6.x phải tạo lại.
