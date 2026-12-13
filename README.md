# PureWeb — Edge & Chromium Adult Content Blocker (Manifest V3)

A multi-layered adult content (NSFW) blocker, strict SafeSearch enforcer, and digital well-being browser extension for **Microsoft Edge** (Desktop) and Chromium-based mobile browsers on **Android** (Kiwi Browser, Lemur Browser, Edge Canary), paired with Windows Registry and DNS enforcement scripts.

---

## Key Features

- **Multi-Layer Network Filtering (`declarativeNetRequest`)**:
  - `rules.json`: 30,000 adult domain blocking rules generated from OISD NSFW and StevenBlack Hosts.
  - `keyword_rules.json`: 50 URL keyword rules covering English and Vietnamese adult terms.
  - `safesearch_rules.json`: Enforces strict SafeSearch on Google, Bing, and DuckDuckGo.
- **DOM Guard (`content.js`)**: Scans page metadata/titles and hides SafeSearch toggle controls on both desktop and mobile browsers.
- **SHA-256 Admin Password Lock & Anti-Uninstall Guard (`background.js`, `popup.js`, `setup.html`)**:
  - First-run onboarding (`setup.html`) configures a local SHA-256 hashed admin password (minimum 6 characters).
  - Blocks unauthenticated access to `edge://extensions`, `chrome://extensions`, `kiwi://extensions`, and `edge://settings`, redirecting to `blocked.html`.
  - Supports temporary 5-minute extension-manager unlock windows, custom domain blocklists, and rate-limited password attempts.
- **Mindful Well-Being / Meditation Room (`meditation.html`, `meditation.js`)**: Provides an optional mindfulness/breathing timer experience on the block page.
- **Windows System-Level Enforcement Scripts**:
  - `manage_edge_policy.py`: Configures `HKLM\SOFTWARE\Policies\Microsoft\Edge` to enforce Cloudflare Family DNS-over-HTTPS (`https://family.cloudflare-dns.com/dns-query`) and lock the extension ID.
  - `manage_windows_dns.py`: Configures Cloudflare Family DNS (`1.1.1.3` / `1.0.0.3` and IPv6 equivalents) across active Windows network adapters.

---

## Project Structure

```text
edge-adult-blocker/
├── manifest.json              # Manifest V3 configuration (Desktop & Android)
├── background.js              # Service worker: password lock, dynamic rules, anti-uninstall guard
├── content.js                 # Content script: DOM scanning & SafeSearch UI lock
├── popup.html / popup.js      # Extension popup UI with SHA-256 admin unlock & blocklist management
├── setup.html / setup.js      # First-run admin password setup page
├── blocked.html / blocked.js  # Redirect block page (CSP-compliant)
├── meditation.html / .js/.css # Mindfulness / meditation room UI
├── rules.json                 # 30,000 domain block rules (generated)
├── keyword_rules.json         # URL keyword rules
├── safesearch_rules.json      # Strict SafeSearch enforcement rules
├── icons/                     # Extension icons (16, 32, 48, 128)
├── screenshots/               # Store / documentation screenshots
├── build_rules.py             # Fetches OISD + StevenBlack lists, rebuilds rules.json & ZIP packages
├── manage_edge_policy.py      # Windows Registry policy manager for Microsoft Edge
├── manage_windows_dns.py      # Windows adapter DNS manager (Cloudflare Family 1.1.1.3)
├── PRIVACY_POLICY.md          # Local-only privacy policy
└── CHROME_STORE_SUBMISSION_GUIDE.md
```

---

## Installation

### Desktop (Microsoft Edge / Google Chrome)
1. Clone or download this repository.
2. Open `edge://extensions` (or `chrome://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the `edge-adult-blocker/` directory.
5. Complete the initial admin password setup when `setup.html` opens.

### Android (Kiwi Browser / Lemur Browser)
1. Run `python build_rules.py` to generate the mobile ZIP package (or zip the extension files directly).
2. Copy the ZIP to your Android device.
3. Open `kiwi://extensions`, enable **Developer mode**, tap **+ (from .zip/.crx/.user.js)**, and select the ZIP archive.

---

## Usage & Administration

### Rebuilding Blocklist Rules & Packaging
Requires Python 3.8+ with internet access:
```bash
python build_rules.py
```
This downloads the latest OISD NSFW and StevenBlack Hosts lists, filters allowlisted search/reference domains, writes `rules.json` (30,000 deterministic rules), and builds distribution ZIPs.

### Windows Edge Policy Enforcement (`manage_edge_policy.py`)
Run an elevated **Administrator** terminal:
```bash
# Enable Cloudflare Family DoH policy in Microsoft Edge
python manage_edge_policy.py --enable-protection

# Force-lock a Store-installed Extension ID against disable/uninstall
python manage_edge_policy.py --lock-ext <EXTENSION_ID>

# Enable both DoH and extension lock
python manage_edge_policy.py --enable-protection --lock-ext <EXTENSION_ID>

# Check current policy status
python manage_edge_policy.py --status

# Remove all policies
python manage_edge_policy.py --unlock-all
```
Restart Microsoft Edge after modifying Registry policies.

### Windows System DNS (`manage_windows_dns.py`)
Run as **Administrator**:
```bash
python manage_windows_dns.py --enable   # Set Cloudflare Family DNS (1.1.1.3)
python manage_windows_dns.py --status   # Inspect current DNS settings
python manage_windows_dns.py --restore  # Restore automatic DHCP DNS
```

---

## Privacy

All filtering, rule matching, and password hashing (`SHA-256`) run 100% locally in the browser. See [PRIVACY_POLICY.md](PRIVACY_POLICY.md) for details.
