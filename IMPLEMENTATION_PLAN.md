# Edge Adult Blocker (Desktop & Mobile) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng và nâng cấp hệ thống chặn nội dung người lớn (NSFW) đa tầng cho Microsoft Edge trên cả PC và Mobile (Kiwi, Lemur, Edge Canary), kết hợp script Python khóa chính sách Windows (DoH Cloudflare Family 1.1.1.3 + Chặn InPrivate) và tự động đóng gói `edge-adult-blocker-mobile.zip`.

**Architecture:** 
- Tầng mạng (Network layer): Manifest V3 `declarativeNetRequest` với 3 bộ rules tĩnh (domain NSFW từ OISD & StevenBlack, từ khóa URL nhạy cảm Anh/Việt, ép SafeSearch tối đa) và dynamic rules cho domain tùy chỉnh.
- Tầng trình duyệt (Browser Service Worker & Content Script): Service worker chống truy cập trang quản lý extension trái phép (`edge://`, `chrome://`, `kiwi://`); Content script chạy ngầm tại `document_start` quét meta tags, title, mật độ từ khóa và ẩn giao diện tắt SafeSearch.
- Tầng hệ điều hành (Windows Registry Policies): Python script khóa InPrivate, cấu hình DNS-over-HTTPS Cloudflare Family chống vượt rào, và khóa cứng extension.
- Tầng tự động hóa (Automation & Packaging): Python script tải, gộp dữ liệu từ 2 kho quốc tế lớn, biên dịch `rules.json` và đóng gói sẵn file zip cho mobile.

**Tech Stack:** JavaScript (Chromium Extension MV3, Web Crypto API, declarativeNetRequest), HTML5/CSS3 (Responsive Glassmorphism Dark Theme), Python 3 (winreg, ctypes, urllib, zipfile).

## Global Constraints
- Manifest V3 tuân thủ nghiêm ngặt chuẩn Chromium / Microsoft Edge.
- Chạy trơn tru trên cả màn hình Desktop lẫn Mobile (Kiwi Browser, Lemur Browser).
- Giới hạn rules tĩnh trong phạm vi tối đa 30,000 rules để đảm bảo hiệu năng cao nhất trên thiết bị di động.
- Không dùng thư viện ngoài cho Python (chỉ dùng standard library: `urllib.request`, `json`, `os`, `zipfile`, `winreg`, `ctypes`, `argparse`).
- Tuyệt đối không để lại mã giả lập, placeholder hay comment `// TODO`.

## Review Focus
1. Tương thích giao diện Mobile dọc (viewport 360-480px) trên Popup và Blocked page.
2. Kiểm tra bộ từ khóa nhạy cảm tiếng Việt không dấu không chặn nhầm nội dung lành mạnh thông thường.
3. Chặn đầy đủ các URL quản lý tiện ích trên mobile (kiwi://extensions, chrome://extensions).
4. DoH Cloudflare Family template đúng cú pháp Registry Edge.
5. Đóng gói zip tự động chứa toàn bộ file cần thiết, loại trừ file rác.

---

### Task 1: Nâng cấp `keyword_rules.json` (Hỗ trợ từ khóa tiếng Anh & tiếng Việt nhạy cảm)
**Files:**
- Modify: `d:\Antigravity pj\edge-adult-blocker\keyword_rules.json`

**Interfaces:**
- declarativeNetRequest rules: ID 100001+, priority: 2, action: redirect `/blocked.html`, resourceTypes: `["main_frame", "sub_frame"]`.
- Từ khóa bổ sung: Tiếng Anh phổ biến + tiếng Việt không dấu (phimsex, vlxx, sexviet, loanthuan, thudam, ditnhau, phimnguoilon, clipnong, jav, gaixinh18, xemsex, truyensex, sextour, hentaivn).

- [ ] **Step 1:** Cập nhật `keyword_rules.json` gồm ít nhất 35 quy tắc chặn từ khóa URL chính xác.
- [ ] **Step 2:** Kiểm tra cú pháp JSON hợp lệ bằng Node/Python test script.

---

### Task 2: Nâng cấp `background.js` (Chống gỡ cài đặt Desktop & Mobile)
**Files:**
- Modify: `d:\Antigravity pj\edge-adult-blocker\background.js`

**Interfaces:**
- Lắng nghe `chrome.tabs.onUpdated` và `chrome.tabs.onCreated`.
- Mở rộng danh sách `PROTECTED_PREFIXES` bao gồm:
  `edge://extensions`, `chrome://extensions`, `kiwi://extensions`, `edge://settings/reset`, `edge://settings/dns`, `edge://settings/profiles`, `edge://settings`.
- Giữ nguyên cơ chế mở khóa tạm thời 5 phút với Web Crypto SHA-256.

- [ ] **Step 1:** Thêm tiền tố `kiwi://extensions`, `edge://settings/dns`, v.v. vào bộ lọc `guardTab`.
- [ ] **Step 2:** Kiểm tra cú pháp JavaScript không có lỗi syntax.

---

### Task 3: Nâng cấp `content.js` (Quét mật độ từ khóa & ẩn nút tắt SafeSearch Mobile/Desktop)
**Files:**
- Modify: `d:\Antigravity pj\edge-adult-blocker\content.js`

**Interfaces:**
- Quét `<meta name="rating">`, RTA tag, và tiêu đề trang/body text với mật độ từ khóa nhạy cảm.
- Ẩn nút SafeSearch trên cả Desktop selector lẫn Mobile selector (Google Mobile drawer/modal, Bing mobile header).

- [ ] **Step 1:** Cập nhật hàm `checkForAdultContent` và `hideUnsafeSearchToggles`.
- [ ] **Step 2:** Kiểm tra cú pháp script chạy mượt mà tại `document_start`.

---

### Task 4: Nâng cấp Responsive cho `blocked.html`, `blocked.css`, `popup.html`, `popup.js`
**Files:**
- Modify: `d:\Antigravity pj\edge-adult-blocker\blocked.html`
- Modify: `d:\Antigravity pj\edge-adult-blocker\blocked.css`
- Modify: `d:\Antigravity pj\edge-adult-blocker\popup.html`
- Modify: `d:\Antigravity pj\edge-adult-blocker\popup.js`

**Interfaces:**
- Đảm bảo hiển thị hoàn hảo ở các kích thước màn hình nhỏ (Mobile 360px) và Desktop popup (380px).
- Nút bấm to, dễ chạm trên cảm ứng điện thoại, font chữ rõ ràng, hiệu ứng glassmorphism mượt mà.

- [ ] **Step 1:** Thêm responsive CSS media queries cho mobile view.
- [ ] **Step 2:** Cập nhật trạng thái bảo vệ: "Đang bảo vệ đa tầng & Khóa SafeSearch".

---

### Task 5: Nâng cấp `build_rules.py` (OISD + StevenBlack, Fallback 80+ domains, Đóng gói Mobile ZIP)
**Files:**
- Modify: `d:\Antigravity pj\edge-adult-blocker\build_rules.py`

**Interfaces:**
- Nguồn tải:
  1. `https://nsfw.oisd.nl/domainswild`
  2. `https://raw.githubusercontent.com/StevenBlack/hosts/master/alternates/porn-only/hosts`
- Fallback list: >= 80 domain phổ biến (quốc tế & Việt Nam).
- Giới hạn tối đa 30,000 rules.
- Tự động dùng `zipfile` đóng gói các file thành `edge-adult-blocker-mobile.zip`.

- [ ] **Step 1:** Cập nhật logic tải đa nguồn, phân tích cú pháp OISD và StevenBlack hosts.
- [ ] **Step 2:** Thêm module tự động đóng gói `edge-adult-blocker-mobile.zip`.
- [ ] **Step 3:** Chạy sinh `rules.json` và tạo gói `.zip`.

---

### Task 6: Nâng cấp `manage_edge_policy.py` (Khóa Registry DoH Cloudflare Family & InPrivate)
**Files:**
- Modify: `d:\Antigravity pj\edge-adult-blocker\manage_edge_policy.py`

**Interfaces:**
- `--enable-protection`:
  - `InPrivateModeAvailability` = 1 (REG_DWORD)
  - `DnsOverHttpsMode` = `"secure"` (REG_SZ)
  - `DnsOverHttpsTemplates` = `"https://family.cloudflare-dns.com/dns-query"` (REG_SZ)
- `--lock-ext <EXTENSION_ID>`: ghi vào `ExtensionInstallForcelist`.
- `--unlock-all`: xóa toàn bộ các khóa trên.

- [ ] **Step 1:** Viết hoàn chỉnh các hàm quản lý Registry.
- [ ] **Step 2:** Kiểm tra cú pháp script và luồng xin quyền Administrator.

---

### Task 7: Cập nhật tài liệu `README.md` & Kiểm tra toàn diện
**Files:**
- Modify: `d:\Antigravity pj\edge-adult-blocker\README.md`

- [ ] **Step 1:** Viết hướng dẫn chi tiết cài đặt trên Edge Desktop, Kiwi/Lemur Mobile, và lệnh Registry.
- [ ] **Step 2:** Kiểm tra toàn bộ JSON và gói zip sẵn sàng sử dụng.
