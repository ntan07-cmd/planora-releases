# Dựng Planora Desktop

## Kiểm tra từ bản sao sạch

Cần Node.js 24, npm, Python 3.12, curl, unzip và Zig 0.13.0. Mở Terminal trong thư mục mã nguồn.

```sh
npm ci --ignore-scripts
npm test
```

Lệnh kiểm thử tạo các thư mục stage cho hai hệ điều hành. Giao diện và mã backend được kiểm tra bằng SQLite tạm và DOM mô phỏng. Kiểm tra trực tiếp trên hệ điều hành đích trước khi phân phối. Để dựng lại sau khi sửa giao diện, dùng npm run stage. Lệnh npm start chỉ chạy môi trường web hỗ trợ phát triển. Máy người dùng chỉ cần bộ cài.

## macOS trên chip Apple

Cài Xcode Command Line Tools và Zig. Trên máy Mac Apple Silicon, sau các bước trên, chạy

```sh
python3 tools/pack.py darwin-arm64
```

Script tạo gói ứng dụng, ký ad hoc bằng codesign, kiểm tra cấu trúc và dựng ảnh đĩa bằng hdiutil. Chữ ký cục bộ này không phải Developer ID. Bản DMG đầu tiên được đóng gói trên Linux với rcodesign và libdmg-hfsplus, đã được kiểm tra bằng fsck.hfsplus. Tệp tải lại từ một lần dựng khác có thể khác mã kiểm tra vì chữ ký, siêu dữ liệu và thời điểm đóng gói.

## Windows x64 và ARM64

Trên Linux, cài thêm NSIS 3 có hỗ trợ IsNativeARM64. Sau khi chạy npm test, chạy

```sh
python3 tools/pack.py win32-x64 win32-arm64
```

Thư mục dist chứa hai bộ cài NSIS và các tệp kiểm tra. Thử trên cả hai kiến trúc. Kiểm tra Windows Hello trên Windows 11. Quét cả hai bộ cài bằng Defender trước khi phát hành. Đừng yêu cầu người dùng tắt bảo vệ của máy.

## Đưa bản mới lên GitHub

1. Tăng phiên bản bằng `npm version patch --no-git-tag-version` rồi kiểm thử và commit. Không đưa tệp cá nhân, API key, bản sao lưu hoặc cơ sở dữ liệu vào Git. Đẩy mã lên main và kiểm tra lại mã commit.
2. Dựng cả ba gói từ đúng commit và chuyển các bộ cài cùng tệp .sha256 về cùng thư mục dist. Trên Mac dùng `shasum -a 256 -c *.sha256` trong dist để xác minh.
3. Chạy `bash tools/draft.sh` từ gốc dự án với GitHub CLI đã đăng nhập. Lệnh kiểm tra tệp, đối chiếu main từ xa và tạo bản nháp. Có thể làm thủ công trong GitHub Releases. Giữ nguyên tên ba bộ cài và mẫu HTML, dùng tag dạng v6.1.1.
4. Xác minh danh sách tệp, ghi chú thay đổi và kiểm thử nâng cấp với bản sao dữ liệu. Chọn Publish release và đặt bản ổn định là Latest khi muốn thông báo. Commit, bản nháp và pre-release không kích hoạt thông báo trên máy.
5. Ứng dụng chỉ kiểm tra phiên bản sau khi mở khoảng 25 giây, mỗi 6 giờ hoặc khi người dùng yêu cầu. Khi xác nhận, ứng dụng chụp bản sao kho rồi mở trang phát hành. Người dùng quyết định thời điểm cài đặt. Không cài tự động bộ cài chưa được ký bởi nhà phát hành.

## Cấu trúc

- frontend và assets chứa giao diện, hình vẽ bằng mã, phông chữ và thư viện. tools/build.mjs dựng nội dung web, tools/stage.mjs ghép các thành phần desktop.
- desktop/profile.mjs đọc chuỗi thông tin từ mẫu đảo. desktop/main.mjs điều phối khay ứng dụng, phiên, dữ liệu, cập nhật và khu vực HTML cách ly.
- server xử lý SQLite, tệp đính kèm, khôi phục mật khẩu và các yêu cầu AI tùy chọn. native chứa bước xác thực cục bộ.
- Chỉnh đường dẫn kho ở desktop/releases.mjs nếu phân phối qua tài khoản khác. Cập nhật phiên bản Electron và mã SHA-256 của ba runtime cùng lúc trong tools/pack.py.
