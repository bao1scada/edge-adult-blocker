# Hướng Dẫn Toàn Diện: Publish Extension Lên Chrome Web Store & Khắc Phục Vấn Đề Mobile

Tài liệu này cung cấp hướng dẫn từng bước từ chuẩn bị tài khoản, khai báo thông tin, giải trình quyền hạn (Permission Justifications) cho Google Reviewers, cho tới giải pháp bảo vệ extension trên điện thoại Android (Kiwi Browser / Edge Android).

---

## 📦 File Đã Đóng Gói Sẵn Sàng Upload
File zip đã được biên dịch sạch sẽ, chuẩn Manifest V3 theo yêu cầu của Google:
👉 **`D:\Antigravitypj\edge-adult-blocker\chrome-adult-blocker-store-release.zip`** (Dung lượng: ~2.0 MB)

Trong gói đã có sẵn:
- `manifest.json` chuẩn CWS kèm khai báo bộ icon 16, 32, 48, 128px và quyền `alarms` tự động cập nhật bộ lọc.
- Bộ icon sắc nét: `icons/icon16.png`, `icons/icon32.png`, `icons/icon48.png`, `icons/icon128.png`.
- Ảnh banner quảng bá: `icons/promo440x280.png`.
- 5 ảnh chụp màn hình chuẩn Store 1280x800 RGB (trong thư mục `screenshots/`).
- Màn hình khởi tạo mật khẩu ban đầu: `setup.html`, `setup.js`, `setup.css` (tối thiểu 6 ký tự).
- Trang quản trị nhanh: `blocked.html?reason=extension_manager` (nhập mật khẩu vào ngay, giới hạn 3 lần sai / 10 phút).
- Hệ thống cập nhật quy tắc tự động 24h & nút cập nhật tức thì.
- Hai file PDF kinh bản gốc: `chu_lang_nghiem_version_2.pdf` & `kinh_dia_tang.pdf`.
- Trang chính sách quyền riêng tư chuẩn: `privacy_policy.html`.
- Loại bỏ hoàn toàn các file script Python, Markdown và cache hệ thống.

---

## BƯỚC 1: Đăng Ký Tài Khoản Chrome Web Store Developer

1. Mở trình duyệt và truy cập: **[Chrome Web Store Developer Console](https://chrome.google.com/webstore/devconsole)**
2. Đăng nhập bằng tài khoản Google bạn muốn quản lý Extension.
3. Đồng ý với **Thỏa thuận dành cho nhà phát triển (Developer Agreement)**.
4. Thanh toán phí đăng ký tài khoản nhà phát triển:
   - **Phí một lần duy nhất:** **$5 USD** (khoảng ~125.000 VNĐ, không phải phí duy trì hàng tháng).
   - Thanh toán qua thẻ tín dụng/ghi nợ quốc tế (Visa, MasterCard, JCB).
5. Sau khi thanh toán thành công, bạn sẽ vào giao diện quản lý Developer Dashboard.

---

## BƯỚC 2: Tải Gói Extension Lên (Upload Package)

1. Tại Developer Dashboard, nhấp vào nút **"+ Mục mới" (+ New Item)** ở góc trên bên phải.
2. Kéo thả hoặc duyệt chọn file:
   `D:\Antigravitypj\edge-adult-blocker\chrome-adult-blocker-store-release.zip`
3. Hệ thống của Google sẽ tự động giải nén và kiểm tra `manifest.json`.

---

## BƯỚC 3: Điền Thông Tin Cửa Hàng (Store Listing)

Dưới đây là nội dung mẫu đã tối ưu chuẩn ASO (App Store Optimization) cho bạn sao chép và dán trực tiếp:

### 1. Tên tiện ích (Extension Name)
```text
PureWeb - Adult Content Blocker & SafeSearch
```

### 2. Mô tả tóm tắt (Summary - Tối đa 132 ký tự)
```text
Multi-layered adult content filter, strict SafeSearch enforcer, and mindful digital well-being extension.
```

### 3. Mô tả chi tiết (Detailed Description)
```text
🛡️ PureWeb - Giải Pháp Chặn Nội Dung Người Lớn & Tìm Kiếm An Toàn Đa Tầng

PureWeb là tiện ích mở rộng bảo vệ bạn và gia đình khỏi nội dung khiêu dâm, độc hại (NSFW/Adult) và các trang web lậu nguy hiểm trên Internet, đồng thời rèn luyện tính tự kỷ luật và tâm trí thanh tịnh.

🌟 TÍNH NĂNG NỔI BẬT:

1. CHẶN ĐA TẦNG HƠN 30.000+ TÊN MIỀN NGƯỜI LỚN & TỰ ĐỘNG CẬP NHẬT
- Sử dụng công nghệ Declarative Net Request chuẩn Manifest V3 siêu nhẹ, không làm chậm tốc độ duyệt web.
- Bộ dữ liệu tổng hợp từ các kho lọc quốc tế uy tín (OISD, StevenBlack) kết hợp các website nhạy cảm tại Việt Nam.
- Tự động đồng bộ và cập nhật danh sách domain mới 24h một lần hoặc bấm nút cập nhật ngay trên giao diện tiện ích.

2. BẮT BUỘC BẬT TÌM KIẾM AN TOÀN (STRICT SAFESEARCH)
- Tự động can thiệp URL để ép bật SafeSearch ở mức nghiêm ngặt nhất trên Google, Bing và DuckDuckGo.
- Ẩn nút tắt SafeSearch trên giao diện kết quả tìm kiếm, ngăn chặn trẻ em hoặc người dùng tự ý tắt lọc.

3. KHỞI TẠO MẬT KHẨU QUẢN TRỊ & KHU VỰC QUẢN LÝ TIỆN ÍCH AN TOÀN
- Người dùng tự thiết lập mật khẩu quản trị ban đầu (tối thiểu 6 ký tự) khi cài đặt.
- Truy cập Extension Manager nhanh chóng bằng mật khẩu quản trị mà không cần chờ đợi.
- Cơ chế bảo vệ Brute-Force: Nhập sai mật khẩu quá 3 lần liên tiếp trong vòng 10 phút sẽ tự động khóa và bắt buộc đọc kinh tĩnh tâm.

4. PHÒNG TĨNH TÂM & CHUYỂN HÓA DỤC VỌNG (MEDITATION SANCTUARY)
- Khi quên mật khẩu hoặc bị khóa do nhập sai nhiều lần: Hệ thống chuyển hướng người dùng vào giao diện đọc PDF Chú Lăng Nghiêm và Kinh Địa Tạng (2 tiếng mỗi chặng).
- Hỗ trợ cảm biến tạm dừng khi rời tab để giữ sự tập trung, tiếng chuông thiền Solfeggio 528Hz thanh tịnh giúp lắng dịu tâm thức bộc phát.

5. BẢO MẬT & QUYỀN RIÊNG TƯ TUYỆT ĐỐI
- 100% dữ liệu xử lý trực tiếp trên máy của bạn (Local Browser Storage).
- Hoàn toàn KHÔNG thu thập, lưu trữ hay gửi bất kỳ lịch sử duyệt web nào ra máy chủ bên ngoài.
- Mã hóa mật khẩu quản trị bằng chuẩn Web Crypto SHA-256 an toàn.
```

### 4. Danh mục (Category)
- Chọn: **Năng suất (Productivity)** hoặc **Trợ năng (Accessibility)**.

### 5. Ngôn ngữ (Language)
- Ngôn ngữ chính: **Tiếng Việt** (hoặc **Tiếng Anh** nếu muốn phân phối quốc tế).

---

## BƯỚC 4: Tải Lên Hình Ảnh Quảng Bá (Graphic Assets)

1. **Biểu tượng (Icon 128x128):**
   - Đã có sẵn: `D:\Antigravitypj\edge-adult-blocker\icons\icon128.png`
2. **Hình thu nhỏ quảng cáo (Small Promo Tile - 440x280 px):**
   - Đã có sẵn: `D:\Antigravitypj\edge-adult-blocker\icons\promo440x280.png`
3. **Ảnh chụp màn hình (Screenshots - 1280x800 px, 24-bit RGB):**
   - Đã có sẵn 5 ảnh chụp chuẩn kích thước trong thư mục:
     - `D:\Antigravitypj\edge-adult-blocker\screenshots\screenshot_1_blocked.png`
     - `D:\Antigravitypj\edge-adult-blocker\screenshots\screenshot_2_popup.png`
     - `D:\Antigravitypj\edge-adult-blocker\screenshots\screenshot_3_meditation_stage1.png`
     - `D:\Antigravitypj\edge-adult-blocker\screenshots\screenshot_4_meditation_stage2.png`
     - `D:\Antigravitypj\edge-adult-blocker\screenshots\screenshot_5_admin_unlocked.png`
   - Chỉ cần chọn tải lên cả 5 file này.

---

## BƯỚC 5: Khai Báo Quyền Riêng Tư (Privacy Practices Tab)
*(Đây là phần Google kiểm tra nghiêm ngặt nhất — hãy điền chính xác theo hướng dẫn dưới đây)*

### 1. Mục đích duy nhất (Single Purpose Description)
Dán đoạn văn sau:
```text
The single purpose of this extension is to provide comprehensive adult/NSFW content filtering, enforce strict SafeSearch on search engines, and provide mindful reflection reading to foster digital well-being.
```

### 2. Giải trình quyền hạn (Permission Justifications)
Google sẽ hỏi lý do sử dụng từng quyền trong `manifest.json`:

- **declarativeNetRequest & declarativeNetRequestWithHostAccess:**
  ```text
  Used to block known adult domains and automatically append strict SafeSearch parameters (e.g., safe=active, adlt=strict) to search engine requests at the network level without inspecting personal traffic.
  ```
- **storage:**
  ```text
  Used to store the user's custom blocked domain list, SHA-256 hashed admin password, and local reading progress completely offline on the user's device.
  ```
- **tabs:**
  ```text
  Used to redirect navigated tabs from blocked adult websites and restricted settings to the local warning page, password unlock gate, and meditation reading sanctuary.
  ```
- **alarms:**
  ```text
  Used to schedule a once-daily background task to check and synchronize updated adult domain blocklists into dynamic declarativeNetRequest rules without executing remote executable code.
  ```
- **host_permissions (<all_urls>):**
  ```text
  Required to match and block adult domains across the web and inject client-side document_start scripts to inspect adult metadata tags (meta rating=adult) on newly registered adult domains.
  ```

### 3. Sử dụng dữ liệu (Data Usage)
- Câu hỏi: *"Do you collect or use user data?"* (Bạn có thu thập dữ liệu người dùng không?)
  👉 Chọn: **NO (Không)**
- Tích chọn cam kết:
  - ☑️ *I do not sell or transfer user data to third parties.*
  - ☑️ *I do not use or transfer user data for purposes unrelated to the extension's core functionality.*
  - ☑️ *I do not use or transfer user data to determine creditworthiness or for lending purposes.*

### 4. Liên kết chính sách quyền riêng tư (Privacy Policy URL)
Google bắt buộc phải có một đường link URL công khai cho Chính sách quyền riêng tư:
- **Cách làm:**
  1. Dùng file `D:\Antigravitypj\edge-adult-blocker\privacy_policy.html` đưa lên GitHub Pages hoặc Google Sites công khai.
  2. Dán link công khai vào ô **Privacy Policy URL**.

---

## BƯỚC 6: Gửi Xét Duyệt (Submit for Review)

1. Kiểm tra lại tất cả các mục có dấu tích xanh.
2. Nhấp vào nút xanh **"Gửi để xem xét" (Submit for Review)**.
3. Google sẽ duyệt trong vòng **24 đến 72 giờ**.

---

## 📱 GIẢI PHÁP CHO ĐIỆN THOẠI (KIWI BROWSER / EDGE ANDROID)

### Vấn đề 1: Trình duyệt điện thoại bắt bật Developer Mode
- **Nguyên nhân:** Khi cài file thủ công (`.crx` hoặc `.zip`), Chromium Android bắt buộc phải bật Developer Mode để ngăn mã độc.
- **Giải pháp dứt điểm:** Khi tiện ích đã được duyệt trên **Chrome Web Store**, bạn chỉ cần mở Kiwi Browser, truy cập link Chrome Web Store của tiện ích và bấm **"Thêm vào Chrome" (Add to Chrome)**.
  👉 **Cài trực tiếp từ Store thì KHÔNG BAO GIỜ cần bật Developer Mode!**

### Vấn đề 2: Ngăn chặn xóa Extension trên điện thoại
Trên Android, trình duyệt không cho phép JS can thiệp vào trang cài đặt gốc. Để chống xóa extension trong lúc bốc đồng:
1. **Dùng tính năng Ghim màn hình (Screen Pinning / App Pinning) của Android:**
   - Vào *Cài đặt điện thoại > Bảo mật > Ghim ứng dụng (App Pinning)* -> Bật lên.
   - Khi lướt web, ghim Kiwi Browser lại. Người dùng sẽ không thể thoát ra ngoài hoặc mở các app khác nếu không có mật mã điện thoại.
2. **Khóa Ứng Dụng (App Lock / Samsung Secure Folder):**
   - Đặt mật mã bảo vệ mục *Cài đặt (Settings)* của điện thoại và app quản lý ứng dụng.
   - Sử dụng Google Family Link nếu quản lý thiết bị cho con em.