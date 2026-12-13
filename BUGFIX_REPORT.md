# BÁO CÁO LỖI & BÀN GIAO SỬA CHỮA

> **Dự án:** `edge-adult-blocker` — Extension Manifest V3 (Edge/Chromium) "PureWeb – Adult Content Blocker & SafeSearch"
> **Ngày kiểm thử:** 2026-11-09
> **Người kiểm thử:** Lead agent (read-only review — **KHÔNG sửa file nào trong dự án**)
> **Trạng thái:** Đã kiểm thử thật trên Microsoft Edge 157.0.4341.42 (headless + CDP), không chỉ đọc code.

---

## 0. HƯỚNG DẪN NHANH CHO AGENT SỬA CODE

Đọc mục này trước, rồi mới vào danh sách lỗi.

1. **TUYỆT ĐỐI KHÔNG chạy `python build_rules.py` khi không có mạng** — nó sẽ ghi đè `rules.json` từ 30.000 rule xuống 175 rule và **không có backup** (lỗi BUG-02). Trước khi làm bất cứ điều gì, hãy backup:
   ```powershell
   Copy-Item .\rules.json .\rules.json.bak
   ```
2. **`rules.json` là file generated 9,5MB / 30.000 rule.** Không sửa tay. Nếu cần sửa nội dung, sửa `build_rules.py` rồi chạy khi CÓ mạng, hoặc dùng script Python để sửa có kiểm soát.
3. **Thứ tự sửa đề nghị:** BUG-01 → BUG-04 → BUG-02/03 → BUG-06 → BUG-07 → còn lại.
4. Mỗi lỗi có mục **"Nghiệm thu"** — chỉ đánh dấu xong khi tiêu chí đó được chứng minh (chạy được, có log).
5. Đọc mục **"KHÔNG ĐƯỢC LÀM HỎNG"** (mục 5) trước khi refactor. Nhiều thứ đang chạy đúng.
6. Mục 6 có **công thức kiểm thử bằng Edge headless + CDP** để tự verify lại toàn bộ.

**Ký hiệu mức độ:** 🔴 P0 (chặn phát hành / phá mục tiêu sản phẩm) · 🟠 P1 (sai chức năng rõ ràng) · 🟡 P2 (sai tài liệu / rủi ro / vệ sinh) · ⚪ P3 (nhỏ)

**Ký hiệu mức kiểm chứng:** `[ĐÃ CHẠY]` = đã tái hiện trực tiếp trên Edge/CDP · `[CODE+DOC]` = suy ra từ code + tài liệu chính thức, chưa chạy được trong môi trường này.

---

## 1. BẢNG TỔNG HỢP

| ID | Mức | File chính | Mô tả ngắn | Kiểm chứng |
|---|---|---|---|---|
| BUG-01 | 🔴 P0 | `meditation.js:247-266`, `meditation.html:14` | Test-mode tua nhanh 4 tiếng → đổi mật khẩu admin trong ~10s | [ĐÃ CHẠY] |
| BUG-02 | 🔴 P0 | `build_rules.py:355-357, 517-528, 539` | Chạy offline xoá blocklist 30.000→175 rule, vẫn báo "Success", không backup | [CODE+DOC] |
| BUG-03 | 🔴 P0 | `build_rules.py:435-453` | Zip do script tạo thiếu icons + setup.* + privacy → không cài được | [CODE+DOC] |
| BUG-04 | 🔴 P0 | `content.js:8` | URL chứa chuỗi `blocked.html` → tắt toàn bộ bộ lọc nội dung | [ĐÃ CHẠY] |
| BUG-05 | 🟠 P1 | `content.js:104-141` | Chặn nhầm trang lành mạnh (1 từ khoá trong tiêu đề/body) | [ĐÃ CHẠY] |
| BUG-06 | 🟠 P1 | `blocked.js:129-138`, `meditation.js:343-345` | Nút "mở khoá" không điều hướng được tới edge://extensions | [ĐÃ CHẠY] |
| BUG-07 | 🟠 P1 | `background.js:234-245` | Blocklist từ xa chỉ cài domain bắt đầu bằng số; chiếm quota → domain tuỳ chỉnh thứ 501 lỗi | [ĐÃ CHẠY] |
| BUG-08 | 🟠 P1 | `background.js:136-174` | "Hết 5 phút tự khoá lại" không bao giờ xảy ra | [CODE+DOC] |
| BUG-09 | 🟠 P1 | `background.js:407-412` | `unlockAdmin` không xác thực | [ĐÃ CHẠY] |
| BUG-10 | 🟠 P1 | `background.js:422-440` | `changePassword` bỏ qua khoá 3 lần → dò mật khẩu vô hạn | [ĐÃ CHẠY] |
| BUG-11 | 🟠 P1 | `background.js:477-487`, `popup.js:202-206` | Thêm domain lỗi vẫn báo thành công; state lệch storage/rule | [CODE+DOC] |
| BUG-12 | 🟠 P1 | `manage_edge_policy.py:161-223` | `--lock-ext` không có tác dụng với extension load unpacked | [CODE+DOC] |
| BUG-13 | 🟠 P1 | `manage_edge_policy.py:275-307` | `--unlock-all` xoá toàn bộ ExtensionInstallForcelist + policy không do nó tạo | [CODE+DOC] |
| BUG-14 | 🟠 P1 | `manage_edge_policy.py:130` | DoH `"secure"` không fallback → mất toàn bộ DNS khi DoH lỗi | [CODE+DOC] |
| BUG-15 | 🟡 P2 | `README.md:73,77` | Mật khẩu mặc định `123456` không tồn tại | [ĐÃ CHẠY] |
| BUG-16 | 🟡 P2 | `build_rules.py:361-381` | Build không tái lập được (11.310/30.000 rule đổi theo hash seed) | [CODE+DOC] |
| BUG-17 | 🟡 P2 | `build_rules.py:371-381` | OISD đóng góp 0 rule; 94,4% candidate bị bỏ | [CODE+DOC] |
| BUG-18 | 🟡 P2 | `rules.json` (id 29480) | Chặn nhầm `yandex.by` (công cụ tìm kiếm hợp pháp) | [ĐÃ CHẠY] |
| BUG-19 | 🟡 P2 | `_metadata/generated_indexed_rulesets/` | Cache trình duyệt (3,46MB) nằm trong source | [ĐÃ CHẠY] |
| BUG-20 | 🟡 P2 | `*.zip` | 3 file zip giống hệt nhau, 2 file sẽ lỗi thời | [ĐÃ CHẠY] |
| BUG-21 | 🟡 P2 | `manifest.json:61-78` | `setup.html` (trang tạo mật khẩu) mở cho mọi website nhúng iframe | [CODE+DOC] |
| BUG-22 | ⚪ P3 | `meditation.html:98` | Placeholder "4 ký tự" nhưng code yêu cầu 6 | [ĐÃ CHẠY] |
| BUG-23 | ⚪ P3 | `background.js:461` | Hardcode `staticCount: 30000` (thực tế 30.055) | [CODE+DOC] |
| BUG-24 | ⚪ P3 | `blocked.js:45,67` | `handleLockout(res.remainingLockoutMs)` truyền tham số nhưng hàm không nhận | [ĐÃ CHẠY] |
| BUG-25 | ⚪ P3 | `background.js:31` | Đóng tab setup lần đầu → không còn UI nào để tạo mật khẩu | [CODE+DOC] |
| BUG-26 | ⚪ P3 | `content.js:441-448,131` | Quét dừng sau 2s; bỏ qua body text sau 80KB | [CODE+DOC] |
| BUG-27 | ⚪ P3 | `content.js:322-389` | `includes('google.')` khớp cả `notgoogle.com` | [CODE+DOC] |

---

## 2. CHI TIẾT TỪNG LỖI

### 🔴 BUG-01 — [P0] Test-mode phá hoàn toàn cơ chế khoá 4 tiếng

**Hiện trạng:** `meditation.js:247-266` còn hàm `fastForwardTestMode()`: đặt `stage1Elapsed = STAGE_DURATION_SECONDS - 3` và được kích hoạt bởi **double-click icon hoa sen** hoặc **Ctrl+Shift+D**. Nó còn được **quảng cáo trên UI** tại `meditation.html:14`:

```html
<span class="zen-lotus" id="lotusIcon" title="Nhấp đúp hoặc bấm Ctrl+Shift+D để thử nghiệm nhanh trong chế độ kiểm thử">
```

**Bằng chứng [ĐÃ CHẠY]** — chạy trong `meditation.html` thật, chỉ bấm Ctrl+Shift+D 2 lần:

```
stage1 timer after fast-forward = 00:00:03
stage1 transition modal shown   = true
badge                           = Chặng 2/2: Kinh Địa Tạng
stage2 timer after fast-forward = 00:00:03
final completion modal shown    = true
modal message                   = 🎉 Đổi mật khẩu quản trị thành công! Mật khẩu mới đã được lưu.
admin password hash changed     = true
login with new password works   = true
```

→ Cơ chế "đọc kinh 4 tiếng để chống gỡ cài đặt" bị vô hiệu trong ~10 giây.

**Vi phạm:** `IMPLEMENTATION_PLAN.md:25` — *"Tuyệt đối không để lại mã giả lập, placeholder hay comment // TODO."*

**Hướng sửa:**
- Xoá hoàn toàn `fastForwardTestMode()`, listener `dblclick` trên `lotusIcon`, listener `keydown` Ctrl+Shift+D.
- Xoá cụm `title` quảng cáo ở `meditation.html:14`.
- Nếu vẫn muốn giữ công cụ test cho dev: đưa ra sau một cờ build/DEV riêng **không có trong bản phát hành**, hoặc yêu cầu nhập mật khẩu admin hiện tại mới cho tua.

**Nghiệm thu:**
- Không còn chuỗi `fastForward`/`Ctrl+Shift+D`/`KeyD` trong repo (trừ tài liệu dev tách riêng).
- Trong Edge thật: mở `meditation.html`, double-click hoa sen và bấm Ctrl+Shift+D đều **không** làm giảm `countdownTimer` xuống dưới `02:00:00`.
- Không thể đạt `stageTransitionModal` / `finalCompleteModal` khi chưa đủ 7200s mỗi chặng.

---

### 🔴 BUG-02 — [P0] Chạy offline xoá mất 99,4% blocklist mà vẫn báo thành công

**Hiện trạng:** `build_rules.py:355-357`

```python
if total_downloaded < 100:
    print("[!] Downloads yielded insufficient domains. Relying on fallback domain list.")
    return fallback_set          # 175 domain
```

`main()` tại `:517-528` sau đó **ghi đè** `rules.json` vô điều kiện. Validation `:539` chỉ kiểm tra `"condition" in validated[0]` nên 175 rule vẫn "PASSED". Kết thúc bằng `"Build and Packaging Completed Successfully!"`, exit 0.

**Bằng chứng [CODE+DOC]:** Chạy bản copy trong temp với `urllib.request.urlopen` bị monkeypatch để raise lỗi → in `Generated 175 blocking rules` → `rules.json written successfully (0.05 MB)` → `Validation PASSED. Verified 175 rules` → exit 0.

**Tác động:** Người chạy theo `README.md:127-137` khi mất mạng sẽ **mất 29.825 domain** (99,4%), không có backup, không có cảnh báo, và gói zip cũng bị đóng lại quanh dữ liệu hỏng.

**Hướng sửa:** đồng thời
1. Backup `rules.json` trước khi ghi (ví dụ `rules.json.bak`).
2. Ngưỡng sàn: nếu số domain sau khi gộp < một ngưỡng hợp lý (đề xuất ≥ 10.000, hoặc ≥ 50% của file hiện có) thì **abort với exit code ≠ 0** và **không ghi file**.
3. Validation phải kiểm tra schema đầy đủ và số lượng rule, chạy **trước** khi ghi (validate in-memory), không chỉ `validated[0]`.
4. Cập nhật `README.md:135` cho đúng thực tế.

**Nghiệm thu:**
- Chạy với mạng bị chặn: `rules.json` **giữ nguyên** (so hash trước/sau), exit code ≠ 0, in rõ lý do.
- Chạy bình thường: `rules.json` vẫn đúng 30.000 rule và validate đầy đủ.

---

### 🔴 BUG-03 — [P0] Gói zip do `build_rules.py` tạo không cài được

**Hiện trạng:** `build_rules.py:435-453` — `required_files` **thiếu**:
- `icons/icon16.png`, `icons/icon32.png`, `icons/icon48.png`, `icons/icon128.png` (bắt buộc bởi `manifest.json:6-11` và `:28-33`)
- `setup.html`, `setup.css`, `setup.js` (mở khi cài lần đầu tại `background.js:30-31`; khai báo WAR `manifest.json:70-72`)
- `privacy_policy.html`

Gói sinh ra chỉ 17 entry; gói đang có sẵn trong repo là 24 entry.

**Bằng chứng [CODE+DOC]:** Gói do script tạo được nạp thử bằng Edge `--pack-extension`:

```
[ERROR:chrome\app\chrome_main_delegate.cc:706] Couldn't load icon icons/icon16.png specified in action.
```

→ không sinh ra file `.crx`. Đối chứng: gói có sẵn (24 entry, có `icons/`) → `.crx` 2.089.147 byte, không lỗi.

**Hướng sửa:** Bổ sung đủ file vào `required_files`; **hoặc** tốt hơn: đổi sang cách "lấy theo manifest" — đọc `icons`, `background`, `action`, `content_scripts`, `declarative_net_request.rule_resources`, `web_accessible_resources` rồi copy đúng những gì manifest tham chiếu (cộng thêm file HTML/CSS/JS được các file đó dùng). Cách này tự động và không lệch về sau.

**Nghiệm thu:** chạy `build_rules.py`, giải nén zip mới, kiểm tra: (a) đủ 24+ entry; (b) mọi đường dẫn được `manifest.json` tham chiếu đều tồn tại; (c) `--pack-extension` trên thư mục giải nén tạo được `.crx` không có dòng `ERROR` nào về icon.

---

### 🔴 BUG-04 — [P0] Cửa hậu tắt toàn bộ bộ lọc nội dung

**Hiện trạng:** `content.js:8`

```js
if (location.protocol === 'chrome-extension:' || location.href.includes('blocked.html')) {
  return;
}
```

Chỉ cần URL chứa chuỗi `blocked.html` là **return sớm**: không quét meta, không quét title/body, không đăng ký `DOMContentLoaded`, không tạo `MutationObserver`.

**Bằng chứng [ĐÃ CHẠY]:**

```
https://en.wikipedia.org/wiki/Naked_mole_rat                 → "Truy cập bị chặn" (bộ lọc hoạt động)
https://en.wikipedia.org/wiki/Naked_mole_rat?x=blocked.html  → "Naked mole-rat - Wikipedia" (bộ lọc bị tắt)
```

**Hướng sửa:** Chỉ so sánh **path** chính xác của extension, không dùng `includes` trên toàn URL. Thực tế content script **không chạy** trên trang extension của chính nó, nên điều kiện `blocked.html` gần như không cần; nếu cần thì so khớp theo `pathname.endsWith('/blocked.html')` và **không** được để `search`/`hash` tắt được bộ lọc.

**Nghiệm thu:** Trong Edge thật, trang có nội dung adult **kèm** `?x=blocked.html` hoặc `#blocked.html` vẫn bị chặn. Trang extension vẫn không bị content script can thiệp.

---

### 🟠 BUG-05 — [P1] Chặn nhầm trang lành mạnh

**Hiện trạng:** `content.js:104-141`. Cơ chế gọi là "mật độ từ khoá" nhưng thực chất là **so khớp substring, chỉ cần 1 lần xuất hiện** trên `document.title`, mọi `h1..h6`, và 80KB đầu của `body.innerText`. Không có ngưỡng mật độ, không allowlist.
- `content.js:63` chỉ áp boundary cho `xxx/nsfw/nude/naked`; các từ `porn/hentai/erotic` dùng substring trần.
- `naked` có boundary nhưng vẫn khớp **"Naked mole rat"**.

**Bằng chứng [ĐÃ CHẠY]:**

```
https://en.wikipedia.org/wiki/Naked_mole_rat → bị chặn (bài bách khoa về động vật)
https://en.wikipedia.org/wiki/Cat             → bình thường
```

**Hướng sửa (chọn 1 hướng, không làm nửa vời):**
- (a) Bỏ hẳn quét body/title ở content script; chỉ giữ phát hiện tín hiệu chắc chắn (meta `rating`/`RTA`), để DNR lo phần URL/domain.
- (b) Nếu muốn giữ quét nội dung: thêm **ngưỡng mật độ** (ví dụ ≥ N lần xuất hiện hoặc tỉ lệ trên tổng số từ), chỉ quét `<body>` sau `DOMContentLoaded`, và chỉ dùng cho **cảnh báo/redirect** chứ không phá DOM.
- Dù chọn hướng nào: **bỏ** `document.documentElement.innerHTML = ...` (phá trang, không có nút quay lại) → dùng `window.location.replace(chrome.runtime.getURL('blocked.html'))`.

**Nghiệm thu:** `Naked_mole_rat` và một trang bách khoa về chủ đề nhạy cảm — chọn hành vi mong muốn, ghi rõ trong test; không còn trường hợp trang không liên quan bị thay bằng màn hình chặn.

---

### 🟠 BUG-06 — [P1] Nút "Mở khoá" không điều hướng được

**Hiện trạng:**
- `blocked.js:138`: `window.location.href = targetUrl;` với `targetUrl = 'edge://extensions'` / `'chrome://extensions'`
- `meditation.js:344`: `window.location.href = 'edge://extensions';`

Trình duyệt **chặn điều hướng do renderer khởi tạo** tới scheme đặc quyền (`edge://`, `chrome://`) kể cả khi trang nguồn là trang extension.

**Bằng chứng [ĐÃ CHẠY]** (có đối chứng):

```
control: location.href = 'https://example.com'  → https://example.com/       (thành công)
target:  location.href = 'edge://extensions'    → vẫn ở blocked.html          (thất bại)
target:  location.href = 'chrome://extensions'  → vẫn ở blocked.html          (thất bại)
```

Ghi chú: cơ chế chặn của extension (`guardTab`, dùng `chrome.tabs.update`) **hoạt động tốt** — chứng tỏ chỉ sai ở phía trang.

**Hướng sửa:** Thêm message mới cho background, ví dụ `{action:'openExtensionManager'}`, và trong background dùng:

```js
await chrome.tabs.create({ url: 'edge://extensions' });   // hoặc chrome.tabs.update(tabId, {...})
```

(API `tabs` được phép mở URL đặc quyền; nhớ chọn đúng scheme: `edge://` cho Edge, `chrome://` cho Kiwi/Chrome.) Sửa cả `blocked.js` và `meditation.js`.

**Nghiệm thu:** Trong Edge thật, nhập đúng mật khẩu ở `blocked.html?reason=extension_manager` → tab hiện tại (hoặc tab mới) mở đúng `edge://extensions` và **không bị guard đá ngược lại** (vì `adminUnlockUntil` đã set).

---

### 🟠 BUG-07 — [P1] Blocklist từ xa gần như vô dụng + chiếm quota

**Hiện trạng:** `background.js:234-245`. File nguồn `blocklistproject/Lists/master/porn.txt` **sắp xếp alphabet**, code duyệt tuần tự và `break` khi đủ 4.500.

**Bằng chứng [ĐÃ CHẠY]** — tải thật file và chạy đúng logic parser:

```
downloaded: 24.9 MB, 953407 lines
first 4500 installed: digit-prefixed=4500, letter-prefixed=0
slice ends at: 162rx.com
total eligible domains: 953393
```

→ Bỏ sót 924.708 domain (0,000% domain bắt đầu bằng chữ cái); lại còn tải 24,9MB rồi bỏ 99,5%.

**Hệ quả kèm theo (cũng [ĐÃ CHẠY]):** redirect rules là *unsafe dynamic rules*, giới hạn 5.000. Remote chiếm 4.500 → domain tuỳ chỉnh thứ **501** bị lỗi:

```
{"400":"installed","500":"installed","501":"FAILED: Dynamic unsafe rule count exceeded."}
```

**Hướng sửa:**
- Sắp xếp/sample danh sách trước khi cắt (hoặc cắt theo phân bố đều), **hoặc** dùng DNR `requestDomains` gộp nhiều domain/rule để giảm số rule, **hoặc** chuyển danh sách lớn sang static ruleset thay vì dynamic.
- Giảm mạnh số remote rule để chừa chỗ cho domain tuỳ chỉnh (hoặc tách quota rõ ràng).
- Bỏ `response.text()` cho file 25MB (stream/parse dòng) hoặc đổi nguồn nhỏ hơn.

**Nghiệm thu:** Sau khi sync, kiểm tra phân bố domain trong `getDynamicRules()`: phải có domain bắt đầu bằng chữ cái. Thêm 500 domain tuỳ chỉnh vẫn thành công.

---

### 🟠 BUG-08 — [P1] "Hết 5 phút tự khoá lại" không xảy ra

**Hiện trạng:** `README.md:80` hứa tự khoá sau 5 phút. Nhưng `adminUnlockUntil` chỉ được đọc trong `guardTab()` (`background.js:136-174`), mà `guardTab` chỉ chạy từ `tabs.onUpdated` / `tabs.onCreated`. **Không có** `setTimeout`, `chrome.alarms` hay `tabs.onActivated` nào cho việc này. Listener đang đăng ký: `onAlarm, onCreated, onInstalled, onMessage, onUpdated`.

**Tác động:** Tab `edge://extensions` đã mở trước khi hết hạn **vẫn dùng được vô thời hạn** → gỡ extension dễ dàng.

**Hướng sửa:** khi unlock, tạo `chrome.alarms.create('relockAdmin', { when: until })` và trong `onAlarm` xử lý: set `adminUnlockUntil = 0` + đóng/redirect mọi tab đang ở URL được bảo vệ. Đồng thời kiểm tra lại hạn trong `tabs.onActivated`.

**Nghiệm thu:** Mở `edge://extensions` khi đang unlock, chờ quá hạn (test bằng cách set `until` ngắn) → tab bị đá về `blocked.html` mà **không cần** người dùng điều hướng.

---

### 🟠 BUG-09 — [P1] `unlockAdmin` không xác thực

**Hiện trạng:** `background.js:407-412` — nhận bất kỳ message `unlockAdmin` nào là set `adminUnlockUntil = now + 5 phút`, không kiểm tra mật khẩu, không kiểm tra đã hoàn thành meditation.

**Bằng chứng [ĐÃ CHẠY]:** gửi message từ trang extension → `{"success":true,"until":…}`; sau đó `edge://extensions` mở bình thường.

**Hướng sửa:** yêu cầu bằng chứng hợp lệ, ví dụ: chỉ chấp nhận khi `meditationPassedAt` còn hiệu lực (giống `resetPasswordFromMeditation`) **và** message đến từ trang `meditation.html` (kiểm tra `sender.url`/`sender.tab`), hoặc gộp vào luồng `verifyAndUnlockAdmin`.

**Nghiệm thu:** Gửi `unlockAdmin` từ `blocked.html`/devtools khi chưa hoàn thành meditation → `success:false`; `edge://extensions` vẫn bị chặn.

---

### 🟠 BUG-10 — [P1] `changePassword` bỏ qua khoá 3 lần

**Hiện trạng:** `background.js:422-440` — so sánh `oldPassword` nhưng **không** gọi `getLockoutState()` và **không** gọi `recordFailedAttempt()`.

**Bằng chứng [ĐÃ CHẠY]:** gửi 6 lần sai `oldPassword`:

```
attempts: ["Mật khẩu cũ không đúng." x6]
storage: {"failedAttempts":0,"lastFailedTimestamp":0}
```

→ dò mật khẩu admin không giới hạn, không bị khoá.

**Hướng sửa:** dùng chung logic với `verifyPassword` (kiểm tra lockout trước, ghi nhận thất bại khi sai, reset khi đúng).

**Nghiệm thu:** 3 lần sai qua `changePassword` → `lockedOut:true`; lần thứ 3 phải bị từ chối như `verifyPassword`.

---

### 🟠 BUG-11 — [P1] Lỗi thêm domain tuỳ chỉnh bị che + state lệch

**Hiện trạng:** `background.js:477-487` ghi `customDomains` vào storage **trước** khi gọi `updateCustomBlockList`; nếu DNR lỗi thì vẫn `sendResponse({success:true})` (lỗi bị catch ở chỗ khác). `popup.js:202-206` bỏ qua response và luôn báo thành công. Thêm nữa, một domain không hợp lệ (ví dụ có dấu tiếng Việt) làm **mọi lần rebuild sau đều fail** vì cả danh sách bị remove+add lại.

**Hướng sửa:** validate domain trước (chỉ `[a-z0-9.-]`, độ dài hợp lệ, không dấu); cập nhật DNR **trước**, chỉ ghi storage khi DNR thành công; trả `{success:false,error}` và cho popup hiển thị lỗi.

**Nghiệm thu:** nhập domain có dấu → popup báo lỗi, storage không đổi, rule cũ vẫn còn hiệu lực. Domain hợp lệ vẫn thêm được.

---

### 🟠 BUG-12 — [P1] `--lock-ext` không có tác dụng với extension này

**Hiện trạng:** `manage_edge_policy.py:161-223` ghi `ExtensionInstallForcelist`. Theo tài liệu Microsoft: trên Windows **không join AD domain**, forced install **chỉ áp dụng cho extension có trên Microsoft Edge Add-ons**. Extension này là *load unpacked* (`README.md:37-40`) và `manifest.json` không có `key`/update URL → policy không cài được; do đó lời hứa "làm mờ nút Xoá/Tắt" (`README.md:106`) không thành hiện thực.

**Hướng sửa (chọn 1):**
- (a) Bỏ tính năng này và sửa README nói rõ chỉ dùng được khi phát hành qua Edge Add-ons.
- (b) Giữ nhưng kiểm tra & cảnh báo khi extension không phải bản store.
- (c) Nếu mục tiêu thật là "chống gỡ", dựa vào cơ chế khác (`ExtensionSettings` với `installation_mode: force_installed` cũng cần update URL).

**Nghiệm thu:** Tài liệu + output của script nói đúng điều kiện áp dụng; không còn tuyên bố sai trong README.

---

### 🟠 BUG-13 — [P1] `--unlock-all` xoá quá phạm vi

**Hiện trạng:** `manage_edge_policy.py:275-307` — liệt kê **tất cả** value trong `ExtensionInstallForcelist` rồi `DeleteValue` từng cái, sau đó `DeleteKey` cả key. Đồng thời xoá `DnsOverHttpsMode`, `DnsOverHttpsTemplates`, `InPrivateModeAvailability` dù không do script tạo (có thể do quản trị khác đặt).

**Hướng sửa:** chỉ xoá đúng những gì script đã ghi (ghi lại "đã tạo" ở đâu đó, hoặc chỉ xoá entry khớp ID extension của mình, không `DeleteKey`).

**Nghiệm thu:** Trên máy test có sẵn 1 forcelist khác (giả lập key), chạy `--unlock-all` → entry khác **còn nguyên**.

---

### 🟠 BUG-14 — [P1] DoH `secure` không fallback → mất DNS

**Hiện trạng:** `manage_edge_policy.py:130` đặt `DnsOverHttpsMode = "secure"`. Theo tài liệu Microsoft: `"secure"` = **chỉ dùng DoH, fail nếu lỗi**, không fallback DNS thường. Mạng trường học/captive portal chặn DoH → **toàn bộ DNS của Edge chết**, người dùng mất mạng hoàn toàn.

**Hướng sửa:** mặc định dùng `"automatic"`; nếu vẫn muốn `"secure"` thì phải cảnh báo rõ trong README + có cách revert nhanh; có thể kiểm tra reachability tới template trước khi ghi.

**Nghiệm thu:** README mô tả đúng rủi ro; lệnh có tham số cho phép chọn mode.

---

### 🟡 BUG-15 — [P2] Mật khẩu mặc định `123456` không tồn tại

**Hiện trạng:** `README.md:73,77` hướng dẫn nhập `123456`. Thực tế cài mới: `needsPasswordSetup = true`, **không có** `passwordHash`, và không file nào chứa hash của `123456`.

**Bằng chứng [ĐÃ CHẠY]** trên profile mới:

```
storage: {"adminUnlockUntil":0,"failedAttempts":0,"lastFailedTimestamp":0,"needsPasswordSetup":true}
verifyPassword('123456') → {"success":false,"attemptsLeft":2}
```

**Hướng sửa:** sửa README theo luồng thật (cài xong mở `setup.html` để tự đặt mật khẩu ≥6 ký tự). **Không** thêm mật khẩu mặc định `123456` vào code — đó là lỗ hổng.

---

### 🟡 BUG-16 — [P2] Build không tái lập được

**Hiện trạng:** `build_rules.py:361-381` duyệt `set` nên thứ tự phụ thuộc hash seed. Cùng nguồn, khác `PYTHONHASHSEED`: **11.310/30.000** urlFilter khác nhau (37,7%).

**Hướng sửa:** `sorted()` trước khi cắt cap (hoặc sort theo tiêu chí ổn định), ghi kết quả deterministic.

**Nghiệm thu:** chạy 2 lần với `PYTHONHASHSEED=0` và `=1` → `rules.json` giống hệt (cùng sha256).

---

### 🟡 BUG-17 — [P2] OISD đóng góp 0 rule

**Hiện trạng:** `build_rules.py:371-381` — Priority C (StevenBlack, 64.298 domain) lấp đầy cap 30.000 trước, nên Priority D (OISD) **không đóng góp rule nào**. Thực tế: 175 fallback + 23.152 giao nhau + phần còn lại chỉ từ StevenBlack ⇒ ~94,4% candidate bị bỏ.

**Hướng sửa:** chia tỉ lệ (ví dụ 50/50 hoặc theo trọng số tin cậy) hoặc round-robin giữa các nguồn trước khi cắt cap.

**Nghiệm thu:** trong `rules.json` có domain **chỉ** xuất hiện ở OISD → chứng minh OISD tham gia.

---

### 🟡 BUG-18 — [P2] Chặn nhầm `yandex.by`

**Hiện trạng:** `rules.json` rule id **29480**, `urlFilter: "||yandex.by"` → chặn Yandex Belarus (công cụ tìm kiếm hợp pháp). Đối chiếu 105 domain phổ biến: đây là trường hợp chặn nhầm duy nhất (ngoài các blog wordpress/tumblr *adult* vốn đúng).

**Hướng sửa:** thêm cơ chế loại trừ (allowlist) trong `build_rules.py` cho các domain phổ biến, và loại entry này. Nếu do nguồn upstream gây ra, cần lọc ở tầng sau khi tải.

**Nghiệm thu:** `https://yandex.by` không còn khớp rule nào; allowlist có tác dụng với các domain khác.

---

### 🟡 BUG-19 — [P2] Cache trình duyệt trong source

**Hiện trạng:** `_metadata/generated_indexed_rulesets/_ruleset1..3` (3.458.955 + 6.051 + 1.395 byte) là **artifact do trình duyệt sinh ra**, không phải source.
**Hướng sửa:** thêm vào `.gitignore` và xoá khỏi repo. (Không ảnh hưởng zip — đã kiểm tra zip không chứa.)

---

### 🟡 BUG-20 — [P2] 3 file zip trùng nhau

**Hiện trạng [ĐÃ CHẠY]:** cả 3 file `chrome-adult-blocker-store-release.zip`, `pureweb-adult-blocker-mobile.zip`, `edge-adult-blocker-mobile.zip` có **cùng sha256** `9cab7da2b58dad4e19b95422d39aff15dbbdc9d1c296c75b2ee54ec8ea753275`, nhưng `build_rules.py:427` chỉ ghi 1 file.
**Hướng sửa:** chỉ giữ 1 file sinh tự động; hoặc nếu cần 3 tên cho 3 kênh phát hành thì sinh cả 3 trong script + ghi rõ trong README là bản copy.

---

### 🟡 BUG-21 — [P2] `setup.html` mở cho mọi website

**Hiện trạng:** `manifest.json:61-78` khai báo WAR cho `<all_urls>` gồm cả `setup.html/css/js`, `meditation.*`, `blocked.css/js`. Chỉ `blocked.html` (đích redirect của DNR) và 2 file PDF thật sự cần WAR.
**Hướng sửa:** thu gọn WAR còn `blocked.html`, 2 PDF (và bất kỳ tài nguyên nào thật sự được trang web tải). Không ảnh hưởng tới `chrome.runtime.getURL` do extension tự mở.
**Nghiệm thu:** `chrome-extension://<id>/setup.html` nhúng từ web bị chặn; `blocked.html` vẫn hiển thị khi bị redirect.

---

### ⚪ Nhóm P3 (sửa nhanh, gộp một lượt)

- **BUG-22** `meditation.html:98`: placeholder ghi "tối thiểu 4 ký tự" nhưng `meditation.js:364` yêu cầu 6 → sửa thành 6.
- **BUG-23** `background.js:461`: `staticCount: 30000` hardcode, thực tế 30.055 → tính động hoặc sửa số.
- **BUG-24** `blocked.js:45,67`: `handleLockout(res.remainingLockoutMs)` — hàm khai báo không có tham số, nên không hiện thời gian còn khoá → thêm tham số và hiển thị.
- **BUG-25** `background.js:31`: nếu người dùng đóng tab `setup.html`, không còn UI nào để tạo mật khẩu (popup không có nút này) → thêm nút "Thiết lập mật khẩu" trong popup khi `needsPasswordSetup = true`.
- **BUG-26** `content.js:441-448,131`: ngừng quét sau 2s, bỏ qua body > 80KB → nếu giữ tính năng quét nội dung, cần quét lại khi SPA render và/hoặc bỏ giới hạn cứng.
- **BUG-27** `content.js:322-389`: `hostname.includes('google.')` khớp cả `notgoogle.com`/`evilgoogle.com` → dùng so khớp domain chính xác.

---

## 3. NHỮNG CHỖ TÀI LIỆU SAI (cần sửa cùng code)

| Tài liệu | Nội dung sai | Đúng |
|---|---|---|
| `README.md:73,77` | "Mật khẩu mặc định 123456" | Không có; cài lần đầu mở `setup.html` tự đặt ≥6 ký tự |
| `README.md:80` | "Hết 5 phút tự động khoá lại" | Chưa hề được cài đặt (BUG-08) |
| `README.md:106` | Policy "làm mờ nút Xoá/Tắt" | Không áp dụng cho extension load unpacked (BUG-12) |
| `README.md:135` | "Hoạt động hoàn hảo 100% kể cả khi không có mạng" | Offline ghi đè rules.json xuống 175 rule (BUG-02) |
| `README.md:136` | "30.000 domain chất lượng nhất" | OISD đóng góp 0; phần lớn từ StevenBlack (BUG-17) |
| `IMPLEMENTATION_PLAN.md:25` | "Không để lại mã giả lập/placeholder" | Đang vi phạm: test-mode ở BUG-01 |
| `meditation.html:98` | Placeholder "tối thiểu 4 ký tự" | 6 ký tự (BUG-22) |

---

## 4. HƯỚNG DẪN SỬA AN TOÀN

1. **Backup trước khi động vào file generated:**
   ```powershell
   Copy-Item .\rules.json .\rules.json.bak
   ```
2. **Không chạy `build_rules.py` khi offline.** Nếu buộc phải test, chạy trên **bản copy** trong thư mục tạm, không chạy trên thư mục dự án.
3. **Không sửa tay `rules.json`** — 9,5MB; mọi thay đổi phải qua script/Python và kiểm tra lại: parse JSON + đếm 30.000 rule + id liên tục.
4. Sau mỗi thay đổi, chạy kiểm tra cú pháp:
   ```powershell
   node --check background.js content.js popup.js blocked.js meditation.js setup.js
   python -m py_compile build_rules.py manage_edge_policy.py
   ```
5. Kiểm tra không vi phạm CSP MV3 (điều này hiện **đúng**, đừng làm hỏng): không thêm inline `<script>`, không `onclick=`, không tải script/font/CSS từ CDN ngoài.
   *Lưu ý:* `style="..."` inline và `<style>` inline **không** vi phạm MV3 (CSP mặc định chỉ có `script-src 'self'; object-src 'self'`). Đừng "sửa" nhầm.
6. Không đổi `redirect.extensionPath` sang dạng khác: **phải giữ dấu `/` đầu** (`"/blocked.html"`) — đó là yêu cầu của MV3 và hiện đang đúng.

---

## 5. KHÔNG ĐƯỢC LÀM HỎNG (đã kiểm chứng đang đúng)

Các hành vi dưới đây đã chạy đúng trên Edge 157 — sau khi sửa **phải giữ nguyên**:

- [ ] Chặn domain theo `rules.json`: `https://0.xxx-cdn.com/` → `blocked.html`
- [ ] Chặn theo từ khoá: `https://example.com/?q=porn`, `/xxx` → `blocked.html`
- [ ] Không chặn URL sạch: `https://example.com/` mở bình thường
- [ ] Chống vào `edge://extensions` / `edge://settings` → đá về `blocked.html?reason=extension_manager`
- [ ] Ép SafeSearch: `https://www.google.com/search?q=test` → URL có `&safe=active`, **không** vòng lặp redirect
- [ ] Ẩn nút tắt SafeSearch: CSS được chèn, khớp phần tử trên Google thật
- [ ] 3 ruleset tĩnh đều enabled, **0 lỗi** khi nạp extension
- [ ] Thêm/xoá domain tuỳ chỉnh → rule động id `300001+` chặn đúng, xoá sạch
- [ ] Mật khẩu SHA-256 + khoá 3 lần/10 phút hoạt động đúng ở `verifyPassword`/`verifyAndUnlockAdmin`
- [ ] State (unlock/lockout/customDomains) nằm trong `chrome.storage.local` và sống sót khi service worker restart
- [ ] Redirect an toàn: `extensionPath: "/blocked.html"` (có dấu `/`), và `blocked.html` có trong `web_accessible_resources`
- [ ] `blocked.html` render đúng, không lỗi CSP, không XSS qua tham số `reason`
- [ ] Tổng rule tĩnh 30.055 **không vượt giới hạn** — Edge 157 cho tới 330.000 static rule (đo trực tiếp: `getAvailableStaticRuleCount()` = 299.945 với 30.055 rule đang bật; tắt 1 ruleset 30.000 rule thì tăng đúng 30.000). **Không cần** giảm xuống 30.000.
- [ ] Static ID `1..30000 / 100001+ / 200001+` và dynamic ID `200001+ / 300001+` **không đụng nhau** (2 không gian ID riêng). Đừng "sửa" điểm này.

---

## 6. CÁCH TỰ KIỂM THỬ LẠI (Edge headless + CDP)

Đây là đúng quy trình đã dùng để tìm ra các lỗi `[ĐÃ CHẠY]`. Dùng lại để verify.

**6.1. Khởi động Edge với extension (chạy NGOÀI sandbox hạn chế — trình duyệt cần named pipe):**

```powershell
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$prof = "$env:TEMP\edgeprof-test"
$ext  = 'D:\Antigravitypj\edge-adult-blocker'
Start-Process -FilePath $edge -WindowStyle Hidden -ArgumentList @(
  "--user-data-dir=$prof", "--load-extension=$ext", "--disable-extensions-except=$ext",
  "--remote-debugging-port=9223", "--remote-allow-origins=*",
  "--no-first-run", "--no-default-browser-check", "--disable-gpu",
  "--headless=new", "about:blank")
Start-Sleep 6
(Invoke-WebRequest 'http://127.0.0.1:9223/json/version' -UseBasicParsing).Content
```

**6.2. Lấy extension ID:** `GET http://127.0.0.1:9223/json/list` → tìm target `service_worker` có URL `chrome-extension://<ID>/background.js`.

**6.3. Kiểm tra nhanh trạng thái DNR** (gửi `Runtime.evaluate` qua WebSocket tới service worker):

```js
chrome.declarativeNetRequest.getEnabledRulesets()
chrome.declarativeNetRequest.getAvailableStaticRuleCount()
chrome.runtime.getManifest()
```

**6.4. Kiểm tra chặn thật:** `PUT http://127.0.0.1:9223/json/new?<URL-encoded-URL>` rồi đợi ~2,5s, đọc lại `/json/list`:
- Domain bị chặn → `chrome-extension://<ID>/blocked.html`
- URL sạch → URL gốc

**6.5. Kiểm tra message của background:** mở `chrome-extension://<ID>/blocked.html` rồi evaluate:

```js
new Promise(r => chrome.runtime.sendMessage({action:'...'}, r))
```

**6.6. Dọn dẹp (bắt buộc sau khi test):**

```powershell
Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" |
  Where-Object { $_.CommandLine -like '*edgeprof-test*' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Remove-Item -Recurse -Force "$env:TEMP\edgeprof-test"
```

> ⚠️ Nếu trình duyệt không khởi động và log có `FATAL:mojo ... platform_channel.cc ... Access is denied` → đây là do sandbox hạn chế của agent chặn named pipe, **không phải lỗi của extension**. Chạy lệnh mở trình duyệt với quyền đầy đủ.

---

## 7. CHECKLIST THỰC HIỆN

- [ ] Backup `rules.json` (`rules.json.bak`)
- [ ] **BUG-01** Xoá test-mode tua nhanh + `title` quảng cáo (P0)
- [ ] **BUG-04** Sửa điều kiện tắt bộ lọc ở `content.js:8` (P0)
- [ ] **BUG-02** Chặn ghi đè tồi tệ khi offline + backup + validation đầy đủ (P0)
- [ ] **BUG-03** Bổ sung file thiếu khi đóng gói zip (P0)
- [ ] **BUG-06** Đổi `location.href` → `chrome.tabs` cho 2 nút mở khoá (P1)
- [ ] **BUG-07** Sửa parser blocklist từ xa + quota dynamic rule (P1)
- [ ] **BUG-08** Thêm alarm tự khoá lại sau 5 phút (P1)
- [ ] **BUG-09** Xác thực `unlockAdmin` (P1)
- [ ] **BUG-10** Áp lockout cho `changePassword` (P1)
- [ ] **BUG-11** Validate domain + báo lỗi thật ở popup (P1)
- [ ] **BUG-12/13/14** Sửa/cập nhật `manage_edge_policy.py` (P1)
- [ ] **BUG-05** Xử lý chặn nhầm nội dung (P1)
- [ ] **BUG-15..21** Tài liệu + vệ sinh repo (P2)
- [ ] **BUG-22..27** Nhóm nhỏ (P3)
- [ ] Chạy lại toàn bộ mục 5 (KHÔNG ĐƯỢC LÀM HỎNG)
- [ ] `node --check` + `python -m py_compile` toàn bộ
- [ ] Kiểm thử lại trên Edge headless theo mục 6
- [ ] Sinh lại zip sạch, kiểm tra bằng `--pack-extension`

---

## 8. GHI CHÚ CUỐI

- **Không có file source nào bị sửa** trong lần review này; mọi thứ tôi tạo chỉ nằm ngoài dự án (profile trình duyệt tạm, đã xoá).
- 3 file `_metadata/generated_indexed_rulesets/_ruleset1..3` bị Edge tự sinh lại khi tôi nạp extension để test — đây là cache, nên xoá khỏi repo (BUG-19).
- Các claim đánh dấu `[CODE+DOC]` được xác minh bằng code + tài liệu chính thức (Microsoft Learn / Chromium source / Chrome DNR docs) nhưng chưa chạy được trong môi trường review; agent sửa code nên tự verify lại bằng mục 6.
- Tài liệu này chỉ mô tả lỗi và hướng sửa. **Việc sửa code là của agent tiếp theo.**
