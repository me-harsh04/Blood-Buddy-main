// Register.js
(() => {
  const form = document.getElementById('registerForm');
  const nameInput = document.getElementById('name');
  const emailInput = document.getElementById('email');
  const pwdInput = document.getElementById('password');
  const pwBar = document.getElementById('pwBar');
  const pwHint = document.getElementById('pwHint');
  const togglePwd = document.getElementById('togglePwd');

  const nameError = document.getElementById('nameError');
  const emailError = document.getElementById('emailError');
  const passwordError = document.getElementById('passwordError');

  const successModal = document.getElementById('successModal');
  const modalClose = document.getElementById('modalClose');

  // Utility: email regex (simple, good enough client-side)
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // Password strength calculation
  function passwordStrength(password) {
    let score = 0;
    if (!password) return score;
    // length
    if (password.length >= 8) score += 1;
    if (password.length >= 12) score += 1;
    // variety
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score; // 0..5
  }

  function updatePwMeter(pwd) {
    const score = passwordStrength(pwd);
    const percent = (score / 5) * 100;
    pwBar.style.width = percent + '%';

    // Choose color by score by setting inline background (keeps CSS defaults)
    if (score <= 1) {
      pwBar.style.background = '#d62828'; // weak
      pwHint.textContent = 'Very weak — use 8+ chars, mix letters & numbers';
    } else if (score === 2) {
      pwBar.style.background = '#ff7b7b';
      pwHint.textContent = 'Weak — add uppercase or special char';
    } else if (score === 3) {
      pwBar.style.background = '#ffb86b';
      pwHint.textContent = 'Fair — add length or special characters';
    } else if (score === 4) {
      pwBar.style.background = '#9be564';
      pwHint.textContent = 'Good — strong password';
    } else {
      pwBar.style.background = '#2ca01c';
      pwHint.textContent = 'Excellent — very strong password';
    }
  }

  // Toggle password visibility
  togglePwd.addEventListener('click', () => {
    if (pwdInput.type === 'password') {
      pwdInput.type = 'text';
      togglePwd.innerHTML = '<i class="fa-solid fa-eye-slash"></i>';
      togglePwd.setAttribute('aria-label', 'Hide password');
    } else {
      pwdInput.type = 'password';
      togglePwd.innerHTML = '<i class="fa-solid fa-eye"></i>';
      togglePwd.setAttribute('aria-label', 'Show password');
    }
  });

  // Live password meter
  pwdInput.addEventListener('input', (e) => updatePwMeter(e.target.value));

  // Simple validation function
  function validate() {
    let ok = true;
    // name
    const name = nameInput.value.trim();
    if (name.length < 2) {
      nameError.textContent = 'Please enter your full name.';
      ok = false;
    } else {
      nameError.textContent = '';
    }

    // email
    const email = emailInput.value.trim();
    if (!isValidEmail(email)) {
      emailError.textContent = 'Please enter a valid email address.';
      ok = false;
    } else {
      emailError.textContent = '';
    }

    // password
    const pwd = pwdInput.value;
    const score = passwordStrength(pwd);
    if (score < 2) {
      passwordError.textContent = 'Password too weak. Use 8+ characters, mix letters & numbers.';
      ok = false;
    } else {
      passwordError.textContent = '';
    }

    return ok;
  }

  // Save user to localStorage (simulate backend)
  function saveUser({ name, email, password }) {
    // WARNING: password is stored in plain text in localStorage for demo only.
    // In production, never store raw passwords in client storage.
    const key = 'bb_users_v1';
    let users = [];
    try {
      users = JSON.parse(localStorage.getItem(key) || '[]');
      // prevent duplicate email
      if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        return { ok: false, message: 'An account with this email already exists.' };
      }
    } catch (e) {
      users = [];
    }
    users.push({
      id: Date.now(),
      name,
      email,
      password,
      createdAt: new Date().toISOString()
    });
    localStorage.setItem(key, JSON.stringify(users));
    return { ok: true };
  }

  // Show modal
  function showModal() {
    successModal.setAttribute('aria-hidden', 'false');
    // focus first actionable button for accessibility
    const firstBtn = successModal.querySelector('.modal-panel .btn');
    if (firstBtn) firstBtn.focus();
  }

  function hideModal() {
    successModal.setAttribute('aria-hidden', 'true');
  }

  modalClose.addEventListener('click', hideModal);
  successModal.addEventListener('click', (ev) => {
    if (ev.target === successModal) hideModal();
  });

  // Form submit handler
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      password: pwdInput.value
    };

    const res = saveUser(payload);
    if (!res.ok) {
      emailError.textContent = res.message || 'Could not save user.';
      return;
    }

    // show success and reset form
    showModal();
    form.reset();
    updatePwMeter('');
    pwBar.style.width = '0%';
    pwHint.textContent = 'Enter a password (min 8 characters)';
  });

  // Accessibility: close modal with Escape
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (successModal.getAttribute('aria-hidden') === 'false') hideModal();
    }
  });

  // Initialize meter
  updatePwMeter('');
})();
