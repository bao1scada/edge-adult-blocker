// blocked.js — Logic and gatekeeper interactions for blocked.html

document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const reason = urlParams.get('reason');
  const targetUrl = urlParams.get('target');

  const shieldIcon = document.getElementById('shieldIcon');
  const blockedTitle = document.getElementById('blockedTitle');
  const blockedMessage = document.getElementById('blockedMessage');
  const blockedSubMessage = document.getElementById('blockedSubMessage');
  const blockStatsBanner = document.getElementById('blockStatsBanner');

  const defaultActions = document.getElementById('defaultActions');
  const backBtn = document.getElementById('backBtn');
  const homeBtn = document.getElementById('homeBtn');
  const meditationBtn = document.getElementById('meditationBtn');

  // Extension manager gate elements
  const extManagerGate = document.getElementById('extManagerGate');
  const gatePassword = document.getElementById('gatePassword');
  const gateTogglePass = document.getElementById('gateTogglePass');
  const gateUnlockBtn = document.getElementById('gateUnlockBtn');
  const gateMsg = document.getElementById('gateMsg');
  const gateAttemptsNotice = document.getElementById('gateAttemptsNotice');
  const gateMeditationBtn = document.getElementById('gateMeditationBtn');
  const gateHomeBtn = document.getElementById('gateHomeBtn');

  // ---------------------------------------------------------------------------
  // Check Mode: Extension Manager Intercept vs Normal Domain Block
  // ---------------------------------------------------------------------------
  if (reason === 'extension_manager') {
    shieldIcon.textContent = '⚙️';
    shieldIcon.style.filter = 'drop-shadow(0 6px 16px rgba(129, 140, 248, 0.4))';
    blockedTitle.textContent = 'Khu Vực Quản Trị & Tiện Ích';
    blockedTitle.style.color = '#818cf8';
    blockedTitle.style.textShadow = '0 2px 12px rgba(99, 102, 241, 0.35)';
    blockedMessage.textContent = 'Trang Quản lý Tiện ích của trình duyệt đang được bảo vệ chống gỡ bỏ tùy tiện.';
    blockedSubMessage.textContent = 'Bạn là quản trị viên? Hãy nhập mật khẩu để vào ngay mà không phải chờ đợi.';

    if (defaultActions) defaultActions.classList.add('hidden');
    if (extManagerGate) extManagerGate.classList.remove('hidden');

    // Check existing lockout status on load
    chrome.runtime.sendMessage({ action: 'getLockoutStatus' }, (res) => {
      if (res && res.isLockedOut) {
        handleLockout(res.remainingLockoutMs);
      } else if (res && typeof res.attemptsLeft === 'number') {
        updateAttemptsNotice(res.attemptsLeft);
      }
    });
  } else {
    // Normal adult block mode: record event once per page load (skip reload double-count)
    const navEntries = performance.getEntriesByType ? performance.getEntriesByType('navigation') : [];
    const navEntry = navEntries && navEntries[0];
    const isReload = Boolean(navEntry && navEntry.type === 'reload');
    const alreadyCounted = sessionStorage.getItem('pureweb_block_counted') === '1';

    let action = 'getStats';
    if (!isReload && !alreadyCounted) {
      sessionStorage.setItem('pureweb_block_counted', '1');
      action = 'recordBlockEvent';
    }

    chrome.runtime.sendMessage({ action }, (res) => {
      if (chrome.runtime.lastError || !res || !res.success || !res.stats || !blockStatsBanner) return;
      const stats = res.stats;
      blockStatsBanner.textContent = '';

      const streakText = document.createTextNode('🔥 Chuỗi giữ vững: ');
      const streakVal = document.createElement('strong');
      streakVal.textContent = `${stats.streakDays} ngày`;

      const sep = document.createTextNode(' • 🛡️ Hôm nay chặn: ');
      const todayVal = document.createElement('strong');
      todayVal.textContent = String(stats.todayBlocked || 0);

      const totalText = document.createTextNode(` (Tổng: ${(stats.totalBlocked || 0).toLocaleString()})`);

      blockStatsBanner.append(streakText, streakVal, sep, todayVal, totalText);
      blockStatsBanner.classList.remove('hidden');
    });
  }

  function updateAttemptsNotice(attemptsLeft) {
    if (!gateAttemptsNotice) return;
    if (attemptsLeft < 3) {
      gateAttemptsNotice.innerHTML = `⚠️ Cảnh báo: Bạn chỉ còn <strong>${attemptsLeft} lần thử</strong> trước khi bị khóa vào Phòng Tĩnh Tâm đọc kinh 4 tiếng!`;
      gateAttemptsNotice.style.background = 'rgba(239, 68, 68, 0.15)';
      gateAttemptsNotice.style.borderColor = 'rgba(239, 68, 68, 0.35)';
      gateAttemptsNotice.style.color = '#fca5a5';
    } else {
      gateAttemptsNotice.innerHTML = `⚠️ Bạn có tối đa <strong>3 lần thử</strong> (trong vòng 10 phút). Nếu nhập sai quá 3 lần, hệ thống sẽ tự động khóa và chuyển vào Phòng Tĩnh Tâm.`;
      gateAttemptsNotice.style.background = 'rgba(245, 158, 11, 0.1)';
      gateAttemptsNotice.style.borderColor = 'rgba(245, 158, 11, 0.25)';
      gateAttemptsNotice.style.color = '#fbbf24';
    }
  }

  function handleLockout(remainingMs) {
    const mins = remainingMs ? Math.ceil(remainingMs / 60000) : 10;
    if (gateMsg) {
      gateMsg.className = 'gate-msg error';
      gateMsg.textContent = `🚫 Bạn đã nhập sai quá 3 lần! Đang bị khóa (${mins} phút). Đang chuyển hướng vào Phòng Tĩnh Tâm...`;
    }
    if (gateUnlockBtn) gateUnlockBtn.disabled = true;
    if (gatePassword) gatePassword.disabled = true;

    setTimeout(() => {
      window.location.href = chrome.runtime.getURL('meditation.html?reason=uninstall_attempt&locked=3_wrong_passwords');
    }, 1500);
  }

  // Toggle password visibility
  if (gateTogglePass && gatePassword) {
    gateTogglePass.addEventListener('click', () => {
      const isPass = gatePassword.type === 'password';
      gatePassword.type = isPass ? 'text' : 'password';
      gateTogglePass.textContent = isPass ? '🙈' : '👁️';
    });
  }

  // Quick unlock action
  function handleGateUnlock() {
    const pass = (gatePassword ? gatePassword.value : '').trim();
    if (!pass) {
      if (gateMsg) {
        gateMsg.className = 'gate-msg error';
        gateMsg.textContent = 'Vui lòng nhập mật khẩu quản trị!';
      }
      return;
    }

    if (gateUnlockBtn) {
      gateUnlockBtn.disabled = true;
      gateUnlockBtn.textContent = '⏳ Đang xác thực...';
    }

    chrome.runtime.sendMessage({
      action: 'verifyAndUnlockAdmin',
      password: pass
    }, (res) => {
      if (gateUnlockBtn) {
        gateUnlockBtn.disabled = false;
        gateUnlockBtn.textContent = '🔓 Mở Khóa & Vào Quản Lý Tiện Ích';
      }

      if (chrome.runtime.lastError) {
        if (gateMsg) {
          gateMsg.className = 'gate-msg error';
          gateMsg.textContent = 'Lỗi kết nối background service. Vui lòng tải lại trang.';
        }
        return;
      }

      if (res && res.success) {
        if (gateMsg) {
          gateMsg.className = 'gate-msg success';
          gateMsg.textContent = '✅ Mật khẩu chính xác! Đang mở trang Quản lý Extension...';
        }
        setTimeout(() => {
          chrome.runtime.sendMessage({ action: 'openExtensionManager', targetUrl });
        }, 600);
      } else if (res && res.lockedOut) {
        handleLockout(res.remainingLockoutMs);
      } else {
        const left = res ? res.attemptsLeft : 0;
        updateAttemptsNotice(left);
        if (gateMsg) {
          gateMsg.className = 'gate-msg error';
          gateMsg.textContent = `❌ Sai mật khẩu! Bạn còn ${left} lần thử.`;
        }
        if (gatePassword) {
          gatePassword.value = '';
          gatePassword.focus();
        }
      }
    });
  }

  if (gateUnlockBtn) {
    gateUnlockBtn.addEventListener('click', handleGateUnlock);
  }

  if (gatePassword) {
    gatePassword.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') handleGateUnlock();
    });
  }

  if (gateMeditationBtn) {
    gateMeditationBtn.addEventListener('click', () => {
      window.location.href = chrome.runtime.getURL('meditation.html?reason=change_password');
    });
  }

  if (gateHomeBtn) {
    gateHomeBtn.addEventListener('click', () => {
      window.location.href = 'https://www.google.com';
    });
  }

  // ---------------------------------------------------------------------------
  // Standard Blocked Page Interactions
  // ---------------------------------------------------------------------------
  if (meditationBtn) {
    meditationBtn.addEventListener('click', () => {
      window.location.href = chrome.runtime.getURL('meditation.html');
    });
  }

  if (backBtn) {
    backBtn.addEventListener('click', () => {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = 'https://www.google.com';
      }
    });
  }

  if (homeBtn) {
    homeBtn.addEventListener('click', () => {
      window.location.href = 'https://www.google.com';
    });
  }
});