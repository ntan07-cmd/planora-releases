# Bật đồng bộ Google cho Planora

Việc này do quản trị làm một lần. Người dùng app không phải làm gì.

## 1. Tạo Client ID

1. Mở https://console.cloud.google.com, đăng nhập, tạo dự án tên `Planora`.
2. Vào **APIs & Services → Library**, tìm **Google Drive API**, bấm **Enable**.
3. Vào **Google Auth Platform** (hoặc **OAuth consent screen**), bấm **Get started**. Tên app: `Planora`. Đối tượng: **External**. Điền email hỗ trợ và email liên hệ.
4. Vào **Data Access → Add or remove scopes**, chọn `.../auth/drive.appdata`, lưu lại. Không thêm quyền nào khác.
5. Vào **Audience**, bấm **Publish app** để chuyển sang **In production**. Nếu để **Testing**, người dùng bị đăng xuất sau 7 ngày và chỉ tài khoản có trong danh sách thử mới vào được.
6. Vào **Clients → Create client**. Loại: **Desktop app**. Tên: `Planora Desktop`. Bấm **Create**, rồi **Download JSON**.

Trên Google, tên nút có thể khác đôi chút tùy thời điểm.

## 2. Thử trước trên máy mình

1. Trong Planora, bật chế độ quản trị bằng tệp khóa quản trị.
2. Vào **Cài đặt → Đồng bộ qua Google → Nạp tệp Google để thử**, chọn tệp JSON vừa tải. Nút này chỉ hiện ở bản chưa có Client ID.
3. Đăng nhập Google và bật đồng bộ.

## 3. Đưa vào bộ cài cho mọi người

Bộ cài được dựng ở kho `ntan07-cmd/planora-releases`. Mở kho đó trên GitHub → **Settings → Secrets and variables → Actions**:

- Tab **Variables**, tạo `PLANORA_GOOGLE_ID` bằng giá trị `client_id` trong tệp JSON.
- Tab **Secrets**, tạo `PLANORA_GOOGLE_SECRET` bằng giá trị `client_secret`.

Thiếu hai mục này, app vẫn dựng và chạy bình thường nhưng không có đồng bộ.

## Tên và logo trên trang đăng nhập

`drive.appdata` không thuộc nhóm quyền nhạy cảm. Google chỉ hiện tên và logo của app sau khi xác minh thương hiệu, cần có trang chủ và trang quyền riêng tư (dùng `PRIVACY.md`). Đồng bộ vẫn chạy khi chưa xác minh.
