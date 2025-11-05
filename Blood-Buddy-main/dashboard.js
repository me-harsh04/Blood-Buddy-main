/* dashboard.js
   Uses localStorage keys:
   - bb_logged_in (session)
   - bb_users_v1 (users)
   - bb_donations_v1 (array of donations objects {userId, date, units, notes, id})
   - bb_hospitals_v1 (array of hospitals)
*/
(() => {
  const MIN_DAYS_BETWEEN = 90; // eligibility rule used (illustrative)

  // Elements
  const logoutBtn = document.getElementById('logoutBtn');
  const profileCard = document.getElementById('profileCard');
  const statTotalDonations = document.getElementById('statTotalDonations');
  const statLastDonation = document.getElementById('statLastDonation');
  const statNextEligible = document.getElementById('statNextEligible');
  const statHospitalsCount = document.getElementById('statHospitalsCount');

  const donationTable = document.getElementById('donationTable').querySelector('tbody');
  const donationSearch = document.getElementById('donationSearch');
  const hospitalsTable = document.getElementById('hospitalsTable').querySelector('tbody');
  const hospitalSearch = document.getElementById('hospitalSearch');

  // Modals
  const modalEditProfile = document.getElementById('modalEditProfile');
  const modalAddDonation = document.getElementById('modalAddDonation');
  const modalHospital = document.getElementById('modalHospital');
  const modalEligibility = document.getElementById('modalEligibility');
  const toast = document.getElementById('toast');

  // Forms
  const editProfileForm = document.getElementById('editProfileForm');
  const addDonationForm = document.getElementById('addDonationForm');
  const hospitalForm = document.getElementById('hospitalForm');
  const eligForm = document.getElementById('eligForm');

  // Input fields
  const pf_name = document.getElementById('pf_name');
  const pf_bg = document.getElementById('pf_bg');
  const pf_city = document.getElementById('pf_city');
  const pf_phone = document.getElementById('pf_phone');

  const don_date = document.getElementById('don_date');
  const don_units = document.getElementById('don_units');
  const don_notes = document.getElementById('don_notes');

  const h_name = document.getElementById('h_name');
  const h_city = document.getElementById('h_city');
  const h_contact = document.getElementById('h_contact');
  const h_type = document.getElementById('h_type');
  const hospital_id = document.getElementById('hospital_id');

  const eligResult = document.getElementById('eligResult');

  // Buttons
  const openEditProfile = document.getElementById('openEditProfile');
  const openAddDonation = document.getElementById('openAddDonation');
  const openHospitals = document.getElementById('openHospitals');
  const openEligibility = document.getElementById('openEligibility');
  const addDonationBtn = document.getElementById('addDonationBtn');
  const addHospitalBtn = document.getElementById('addHospitalBtn');

  // Helpers: storage
  function readJSON(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch {
      return fallback;
    }
  }
  function writeJSON(key, obj) {
    localStorage.setItem(key, JSON.stringify(obj));
  }

  // Session check
  const session = readJSON('bb_logged_in', null);
  if (!session || !session.id) {
    // redirect to login
    window.location.href = 'Login.html';
    return;
  }

  const currentUser = (() => {
    const users = readJSON('bb_users_v1', []);
    return users.find(u => u.id === session.id) || { id: session.id, name: session.name, email: session.email };
  })();

  // Initialize UI
  function renderProfile() {
    const initials = (currentUser.name || 'U').split(' ').map(s => s[0]).slice(0,2).join('').toUpperCase();
    profileCard.innerHTML = `
      <div class="profile-row">
        <div class="avatar">${initials}</div>
        <div>
          <h3>${currentUser.name || 'User'}</h3>
          <div class="profile-meta">
            <div>${currentUser.email}</div>
            <div class="muted">${currentUser.bloodGroup ? 'Blood group: ' + currentUser.bloodGroup : ''}</div>
            <div class="muted">${currentUser.city ? currentUser.city : ''}</div>
          </div>
        </div>
      </div>
    `;
  }

  // Donations
  function getDonations() {
    return readJSON('bb_donations_v1', []).filter(d => d.userId === currentUser.id)
      .sort((a,b) => new Date(b.date) - new Date(a.date));
  }

  function renderDonations(filter = '') {
    const rows = [];
    const donations = getDonations();
    const filtered = donations.filter(d => {
      const q = filter.trim().toLowerCase();
      if (!q) return true;
      return (d.notes || '').toLowerCase().includes(q) || d.date.includes(q);
    });
    donationTable.innerHTML = '';
    if (filtered.length === 0) {
      donationTable.innerHTML = '<tr><td colspan="4" class="muted">No donations recorded.</td></tr>';
      return;
    }
    filtered.forEach(d => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${d.date}</td>
        <td>${d.units}</td>
        <td>${escapeHtml(d.notes || '')}</td>
        <td>
          <button class="small-btn" data-id="${d.id}" data-action="delete">Delete</button>
        </td>
      `;
      donationTable.appendChild(tr);
    });
  }

  function getLastDonation() {
    const donations = getDonations();
    if (donations.length === 0) return null;
    return donations[0];
  }

  function computeNextEligible(lastDonationDate) {
    if (!lastDonationDate) return 'Now';
    const last = new Date(lastDonationDate);
    const next = new Date(last);
    next.setDate(next.getDate() + MIN_DAYS_BETWEEN);
    return next.toISOString().slice(0,10);
  }

  // Hospitals
  function getHospitals() {
    return readJSON('bb_hospitals_v1', []);
  }

  function renderHospitals(filter = '') {
    const list = getHospitals();
    const q = filter.trim().toLowerCase();
    hospitalsTable.innerHTML = '';
    const filtered = list.filter(h => {
      if (!q) return true;
      return (h.name || '').toLowerCase().includes(q) ||
             (h.city || '').toLowerCase().includes(q) ||
             (h.contact || '').toLowerCase().includes(q);
    });
    if (filtered.length === 0) {
      hospitalsTable.innerHTML = '<tr><td colspan="6" class="muted">No hospitals saved.</td></tr>';
      statHospitalsCount.textContent = 0;
      return;
    }
    filtered.forEach(h => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${escapeHtml(h.name)}</td>
        <td>${escapeHtml(h.city || '')}</td>
        <td>${escapeHtml(h.contact || '')}</td>
        <td>${escapeHtml(h.type || '')}</td>
        <td>${h.contacted ? 'Yes' : 'No'}</td>
        <td>
          <button class="small-btn" data-id="${h.id}" data-action="edit">Edit</button>
          <button class="small-btn" data-id="${h.id}" data-action="toggle">Toggle Contacted</button>
          <button class="small-btn" data-id="${h.id}" data-action="delete">Delete</button>
        </td>
      `;
      hospitalsTable.appendChild(tr);
    });
    statHospitalsCount.textContent = list.length;
  }

  // Utilities
  function escapeHtml(str) {
    return String(str).replace(/[&<>"'`]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;', '`':'&#96;'})[s]);
  }

  function showToast(msg, timeout=2500) {
    toast.textContent = msg;
    toast.setAttribute('aria-hidden','false');
    setTimeout(()=> toast.setAttribute('aria-hidden','true'), timeout);
  }

  // Form actions
  openEditProfile.addEventListener('click', () => {
    pf_name.value = currentUser.name || '';
    pf_bg.value = currentUser.bloodGroup || '';
    pf_city.value = currentUser.city || '';
    pf_phone.value = currentUser.phone || '';
    openModal(modalEditProfile);
  });

  editProfileForm.addEventListener('submit', (e) => {
    e.preventDefault();
    // update local user object and localStorage users array
    const users = readJSON('bb_users_v1', []);
    const idx = users.findIndex(u => u.id === currentUser.id);
    const updated = Object.assign({}, currentUser, {
      name: pf_name.value.trim(),
      bloodGroup: pf_bg.value,
      city: pf_city.value.trim(),
      phone: pf_phone.value.trim()
    });
    if (idx >= 0) users[idx] = updated;
    writeJSON('bb_users_v1', users);
    // update session
    const sess = readJSON('bb_logged_in', {});
    sess.name = updated.name;
    writeJSON('bb_logged_in', sess);
    Object.assign(currentUser, updated);
    renderProfile();
    closeModal(modalEditProfile);
    showToast('Profile updated');
  });

  // Add donation
  openAddDonation.addEventListener('click', () => {
    don_date.value = new Date().toISOString().slice(0,10);
    don_units.value = 1;
    don_notes.value = '';
    openModal(modalAddDonation);
  });
  addDonationBtn.addEventListener('click', () => openAddDonation.click());

  addDonationForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const date = don_date.value;
    const units = parseInt(don_units.value,10) || 1;
    const notes = don_notes.value.trim();
    const id = Date.now() + Math.floor(Math.random()*999);
    const all = readJSON('bb_donations_v1', []);
    all.push({ id, userId: currentUser.id, date, units, notes });
    writeJSON('bb_donations_v1', all);
    renderDonations(donationSearch.value);
    updateStats();
    closeModal(modalAddDonation);
    showToast('Donation saved');
  });

  // Donation row actions
  donationTable.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    if (action === 'delete') {
      if (!confirm('Delete this donation?')) return;
      let all = readJSON('bb_donations_v1', []);
      all = all.filter(d => String(d.id) !== String(id));
      writeJSON('bb_donations_v1', all);
      renderDonations(donationSearch.value);
      updateStats();
      showToast('Donation removed');
    }
  });

  donationSearch.addEventListener('input', (e) => {
    renderDonations(e.target.value);
  });

  // Hospitals
  addHospitalBtn.addEventListener('click', () => {
    hospital_id.value = '';
    h_name.value = '';
    h_city.value = '';
    h_contact.value = '';
    h_type.value = '';
    document.getElementById('hospitalModalTitle').textContent = 'Add Hospital';
    openModal(modalHospital);
  });
  openHospitals.addEventListener('click', () => {
    // scroll into hospitals section
    document.getElementById('hospitalsTable').scrollIntoView({ behavior: 'smooth' });
  });

  hospitalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    let all = readJSON('bb_hospitals_v1', []);
    const id = hospital_id.value ? hospital_id.value : (Date.now() + Math.floor(Math.random()*999));
    const obj = {
      id,
      name: h_name.value.trim(),
      city: h_city.value.trim(),
      contact: h_contact.value.trim(),
      type: h_type.value.trim(),
      contacted: false
    };
    const idx = all.findIndex(h => String(h.id) === String(id));
    if (idx >= 0) all[idx] = Object.assign(all[idx], obj);
    else all.push(obj);
    writeJSON('bb_hospitals_v1', all);
    renderHospitals(hospitalSearch.value);
    closeModal(modalHospital);
    showToast('Hospital saved');
  });

  hospitalsTable.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    let all = readJSON('bb_hospitals_v1', []);
    const idx = all.findIndex(h => String(h.id) === String(id));
    if (idx === -1) return;
    if (action === 'edit') {
      const h = all[idx];
      hospital_id.value = h.id;
      h_name.value = h.name;
      h_city.value = h.city;
      h_contact.value = h.contact;
      h_type.value = h.type;
      document.getElementById('hospitalModalTitle').textContent = 'Edit Hospital';
      openModal(modalHospital);
      return;
    }
    if (action === 'toggle') {
      all[idx].contacted = !all[idx].contacted;
      writeJSON('bb_hospitals_v1', all);
      renderHospitals(hospitalSearch.value);
      showToast('Hospital updated');
      return;
    }
    if (action === 'delete') {
      if (!confirm('Delete this hospital?')) return;
      all.splice(idx,1);
      writeJSON('bb_hospitals_v1', all);
      renderHospitals(hospitalSearch.value);
      showToast('Hospital removed');
      return;
    }
  });

  hospitalSearch.addEventListener('input', (e) => {
    renderHospitals(e.target.value);
  });

  // Eligibility
  openEligibility.addEventListener('click', () => {
    eligForm.reset();
    eligResult.innerHTML = '';
    openModal(modalEligibility);
  });

  eligForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('elig_name').value.trim();
    const age = parseInt(document.getElementById('elig_age').value,10);
    const weight = parseFloat(document.getElementById('elig_weight').value);
    const last = document.getElementById('elig_last').value;

    const reasons = [];
    let eligible = true;
    if (isNaN(age) || age < 18) { eligible = false; reasons.push('Age must be at least 18'); }
    if (isNaN(weight) || weight < 50) { eligible = false; reasons.push('Weight must be at least 50 kg'); }
    if (last) {
      const lastDate = new Date(last);
      const diffDays = Math.floor((Date.now() - lastDate.getTime()) / (1000*60*60*24));
      if (diffDays < MIN_DAYS_BETWEEN) {
        eligible = false;
        reasons.push(`Last donation was ${diffDays} days ago — need ≥ ${MIN_DAYS_BETWEEN} days`);
      }
    }
    // Render result
    eligResult.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'card';
    wrap.style.padding = '12px';
    if (eligible) {
      wrap.innerHTML = `<strong>Eligible</strong><div class="muted">${name ? escapeHtml(name) + ' appears eligible.' : 'Appears eligible.'}</div>`;
    } else {
      wrap.innerHTML = `<strong style="color:#b22222">Not eligible</strong><ul>${reasons.map(r => '<li>' + escapeHtml(r) + '</li>').join('')}</ul>`;
    }
    eligResult.appendChild(wrap);
  });

  // Update stats
  function updateStats() {
    const donations = getDonations();
    statTotalDonations.textContent = donations.reduce((s,d)=> s + (Number(d.units)||0), 0);
    const last = getLastDonation();
    if (last) {
      statLastDonation.textContent = last.date;
      statNextEligible.textContent = computeNextEligible(last.date);
    } else {
      statLastDonation.textContent = '—';
      statNextEligible.textContent = 'Now';
    }
    statHospitalsCount.textContent = getHospitals().length || 0;
  }

  // Modals helpers
  function openModal(modal) {
    modal.setAttribute('aria-hidden','false');
    const firstInput = modal.querySelector('input,select,button');
    if (firstInput) firstInput.focus();
  }
  function closeModal(modal) {
    modal.setAttribute('aria-hidden','true');
  }
  // close buttons
  document.querySelectorAll('[data-close]').forEach(b => {
    b.addEventListener('click', (ev) => {
      const modal = ev.target.closest('.modal');
      if (modal) closeModal(modal);
    });
  });
  document.querySelectorAll('.modal-close').forEach(b => {
    b.addEventListener('click', (ev) => {
      const modal = ev.target.closest('.modal');
      if (modal) closeModal(modal);
    });
  });
  // click outside to close
  document.querySelectorAll('.modal').forEach(m => {
    m.addEventListener('click', (ev) => {
      if (ev.target === m) closeModal(m);
    });
  });
  // Esc to close
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      document.querySelectorAll('.modal[aria-hidden="false"]').forEach(m => closeModal(m));
    }
  });

  // Logout
  logoutBtn.addEventListener('click', () => {
    if (!confirm('Logout?')) return;
    localStorage.removeItem('bb_logged_in');
    window.location.href = 'Login.html';
  });

  // Initialization
  function init() {
    renderProfile();
    renderDonations('');
    renderHospitals('');
    updateStats();
  }

  init();
})();
