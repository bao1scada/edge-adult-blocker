# Kế Hoạch Triển Khai: Khóa Tĩnh Tâm Chú Lăng Nghiêm (60 phút) & Chép Kinh Địa Tạng

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng tính năng Phòng Tĩnh Tâm 2 chặng: Trì tụng Chú Lăng Nghiêm trong 60 phút (chống chuyển tab) và Gõ chép Kinh Địa Tạng để mở khóa quản trị tiện ích.

**Architecture:**
- Frontend: `meditation.html`, `meditation.css`, `meditation.js` phong cách Zen Dark Mode thanh tịnh, tích hợp Web Audio API (chuông xoay thiền), Document Visibility API (chống chuyển tab), và typing engine thời gian thực so khớp ký tự.
- Backend / Extension: `background.js` lắng nghe `completeMeditationChallenge`, cấp quyền Admin 5 phút; `manifest.json` đăng ký tài nguyên web; `popup.html` và `blocked.html` tích hợp lối vào Phòng Tĩnh Tâm.

---

### Task 1: Xây dựng giao diện và logic Phòng Tĩnh Tâm (`meditation.html`, `meditation.css`, `meditation.js`)
- [ ] **Step 1:** Tạo `meditation.html` gồm 2 giai đoạn:
  - Giai đoạn 1: Header đếm ngược 60:00, huy hiệu trạng thái tĩnh tâm, toàn văn 5 Đệ Chú Lăng Nghiêm, nút chuông thiền.
  - Giai đoạn 2: Khung chép Kinh Địa Tạng, đoạn văn bản mẫu, ô gõ tương tác thời gian thực, thanh tiến độ %, nút hoàn tất.
- [ ] **Step 2:** Tạo `meditation.css` phong cách Zen Dark Mode sang trọng, trang nghiêm, thanh cuộn mượt mà, responsive hoàn hảo cho cả PC và điện thoại.
- [ ] **Step 3:** Tạo `meditation.js`:
  - Web Audio API tạo tiếng chuông thiền đồng ngân vang thanh thoát.
  - Timer 60 phút với cơ chế tạm dừng tức thì khi chuyển tab (`visibilitychange` / `blur`). Lưu tiến trình vào `chrome.storage.local`.
  - Bộ gõ chép Kinh Địa Tạng so khớp ký tự chính xác, tính toán tỷ lệ % hoàn thành.
  - Gửi message `completeMeditationChallenge` tới `background.js` khi xong cả 2 chặng.

### Task 2: Cập nhật `manifest.json`
- [ ] **Step 1:** Thêm `meditation.html`, `meditation.css`, `meditation.js` vào `web_accessible_resources`.

### Task 3: Cập nhật `background.js`
- [ ] **Step 1:** Thêm message listener cho action `completeMeditationChallenge` để thiết lập `adminUnlockUntil = Date.now() + 5 * 60 * 1000`.
- [ ] **Step 2:** Cập nhật hàm `guardTab` để có thể mở trang `meditation.html` hoặc `blocked.html`.

### Task 4: Cập nhật `popup.html`, `popup.js`, `blocked.html`, `blocked.js`
- [ ] **Step 1:** Thêm nút "🌸 Khóa Tĩnh Tâm: Trì Chú & Tụng Kinh Mở Khóa" trong popup khi bị khóa.
- [ ] **Step 2:** Thêm nút "🌸 Phòng Tĩnh Tâm Mở Khóa" trong `blocked.html` để người dùng có đường vào tu tập nếu muốn mở khóa tiện ích.

### Task 5: Kiểm tra và Đóng gói
- [ ] **Step 1:** Chạy cú pháp JS và JSON check.
- [ ] **Step 2:** Cập nhật lại `edge-adult-blocker-mobile.zip` và `README.md`.
