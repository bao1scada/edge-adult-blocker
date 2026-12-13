# Privacy Policy

**PureWeb - Adult Content Blocker & SafeSearch**  
*Last updated: November 8, 2026*

Your privacy is our utmost priority. **PureWeb - Adult Content Blocker & SafeSearch** is designed to protect users and families from inappropriate content without ever collecting, monitoring, or transmitting any personal data.

---

## 1. Data Collection and Usage

PureWeb **DOES NOT** collect, store, sell, or transmit any user data, personal information, browsing history, search queries, or analytics.

- **No Personal Identifiable Information (PII):** We do not ask for or collect names, emails, IP addresses, or device IDs.
- **No Browsing Telemetry:** Websites you visit are never logged, tracked, or sent to external servers.
- **No Analytics or Ads:** There are no third-party tracking scripts, trackers, or advertisements inside the extension.

---

## 2. How Permissions Are Used

- **`declarativeNetRequest` & `declarativeNetRequestWithHostAccess`:** Used strictly to match URLs against local blocklists and apply SafeSearch query parameter transformations locally on your device without inspecting traffic.
- **`storage`:** Used solely to store your custom blocked domain preferences, SHA-256 hashed admin password, and local meditation reading progress on your local browser profile. This data never leaves your computer.
- **`tabs`:** Used to redirect navigated tabs to the local warning page (`blocked.html`) or meditation reading sanctuary (`meditation.html`).
- **`host_permissions (<all_urls>)`:** Required to inspect HTML meta tags (e.g., `rating="adult"` and RTA labels) at document load time to prevent adult content leakage on unindexed domains.

---

## 3. Third-Party Services & Analytics

All content blocking and filtering decisions happen 100% client-side within your browser using Chromium's native declarative engine. No external analytics, logging APIs, or data brokers are engaged.

---

## 4. Children's Privacy

PureWeb is built to create a safe and healthy digital environment for all users, including children and students. We do not collect any personal information from children or any other users.

---

## 5. Changes to This Policy

Any updates to this privacy policy will be updated in our public repository and documentation with a revised date.

---

## 6. Contact & Support

If you have questions about this privacy policy or the extension, please reach out via our GitHub repository or contact the extension developer directly.
