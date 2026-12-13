// meditation.js - Logic for Shurangama Mantra & Ksitigarbha Sutra PDF Sanctuary
// Edge Adult Content Blocker - 2 Hours Per Stage (Stage 1: Chú Lăng Nghiêm -> Stage 2: Kinh Địa Tạng)

(function () {
  'use strict';

  // Each stage requires reading for 2 hours = 120 minutes = 7200 seconds
  const STAGE_DURATION_SECONDS = 7200;

  const STAGE1_CONFIG = {
    badge: 'Chặng 1/2: Chú Lăng Nghiêm',
    title: 'Chú Lăng Nghiêm (chu_lang_nghiem_version_2.pdf)',
    pdfLocal: 'chu_lang_nghiem_version_2.pdf#toolbar=1&navpanes=0',
    pdfOnline: 'https://www.daotranglienhoa.com/wp-content/uploads/2020/11/chu_lang_nghiem_version_2.pdf'
  };

  const STAGE2_CONFIG = {
    badge: 'Chặng 2/2: Kinh Địa Tạng',
    title: 'Kinh Địa Tạng (kinh_dia_tang.pdf)',
    pdfLocal: 'kinh_dia_tang.pdf#toolbar=1&navpanes=0',
    pdfOnline: 'https://www.daotranglienhoa.com/wp-content/uploads/2022/01/kinh_dia_tang.pdf'
  };

  // DOM Elements
  const lotusIcon = document.getElementById('lotusIcon');
  const currentStageBadge = document.getElementById('currentStageBadge');
  const stageDocumentTitle = document.getElementById('stageDocumentTitle');
  const countdownTimer = document.getElementById('countdownTimer');
  const statusBadge = document.getElementById('statusBadge');
  const statusText = document.getElementById('statusText');
  const soundToggleBtn = document.getElementById('soundToggleBtn');
  const externalPdfLink = document.getElementById('externalPdfLink');
  const tabWarning = document.getElementById('tabWarning');
  const intentNotice = document.getElementById('intentNotice');
  const intentNoticeText = document.getElementById('intentNoticeText');
  const closeIntentBtn = document.getElementById('closeIntentBtn');
  const pdfFrame = document.getElementById('pdfFrame');

  // Modals
  const stageTransitionModal = document.getElementById('stageTransitionModal');
  const continueToStage2Btn = document.getElementById('continueToStage2Btn');

  const finalCompleteModal = document.getElementById('finalCompleteModal');
  const unlockAdminBtn = document.getElementById('unlockAdminBtn');
  const unlockAdminMsg = document.getElementById('unlockAdminMsg');
  const modalNewPassword = document.getElementById('modalNewPassword');
  const modalConfirmPassword = document.getElementById('modalConfirmPassword');
  const saveNewPasswordBtn = document.getElementById('saveNewPasswordBtn');
  const modalPassMsg = document.getElementById('modalPassMsg');

  // State Variables
  let currentStage = 1; // 1 or 2
  let stage1Elapsed = 0;
  let stage2Elapsed = 0;
  let timerInterval = null;
  let isTabActive = !document.hidden;
  let soundEnabled = true;
  let audioCtx = null;
  let isStage1Done = false;
  let isStage2Done = false;

  // -------------------------------------------------------------------------
  // 1. Inspect URL parameters for Intent / Trigger Reason
  // -------------------------------------------------------------------------
  const urlParams = new URLSearchParams(window.location.search);
  const reason = urlParams.get('reason');

  if (reason === 'uninstall_attempt') {
    intentNotice.classList.remove('hidden');
    intentNoticeText.innerHTML =
      '🛡️ <strong>PHÁT HIỆN HÀNH VI CỐ TÌNH GỠ CÀI ĐẶT / VÀO EXTENSION SETTINGS:</strong> ' +
      'Để mở khóa trang Quản lý Extension, bạn BẮT BUỘC phải đọc tụng trọn vẹn: ' +
      '<strong>Chặng 1 (Chú Lăng Nghiêm 2 tiếng)</strong> ➔ <strong>Chặng 2 (Kinh Địa Tạng 2 tiếng)</strong>!';
  } else if (reason === 'change_password') {
    intentNotice.classList.remove('hidden');
    intentNoticeText.innerHTML =
      '🔑 <strong>YÊU CẦU ĐỔI MẬT KHẨU QUẢN TRỊ:</strong> ' +
      'Để đặt lại mật khẩu mới và tịnh hóa tâm thức, bạn cần hoàn thành: ' +
      '<strong>Chặng 1 (Chú Lăng Nghiêm 2 tiếng)</strong> ➔ <strong>Chặng 2 (Kinh Địa Tạng 2 tiếng)</strong>.';
  }

  if (closeIntentBtn) {
    closeIntentBtn.addEventListener('click', () => {
      intentNotice.classList.add('hidden');
    });
  }

  // -------------------------------------------------------------------------
  // 2. Web Audio API: Temple Bell & Singing Bowl Chimes
  // -------------------------------------------------------------------------
  function getAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playBellChime(frequency = 432, duration = 3.5) {
    if (!soundEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.connect(ctx.destination);
      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.exponentialRampToValueAtTime(0.35, now + 0.05);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(frequency, now);
      osc1.connect(masterGain);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(frequency * 2.01, now);
      const gain2 = ctx.createGain();
      gain2.gain.setValueAtTime(0.2, now);
      osc2.connect(gain2);
      gain2.connect(masterGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration);
      osc2.stop(now + duration);
    } catch (e) {
      // Audio autoplay policy fallback
    }
  }

  soundToggleBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggleBtn.textContent = soundEnabled ? '🔔 Chuông Thiền' : '🔕 Đã Tắt Chuông';
    if (soundEnabled) {
      playBellChime(528, 2.5);
    }
  });

  // -------------------------------------------------------------------------
  // 3. Timer & Display Formatter (hh:mm:ss)
  // -------------------------------------------------------------------------
  function formatHoursMinutesSeconds(totalSeconds) {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  function updateTimerDisplay() {
    const elapsed = currentStage === 1 ? stage1Elapsed : stage2Elapsed;
    const remaining = Math.max(0, STAGE_DURATION_SECONDS - elapsed);
    countdownTimer.textContent = formatHoursMinutesSeconds(remaining);

    if (remaining <= 0) {
      if (currentStage === 1 && !isStage1Done) {
        completeStage1();
      } else if (currentStage === 2 && !isStage2Done) {
        completeStage2();
      }
    }
  }

  function startTimer() {
    if (timerInterval) return;

    timerInterval = setInterval(() => {
      if (isTabActive) {
        if (currentStage === 1 && !isStage1Done) {
          stage1Elapsed += 1;
        } else if (currentStage === 2 && !isStage2Done) {
          stage2Elapsed += 1;
        }

        updateTimerDisplay();

        // Save progress to storage every 5 seconds
        const currentElapsed = currentStage === 1 ? stage1Elapsed : stage2Elapsed;
        if (currentElapsed % 5 === 0) {
          chrome.storage.local.set({
            meditationCurrentStage: currentStage,
            meditationStage1Elapsed: stage1Elapsed,
            meditationStage2Elapsed: stage2Elapsed
          });
        }

        // Periodic calming bell chime every 15 minutes (900 seconds)
        if (currentElapsed > 0 && currentElapsed % 900 === 0) {
          playBellChime(432, 4.0);
        }
      }
    }, 1000);
  }

  function pauseTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  // -------------------------------------------------------------------------
  // 4. Tab Visibility Detection (Anti-Tab Switch / Anti-Minimize)
  // -------------------------------------------------------------------------
  function handleVisibilityChange() {
    if (document.hidden) {
      isTabActive = false;
      pauseTimer();
      statusBadge.className = 'zen-badge paused';
      statusText.textContent = 'Đang Tạm Dừng (Rời Tab)';
      tabWarning.classList.remove('hidden');
    } else {
      isTabActive = true;
      statusBadge.className = 'zen-badge active';
      statusText.textContent = 'Tâm Đang Định';
      tabWarning.classList.add('hidden');
      startTimer();
    }
  }

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('blur', () => {
    isTabActive = false;
    pauseTimer();
    statusBadge.className = 'zen-badge paused';
    statusText.textContent = 'Đang Tạm Dừng (Mất Tiêu Điểm)';
    tabWarning.classList.remove('hidden');
  });
  window.addEventListener('focus', () => {
    isTabActive = true;
    statusBadge.className = 'zen-badge active';
    statusText.textContent = 'Tâm Đang Định';
    tabWarning.classList.add('hidden');
    startTimer();
  });

  // -------------------------------------------------------------------------
  // 5. Stage 1 Completion (2 Hours Chú Lăng Nghiêm) -> Modal Transition
  // -------------------------------------------------------------------------
  function completeStage1() {
    isStage1Done = true;
    pauseTimer();

    // Sacred Triple Chime
    playBellChime(528, 4.0);
    setTimeout(() => playBellChime(639, 4.0), 1200);
    setTimeout(() => playBellChime(432, 4.5), 2400);

    // Save stage 1 finished state
    chrome.storage.local.set({
      meditationStage1Elapsed: STAGE_DURATION_SECONDS,
      meditationStage1Done: true
    });

    // Reveal transition modal
    stageTransitionModal.classList.remove('hidden');
  }

  // Continue to Stage 2 Button
  continueToStage2Btn.addEventListener('click', () => {
    stageTransitionModal.classList.add('hidden');
    switchToStage2();
  });

  function switchToStage2() {
    currentStage = 2;
    stage2Elapsed = 0;

    // Update Top Toolbar UI
    currentStageBadge.textContent = STAGE2_CONFIG.badge;
    stageDocumentTitle.textContent = STAGE2_CONFIG.title;
    externalPdfLink.href = STAGE2_CONFIG.pdfOnline;

    // Switch PDF Viewer to Kinh Địa Tạng
    pdfFrame.src = STAGE2_CONFIG.pdfLocal;

    // Save to storage
    chrome.storage.local.set({
      meditationCurrentStage: 2,
      meditationStage2Elapsed: 0
    });

    updateTimerDisplay();
    startTimer();
    playBellChime(528, 3.0);
  }

  // -------------------------------------------------------------------------
  // 7. Stage 2 Completion (2 Hours Kinh Địa Tạng) -> Final Completion
  // -------------------------------------------------------------------------
  function completeStage2() {
    isStage2Done = true;
    pauseTimer();

    playBellChime(528, 5.0);
    setTimeout(() => playBellChime(639, 4.5), 1500);

    // Mark completion in storage & background
    chrome.runtime.sendMessage({ action: 'completeMeditationChallenge' });

    // Reveal final completion modal
    finalCompleteModal.classList.remove('hidden');
  }

  // Final Action 1: Unlock extension manager for 5 mins
  unlockAdminBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'unlockAdmin' }, (res) => {
      unlockAdminMsg.textContent = '🎉 Đã mở khóa quyền quản trị! Đang chuyển bạn đến edge://extensions...';
      unlockAdminMsg.className = 'action-feedback-msg success';
      unlockAdminMsg.classList.remove('hidden');

      setTimeout(() => {
        chrome.runtime.sendMessage({ action: 'openExtensionManager' });
      }, 1000);
    });
  });

  // Final Action 2: Direct password reset
  saveNewPasswordBtn.addEventListener('click', () => {
    const newPass = modalNewPassword.value.trim();
    const confirmPass = modalConfirmPassword.value.trim();

    if (!newPass || !confirmPass) {
      showModalPassMsg('Vui lòng nhập đầy đủ mật khẩu mới và xác nhận.', 'error');
      return;
    }

    if (newPass !== confirmPass) {
      showModalPassMsg('Mật khẩu xác nhận không trùng khớp.', 'error');
      return;
    }

    if (newPass.length < 6) {
      showModalPassMsg('Mật khẩu mới phải có tối thiểu 6 ký tự.', 'error');
      return;
    }

    chrome.runtime.sendMessage(
      { action: 'resetPasswordFromMeditation', newPassword: newPass },
      (res) => {
        if (res && res.success) {
          showModalPassMsg('🎉 Đổi mật khẩu quản trị thành công! Mật khẩu mới đã được lưu.', 'success');
          modalNewPassword.value = '';
          modalConfirmPassword.value = '';
          playBellChime(528, 3.0);
        } else {
          showModalPassMsg((res && res.error) || 'Lỗi khi đặt mật khẩu mới.', 'error');
        }
      }
    );
  });

  function showModalPassMsg(text, type) {
    modalPassMsg.textContent = text;
    modalPassMsg.className = `action-feedback-msg ${type}`;
    modalPassMsg.classList.remove('hidden');
  }

  // -------------------------------------------------------------------------
  // 8. Restore Saved Progress on Load
  // -------------------------------------------------------------------------
  chrome.storage.local.get(
    ['meditationCurrentStage', 'meditationStage1Elapsed', 'meditationStage2Elapsed', 'meditationStage1Done'],
    (data) => {
      if (data.meditationStage1Elapsed && typeof data.meditationStage1Elapsed === 'number') {
        stage1Elapsed = Math.min(STAGE_DURATION_SECONDS, data.meditationStage1Elapsed);
      }
      if (data.meditationStage2Elapsed && typeof data.meditationStage2Elapsed === 'number') {
        stage2Elapsed = Math.min(STAGE_DURATION_SECONDS, data.meditationStage2Elapsed);
      }

      if (data.meditationCurrentStage === 2 || (data.meditationStage1Done && stage1Elapsed >= STAGE_DURATION_SECONDS)) {
        currentStage = 2;
        isStage1Done = true;
        currentStageBadge.textContent = STAGE2_CONFIG.badge;
        stageDocumentTitle.textContent = STAGE2_CONFIG.title;
        externalPdfLink.href = STAGE2_CONFIG.pdfOnline;
        pdfFrame.src = STAGE2_CONFIG.pdfLocal;
      } else {
        currentStage = 1;
        currentStageBadge.textContent = STAGE1_CONFIG.badge;
        stageDocumentTitle.textContent = STAGE1_CONFIG.title;
        externalPdfLink.href = STAGE1_CONFIG.pdfOnline;
        pdfFrame.src = STAGE1_CONFIG.pdfLocal;
      }

      updateTimerDisplay();
      startTimer();
    }
  );
})();