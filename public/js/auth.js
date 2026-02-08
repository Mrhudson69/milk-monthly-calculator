let confirmationResult = null;

// Setup invisible reCAPTCHA
window.addEventListener('DOMContentLoaded', () => {
  window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier('recaptcha-container', {
    size: 'invisible',
  });
});

function showStep(stepId) {
  document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
  document.getElementById(stepId).classList.add('active');
}

function showMsg(text, type) {
  const msgEl = document.getElementById('msg');
  msgEl.textContent = text;
  msgEl.className = 'msg ' + type;
  msgEl.style.display = 'block';
}

function hideMsg() {
  document.getElementById('msg').style.display = 'none';
}

async function sendOTP() {
  hideMsg();
  const phone = document.getElementById('phoneInput').value.trim();
  if (!phone || phone.length < 10) {
    showMsg('Please enter a valid 10-digit mobile number', 'error');
    return;
  }

  const fullPhone = '+91' + phone.replace(/\D/g, '').slice(-10);
  const btn = document.getElementById('btnSendOtp');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Sending...';

  try {
    confirmationResult = await auth.signInWithPhoneNumber(fullPhone, window.recaptchaVerifier);
    showStep('step-otp');
    showMsg('OTP sent to ' + fullPhone, 'success');
  } catch (err) {
    showMsg('Failed to send OTP: ' + err.message, 'error');
    // Reset reCAPTCHA on error
    window.recaptchaVerifier.render().then(widgetId => {
      grecaptcha.reset(widgetId);
    });
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Send OTP (OTP भेजें)';
  }
}

async function verifyOTP() {
  hideMsg();
  const code = document.getElementById('otpInput').value.trim();
  if (!code || code.length !== 6) {
    showMsg('Please enter the 6-digit OTP', 'error');
    return;
  }

  const btn = document.getElementById('btnVerifyOtp');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Verifying...';

  try {
    const result = await confirmationResult.confirm(code);
    const idToken = await result.user.getIdToken();

    // Check if user exists in our DB
    const res = await fetch('/api/auth/verify-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    const data = await res.json();

    if (data.exists) {
      // Existing user — go to dashboard
      window.location.href = '/dashboard.html';
    } else {
      // New user — go to registration
      window.location.href = '/register.html';
    }
  } catch (err) {
    showMsg('Invalid OTP. Please try again.', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Verify (सत्यापित करें)';
  }
}
