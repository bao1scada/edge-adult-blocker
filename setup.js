// setup.js — First-run password setup for PureWeb

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('setupForm');
  const passwordInput = document.getElementById('password');
  const confirmInput = document.getElementById('confirmPassword');
  const togglePass1 = document.getElementById('togglePass1');
  const togglePass2 = document.getElementById('togglePass2');
  const valLen = document.getElementById('valLen');
  const valMatch = document.getElementById('valMatch');
  const setupMsg = document.getElementById('setupMsg');
  const submitBtn = document.getElementById('submitBtn');
  const setupFormSection = document.getElementById('setupFormSection');
  const successSection = document.getElementById('successSection');
  const finishBtn = document.getElementById('finishBtn');

  // Check if setup is already done
  chrome.runtime.sendMessage({ action: 'checkSetupStatus' }, (response) => {
    if (response && response.isConfigured) {
      setupFormSection.innerHTML = `
        <div style="text-align: center; padding: 20px 0;">
          <div style="font-size: 48px; margin-bottom: 12px;">🔒</div>
          <h2 style="font-size: 20px; color: #a5b4fc; margin-bottom: 8px;">Mật Khẩu Đã Được Thiết Lập</h2>
          <p style="font-size: 14px; color: #cbd5e1; margin-bottom: 20px;">
            Extension này đã được cài đặt mật khẩu quản trị trước đó. Để thay đổi mật khẩu hoặc mở khóa, vui lòng mở biểu tượng PureWeb trên thanh công cụ trình duyệt.
          </p>
          <button type="button" class="btn btn-primary" id="closeSetupTabBtn">Đóng tab này</button>
        </div>
      `;
      const closeBtn = document.getElementById('closeSetupTabBtn');
      if (closeBtn) {
        closeBtn.addEventListener('click', () => window.close());
      }
    }
  });

  // Toggle password visibility
  function setupToggle(btn, input) {
    btn.addEventListener('click', () => {
      const isPass = input.type === 'password';
      input.type = isPass ? 'text' : 'password';
      btn.textContent = isPass ? '🙈' : '👁️';
    });
  }
  setupToggle(togglePass1, passwordInput);
  setupToggle(togglePass2, confirmInput);

  // Live validation
  function validate() {
    const p1 = passwordInput.value;
    const p2 = confirmInput.value;

    const isLenValid = p1.length >= 6;
    const isMatchValid = p1.length > 0 && p1 === p2;

    if (isLenValid) {
      valLen.classList.add('valid');
      valLen.textContent = '✅ Tối thiểu 6 ký tự';
    } else {
      valLen.classList.remove('valid');
      valLen.textContent = '❌ Tối thiểu 6 ký tự (hiện có: ' + p1.length + ')';
    }

    if (isMatchValid) {
      valMatch.classList.add('valid');
      valMatch.textContent = '✅ Hai mật khẩu trùng khớp nhau';
    } else {
      valMatch.classList.remove('valid');
      valMatch.textContent = '❌ Hai mật khẩu trùng khớp nhau';
    }

    return isLenValid && isMatchValid;
  }

  passwordInput.addEventListener('input', validate);
  confirmInput.addEventListener('input', validate);

  // Form submit
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    setupMsg.className = 'msg';
    setupMsg.textContent = '';

    const p1 = passwordInput.value.trim();
    const p2 = confirmInput.value.trim();

    if (p1.length < 6) {
      setupMsg.textContent = 'Mật khẩu phải có tối thiểu 6 ký tự!';
      setupMsg.className = 'msg error';
      return;
    }

    if (p1 !== p2) {
      setupMsg.textContent = 'Xác nhận mật khẩu không trùng khớp!';
      setupMsg.className = 'msg error';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ Đang lưu mật khẩu...';

    chrome.runtime.sendMessage({
      action: 'setInitialPassword',
      password: p1
    }, (response) => {
      if (response && response.success) {
        setupFormSection.classList.add('hidden');
        successSection.classList.remove('hidden');
      } else {
        submitBtn.disabled = false;
        submitBtn.textContent = '🔒 Kích Hoạt Mật Khẩu & Bắt Đầu Bảo Vệ';
        setupMsg.textContent = (response && response.error) || 'Lỗi khi lưu mật khẩu. Vui lòng thử lại!';
        setupMsg.className = 'msg error';
      }
    });
  });

  if (finishBtn) {
    finishBtn.addEventListener('click', () => {
      window.close();
      // Fallback if window.close is prevented by browser
      setTimeout(() => {
        window.location.href = 'https://www.google.com';
      }, 300);
    });
  }
});