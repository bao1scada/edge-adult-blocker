// popup.js — Popup logic for PureWeb Adult Content Blocker

document.addEventListener('DOMContentLoaded', () => {
  const lockedView = document.getElementById('lockedView');
  const unlockedView = document.getElementById('unlockedView');
  const unlockPassword = document.getElementById('unlockPassword');
  const unlockBtn = document.getElementById('unlockBtn');
  const unlockMsg = document.getElementById('unlockMsg');
  const popupAttemptsNotice = document.getElementById('popupAttemptsNotice');

  // Setup banner elements (BUG-25 fix)
  const setupRequiredNotice = document.getElementById('setupRequiredNotice');
  const openSetupBtn = document.getElementById('openSetupBtn');

  const domainList = document.getElementById('domainList');
  const newDomain = document.getElementById('newDomain');
  const addDomainBtn = document.getElementById('addDomainBtn');
  const domainMsg = document.getElementById('domainMsg');

  const adminTimerSection = document.getElementById('adminTimerSection');
  const adminTimerSpan = document.getElementById('adminTimer');
  const unlockExtPageBtn = document.getElementById('unlockExtPageBtn');
  const lockExtPageBtn = document.getElementById('lockExtPageBtn');
  const resetStreakBtn = document.getElementById('resetStreakBtn');
  const adminActionMsg = document.getElementById('adminActionMsg');

  // Stats & Streak elements
  const statStreakDays = document.getElementById('statStreakDays');
  const statBestStreak = document.getElementById('statBestStreak');
  const statMilestone = document.getElementById('statMilestone');
  const statTodayBlocked = document.getElementById('statTodayBlocked');
  const statTotalBlocked = document.getElementById('statTotalBlocked');

  // Rules update elements
  const remoteRulesCount = document.getElementById('remoteRulesCount');
  const lastRulesUpdate = document.getElementById('lastRulesUpdate');
  const updateRulesBtn = document.getElementById('updateRulesBtn');
  const rulesMsg = document.getElementById('rulesMsg');

  const oldPassword = document.getElementById('oldPassword');
  const newPasswordInput = document.getElementById('newPassword');
  const confirmPassword = document.getElementById('confirmPassword');
  const changePassBtn = document.getElementById('changePassBtn');
  const passMsg = document.getElementById('passMsg');
  const lockBtn = document.getElementById('lockBtn');
  const openMeditationBtn = document.getElementById('openMeditationBtn');
  const openMeditationForPassBtn = document.getElementById('openMeditationForPassBtn');

  // Cached password in popup memory for authenticated admin session (BUG-09 fix)
  let cachedAdminPass = '';

  if (openMeditationBtn) {
    openMeditationBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('meditation.html') });
    });
  }

  if (openMeditationForPassBtn) {
    openMeditationForPassBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('meditation.html?reason=change_password') });
    });
  }

  // BUG-25 fix: Open setup tab if user hasn't created password
  chrome.runtime.sendMessage({ action: 'checkSetupStatus' }, (res) => {
    if (res && res.needsPasswordSetup) {
      if (setupRequiredNotice) setupRequiredNotice.classList.remove('hidden');
    }
  });

  if (openSetupBtn) {
    openSetupBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('setup.html') });
    });
  }

  let adminTimerInterval = null;
  let msgTimer = null;

  // ---------------------------------------------------------------------------
  // Helper: display status / error messages
  // ---------------------------------------------------------------------------
  function showMsg(el, text, type) {
    if (!el) return;
    el.textContent = text;
    el.className = 'msg ' + type;
    if (msgTimer) clearTimeout(msgTimer);
    msgTimer = setTimeout(() => {
      el.className = 'msg';
      el.textContent = '';
    }, 4500);
  }

  // ---------------------------------------------------------------------------
  // 0. Check Initial Lockout, Stats & Attempts State
  // ---------------------------------------------------------------------------
  function getMilestone(days) {
    if (days >= 90) return '🪷 Thanh Tịnh';
    if (days >= 30) return '💎 Vững Tâm';
    if (days >= 7) return '🔥 Kiên Định';
    return '🌱 Khởi Đầu';
  }

  function loadStats() {
    chrome.runtime.sendMessage({ action: 'getStats' }, (res) => {
      if (chrome.runtime.lastError || !res || !res.success || !res.stats) return;
      const stats = res.stats;
      const streak = stats.streakDays || 1;
      const best = stats.bestStreakDays || streak;
      if (statStreakDays) statStreakDays.textContent = streak.toLocaleString();
      if (statBestStreak) statBestStreak.textContent = best.toLocaleString();
      if (statMilestone) statMilestone.textContent = getMilestone(streak);
      if (statTodayBlocked) statTodayBlocked.textContent = (stats.todayBlocked || 0).toLocaleString();
      if (statTotalBlocked) statTotalBlocked.textContent = (stats.totalBlocked || 0).toLocaleString();
    });
  }
  loadStats();

  function checkLockoutState() {
    chrome.runtime.sendMessage({ action: 'getLockoutStatus' }, (res) => {
      if (res && res.isLockedOut) {
        unlockBtn.disabled = true;
        unlockPassword.disabled = true;
        const mins = res.remainingLockoutMs ? Math.ceil(res.remainingLockoutMs / 60000) : 10;
        if (popupAttemptsNotice) {
          popupAttemptsNotice.innerHTML = `🚫 <strong>Đã khóa (${mins} phút):</strong> Nhập sai quá 3 lần liên tiếp. Hãy vào Phòng Tĩnh Tâm để mở khóa!`;
          popupAttemptsNotice.style.color = '#f87171';
        }
      } else if (res && typeof res.attemptsLeft === 'number') {
        if (res.attemptsLeft < 3 && popupAttemptsNotice) {
          popupAttemptsNotice.innerHTML = `⚠️ Còn lại <strong>${res.attemptsLeft}/3 lần thử</strong> trước khi bị khóa.`;
          popupAttemptsNotice.style.color = '#fbbf24';
        } else if (popupAttemptsNotice) {
          popupAttemptsNotice.textContent = '';
        }
      }
    });
  }
  checkLockoutState();

  // ---------------------------------------------------------------------------
  // 1. Password Verification (Unlock Admin View)
  // ---------------------------------------------------------------------------
  function handleUnlock() {
    const pass = unlockPassword.value;
    if (!pass) {
      showMsg(unlockMsg, 'Vui lòng nhập mật khẩu quản trị.', 'error');
      return;
    }

    unlockBtn.disabled = true;
    unlockBtn.textContent = 'Đang kiểm tra...';

    chrome.runtime.sendMessage({ action: 'verifyPassword', password: pass }, (response) => {
      unlockBtn.disabled = false;
      unlockBtn.textContent = 'Mở khóa';

      if (chrome.runtime.lastError) {
        showMsg(unlockMsg, 'Lỗi kết nối background service.', 'error');
        return;
      }

      if (response && response.success) {
        cachedAdminPass = pass;
        unlockPassword.value = '';
        unlockMsg.textContent = '';
        unlockMsg.className = 'msg';
        if (popupAttemptsNotice) popupAttemptsNotice.textContent = '';

        lockedView.classList.add('hidden');
        unlockedView.classList.remove('hidden');

        loadDomains();
        loadRulesStatus();
        checkAdminStatus();
      } else if (response && response.lockedOut) {
        showMsg(unlockMsg, '🚫 Nhập sai 3 lần! Đang chuyển hướng vào Phòng Tĩnh Tâm...', 'error');
        unlockBtn.disabled = true;
        unlockPassword.disabled = true;
        setTimeout(() => {
          chrome.tabs.create({
            url: chrome.runtime.getURL('meditation.html?reason=uninstall_attempt&locked=3_wrong_passwords')
          });
        }, 1200);
      } else {
        const left = response ? response.attemptsLeft : 0;
        showMsg(unlockMsg, `Sai mật khẩu! Còn lại ${left} lần thử.`, 'error');
        if (popupAttemptsNotice) {
          popupAttemptsNotice.innerHTML = `⚠️ Còn lại <strong>${left}/3 lần thử</strong> trước khi bị khóa!`;
          popupAttemptsNotice.style.color = '#f87171';
        }
      }
    });
  }

  unlockBtn.addEventListener('click', handleUnlock);
  unlockPassword.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleUnlock();
  });

  // ---------------------------------------------------------------------------
  // 2. Custom Domain Management (BUG-11 fix)
  // ---------------------------------------------------------------------------
  function loadDomains() {
    chrome.runtime.sendMessage({ action: 'getCustomDomains' }, (response) => {
      const domains = (response && response.domains) || [];
      domainList.innerHTML = '';

      if (domains.length === 0) {
        domainList.innerHTML = '<div style="color:#94a3b8;font-size:12.5px;text-align:center;padding:12px">Chưa có domain tùy chỉnh nào</div>';
        return;
      }

      domains.forEach(domain => {
        const item = document.createElement('div');
        item.className = 'domain-item';

        const nameSpan = document.createElement('span');
        nameSpan.textContent = domain;
        item.appendChild(nameSpan);

        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-btn';
        removeBtn.setAttribute('type', 'button');
        removeBtn.setAttribute('aria-label', `Xóa domain ${domain}`);
        removeBtn.textContent = '✕';
        removeBtn.addEventListener('click', () => {
          chrome.runtime.sendMessage({ action: 'removeCustomDomain', domain }, (res) => {
            if (res && res.success) {
              loadDomains();
              showMsg(domainMsg, `Đã xóa domain: ${domain}`, 'success');
            } else {
              showMsg(domainMsg, `Lỗi khi xóa: ${(res && res.error) || 'Thất bại.'}`, 'error');
            }
          });
        });
        item.appendChild(removeBtn);

        domainList.appendChild(item);
      });
    });
  }

  function handleAddDomain() {
    let domain = newDomain.value.trim().toLowerCase();
    if (!domain) {
      showMsg(domainMsg, 'Vui lòng nhập tên miền.', 'error');
      return;
    }

    // Clean domain: strip protocol, www, paths, queries
    domain = domain.replace(/^(https?:\/\/)?(www\.)?/, '').replace(/[/?#].*$/, '').trim();

    chrome.runtime.sendMessage({ action: 'addCustomDomain', domain }, (res) => {
      if (res && res.success) {
        newDomain.value = '';
        loadDomains();
        showMsg(domainMsg, `Đã thêm domain: ${domain}`, 'success');
      } else {
        showMsg(domainMsg, `Lỗi: ${(res && res.error) || 'Không thể thêm domain.'}`, 'error');
      }
    });
  }

  addDomainBtn.addEventListener('click', handleAddDomain);
  newDomain.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleAddDomain();
  });

  // ---------------------------------------------------------------------------
  // 3. 5-Minute Extension Unlock Timer (BUG-06 & BUG-09 fix)
  // ---------------------------------------------------------------------------
  function startAdminTimer(until) {
    if (adminTimerInterval) clearInterval(adminTimerInterval);
    adminTimerSection.classList.remove('hidden');
    unlockExtPageBtn.style.display = 'none';
    lockExtPageBtn.style.display = 'block';

    function updateTick() {
      const remaining = Math.max(0, until - Date.now());
      if (remaining <= 0) {
        clearInterval(adminTimerInterval);
        adminTimerInterval = null;
        adminTimerSection.classList.add('hidden');
        unlockExtPageBtn.style.display = 'block';
        lockExtPageBtn.style.display = 'none';
        return;
      }
      const min = Math.floor(remaining / 60000);
      const sec = Math.floor((remaining % 60000) / 1000);
      adminTimerSpan.textContent = `${min}:${sec.toString().padStart(2, '0')}`;
    }

    updateTick();
    adminTimerInterval = setInterval(updateTick, 1000);
  }

  function checkAdminStatus() {
    chrome.runtime.sendMessage({ action: 'getStatus' }, (response) => {
      if (response && response.adminUnlocked && response.adminUnlockUntil > Date.now()) {
        startAdminTimer(response.adminUnlockUntil);
      } else {
        if (adminTimerInterval) {
          clearInterval(adminTimerInterval);
          adminTimerInterval = null;
        }
        adminTimerSection.classList.add('hidden');
        unlockExtPageBtn.style.display = 'block';
        lockExtPageBtn.style.display = 'none';
      }
    });
  }

  unlockExtPageBtn.addEventListener('click', () => {
    // Authenticate with cached password and unlock admin
    chrome.runtime.sendMessage({
      action: 'verifyAndUnlockAdmin',
      password: cachedAdminPass
    }, (response) => {
      if (response && response.success && response.until) {
        startAdminTimer(response.until);
        // Open extension manager via background service worker
        chrome.runtime.sendMessage({ action: 'openExtensionManager' });
      } else {
        showMsg(domainMsg, (response && response.error) || 'Cần nhập lại mật khẩu để mở khóa.', 'error');
      }
    });
  });

  lockExtPageBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'lockAdmin' }, () => {
      if (adminTimerInterval) {
        clearInterval(adminTimerInterval);
        adminTimerInterval = null;
      }
      adminTimerSection.classList.add('hidden');
      unlockExtPageBtn.style.display = 'block';
      lockExtPageBtn.style.display = 'none';
    });
  });

  if (resetStreakBtn) {
    resetStreakBtn.addEventListener('click', () => {
      const ok = confirm('Bạn có chắc muốn đặt lại chuỗi ngày giữ vững về Ngày 1? (Kỷ lục và tổng số lượt chặn vẫn được giữ nguyên)');
      if (!ok) return;

      chrome.runtime.sendMessage({
        action: 'resetStreak',
        password: cachedAdminPass
      }, (res) => {
        if (res && res.success) {
          loadStats();
          showMsg(adminActionMsg, '✅ Đã đặt lại chuỗi ngày giữ vững về Ngày 1.', 'success');
        } else {
          showMsg(adminActionMsg, `❌ ${(res && res.error) || 'Không thể đặt lại chuỗi ngày.'}`, 'error');
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 4. Rules & Filter Updates
  // ---------------------------------------------------------------------------
  function formatTimestamp(ts) {
    if (!ts) return 'Chưa cập nhật';
    const d = new Date(ts);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  }

  function loadRulesStatus() {
    chrome.runtime.sendMessage({ action: 'getRulesStatus' }, (res) => {
      if (res) {
        if (remoteRulesCount) {
          remoteRulesCount.textContent = (res.remoteCount || 0).toLocaleString() + ' domain';
        }
        if (lastRulesUpdate) {
          lastRulesUpdate.textContent = formatTimestamp(res.lastUpdate);
        }
      }
    });
  }

  if (updateRulesBtn) {
    updateRulesBtn.addEventListener('click', () => {
      updateRulesBtn.disabled = true;
      updateRulesBtn.textContent = '⏳ Đang tải & cập nhật bộ lọc...';

      chrome.runtime.sendMessage({ action: 'updateRulesNow' }, (res) => {
        updateRulesBtn.disabled = false;
        updateRulesBtn.textContent = '🔄 Cập Nhật Bộ Lọc Ngay';

        if (res && res.success) {
          showMsg(rulesMsg, `✅ Đã cập nhật thành công ${res.count.toLocaleString()} domain mới!`, 'success');
          loadRulesStatus();
        } else {
          showMsg(rulesMsg, `❌ Lỗi: ${(res && res.error) || 'Không thể kết nối máy chủ bộ lọc.'}`, 'error');
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Change Password (Min 6 Characters, BUG-10 fix: handles lockout)
  // ---------------------------------------------------------------------------
  changePassBtn.addEventListener('click', () => {
    const oldPass = oldPassword.value;
    const newPass = newPasswordInput.value;
    const confirmPass = confirmPassword.value;

    if (!oldPass || !newPass || !confirmPass) {
      showMsg(passMsg, 'Vui lòng điền đầy đủ các trường mật khẩu.', 'error');
      return;
    }

    if (newPass !== confirmPass) {
      showMsg(passMsg, 'Mật khẩu mới xác nhận không khớp.', 'error');
      return;
    }

    if (newPass.length < 6) {
      showMsg(passMsg, 'Mật khẩu mới phải có ít nhất 6 ký tự.', 'error');
      return;
    }

    chrome.runtime.sendMessage({
      action: 'changePassword',
      oldPassword: oldPass,
      newPassword: newPass
    }, (response) => {
      if (response && response.success) {
        cachedAdminPass = newPass;
        showMsg(passMsg, 'Đổi mật khẩu thành công!', 'success');
        oldPassword.value = '';
        newPasswordInput.value = '';
        confirmPassword.value = '';
      } else if (response && response.lockedOut) {
        showMsg(passMsg, '🚫 Sai mật khẩu quá 3 lần! Đang chuyển hướng vào Phòng Tĩnh Tâm...', 'error');
        setTimeout(() => {
          chrome.tabs.create({
            url: chrome.runtime.getURL('meditation.html?reason=uninstall_attempt&locked=3_wrong_passwords')
          });
        }, 1200);
      } else {
        showMsg(passMsg, (response && response.error) || 'Mật khẩu cũ không đúng.', 'error');
      }
    });
  });

  // ---------------------------------------------------------------------------
  // 6. Lock Admin Session
  // ---------------------------------------------------------------------------
  lockBtn.addEventListener('click', () => {
    cachedAdminPass = '';
    unlockedView.classList.add('hidden');
    lockedView.classList.remove('hidden');
    unlockPassword.value = '';
    unlockMsg.textContent = '';
    unlockMsg.className = 'msg';
    checkLockoutState();
  });
});