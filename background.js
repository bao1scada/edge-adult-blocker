// background.js — Manifest V3 Service Worker for PureWeb Adult Content Blocker

// ---------------------------------------------------------------------------
// Helper: SHA-256 hash a password string and return its hex representation
// ---------------------------------------------------------------------------
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------------------
// Helper: Block Statistics & Discipline Streak (v1.1.0)
// ---------------------------------------------------------------------------
function getLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function calcStreakDays(startStr, endStr) {
  if (!startStr || !endStr) return 1;
  const [sy, sm, sd] = startStr.split('-').map(Number);
  const [ey, em, ed] = endStr.split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return 1;
  const start = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);
  return Math.max(1, Math.floor((end - start) / 86400000) + 1);
}

async function getOrInitStats() {
  const today = getLocalDateStr();
  const { blockStats } = await chrome.storage.local.get('blockStats');
  let changed = false;

  const stats = blockStats ? { ...blockStats } : {
    totalBlocked: 0,
    todayBlocked: 0,
    todayDate: today,
    streakStartDate: today,
    bestStreakDays: 1
  };
  if (!blockStats) changed = true;

  if (stats.todayDate !== today) {
    stats.todayBlocked = 0;
    stats.todayDate = today;
    changed = true;
  }

  if (!stats.streakStartDate) {
    stats.streakStartDate = today;
    changed = true;
  }

  const streakDays = calcStreakDays(stats.streakStartDate, today);
  const best = Math.max(stats.bestStreakDays || 1, streakDays);
  if (stats.bestStreakDays !== best) {
    stats.bestStreakDays = best;
    changed = true;
  }

  if (changed) {
    await chrome.storage.local.set({ blockStats: stats });
  }

  return { ...stats, streakDays };
}

// ---------------------------------------------------------------------------
// 1. Password System Initialization & First-Run Setup
// ---------------------------------------------------------------------------
chrome.runtime.onInstalled.addListener(async () => {
  const stored = await chrome.storage.local.get(['passwordHash', 'needsPasswordSetup']);

  if (!stored.passwordHash) {
    // Brand new installation: mark setup required and open setup tab
    await chrome.storage.local.set({
      needsPasswordSetup: true,
      adminUnlockUntil: 0,
      failedAttempts: 0,
      lastFailedTimestamp: 0
    });

    try {
      await chrome.tabs.create({
        url: chrome.runtime.getURL('setup.html')
      });
    } catch (err) {
      console.warn('Unable to open setup tab on install:', err);
    }
  }

  // Initialize block statistics & streak start date on install/update
  await getOrInitStats();

  // Set up 24-hour periodic alarm for auto-updating rules
  try {
    chrome.alarms.create('checkRulesUpdate', { periodInMinutes: 1440 });
  } catch (e) {
    // Alarms may already exist
  }
});

// Periodic alarm handler for auto-updating rules & 5-minute auto-relock (BUG-08 fix)
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'checkRulesUpdate') {
    fetchAndUpdateRules().catch(err => {
      console.warn('Periodic rules update error:', err);
    });
  } else if (alarm.name === 'relockAdmin') {
    // Re-lock admin access and guard any open extension/settings tabs
    await chrome.storage.local.set({ adminUnlockUntil: 0 });
    try {
      const tabs = await chrome.tabs.query({});
      for (const t of tabs) {
        const u = t.url || t.pendingUrl;
        if (u && isProtectedUrl(u)) {
          await chrome.tabs.update(t.id, {
            url: chrome.runtime.getURL('blocked.html?reason=extension_manager')
          });
        }
      }
    } catch (e) {
      console.warn('Error during relock tab guard:', e);
    }
  }
});

// ---------------------------------------------------------------------------
// 2. Attempt Limiting & Lockout System (Max 3 wrong attempts, 10 min window)
// ---------------------------------------------------------------------------
const MAX_FAILED_ATTEMPTS = 3;
const LOCKOUT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

async function getLockoutState() {
  const { failedAttempts = 0, lastFailedTimestamp = 0 } = await chrome.storage.local.get([
    'failedAttempts',
    'lastFailedTimestamp'
  ]);

  const now = Date.now();
  if (lastFailedTimestamp && (now - lastFailedTimestamp > LOCKOUT_WINDOW_MS)) {
    // Window expired, reset counter
    await chrome.storage.local.set({ failedAttempts: 0, lastFailedTimestamp: 0 });
    return { isLockedOut: false, attemptsLeft: MAX_FAILED_ATTEMPTS, remainingLockoutMs: 0 };
  }

  if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
    const remainingLockoutMs = Math.max(0, LOCKOUT_WINDOW_MS - (now - lastFailedTimestamp));
    return { isLockedOut: true, attemptsLeft: 0, remainingLockoutMs };
  }

  return {
    isLockedOut: false,
    attemptsLeft: Math.max(0, MAX_FAILED_ATTEMPTS - failedAttempts),
    remainingLockoutMs: 0
  };
}

async function recordFailedAttempt() {
  const now = Date.now();
  const { failedAttempts = 0, lastFailedTimestamp = 0 } = await chrome.storage.local.get([
    'failedAttempts',
    'lastFailedTimestamp'
  ]);

  let currentAttempts = failedAttempts;
  if (lastFailedTimestamp && (now - lastFailedTimestamp > LOCKOUT_WINDOW_MS)) {
    currentAttempts = 0;
  }

  currentAttempts += 1;
  await chrome.storage.local.set({
    failedAttempts: currentAttempts,
    lastFailedTimestamp: now
  });

  const isLockedOut = currentAttempts >= MAX_FAILED_ATTEMPTS;
  return {
    lockedOut: isLockedOut,
    attemptsLeft: Math.max(0, MAX_FAILED_ATTEMPTS - currentAttempts),
    totalFailed: currentAttempts
  };
}

async function resetFailedAttempts() {
  await chrome.storage.local.set({ failedAttempts: 0, lastFailedTimestamp: 0 });
}

// ---------------------------------------------------------------------------
// 3. Anti-Uninstall & Settings Protection
// ---------------------------------------------------------------------------
const PROTECTED_PREFIXES = [
  'edge://extensions',
  'chrome://extensions',
  'kiwi://extensions'
];

function isProtectedUrl(url) {
  if (!url) return false;
  const lower = url.toLowerCase();
  return PROTECTED_PREFIXES.some(prefix => lower.startsWith(prefix));
}

async function guardTab(tabId, url) {
  if (!isProtectedUrl(url)) return;

  const { adminUnlockUntil } = await chrome.storage.local.get('adminUnlockUntil');
  // If admin session active, allow access
  if (adminUnlockUntil && Date.now() < adminUnlockUntil) return;

  const lockout = await getLockoutState();

  try {
    if (lockout.isLockedOut) {
      // If locked out due to 3 wrong password attempts, direct directly to Meditation Room
      await chrome.tabs.update(tabId, {
        url: chrome.runtime.getURL('meditation.html?reason=uninstall_attempt&locked=3_wrong_passwords')
      });
    } else {
      // Allow user to enter password quickly on blocked page without waiting 2 hours
      await chrome.tabs.update(tabId, {
        url: chrome.runtime.getURL('blocked.html?reason=extension_manager&target=' + encodeURIComponent(url))
      });
    }
  } catch (err) {
    // Tab might be closed or navigation already completed
  }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const url = changeInfo.url || tab.url || tab.pendingUrl;
  if (url) {
    guardTab(tabId, url);
  }
});

chrome.tabs.onCreated.addListener((tab) => {
  const url = tab.url || tab.pendingUrl;
  if (url) {
    guardTab(tab.id, url);
  }
});

// BUG-08 fix: Guard tab activation when switching back to already-open tabs
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const t = await chrome.tabs.get(activeInfo.tabId);
    const u = t.url || t.pendingUrl;
    if (u && isProtectedUrl(u)) {
      await guardTab(t.id, u);
    }
  } catch (e) {}
});

// ---------------------------------------------------------------------------
// 4. Dynamic Rules & Remote Update System
// ---------------------------------------------------------------------------
// Dynamic Rule ID allocation:
// 200001 - 210000: Remote auto-updated adult domains (cap: 1,500)
// 300001 - 310000: User custom blocked domains (cap: ~3,500 slots)
const REMOTE_RULE_START_ID = 200001;
const CUSTOM_RULE_START_ID = 300001;

async function updateCustomBlockList(domains) {
  const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existingRules
    .filter(r => r.id >= CUSTOM_RULE_START_ID)
    .map(r => r.id);

  const addRules = (domains || []).map((domain, index) => ({
    id: CUSTOM_RULE_START_ID + index,
    priority: 2,
    action: {
      type: 'redirect',
      redirect: { extensionPath: '/blocked.html' }
    },
    condition: {
      urlFilter: '||' + domain,
      resourceTypes: ['main_frame', 'sub_frame']
    }
  }));

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds,
    addRules
  });
}

// Fetch remote adult domain blocklist and update dynamic DNR rules (BUG-07 fix)
async function fetchAndUpdateRules() {
  const REMOTE_URL = 'https://raw.githubusercontent.com/blocklistproject/Lists/master/porn.txt';

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000); // 12s timeout

  try {
    const response = await fetch(REMOTE_URL, {
      signal: controller.signal,
      cache: 'no-cache'
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} khi tải bộ lọc.`);
    }

    const text = await response.text();
    const lines = text.split('\n');
    const REMOTE_ALLOWLIST = new Set([
      'yandex.by', 'yandex.ru', 'yandex.com', 'google.com', 'bing.com',
      'wikipedia.org', 'yahoo.com', 'duckduckgo.com', 'microsoft.com', 'github.com'
    ]);
    const allEligible = [];

    for (const rawLine of lines) {
      const line = rawLine.trim().toLowerCase();
      if (!line || line.startsWith('#') || line.startsWith('!')) continue;
      const domain = line.replace(/^(0\.0\.0\.0|127\.0\.0\.1)\s+/, '').trim();
      if (domain && domain.includes('.') && !domain.includes(' ') && domain.length >= 3 && !REMOTE_ALLOWLIST.has(domain)) {
        allEligible.push(domain);
      }
    }

    if (allEligible.length === 0) {
      throw new Error('Dữ liệu bộ lọc rỗng.');
    }

    // BUG-07 fix: Sample evenly across the entire list so letters a-z are represented
    const targetCount = 1500;
    const step = Math.max(1, Math.floor(allEligible.length / targetCount));
    const newDomains = [];
    for (let i = 0; i < allEligible.length && newDomains.length < targetCount; i += step) {
      newDomains.push(allEligible[i]);
    }

    // Remove old remote rules
    const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
    const removeRuleIds = existingRules
      .filter(r => r.id >= REMOTE_RULE_START_ID && r.id < CUSTOM_RULE_START_ID)
      .map(r => r.id);

    const addRules = newDomains.map((domain, index) => ({
      id: REMOTE_RULE_START_ID + index,
      priority: 1,
      action: {
        type: 'redirect',
        redirect: { extensionPath: '/blocked.html' }
      },
      condition: {
        urlFilter: '||' + domain,
        resourceTypes: ['main_frame', 'sub_frame']
      }
    }));

    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds,
      addRules
    });

    const now = Date.now();
    await chrome.storage.local.set({
      lastRulesUpdate: now,
      remoteRulesCount: addRules.length
    });

    return {
      success: true,
      count: addRules.length,
      timestamp: now
    };
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

// ---------------------------------------------------------------------------
// 5. Message Handling
// ---------------------------------------------------------------------------
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      switch (message.action) {
        // -- Check initial setup status ----------------------------------------
        case 'checkSetupStatus': {
          const { needsPasswordSetup, passwordHash } = await chrome.storage.local.get([
            'needsPasswordSetup',
            'passwordHash'
          ]);
          sendResponse({
            isConfigured: !needsPasswordSetup && Boolean(passwordHash),
            needsPasswordSetup: Boolean(needsPasswordSetup)
          });
          break;
        }

        // -- Set initial password on first run ---------------------------------
        case 'setInitialPassword': {
          const { needsPasswordSetup } = await chrome.storage.local.get('needsPasswordSetup');
          if (!needsPasswordSetup) {
            sendResponse({ success: false, error: 'Mật khẩu quản trị đã được thiết lập trước đó.' });
            break;
          }

          if (!message.password || message.password.length < 6) {
            sendResponse({ success: false, error: 'Mật khẩu phải có tối thiểu 6 ký tự.' });
            break;
          }

          const hash = await hashPassword(message.password);
          await chrome.storage.local.set({
            passwordHash: hash,
            needsPasswordSetup: false,
            adminUnlockUntil: 0,
            failedAttempts: 0,
            lastFailedTimestamp: 0
          });

          sendResponse({ success: true });
          break;
        }

        // -- Get lockout status ------------------------------------------------
        case 'getLockoutStatus': {
          const lockout = await getLockoutState();
          sendResponse(lockout);
          break;
        }

        // -- Verify password (with 3-attempt limit) -----------------------------
        case 'verifyPassword': {
          const lockout = await getLockoutState();
          if (lockout.isLockedOut) {
            sendResponse({
              success: false,
              lockedOut: true,
              remainingLockoutMs: lockout.remainingLockoutMs,
              attemptsLeft: 0
            });
            break;
          }

          const inputHash = await hashPassword(message.password);
          const { passwordHash } = await chrome.storage.local.get('passwordHash');

          if (inputHash === passwordHash) {
            await resetFailedAttempts();
            sendResponse({ success: true });
          } else {
            const failInfo = await recordFailedAttempt();
            sendResponse({
              success: false,
              lockedOut: failInfo.lockedOut,
              attemptsLeft: failInfo.attemptsLeft
            });
          }
          break;
        }

        // -- Quick Verify & Unlock Admin (from Blocked Page) -------------------
        case 'verifyAndUnlockAdmin': {
          const lockout = await getLockoutState();
          if (lockout.isLockedOut) {
            sendResponse({
              success: false,
              lockedOut: true,
              remainingLockoutMs: lockout.remainingLockoutMs,
              attemptsLeft: 0
            });
            break;
          }

          const inputHash = await hashPassword(message.password);
          const { passwordHash } = await chrome.storage.local.get('passwordHash');

          if (inputHash === passwordHash) {
            await resetFailedAttempts();
            const until = Date.now() + 5 * 60 * 1000;
            await chrome.storage.local.set({ adminUnlockUntil: until });
            chrome.alarms.create('relockAdmin', { when: until });
            sendResponse({ success: true, until });
          } else {
            const failInfo = await recordFailedAttempt();
            sendResponse({
              success: false,
              lockedOut: failInfo.lockedOut,
              remainingLockoutMs: failInfo.lockedOut ? LOCKOUT_WINDOW_MS : 0,
              attemptsLeft: failInfo.attemptsLeft
            });
          }
          break;
        }

        // -- Open Extension Manager securely from privileged Service Worker (BUG-06 fix) -
        case 'openExtensionManager': {
          const { adminUnlockUntil } = await chrome.storage.local.get('adminUnlockUntil');
          if (adminUnlockUntil && Date.now() < adminUnlockUntil) {
            const defaultExtUrl = (typeof navigator !== 'undefined' && navigator.userAgent && navigator.userAgent.includes('Edg/'))
              ? 'edge://extensions'
              : 'chrome://extensions';
            const destUrl = (message.targetUrl && isProtectedUrl(message.targetUrl))
              ? message.targetUrl
              : defaultExtUrl;

            const navigate = async (url) => {
              if (sender && sender.tab && sender.tab.id) {
                await chrome.tabs.update(sender.tab.id, { url });
              } else {
                await chrome.tabs.create({ url });
              }
            };

            try {
              await navigate(destUrl);
            } catch (e) {
              await navigate('chrome://extensions');
            }
            sendResponse({ success: true });
          } else {
            sendResponse({ success: false, error: 'Chưa mở khóa quản trị.' });
          }
          break;
        }

        // -- Unlock admin after verified meditation challenge (BUG-09 fix: require meditation)
        case 'unlockAdmin': {
          const { meditationPassedAt } = await chrome.storage.local.get('meditationPassedAt');
          if (meditationPassedAt && (Date.now() - meditationPassedAt < 15 * 60 * 1000)) {
            const until = Date.now() + 5 * 60 * 1000;
            await chrome.storage.local.set({ adminUnlockUntil: until });
            chrome.alarms.create('relockAdmin', { when: until });
            sendResponse({ success: true, until });
          } else {
            sendResponse({
              success: false,
              error: 'Chưa hoàn thành Khóa Tĩnh Tâm hoặc phiên đã hết hạn. Yêu cầu đọc kinh hoặc xác thực mật khẩu.'
            });
          }
          break;
        }

        // -- Lock admin immediately --------------------------------------------
        case 'lockAdmin': {
          await chrome.storage.local.set({ adminUnlockUntil: 0 });
          chrome.alarms.clear('relockAdmin');
          sendResponse({ success: true });
          break;
        }

        // -- Change password (BUG-10 fix: enforce lockout & attempts limit) -----
        case 'changePassword': {
          const lockout = await getLockoutState();
          if (lockout.isLockedOut) {
            sendResponse({
              success: false,
              lockedOut: true,
              remainingLockoutMs: lockout.remainingLockoutMs,
              error: 'Hệ thống đang bị khóa do nhập sai nhiều lần.'
            });
            break;
          }

          if (!message.newPassword || message.newPassword.length < 6) {
            sendResponse({ success: false, error: 'Mật khẩu mới phải có tối thiểu 6 ký tự.' });
            break;
          }

          const oldHash = await hashPassword(message.oldPassword);
          const stored = await chrome.storage.local.get('passwordHash');

          if (oldHash !== stored.passwordHash) {
            const failInfo = await recordFailedAttempt();
            sendResponse({
              success: false,
              lockedOut: failInfo.lockedOut,
              attemptsLeft: failInfo.attemptsLeft,
              error: `Mật khẩu cũ không đúng. Còn lại ${failInfo.attemptsLeft} lần thử.`
            });
          } else {
            const newHash = await hashPassword(message.newPassword);
            await chrome.storage.local.set({ passwordHash: newHash });
            await resetFailedAttempts();
            sendResponse({ success: true });
          }
          break;
        }

        // -- Update rules on demand -------------------------------------------
        case 'updateRulesNow': {
          try {
            const res = await fetchAndUpdateRules();
            sendResponse(res);
          } catch (updateErr) {
            sendResponse({ success: false, error: updateErr.message });
          }
          break;
        }

        // -- Get rules status (BUG-23 fix: staticCount: 30055) -----------------
        case 'getRulesStatus': {
          const { lastRulesUpdate = 0, remoteRulesCount = 0, customDomains = [] } = await chrome.storage.local.get([
            'lastRulesUpdate',
            'remoteRulesCount',
            'customDomains'
          ]);
          sendResponse({
            staticCount: 30055,
            remoteCount: remoteRulesCount,
            customCount: customDomains.length,
            lastUpdate: lastRulesUpdate
          });
          break;
        }

        // -- Get custom blocked domains ----------------------------------------
        case 'getCustomDomains': {
          const { customDomains } = await chrome.storage.local.get('customDomains');
          sendResponse({ domains: customDomains || [] });
          break;
        }

        // -- Add a custom domain (BUG-11 fix: validate domain & update DNR first)
        case 'addCustomDomain': {
          const rawDomain = (message.domain || '').trim().toLowerCase();
          const domainRegex = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;

          if (!domainRegex.test(rawDomain) || rawDomain.length < 3 || rawDomain.length > 253) {
            sendResponse({ success: false, error: 'Tên miền không hợp lệ (ví dụ: badsite.com).' });
            break;
          }

          const { customDomains: current = [] } = await chrome.storage.local.get('customDomains');
          if (current.includes(rawDomain)) {
            sendResponse({ success: true, message: 'Domain đã tồn tại trong danh sách.' });
            break;
          }

          const candidateList = [...current, rawDomain];
          try {
            await updateCustomBlockList(candidateList);
            await chrome.storage.local.set({ customDomains: candidateList });
            sendResponse({ success: true });
          } catch (dnrErr) {
            sendResponse({ success: false, error: dnrErr.message || 'Lỗi cập nhật quy tắc DNR.' });
          }
          break;
        }

        // -- Remove a custom domain --------------------------------------------
        case 'removeCustomDomain': {
          const { customDomains: curr = [] } = await chrome.storage.local.get('customDomains');
          const updated = curr.filter(d => d !== message.domain);
          try {
            await updateCustomBlockList(updated);
            await chrome.storage.local.set({ customDomains: updated });
            sendResponse({ success: true });
          } catch (dnrErr) {
            sendResponse({ success: false, error: dnrErr.message || 'Lỗi xóa quy tắc DNR.' });
          }
          break;
        }

        // -- Complete Meditation Challenge -------------------------------------
        case 'completeMeditationChallenge': {
          const until = Date.now() + 5 * 60 * 1000;
          await chrome.storage.local.set({
            adminUnlockUntil: until,
            meditationPassedAt: Date.now()
          });
          chrome.alarms.create('relockAdmin', { when: until });
          await resetFailedAttempts();
          sendResponse({ success: true, until });
          break;
        }

        // -- Reset password directly after completing Meditation Challenge -----
        case 'resetPasswordFromMeditation': {
          const { meditationPassedAt } = await chrome.storage.local.get('meditationPassedAt');
          if (meditationPassedAt && Date.now() - meditationPassedAt < 15 * 60 * 1000) {
            if (!message.newPassword || message.newPassword.length < 6) {
              sendResponse({ success: false, error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
            } else {
              const newHash = await hashPassword(message.newPassword);
              await chrome.storage.local.set({ passwordHash: newHash });
              await resetFailedAttempts();
              sendResponse({ success: true });
            }
          } else {
            sendResponse({
              success: false,
              error: 'Khóa Tĩnh Tâm chưa hoàn tất hoặc đã hết hiệu lực. Xin hãy hoàn thành 2 phương án thiền định trước.'
            });
          }
          break;
        }

        // -- Block Statistics & Discipline Streak (v1.1.0) ---------------------
        case 'getStats': {
          const stats = await getOrInitStats();
          sendResponse({ success: true, stats });
          break;
        }

        case 'recordBlockEvent': {
          const current = await getOrInitStats();
          const updated = {
            totalBlocked: (current.totalBlocked || 0) + 1,
            todayBlocked: (current.todayBlocked || 0) + 1,
            todayDate: current.todayDate,
            streakStartDate: current.streakStartDate,
            bestStreakDays: current.bestStreakDays
          };
          await chrome.storage.local.set({ blockStats: updated });
          sendResponse({
            success: true,
            stats: { ...updated, streakDays: current.streakDays }
          });
          break;
        }

        case 'resetStreak': {
          if (!message.password) {
            sendResponse({ success: false, error: 'Xác thực quản trị thất bại.' });
            break;
          }
          const inputHash = await hashPassword(message.password);
          const { passwordHash } = await chrome.storage.local.get('passwordHash');
          if (!passwordHash || inputHash !== passwordHash) {
            sendResponse({ success: false, error: 'Xác thực quản trị thất bại.' });
            break;
          }

          const current = await getOrInitStats();
          const today = getLocalDateStr();
          const updated = {
            totalBlocked: current.totalBlocked || 0,
            todayBlocked: current.todayBlocked || 0,
            todayDate: today,
            streakStartDate: today,
            bestStreakDays: Math.max(current.bestStreakDays || 1, current.streakDays || 1)
          };
          await chrome.storage.local.set({ blockStats: updated });
          sendResponse({
            success: true,
            stats: { ...updated, streakDays: 1 }
          });
          break;
        }

        // -- Get extension status ----------------------------------------------
        case 'getStatus': {
          const { adminUnlockUntil } = await chrome.storage.local.get('adminUnlockUntil');
          const lockout = await getLockoutState();
          sendResponse({
            isProtecting: true,
            adminUnlocked: Boolean(adminUnlockUntil && Date.now() < adminUnlockUntil),
            adminUnlockUntil: adminUnlockUntil || 0,
            isLockedOut: lockout.isLockedOut,
            attemptsLeft: lockout.attemptsLeft,
            remainingLockoutMs: lockout.remainingLockoutMs
          });
          break;
        }

        default:
          sendResponse({ error: 'Unknown action' });
      }
    } catch (err) {
      sendResponse({ error: err.message });
    }
  })();

  return true;
});