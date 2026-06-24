document.addEventListener('DOMContentLoaded', () => {
  // If already logged in, go to feed
  if (isLoggedIn()) {
    window.location.href = 'index.html';
    return;
  }

  const page = document.body.querySelector('#login-btn, #register-btn');
  if (!page) return;

  // ── Login page ──────────────────────────────────────────
  const loginBtn = document.getElementById('login-btn');
  if (loginBtn) {
    loginBtn.addEventListener('click', async () => {
      const username = document.getElementById('username').value.trim();
      const password = document.getElementById('password').value;

      if (!username || !password) {
        showAlert('alert-box', 'Please fill in all fields.');
        return;
      }

      loginBtn.disabled = true;
      loginBtn.textContent = 'Logging in...';
      clearAlert('alert-box');

      try {
        const data = await Auth.login(username, password);
        setAuth(data.token, data.user);
        window.location.href = 'index.html';
      } catch (err) {
        showAlert('alert-box', err.message);
        loginBtn.disabled = false;
        loginBtn.textContent = 'Log in';
      }
    });

    // Allow Enter key to submit
    document.addEventListener('keydown', e => {
      if (e.key === 'Enter') loginBtn.click();
    });
  }

  // ── Register page ───────────────────────────────────────
  const registerBtn = document.getElementById('register-btn');
  if (registerBtn) {
    registerBtn.addEventListener('click', async () => {
      const username = document.getElementById('username').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const password2 = document.getElementById('password2').value;

      if (!username || !email || !password || !password2) {
        showAlert('alert-box', 'Please fill in all fields.');
        return;
      }

      if (password !== password2) {
        showAlert('alert-box', 'Passwords do not match.');
        return;
      }

      if (password.length < 6) {
        showAlert('alert-box', 'Password must be at least 6 characters.');
        return;
      }

      registerBtn.disabled = true;
      registerBtn.textContent = 'Creating account...';
      clearAlert('alert-box');

      try {
        const data = await Auth.register(username, email, password, password2);
        setAuth(data.token, data.user);
        window.location.href = 'index.html';
      } catch (err) {
        showAlert('alert-box', err.message);
        registerBtn.disabled = false;
        registerBtn.textContent = 'Create account';
      }
    });
  }
});
