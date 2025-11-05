(() => {
  const form = document.getElementById('loginForm');
  const emailInput = document.getElementById('loginEmail');
  const pwdInput = document.getElementById('loginPassword');
  const emailError = document.getElementById('loginEmailError');
  const pwdError = document.getElementById('loginPwdError');
  const togglePwd = document.getElementById('toggleLoginPwd');

  const modal = document.getElementById('loginSuccessModal');
  const closeModalBtn = document.getElementById('loginModalClose');
  const userName = document.getElementById('userName');

  // Show/Hide password
  togglePwd.addEventListener('click', () => {
    if (pwdInput.type === 'password') {
      pwdInput.type = 'text';
      togglePwd.innerHTML = '<i class="fa-solid fa-eye-slash"></i>';
    } else {
      pwdInput.type = 'password';
      togglePwd.innerHTML = '<i class="fa-solid fa-eye"></i>';
    }
  });

  // Fetch users from localStorage
  function getUsers() {
    try {
      return JSON.parse(localStorage.getItem('bb_users_v1')) || [];
    } catch {
      return [];
    }
  }

  // Validate and login
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = pwdInput.value;

    emailError.textContent = '';
    pwdError.textContent = '';

    if (!email) {
      emailError.textContent = 'Please enter your email.';
      return;
    }
    if (!password) {
      pwdError.textContent = 'Please enter your password.';
      return;
    }

    const users = getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

    if (!user) {
      pwdError.textContent = 'Invalid email or password.';
      return;
    }

    // Simulate session
    localStorage.setItem('bb_logged_in', JSON.stringify({ id: user.id, name: user.name, email: user.email }));

    userName.textContent = user.name;
    modal.setAttribute('aria-hidden', 'false');
  });

  // Close modal
  closeModalBtn.addEventListener('click', () => modal.setAttribute('aria-hidden', 'true'));
  modal.addEventListener('click', (ev) => {
    if (ev.target === modal) modal.setAttribute('aria-hidden', 'true');
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && modal.getAttribute('aria-hidden') === 'false')
      modal.setAttribute('aria-hidden', 'true');
  });

  // “Forgot Password” placeholder
  document.getElementById('forgotLink').addEventListener('click', (e) => {
    e.preventDefault();
    alert('Password reset feature coming soon!');
  });
})();
