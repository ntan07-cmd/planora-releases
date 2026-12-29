# Vận hành Planora Desktop

## Chọn môi trường

| Kênh | Ứng dụng | Khi đẩy thay đổi mã nguồn | Nguồn cập nhật |
| --- | --- | --- | --- |
| Dev | Planora Dev | Nhánh main, dev, nhánh tính năng và pull request | Mở GitHub Actions khi bấm kiểm tra, không tự tìm bản phát hành |
| Beta | Planora Beta | Nhánh beta | Chỉ pre-release dạng v6.1.1-beta.12 có bộ cài Beta đúng nền tảng |
| Stable | Planora | Nhánh stable | Chỉ bản chính thức mới hơn được đánh dấu Latest, đúng nền tảng |

Không bắt buộc chuyển nhánh. Có thể chọn bất kỳ kênh nào trên cùng một commit của main bằng **Run workflow**. Thay đổi chỉ liên quan tới tài liệu, Markdown và thư mục checksums không kích hoạt build khi push. GitHub Actions tự hủy lần chạy push cũ trên cùng nhánh nếu có thay đổi mới.

Tên ứng dụng trong bảng cũng là tên thư mục dưới `~/Library/Application Support/` trên macOS và `%LOCALAPPDATA%\` trên Windows. Mỗi ứng dụng có thư mục Data chứa SQLite, trang chủ và snapshots. Hồ sơ trình duyệt trên Windows nằm dưới `%APPDATA%` theo cùng tên. Dev nạp trang chủ mẫu lần đầu để có thể chọn **Dùng thử với dữ liệu mẫu**. Beta bắt đầu bằng kho trống. Có thể dùng mẫu Planora-Island.html hoặc nhập trang HTML riêng. Stable giữ đường dẫn cũ.

**Chỉ cài thử Stable trong tài khoản hệ điều hành riêng hoặc máy ảo có dữ liệu giả.** Cài Stable thử vào tài khoản đang dùng Planora sẽ mở kho Stable hiện tại. Không đưa trang chủ cá nhân, khóa API, dữ liệu, nhật ký riêng hoặc tệp sao lưu lên kho công khai hay vào artifact.

## Từ thay đổi đến kiểm thử

1. Chỉnh sửa và đẩy commit cần thử. Khi chuẩn bị phiên bản mới, tăng phiên bản trong package.json và package-lock.json một lần, ví dụ `npm version patch --no-git-tag-version`. Nếu đã tăng phiên bản cho đợt này, giữ nguyên trong các lần thử.
2. Mở [Actions của Planora](https://github.com/ntan07-cmd/planora-releases/actions/workflows/planora.yml). Chọn lần chạy tự động hoặc bấm **Run workflow**, chọn main, chọn **dev**, **beta** hay **stable** và để trống confirm. Các chế độ này chỉ tạo tệp thử.
3. Kiểm tra mã commit trong lần chạy và chờ build, test, scan đều xanh. Bước chuẩn bị phát hành được bỏ qua khi chạy thử. Tải **Planora-<kênh>-<số lần chạy>** trong Artifacts, lưu 14 ngày. Báo cáo theo từng kiến trúc nằm trong **antivirus-report-***. Bỏ qua các tệp trung gian unverified-* và scanned-*.
4. Giải nén gói tải về. Trong thư mục chứa bộ cài, chạy `shasum -a 256 -c SHA256SUMS.txt` trên Mac hoặc dùng `Get-FileHash -Algorithm SHA256 *.exe` trong PowerShell và đối chiếu với SHA256SUMS.txt.
5. Cài Beta, nhập trang chủ mẫu, tạo tài khoản thử, thêm lịch, giao dịch và ghi chú có tệp. Thử khóa, mở lại, sao lưu .ntvault và nâng cấp từ Beta cũ lên Beta mới. Đối chiếu số bản ghi và mở tệp đính kèm sau khi nâng cấp. Kiểm tra xác thực hệ điều hành và thử khôi phục trong kho thử độc lập. Kiểm tra tương tự trên Stable với tài khoản hệ điều hành khác trước khi phát hành.

## Những gì CI kiểm tra

- Chạy npm test trên Windows, macOS và Linux. Bao gồm backend SQLite, giao diện mô phỏng, trang chủ, kênh cập nhật và tách dữ liệu. Kiểm thử lệnh phát hành bằng GitHub CLI giả trên Linux.
- Kiểm tra SHA-256 của Electron, dựng DMG Apple Silicon trên Mac, kiểm tra chữ ký ad hoc và ảnh đĩa. Dựng EXE Windows x64 và ARM64 bằng Zig và NSIS trên Linux.
- Xác minh SHA-256, giải nén cả ba bộ cài và đối chiếu phiên bản, kênh và kiến trúc CPU của ứng dụng cùng mô-đun xác thực. Mỗi bộ cài Windows được quét ngay khi dựng xong. Cập nhật ClamAV, tắt mạng khi quét, quét bộ cài, nội dung giải nén và mẫu HTML. Lỗi cập nhật, cơ sở nhận diện quá 7 ngày, phát hiện virus hoặc không quét được tệp đều chặn bước tiếp theo.
- Kiểm thử tự động chưa bao gồm thao tác cài đặt và sử dụng thực tế trên từng thiết bị. Vẫn cần kiểm thử thủ công, kể cả Windows Hello và xác thực trên Mac. Bộ cài chưa có chứng thư nhà phát hành Windows hoặc Apple Developer ID và notarization. Không tắt các cơ chế bảo vệ của hệ điều hành.

## Phát hành theo yêu cầu

Hai chế độ dưới đây chỉ chạy bước ghi GitHub Releases khi chủ kho ntan07-cmd yêu cầu thủ công trên main. Mỗi lần chạy dựng lại, kiểm thử, quét và đối chiếu main. Nếu main đã đổi, hãy chạy lại trên đúng phiên bản. Đổi 6.1.1 thành số trong package.json khi phát hành phiên bản khác.

| Chế độ | confirm | Kết quả |
| --- | --- | --- |
| publish-beta | BETA 6.1.1 | Công bố pre-release công khai v6.1.1-beta.N, không đặt Latest |
| draft-stable | DRAFT STABLE 6.1.1 | Chỉ tạo nháp v6.1.1 khi phiên bản mới hơn Latest |

Để chỉ thử Beta, chọn **beta**. Khi cần phát hành chính thức, mở [Releases](https://github.com/ntan07-cmd/planora-releases/releases), kiểm tra bản nháp, commit, mã SHA-256, ba bộ cài, mẫu HTML và ghi chú thay đổi. Thử chính bộ cài trong bản nháp. Chỉ khi quyết định phát hành, bỏ chọn pre-release, đặt Latest và bấm **Publish release**. Không có quy trình nào tự bấm bước này. Giới hạn quyền ghi kho cho những người được phép quản lý bản phát hành.

Ứng dụng kiểm tra sau khi mở, mỗi 6 giờ hoặc khi bấm **Kiểm tra cập nhật**. Stable từ 6.2.0 chỉ cài khi người dùng bấm **Cập nhật**. Các bản cũ và Beta vẫn mở trang tải. Giữ quy trình tạo nháp bằng GitHub Actions trên main, không thay bộ cài hoặc SHA256SUMS.txt bằng tệp tải tay. Trình cập nhật kiểm tra người tạo bản phát hành và người tải tệp là github-actions[bot], kiểm tra SHA-256 của cả hai qua API GitHub, đối chiếu tệp tổng, rồi kiểm tra lại Latest trước khi sao lưu. Hệ thống tin cậy tài khoản GitHub và quy trình Actions của kho. SHA-256 không thay thế chứng thư nhà phát hành.

Trên Windows, bộ cài chạy theo tài khoản hiện tại qua Windows Shell với tham số /S và cài vào thư mục riêng theo phiên bản. Trên macOS, ứng dụng gắn DMG chỉ đọc, chép sang cùng ổ đĩa, kiểm tra chữ ký ad hoc và hoán đổi nguyên tử hai thư mục. Bản cũ nằm trong thư mục ẩn .planora-* cạnh ứng dụng. Dữ liệu cá nhân ở riêng. Hệ điều hành có thể chặn hoặc yêu cầu xác nhận. Chạy thử với tài khoản kiểm thử trước khi phân phối rộng. Việc push, tải artifact hoặc tạo nháp không kích hoạt cập nhật Stable.

## Nếu cần quay lại

Trước khi nâng cấp, sao lưu kèm tệp thành .ntvault và giữ bản HTML cùng mật khẩu tương ứng. Khi có lỗi, dừng phát hành tiếp, giữ bản sao mới nhất và ưu tiên bản sửa có số phiên bản cao hơn. Để kiểm tra lại bộ cài cũ, chạy [Rollback kit](https://github.com/ntan07-cmd/planora-releases/actions/workflows/rollback.yml) trên main với số phiên bản đã công bố, ví dụ **6.1.0**. Chỉ chủ kho được chạy. Quy trình xác minh mã SHA-256 do GitHub cung cấp, quét lại và lưu gói 7 ngày. Không đổi Latest, không tự hạ phiên bản, không chạm dữ liệu trên máy. Thử khôi phục bản sao tương thích trong tài khoản khác trước. Tránh mở cơ sở dữ liệu đã nâng cấp bằng ứng dụng cũ.

## Dựng cục bộ

Cần Node.js 24, npm, Python 3.12, curl, unzip và Zig 0.13.0. Với macOS cần Xcode Command Line Tools. Với bản Windows dùng Linux và NSIS 3 có hỗ trợ IsNativeARM64. Ví dụ dựng thử Beta trên Mac Apple Silicon trong thư mục mã nguồn

```sh
export PLANORA_CHANNEL=beta PLANORA_BUILD=1
npm ci --ignore-scripts
npm test
python3 tools/pack.py darwin-arm64
```

Trên Linux, thay dòng cuối bằng `python3 tools/pack.py win32-x64 win32-arm64`. Bản Mac cũng dựng được trên Linux, không cần máy Mac và không tốn phút GitHub Actions. Cài công cụ ký một lần bằng `cargo install apple-codesign --locked --version 0.29.0`, rồi chạy

```sh
python3 tools/pack.py darwin-arm64
unzip -q dist/Planora-Dev-Mac-arm64.zip -d /tmp/planora-mac
python3 -I tools/verify-mac.py "/tmp/planora-mac/Planora Dev.app"
```

Kết quả là tệp ZIP thay cho DMG, dùng để thử. Trình cập nhật chỉ nhận DMG, nên bản phát hành chính thức vẫn cần dựng trên macOS.

Mỗi lần đổi kênh hoặc số build cần chạy lại npm test trước khi đóng gói. Kiểm tra tệp đầu ra trong dist. Mặc định khi không đặt biến là Dev. Lệnh npm start chỉ phục vụ bản web phát triển.

## Cấu trúc

- frontend và assets chứa giao diện, hình vẽ bằng mã, phông chữ và thư viện. tools/build.mjs dựng nội dung web, tools/stage.mjs ghép các thành phần desktop.
- desktop/profile.mjs đọc chuỗi thông tin từ mẫu đảo. desktop/main.mjs điều phối khay ứng dụng, phiên, dữ liệu, cập nhật và khu vực HTML cách ly.
- server xử lý SQLite, tệp đính kèm, khôi phục mật khẩu và các yêu cầu AI tùy chọn. native chứa bước xác thực cục bộ.
- Chỉnh đường dẫn kho ở desktop/releases.mjs nếu phân phối qua tài khoản khác. Cập nhật phiên bản Electron và mã SHA-256 của ba runtime cùng lúc trong tools/pack.py.
