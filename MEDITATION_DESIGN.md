# Design Doc: Khóa Tĩnh Tâm Chú Lăng Nghiêm & Kinh Địa Tạng (Edge Adult Blocker)

## 1. Mục tiêu (Objective)
Tạo cơ chế răn đe tâm lý và chuyển hóa dục vọng bằng kỷ luật thiền tập Phật giáo: Khi người dùng có ý định gỡ cài đặt tiện ích, truy cập trang quản lý extension, hoặc đổi mật khẩu để vượt rào, họ bắt buộc phải hoàn thành một khóa tĩnh tâm nghiêm ngặt gồm 2 chặng:
- **Chặng 1 (60 phút)**: Trì tụng Chú Lăng Nghiêm (Toàn văn 5 Đệ) với bộ đếm ngược chống rời màn hình.
- **Chặng 2 (Chép Kinh/Quán chiếu)**: Chép lại (gõ từng chữ) đoạn kinh tụng Kinh Địa Tạng Bổn Nguyện trước khi được cấp quyền mở khóa hệ thống trong 5 phút.

---

## 2. Luồng trải nghiệm người dùng (UX Flow)

```
[Người dùng cố vào edge://extensions hoặc bấm "Mở khóa / Đổi mật khẩu"]
                         │
                         ▼
        [Chuyển hướng đến meditation.html]
                         │
                         ▼
     ┌───────────────────────────────────────┐
     │ GIAI ĐOẠN 1: TRÌ CHÚ LĂNG NGHIÊM      │
     │ - Đồng hồ đếm ngược 60:00 (1 tiếng)   │
     │ - Toàn văn Chú Lăng Nghiêm 5 Đệ       │
     │ - Cảm biến rời màn hình / đổi tab:    │
     │   Đồng hồ TẠM DỪNG nếu tab bị ẩn      │
     └───────────────────┬───────────────────┘
                         │ (Hoàn tất 60 phút)
                         ▼
     ┌───────────────────────────────────────┐
     │ GIAI ĐOẠN 2: CHÉP KINH ĐỊA TẠNG       │
     │ - Trích đoạn Kinh Địa Tạng Bổn Nguyện │
     │ - Người dùng phải gõ lại chính xác    │
     │   từng đoạn nguyện văn thiêng liêng   │
     │ - Hiển thị tiến độ hoàn thành %       │
     └───────────────────┬───────────────────┘
                         │ (Hoàn thành 100%)
                         ▼
        [CẤP QUYỀN MỞ KHÓA ADMIN TẠM THỜI (5 PHÚT)]
       (Cho phép vào edge://extensions hoặc đổi mật khẩu)
```

---

## 3. Chi tiết kỹ thuật (Technical Architecture)

### 3.1. Giao diện Phòng Tĩnh Tâm (`meditation.html`, `meditation.css`, `meditation.js`)
- **Thiết kế**: Phong cách Thiền thanh tịnh (Zen Dark Mode), nền tối trang nhã, phông chữ thư pháp/serif trang nghiêm, hiển thị tốt trên cả máy tính và điện thoại.
- **Âm thanh tĩnh tâm**: Hiệu ứng tiếng chuông ngân nhẹ nhàng (sử dụng Web Audio API tổng hợp sóng âm chuông bát chuông xoay Tây Tạng mà không cần file âm thanh ngoài nặng nề).

### 3.2. Cơ chế Chặng 1: 60 phút Chú Lăng Nghiêm
- Toàn văn bản Chú Lăng Nghiêm (5 Đệ) định dạng chuẩn, chia đoạn rõ ràng.
- Sử dụng `document.addEventListener('visibilitychange', ...)` và `window.addEventListener('blur', ...)`:
  - Khi tab đang active và người dùng ở trên trang: timer đếm ngược đều đặn mỗi giây.
  - Khi người dùng chuyển sang tab khác hoặc thu nhỏ trình duyệt: timer lập tức tạm dừng và hiển thị thông báo "Tâm chưa định - Vui lòng quay lại phòng tĩnh tâm để tiếp tục trì chú".
- Lưu trữ `meditationElapsed` vào `chrome.storage.local` để chống trường hợp người dùng F5 tải lại trang nhằm reset timer.

### 3.3. Cơ chế Chặng 2: Gõ chép Kinh Địa Tạng
- Trích dẫn đoạn Nguyện văn trọng tâm trong *Kinh Địa Tạng Bổn Nguyện* (Nguyện lực cứu độ chúng sinh thoát khỏi tam đồ ác đạo, diệt trừ tham sân si).
- Khung gõ tương tác (Interactive Typing):
  - Hiển thị văn bản kinh gốc mẫu.
  - Ô nhập liệu cho người dùng gõ theo. Ký tự gõ đúng sẽ đổi màu xanh, gõ sai đổi màu đỏ.
  - Thanh tiến trình hiển thị % hoàn thành.
  - Phải gõ đạt 100% câu từ chuẩn xác thì nút "Hoàn tất Tĩnh Tâm & Mở khóa Admin" mới sáng lên.

### 3.4. Tích hợp với `background.js` & `popup.js`
- `background.js`:
  - Thêm message handler `completeMeditationChallenge`: Sau khi xác minh hoàn tất cả 2 chặng, thiết lập `adminUnlockUntil = Date.now() + 5 * 60 * 1000` (5 phút mở khóa).
  - Điều hướng các nỗ lực truy cập `edge://extensions`, `kiwi://extensions`, v.v. sang `meditation.html` nếu chưa mở khóa.
- `popup.html`:
  - Trong Popup bổ sung nút: "🌸 Bắt đầu Khóa Tĩnh Tâm để Mở Khóa" cho trường hợp người dùng muốn mở khóa tiện ích mà không cần hoặc quên mật khẩu.
- `manifest.json`:
  - Khai báo `meditation.html`, `meditation.css`, `meditation.js` vào `web_accessible_resources`.

---

## 4. Các file tạo mới và chỉnh sửa
1. `D:\Antigravitypj\edge-adult-blocker\meditation.html` (Tạo mới)
2. `D:\Antigravitypj\edge-adult-blocker\meditation.css` (Tạo mới)
3. `D:\Antigravitypj\edge-adult-blocker\meditation.js` (Tạo mới)
4. `D:\Antigravitypj\edge-adult-blocker\manifest.json` (Cập nhật)
5. `D:\Antigravitypj\edge-adult-blocker\background.js` (Cập nhật)
6. `D:\Antigravitypj\edge-adult-blocker\popup.html` & `popup.js` (Cập nhật)
7. Cập nhật `edge-adult-blocker-mobile.zip` và `README.md`.
