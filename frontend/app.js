import { sendRequest } from './api.js';

let selectedClaimItemId = null;

function syncSessionUI() {
  const account = JSON.parse(localStorage.getItem('saitrack_user'));
  document.querySelectorAll('.member-link').forEach(el => el.classList.toggle('hidden', !account));
  document.querySelectorAll('.staff-link').forEach(el => el.classList.toggle('hidden', account?.role !== 'admin'));
  document.getElementById('signin-tab').classList.toggle('hidden', !!account);
  document.getElementById('signout-btn').classList.toggle('hidden', !account);
  document.getElementById('active-user-label').textContent = account
    ? (account.role === 'admin' ? 'Admin' : `${account.name} (${account.role})`)
    : 'Guest Visitor';
}

window.switchView = (viewName, btnEl = null) => {
  ['feed', 'post', 'cabinet', 'control', 'access'].forEach(v => {
    document.getElementById(`view-${v}`).classList.add('hidden');
  });
  document.getElementById(`view-${viewName}`).classList.remove('hidden');

  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');

  if (viewName === 'feed') fetchDirectory();
  if (viewName === 'cabinet') loadMyActivity();
  if (viewName === 'control') loadWardenConsole();
};

window.fetchDirectory = async () => {
  const keyword = document.getElementById('q-keyword').value;
  const listingType = document.getElementById('q-type').value;
  const building = document.getElementById('q-building').value;
  const category = document.getElementById('q-category').value;
  const order = document.getElementById('q-order').value;

  const qs = new URLSearchParams({ keyword, listingType, building, category, order });
  const records = await sendRequest(`/items?${qs.toString()}`);

  const container = document.getElementById('directory-cards');
  container.innerHTML = records.map(rec => `
    <article class="item-card">
      <img src="${rec.imageUrl}" alt="${rec.title}" />
      <div class="card-body">
        <span class="pill ${rec.type === 'Lost' ? 'pill-lost' : 'pill-found'}">${rec.type.toUpperCase()} • ${rec.status}</span>
        <h3>${rec.title}</h3>
        <p class="meta-row">📍 ${rec.location} &nbsp;|&nbsp; 🗂️ ${rec.category}</p>
        <p class="meta-row">📅 ${rec.date}</p>
        <p class="subtext">${rec.description}</p>
        ${rec.status === 'Open' ? `<button class="btn-emerald" style="margin-top:auto" onclick="openClaimModal('${rec._id}', '${rec.title}')">Request Claim</button>` : ''}
      </div>
    </article>
  `).join('');
};

window.openClaimModal = (id, title) => {
  if (!localStorage.getItem('saitrack_user')) {
    alert('Please sign in first to claim an item.');
    return switchView('access');
  }
  selectedClaimItemId = id;
  document.getElementById('modal-item-title').textContent = `Item: ${title}`;
  document.getElementById('claim-modal').classList.remove('hidden');
};

window.closeClaimModal = () => {
  selectedClaimItemId = null;
  document.getElementById('claim-proof-input').value = '';
  document.getElementById('claim-modal').classList.add('hidden');
};

window.confirmClaim = async () => {
  const proofDescription = document.getElementById('claim-proof-input').value.trim();
  if (!proofDescription) return alert('Please describe your proof of ownership.');

  try {
    await sendRequest('/claims', 'POST', { itemId: selectedClaimItemId, proofDescription });
    closeClaimModal();
    alert('Claim submitted for Warden verification!');
  } catch (err) {
    alert(err.message);
  }
};

document.getElementById('signin-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const email = document.getElementById('in-email').value;
    const password = document.getElementById('in-pass').value;
    const res = await sendRequest('/auth/login', 'POST', { email, password });

    localStorage.setItem('saitrack_token', res.token);
    localStorage.setItem('saitrack_user', JSON.stringify(res.user));
    syncSessionUI();
    switchView('feed', document.querySelector('[data-view="feed"]'));
  } catch (err) {
    alert(err.message);
  }
});

document.getElementById('signup-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const name = document.getElementById('up-name').value;
    const email = document.getElementById('up-email').value;
    const password = document.getElementById('up-pass').value;
    await sendRequest('/auth/register', 'POST', { name, email, password });
    alert('Account created! Please sign in.');
    e.target.reset();
  } catch (err) {
    alert(err.message);
  }
});

document.getElementById('listing-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const payload = {
      type: document.getElementById('f-type').value,
      category: document.getElementById('f-category').value,
      title: document.getElementById('f-title').value,
      location: document.getElementById('f-building').value,
      date: document.getElementById('f-date').value,
      imageUrl: document.getElementById('f-image').value,
      description: document.getElementById('f-desc').value
    };
    const res = await sendRequest('/items', 'POST', payload);
    alert(res.duplicateAlert ? `Listing Published!\n\n⚠️ ALERT: ${res.duplicateAlert}` : 'Listing Published Successfully!');
    e.target.reset();
    switchView('feed', document.querySelector('[data-view="feed"]'));
  } catch (err) {
    alert(err.message);
  }
});

async function loadMyActivity() {
  const mine = await sendRequest('/items/my-items');
  document.getElementById('user-listings').innerHTML = mine.map(i => `
    <div class="item-card"><div class="card-body">
      <h4>${i.title} (${i.type})</h4>
      <p class="meta-row">Building: ${i.location} | Status: <strong>${i.status}</strong></p>
      <button class="btn-red" onclick="removeListing('${i._id}')">Remove Listing</button>
    </div></div>
  `).join('');

  const claims = await sendRequest('/claims/my-claims');
  document.getElementById('user-claims').innerHTML = claims.map(c => `
    <div class="item-card"><div class="card-body">
      <h4>${c.item?.title || 'Item Removed'}</h4>
      <p class="subtext">Proof: ${c.proofDescription}</p>
      <p class="meta-row">Decision: <strong>${c.status}</strong></p>
      <button class="btn-red" style="margin-top:0.5rem" onclick="removeClaim('${c._id}')">Delete Claim</button>
    </div></div>
  `).join('');
}

window.removeListing = async (id) => {
  try {
    await sendRequest(`/items/${id}`, 'DELETE');
    loadMyActivity();
  } catch (err) {
    alert(err.message);
  }
};

window.removeClaim = async (id) => {
  try {
    await sendRequest(`/claims/${id}`, 'DELETE');
    loadMyActivity();
  } catch (err) {
    alert(err.message);
  }
};

async function loadWardenConsole() {
  const items = await sendRequest('/items');
  const claims = await sendRequest('/claims');

  document.getElementById('kpi-strip').innerHTML = `
    <div class="kpi-card">Total Records<span>${items.length}</span></div>
    <div class="kpi-card">Recovered Items<span>${items.filter(i => i.status === 'Resolved').length}</span></div>
    <div class="kpi-card">Awaiting Review<span>${claims.filter(c => c.status === 'Pending').length}</span></div>
  `;

  document.getElementById('warden-claims').innerHTML = claims.map(c => `
    <div class="item-card"><div class="card-body">
      <h4>${c.item?.title} (${c.item?.type})</h4>
      <p class="meta-row">Student: ${c.claimant?.name}</p>
      <p class="subtext">Proof: ${c.proofDescription}</p>
      <p class="meta-row">Status: <strong>${c.status}</strong></p>
      ${c.status === 'Pending' ? `
        <div class="two-col" style="margin-top:0.5rem">
          <button class="btn-emerald" onclick="decideClaim('${c._id}', 'Approved')">Approve</button>
          <button class="btn-red" onclick="decideClaim('${c._id}', 'Rejected')">Reject</button>
        </div>
      ` : ''}
    </div></div>
  `).join('');
}

window.decideClaim = async (id, status) => {
  await sendRequest(`/claims/${id}`, 'PUT', { status });
  loadWardenConsole();
};

window.signOutUser = () => {
  localStorage.removeItem('saitrack_token');
  localStorage.removeItem('saitrack_user');
  syncSessionUI();
  switchView('feed', document.querySelector('[data-view="feed"]'));
};

syncSessionUI();
fetchDirectory();