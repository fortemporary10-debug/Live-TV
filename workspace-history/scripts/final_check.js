
const ICONS = ['🔨','🔧','🪛','📏','⚙️','🦺','🥽','🧰','🔋','📐','🧪','🧲','🪚','🛠️','⚡','📦','🔩','🗜️','🧯','🔍'];
let tools = [];
let categories = [];
let quantities = {};
let borrowCat = 'All', inventoryCat = 'All';
let submitting = false;
let returnsCache = [];
let currentAdminTab = 'overview';
let selectedIcon = ICONS[0];
let selectedToolIcon = ICONS[0];

async function api(path, opts = {}) {
  const res = await fetch('/api' + path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts
  });
  let data = null;
  try { data = await res.json(); } catch (e) { }
  if (!res.ok) throw new Error((data && data.error) || res.statusText || 'Request failed');
  return data;
}

function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 3000);
}

function escapeHtml(str) {
  return String(str == null ? '' : str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function escapeAttr(str){ return escapeHtml(str); }

function formatIST(iso) {
  if (!iso) return '-';
  let s = String(iso);
  if (!s.includes('T')) s = s.replace(' ', 'T') + 'Z';
  else if (!s.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(s)) s += 'Z';
  const d = new Date(s);
  if (isNaN(d)) return iso;
  return d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
}

function showModal(html) {
  // reuse a modal overlay; create if missing
  let overlay = document.getElementById('modalOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'modalOverlay';
    overlay.className = 'modal-overlay';
    overlay.style.display = 'none';
    overlay.innerHTML = '<div class="modal-card" id="modalCard"></div>';
    overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
    document.body.appendChild(overlay);
  }
  document.getElementById('modalCard').innerHTML = html;
  overlay.style.display = 'grid';
}
function closeModal() {
  const o = document.getElementById('modalOverlay');
  if (o) o.style.display = 'none';
}

// ---- Navigation ----
function go(id) {
  if (id === 'admin') {
    api('/auth/me').then(() => {
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
      const page = document.getElementById('admin');
      if (page) page.classList.add('active');
      const mp = document.getElementById('menuPanel');
      if (mp) mp.classList.remove('open');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      adminTab(currentAdminTab || 'overview');
    }).catch(() => go('login'));
    return;
  }
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById(id);
  if (page) page.classList.add('active');
  const mp = document.getElementById('menuPanel');
  if (mp) mp.classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (id === 'inventory') renderInventory();
  if (id === 'borrow') renderBorrow();
  if (id === 'contact') loadContactInfo();
}

function adminTab(name) {
  currentAdminTab = name;
  document.querySelectorAll('.admin-tab').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('#adminNav button').forEach(x => x.classList.toggle('active', x.dataset.adminTab === name));
  const target = document.getElementById('admin-' + name);
  if (target) target.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (name === 'overview') loadDashboard();
  if (name === 'borrowings') loadBorrowings();
  if (name === 'inventoryAdmin') loadInventoryAdmin();
  if (name === 'categories') loadCategoriesAdmin();
  if (name === 'returns') loadReturns();
  if (name === 'history') loadHistory();
  if (name === 'reports') loadReports();
  if (name === 'settings') loadSettings();
  if (name === 'ownership') loadOwnership();
  if (name === 'email') loadEmailSettings();


function adminLogout() {
  api('/auth/logout', { method: 'POST' }).catch(() => {}).finally(() => {
    go('home');
    toast('You have logged out.');
  });
}

// ---- Data loading ----
async function loadCategories() {
  try {
    categories = await api('/categories');
  } catch (e) {
    categories = [];
  }
  renderCategoryPills();
}

async function loadTools() {
  try {
    tools = await api('/tools');
  } catch (e) {
    tools = [];
    toast('Could not load tools: ' + e.message);
  }
  renderBorrow();
  renderInventory();
  if (document.getElementById('admin-inventoryAdmin')?.classList.contains('active')) loadInventoryAdmin();
}

function renderCategoryPills() {
  const cats = ['All', ...categories.map(c => c.name)];
  for (const id of ['borrowCats', 'inventoryCats']) {
    const el = document.getElementById(id);
    if (!el) continue;
    const active = el.querySelector('.pill.active')?.dataset.cat || 'All';
    el.innerHTML = cats.map(c => {
      const catObj = categories.find(x => x.name === c);
      const icon = catObj ? catObj.icon + ' ' : '';
      const label = c === 'All' ? 'All tools' : (icon + c);
      return `<button class="pill ${c === active ? 'active' : ''}" data-cat="${escapeAttr(c)}">${label}</button>`;
    }).join('');
    setupPillsFor(id);
  }
  // admin inventory filter
  const sel = document.getElementById('adminInvCatFilter');
  // (not in HTML; skip)
}

function setupPillsFor(id) {
  const container = document.getElementById(id);
  if (!container) return;
  container.querySelectorAll('.pill').forEach(b => {
    b.addEventListener('click', () => {
      container.querySelectorAll('.pill').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      if (id === 'borrowCats') { borrowCat = b.dataset.cat; renderBorrow(); }
      if (id === 'inventoryCats') { inventoryCat = b.dataset.cat; renderInventory(); }
    });
  });
}

// ---- Borrow page ----
function renderBorrow() {
  const q = (document.getElementById('borrowSearch')?.value || '').toLowerCase();
  const list = tools.filter(t => {
    const cat = t.category;
    return (borrowCat === 'All' || cat === borrowCat) && String(t.name).toLowerCase().includes(q);
  });
  const html = list.map(t => {
    const avail = t.available;
    return `<div class="tool-row"><div class="tool-emoji">${t.emoji || t.category_icon || '🔧'}</div><div class="tool-info"><strong>${escapeHtml(t.name)}</strong><small>${escapeHtml(t.category)} · <span class="stock">${avail} available</span></small></div><div class="qty"><button onclick="changeQty('${escapeAttr(t.name)}',-1)" ${!quantities[t.name] ? 'disabled' : ''}>−</button><span>${quantities[t.name] || 0}</span><button onclick="changeQty('${escapeAttr(t.name)}',1)" ${(quantities[t.name] || 0) >= avail ? 'disabled' : ''}>+</button></div></div>`;
  }).join('') || '<p class="muted">No matching tools found.</p>';
  const el = document.getElementById('borrowToolList');
  if (el) el.innerHTML = html;
  renderSelected();
}

function changeQty(name, delta) {
  const t = tools.find(x => x.name === name);
  if (!t) return;
  const avail = t.available;
  quantities[name] = Math.max(0, Math.min(avail, (quantities[name] || 0) + delta));
  if (quantities[name] === 0) delete quantities[name];
  renderBorrow();
}

function renderSelected() {
  const entries = Object.entries(quantities).filter(([k, v]) => v > 0);
  const total = entries.reduce((a, [k, v]) => a + v, 0);
  const countEl = document.getElementById('selectedCount');
  if (countEl) countEl.textContent = total + ' item' + (total === 1 ? '' : 's');
  const itemsEl = document.getElementById('selectedItems');
  if (itemsEl) {
    itemsEl.className = entries.length ? 'selected-items' : 'empty-selected';
    itemsEl.innerHTML = entries.length ? entries.map(([k, v]) => `<span class="selected-chip">${escapeHtml(k)} × ${v}</span>`).join('') : 'No tools selected yet. Use the + button to add tools.';
  }
}

function openReview() {
  const name = (document.getElementById('borrowName')?.value || '').trim();
  const team = document.getElementById('borrowTeam')?.value || '';
  const contact = (document.getElementById('borrowContact')?.value || '').trim();
  const purpose = (document.getElementById('borrowPurpose')?.value || '').trim();
  const missing = [];
  if (!name) missing.push('Full name');
  if (!team) missing.push('Team');
  const entries = Object.entries(quantities).filter(([k, v]) => v > 0);
  if (!entries.length) missing.push('At least one tool');
  if (missing.length) {
    alert('Please fill the required fields: ' + missing.join(', ') + '.');
    if (!name) document.getElementById('borrowName')?.focus();
    else if (!team) document.getElementById('borrowTeam')?.focus();
    return;
  }
  const itemsHtml = entries.map(([n, qty]) => `<span class="selected-chip">${escapeHtml(n)} × ${qty}</span>`).join('');
  const total = entries.reduce((a, [k, v]) => a + v, 0);
  showModal(`
    <h2>Review your borrowing request</h2>
    <p class="modal-sub">Please confirm the details before submitting.</p>
    <div class="stack">
      <div><b>Name:</b> ${escapeHtml(name)}</div>
      <div><b>Team:</b> ${escapeHtml(team)}</div>
      ${contact ? `<div><b>Contact:</b> ${escapeHtml(contact)}</div>` : ''}
      ${purpose ? `<div><b>Purpose:</b> ${escapeHtml(purpose)}</div>` : ''}
      <div><b>Tools:</b> <div class="chip-list" style="margin-top:6px">${itemsHtml}</div></div>
      <div><b>Total items:</b> ${total}</div>
    </div>
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Edit</button>
      <button class="btn btn-primary" id="confirmSubmitBtn" onclick="submitBorrow()">Confirm &amp; submit</button>
    </div>
  `);
}

async function submitBorrow() {
  if (submitting) return;
  submitting = true;
  const btn = document.getElementById('confirmSubmitBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Submitting...'; }
  const name = (document.getElementById('borrowName')?.value || '').trim();
  const team = document.getElementById('borrowTeam')?.value || '';
  const contact = (document.getElementById('borrowContact')?.value || '').trim();
  const purpose = (document.getElementById('borrowPurpose')?.value || '').trim();
  const entries = Object.entries(quantities).filter(([k, v]) => v > 0);
  const items = entries.map(([n, qty]) => {
    const t = tools.find(x => x.name === n);
    return { tool_id: t.id, quantity: qty };
  });
  try {
    const res = await api('/borrowings', { method: 'POST', body: JSON.stringify({ borrower_name: name, team, contact: contact || null, purpose: purpose || null, items }) });
    closeModal();
    showModal(`
      <h2>Request submitted successfully</h2>
      <p class="modal-sub">Your borrowing request has been recorded.</p>
      <div class="stack">
        <div><b>Borrower:</b> ${escapeHtml(res.borrower_name)}</div>
        <div><b>Team:</b> ${escapeHtml(res.team)}</div>
        <div><b>Date &amp; time (IST):</b> ${formatIST(res.borrowed_at)}</div>
        <div><b>Tools:</b> ${res.items.map(i => escapeHtml(i.name) + ' × ' + i.quantity).join(', ')}</div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" onclick="closeModal(); resetBorrowForm(); go('home')">Done</button>
      </div>
    `);
    resetBorrowForm();
    await loadTools();
    await loadCategories();
  } catch (e) {
    toast(e.message);
    if (btn) { btn.disabled = false; btn.textContent = 'Confirm & submit'; }
  } finally {
    submitting = false;
  }
}

function resetBorrowForm() {
  quantities = {};
  const n = document.getElementById('borrowName'); if (n) n.value = '';
  const t = document.getElementById('borrowTeam'); if (t) t.value = '';
  const c = document.getElementById('borrowContact'); if (c) c.value = '';
  const p = document.getElementById('borrowPurpose'); if (p) p.value = '';
  renderBorrow();
}

// ---- Inventory page ----
function renderInventory() {
  const q = (document.getElementById('inventorySearch')?.value || '').toLowerCase();
  const list = tools.filter(t => {
    return (inventoryCat === 'All' || t.category === inventoryCat) && String(t.name).toLowerCase().includes(q);
  });
  const html = list.map(t => {
    const pct = t.total > 0 ? Math.round(t.available / t.total * 100) : 0;
    const low = pct < 50 || t.available === 0;
    return `<article class="inventory-card"><div class="inventory-top"><div class="tool-emoji">${t.emoji || t.category_icon || '🔧'}</div><span class="status ${low ? 'low' : ''}">${t.available === 0 ? 'Out of stock' : (low ? 'Low stock' : 'Available')}</span></div><h3>${escapeHtml(t.name)}</h3><p>${escapeHtml(t.category)}</p><div class="stock-line"><span>Available <b>${t.available}</b></span><span>Total ${t.total}</span></div><div class="stock-track"><div class="stock-fill" style="width:${pct}%"></div></div></article>`;
  }).join('') || '<p class="muted">No matching tools found.</p>';
  const el = document.getElementById('inventoryList');
  if (el) el.innerHTML = html;
  // update stats
  const stats = document.querySelector('#inventory .stats');
  if (stats) {
    const totalTypes = tools.length;
    const totalUnits = tools.reduce((a,t)=>a+t.total,0);
    const availUnits = tools.reduce((a,t)=>a+t.available,0);
    stats.innerHTML = `
      <div class="stat-card"><span>Tool types</span><strong>${totalTypes}</strong></div>
      <div class="stat-card"><span>Total units</span><strong>${totalUnits}</strong></div>
      <div class="stat-card"><span>Available now</span><strong>${availUnits}</strong></div>
    `;
  }
}

// ---- Admin login ----
async function doLogin(e) {
  if (e) e.preventDefault();
  const username = (document.getElementById('adminUsername')?.value || '').trim();
  const password = document.getElementById('adminPassword')?.value || '';
  const err = document.getElementById('loginError');
  if (!username || !password) { if (err) err.style.display = 'block'; return; }
  try {
    await api('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
    if (err) err.style.display = 'none';
    document.getElementById('adminLoginForm')?.reset();
    go('admin');
    toast('Welcome to the admin workspace!');
  } catch (e2) {
    if (err) err.style.display = 'block';
    toast(e2.message);
  }
}

// ---- Dashboard ----
async function loadDashboard() {
  try {
    const d = await api('/dashboard');
    const stats = document.querySelector('#admin-overview .stats');
    if (stats) {
      stats.innerHTML = `
        <div class="stat-card"><span>Total tools</span><strong>${d.totalTools}</strong><small>Across ${d.categories} categories</small></div>
        <div class="stat-card"><span>Available quantity</span><strong>${d.availableUnits}</strong><small class="positive">Ready to borrow</small></div>
        <div class="stat-card"><span>Currently borrowed</span><strong>${d.borrowedUnits}</strong><small>Across ${d.activeBorrowings} active entries</small></div>
        <div class="stat-card"><span>Pending returns</span><strong>${d.pendingReturns}</strong><small class="warning-text">Needs attention</small></div>
      `;
    }
    // recent activity table in overview
    const tableWrap = document.querySelector('#admin-overview .table-wrap');
    if (tableWrap) {
      tableWrap.innerHTML = renderBorrowingsTable(d.recentActivity || [], { compact: true });
    }
  } catch (e) { toast(e.message); }
}

function renderBorrowingsTable(rows, opts = {}) {
  if (!rows || !rows.length) return '<div class="empty-state">No records found.</div>';
  let html = '<table class="data-table"><thead><tr><th>Borrower</th><th>Team</th><th>Tools</th><th>Date</th><th>Status</th></tr></thead><tbody>';
  for (const b of rows) {
    html += `<tr>
      <td data-label="Borrower"><b>${escapeHtml(b.borrower_name)}</b>${b.contact ? '<br><small>' + escapeHtml(b.contact) + '</small>' : ''}</td>
      <td data-label="Team">${escapeHtml(b.team)}</td>
      <td data-label="Tools">${(b.items || []).map(i => escapeHtml(i.name) + ' × ' + i.quantity).join(', ')}</td>
      <td data-label="Date">${formatIST(b.borrowed_at)}</td>
      <td data-label="Status"><span class="status ${statusClass(b.status)}">${statusLabel(b.status)}</span></td>
    </tr>`;
  }
  html += '</tbody></table>';
  return html;
}

function statusLabel(s) {
  if (s === 'partially_returned') return 'Partial';
  if (s === 'returned') return 'Returned';
  return 'Borrowed';
}
function statusClass(s) {
  if (s === 'returned') return '';
  if (s === 'partially_returned') return 'low';
  return 'low';
}

// ---- Borrowings tab ----
async function loadBorrowings() {
  const search = document.querySelector('#admin-borrowings .admin-search')?.value || '';
  const selects = document.querySelectorAll('#admin-borrowings select');
  const team = selects[0]?.value || 'All teams';
  const statusSel = selects[1]?.value || 'All statuses';
  const teamVal = (team === 'All teams' || team === 'All') ? 'All' : team;
  const statusVal = (statusSel === 'All statuses' || statusSel === 'All') ? 'All' : (statusSel === 'Returned' ? 'returned' : (statusSel === 'Borrowed' ? 'borrowed' : statusSel));
  try {
    const data = await api('/borrowings?search=' + encodeURIComponent(search) + '&team=' + encodeURIComponent(teamVal) + '&status=' + encodeURIComponent(statusVal));
    const tableWrap = document.querySelector('#admin-borrowings .table-wrap');
    if (tableWrap) {
      if (!data.length) { tableWrap.innerHTML = '<div class="empty-state">No records found.</div>'; return; }
      tableWrap.innerHTML = `<table class="data-table"><thead><tr><th>Borrower</th><th>Team</th><th>Contact</th><th>Tools & quantity</th><th>Borrowed at</th><th>Status</th><th>Email</th><th>Action</th></tr></thead><tbody>` +
        data.map(b => `<tr>
          <td data-label="Borrower"><b>${escapeHtml(b.borrower_name)}</b></td>
          <td data-label="Team">${escapeHtml(b.team)}</td>
          <td data-label="Contact">${escapeHtml(b.contact || '-')}</td>
          <td data-label="Tools">${(b.items || []).map(i => escapeHtml(i.name) + ' × ' + i.quantity).join(', ')}</td>
          <td data-label="Borrowed">${formatIST(b.borrowed_at)}</td>
          <td data-label="Status"><span class="status ${statusClass(b.status)}">${statusLabel(b.status)}</span></td>
          <td data-label="Email"><span class="status ${b.email_status === 'sent' ? '' : (b.email_status === 'failed' ? 'low' : '')}">${escapeHtml(b.email_status || '-')}</span></td>
          <td data-label="Action">${b.status !== 'returned' ? `<button class="table-action" onclick="openReturnModalById(${b.id})">Return</button>` : '-'}</td>
        </tr>`).join('') + `</tbody></table>`;
    }
    returnsCache = data;
  } catch (e) { toast(e.message); }
}

// ---- Inventory admin ----
async function loadInventoryAdmin() {
  const search = document.querySelector('#admin-inventoryAdmin .admin-search')?.value || '';
  const sel = document.querySelector('#admin-inventoryAdmin select');
  const cat = sel?.value || 'All categories';
  const catVal = (cat === 'All categories' || cat === 'All') ? 'All' : cat;
  try {
    const data = await api('/tools?search=' + encodeURIComponent(search) + '&category=' + encodeURIComponent(catVal));
    // populate select from categories
    if (sel) {
      const prev = sel.value;
      sel.innerHTML = '<option>All categories</option>' + categories.map(c => `<option>${escapeHtml(c.name)}</option>`).join('');
      if (prev && Array.from(sel.options).some(o => o.value === prev)) sel.value = prev;
      else sel.value = 'All categories';
    }
    const tableWrap = document.querySelector('#admin-inventoryAdmin .table-wrap');
    if (tableWrap) {
      if (!data.length) { tableWrap.innerHTML = '<div class="empty-state">No tools found.</div>'; return; }
      tableWrap.innerHTML = `<table class="data-table"><thead><tr><th>Tool</th><th>Category</th><th>Total stock</th><th>Borrowed</th><th>Available</th><th>Action</th></tr></thead><tbody>` +
        data.map(t => `<tr>
          <td data-label="Tool">${escapeHtml(t.emoji || t.category_icon || '')} ${escapeHtml(t.name)}</td>
          <td data-label="Category">${escapeHtml(t.category)}</td>
          <td data-label="Total">${t.total}</td>
          <td data-label="Borrowed">${t.total - t.available}</td>
          <td data-label="Available"><b>${t.available}</b></td>
          <td data-label="Action"><button class="table-action" onclick="openToolFormById(${t.id})">Edit</button> <button class="table-action" onclick="deleteTool(${t.id})">Delete</button></td>
        </tr>`).join('') + `</tbody></table>`;
    }
  } catch (e) { toast(e.message); }
}

function openToolFormById(id) {
  const t = tools.find(x => x.id === id);
  openToolForm(t || null);
}

function openToolForm(tool) {
  const isEdit = !!tool;
  selectedToolIcon = tool ? (tool.emoji || ICONS[0]) : ICONS[0];
  const catOptions = categories.map(c => `<option value="${c.id}" ${tool && tool.category_id === c.id ? 'selected' : (tool && tool.category === c.name ? 'selected' : '')}>${escapeHtml(c.icon)} ${escapeHtml(c.name)}</option>`).join('');
  showModal(`
    <h2>${isEdit ? 'Edit tool' : 'Add tool'}</h2>
    <p class="modal-sub">Manage tool information and stock.</p>
    <div class="field-grid">
      <div class="field"><label>Name *</label><input id="tfName" value="${escapeAttr(tool ? tool.name : '')}"></div>
      <div class="field"><label>Category *</label><select id="tfCat">${catOptions}</select></div>
      <div class="field"><label>Icon</label><div class="icon-library" id="toolIconPicker">${ICONS.map(ic => `<span data-icon="${escapeAttr(ic)}" onclick="selectToolIcon('${escapeAttr(ic)}')" style="cursor:pointer;${ic=== (tool ? (tool.emoji || ICONS[0]) : ICONS[0]) ? 'outline:2px solid var(--blue);background:var(--blue-soft)' : ''}">${ic}</span>`).join('')}</div><input type="hidden" id="tfEmoji" value="${escapeAttr(tool ? (tool.emoji || ICONS[0]) : ICONS[0])}"></div>
      <div class="field"><label>Total *</label><input id="tfTotal" type="number" min="0" value="${tool ? tool.total : 0}"></div>
      <div class="field"><label>Available *</label><input id="tfAvail" type="number" min="0" value="${tool ? tool.available : 0}"></div>
    </div>
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="saveTool(${tool ? tool.id : 'null'})">Save</button>
    </div>
  `);
}

async function saveTool(id) {
  const body = {
    name: (document.getElementById('tfName')?.value || '').trim(),
    category_id: Number(document.getElementById('tfCat')?.value),
    emoji: (document.getElementById('tfEmoji')?.value || '').trim(),
    total: Number(document.getElementById('tfTotal')?.value || 0),
    available: Number(document.getElementById('tfAvail')?.value || 0)
  };
  if (!body.name) { toast('Name is required.'); return; }
  try {
    if (id && id !== 'null') {
      await api('/tools/' + id, { method: 'PUT', body: JSON.stringify(body) });
    } else {
      await api('/tools', { method: 'POST', body: JSON.stringify(body) });
    }
    closeModal();
    toast('Tool saved.');
    await loadTools();
    await loadInventoryAdmin();
  } catch (e) { toast(e.message); }
}

async function deleteTool(id) {
  if (!confirm('Delete this tool? This cannot be undone.')) return;
  try {
    await api('/tools/' + id, { method: 'DELETE' });
    toast('Tool deleted.');
    await loadTools();
    await loadInventoryAdmin();
  } catch (e) { toast(e.message); }
}

// ---- Categories tab ----
async function loadCategoriesAdmin() {
  try {
    categories = await api('/categories');
    const grid = document.querySelector('#admin-categories .category-admin-grid');
    if (grid) {
      grid.innerHTML = categories.map(c => `
        <div class="panel category-admin-card">
          <span class="category-symbol">${escapeHtml(c.icon)}</span>
          <div><b>${escapeHtml(c.name)}</b><small>${c.tool_count || 0} tools</small></div>
          <button onclick="openCategoryFormById(${c.id})">Edit</button>
        </div>
      `).join('');
    }
    const lib = document.querySelector('#admin-categories .icon-library');
    if (lib) {
      lib.innerHTML = ICONS.map(ic => `<span data-icon="${escapeAttr(ic)}" onclick="selectIcon('${escapeAttr(ic)}')" style="cursor:pointer">${ic}</span>`).join('');
    }
    // update add button
  } catch (e) { toast(e.message); }
}

function selectIcon(icon) {
  selectedIcon = icon;
  document.querySelectorAll('.icon-library span').forEach(s => {
    if (s.dataset.icon === icon) {
      s.style.outline = '2px solid var(--blue)';
      s.style.background = 'var(--blue-soft)';
    } else {
      s.style.outline = 'none';
      s.style.background = '';
    }
  });
}

function selectToolIcon(icon) {
  selectedToolIcon = icon;
  const hidden = document.getElementById('tfEmoji');
  if (hidden) hidden.value = icon;
  document.querySelectorAll('#toolIconPicker span').forEach(s => {
    if (s.dataset.icon === icon) {
      s.style.outline = '2px solid var(--blue)';
      s.style.background = 'var(--blue-soft)';
    } else {
      s.style.outline = 'none';
      s.style.background = '';
    }
  });
}

function openCategoryFormById(id) {
  const c = categories.find(x => x.id === id);
  openCategoryForm(c || null);
}

function openCategoryForm(cat) {
  const isEdit = !!cat;
  if (cat) selectedIcon = cat.icon;
  else selectedIcon = ICONS[0];
  showModal(`
    <h2>${isEdit ? 'Edit category' : 'Add category'}</h2>
    <p class="modal-sub">Choose a name and an icon.</p>
    <div class="field"><label>Name *</label><input id="cfName" value="${escapeAttr(cat ? cat.name : '')}"></div>
    <div class="field"><label>Icon</label><div class="icon-library" id="iconPicker">${ICONS.map(ic => `<span data-icon="${escapeAttr(ic)}" onclick="selectIcon('${escapeAttr(ic)}')" style="cursor:pointer;${ic===selectedIcon?'outline:2px solid var(--blue);background:var(--blue-soft)':''}">${ic}</span>`).join('')}</div></div>
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="saveCategory(${cat ? cat.id : 'null'})">Save</button>
      ${isEdit ? `<button class="btn btn-ghost" onclick="deleteCategory(${cat.id})">Delete</button>` : ''}
    </div>
  `);
}

async function saveCategory(id) {
  const name = (document.getElementById('cfName')?.value || '').trim();
  if (!name) { toast('Name is required.'); return; }
  const body = { name, icon: selectedIcon };
  try {
    if (id && id !== 'null') {
      await api('/categories/' + id, { method: 'PUT', body: JSON.stringify(body) });
    } else {
      await api('/categories', { method: 'POST', body: JSON.stringify(body) });
    }
    closeModal();
    toast('Category saved.');
    await loadCategories();
    await loadCategoriesAdmin();
  } catch (e) { toast(e.message); }
}

async function deleteCategory(id) {
  if (!confirm('Delete this category?')) return;
  const cat = categories.find(x => x.id === id);
  const toolCount = cat ? (cat.tool_count || 0) : 0;
  let reassign = null;
  if (toolCount > 0) {
    const target = prompt('This category has tools. Enter category id to reassign to (or cancel):');
    if (!target) return;
    reassign = Number(target);
  }
  try {
    await api('/categories/' + id, { method: 'DELETE', body: JSON.stringify({ reassign_category_id: reassign }) });
    closeModal();
    toast('Category deleted.');
    await loadCategories();
    await loadCategoriesAdmin();
  } catch (e) { toast(e.message); }
}

// ---- Returns tab ----
async function loadReturns() {
  try {
    const all = await api('/borrowings');
    const active = all.filter(b => b.status !== 'returned');
    returnsCache = active;
    const tableWrap = document.querySelector('#admin-returns .table-wrap');
    if (!tableWrap) return;
    if (!active.length) { tableWrap.innerHTML = '<div class="empty-state">No pending returns.</div>'; return; }
    let rows = '';
    for (const b of active) {
      for (const i of (b.items || [])) {
        const outstanding = i.quantity - i.returned_qty;
        if (outstanding <= 0) continue;
        rows += `<tr>
          <td data-label="Borrower">${escapeHtml(b.borrower_name)}</td>
          <td data-label="Team">${escapeHtml(b.team)}</td>
          <td data-label="Tool">${escapeHtml(i.emoji || i.category_icon || '')} ${escapeHtml(i.name)}</td>
          <td data-label="Borrowed">${i.quantity}</td>
          <td data-label="Returned">${i.returned_qty}</td>
          <td data-label="Outstanding"><b>${outstanding}</b></td>
          <td data-label="Action"><button class="table-action" onclick="openReturnModalById(${b.id})">Record return</button></td>
        </tr>`;
      }
    }
    const pendingCount = active.reduce((a,b)=>a+(b.items||[]).reduce((x,i)=>x+(i.quantity-i.returned_qty),0),0);
    const badge = document.querySelector('#admin-returns .status');
    if (badge) badge.textContent = pendingCount + ' pending returns';
    tableWrap.innerHTML = `<table class="data-table"><thead><tr><th>Borrower</th><th>Team</th><th>Tool</th><th>Borrowed</th><th>Returned</th><th>Outstanding</th><th>Action</th></tr></thead><tbody>${rows || '<tr><td colspan="7" class="empty-state">No outstanding items.</td></tr>'}</tbody></table>`;
  } catch (e) { toast(e.message); }
}

function openReturnModalById(id) {
  const b = returnsCache.find(x => x.id === id);
  if (!b) { toast('Record not found.'); return; }
  openReturnModal(b);
}

function openReturnModal(b) {
  const remainingItems = (b.items || []).filter(i => i.returned_qty < i.quantity);
  if (!remainingItems.length) { toast('All items already returned.'); return; }
  const rows = remainingItems.map(i => {
    const remaining = i.quantity - i.returned_qty;
    return `<div class="field"><label>${escapeHtml(i.name)} (max ${remaining})</label><input type="number" id="ret_${i.tool_id}" min="0" max="${remaining}" value="0"></div>`;
  }).join('');
  showModal(`
    <h2>Process return</h2>
    <p class="modal-sub">${escapeHtml(b.borrower_name)} · ${escapeHtml(b.team)}</p>
    ${rows}
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="submitReturn(${b.id})">Record return</button>
    </div>
  `);
}

async function submitReturn(bid) {
  const b = returnsCache.find(x => x.id === bid);
  if (!b) { toast('Record not found.'); return; }
  const items = (b.items || [])
    .map(i => ({ tool_id: i.tool_id, quantity: Number((document.getElementById('ret_' + i.tool_id)?.value) || 0) }))
    .filter(x => x.quantity > 0);
  if (!items.length) { toast('Enter at least one quantity to return.'); return; }
  try {
    await api('/borrowings/returns', { method: 'POST', body: JSON.stringify({ borrowing_id: bid, items }) });
    closeModal();
    toast('Return recorded.');
    await loadTools();
    await loadReturns();
    await loadBorrowings();
    await loadDashboard();
    await loadHistory();
    await loadReports();
  } catch (e) { toast(e.message); }
}

// ---- History ----
async function loadHistory() {
  try {
    const data = await api('/borrowings');
    const tableWrap = document.querySelector('#admin-history .table-wrap');
    if (!tableWrap) return;
    if (!data.length) { tableWrap.innerHTML = '<div class="empty-state">No history yet.</div>'; return; }
    tableWrap.innerHTML = `<table class="data-table"><thead><tr><th>Borrower</th><th>Team</th><th>Tools</th><th>Borrowed</th><th>Returned</th><th>Final status</th></tr></thead><tbody>` +
      data.map(b => `<tr>
        <td data-label="Borrower">${escapeHtml(b.borrower_name)}</td>
        <td data-label="Team">${escapeHtml(b.team)}</td>
        <td data-label="Tools">${(b.items || []).map(i => escapeHtml(i.name) + ' × ' + i.quantity).join(', ')}</td>
        <td data-label="Borrowed">${formatIST(b.borrowed_at)}</td>
        <td data-label="Returned">${b.returned_at ? formatIST(b.returned_at) : '-'}</td>
        <td data-label="Status"><span class="status ${statusClass(b.status)}">${statusLabel(b.status)}</span></td>
      </tr>`).join('') + `</tbody></table>`;
  } catch (e) { toast(e.message); }
}

// ---- Reports ----
async function loadReports() {
  try {
    const r = await api('/dashboard/reports');
    // borrowings this month
    const cards = document.querySelectorAll('#admin-reports .stat-card');
    if (cards[0]) cards[0].querySelector('strong').textContent = r.thisMonth;
    // most borrowed tool
    if (cards[1] && r.topTools.length) {
      cards[1].querySelector('strong').textContent = r.topTools[0].name;
      cards[1].querySelector('small').textContent = r.topTools[0].qty + ' total borrowings';
    }
    // most active team
    if (cards[2] && r.byTeam.length) {
      cards[2].querySelector('strong').textContent = r.byTeam[0].team;
      cards[2].querySelector('small').textContent = r.byTeam[0].count + ' borrowing entries';
    }
    // bar chart by team
    const barPanel = document.querySelector('#admin-reports .admin-two-col .panel');
    if (barPanel) {
      const max = Math.max(1, ...r.byTeam.map(x => x.count));
      barPanel.innerHTML = '<h3 class="admin-panel-heading">Borrowings by team</h3>' +
        r.byTeam.map(t => `<div class="bar-row"><span>${escapeHtml(t.team)}</span><div><i style="width:${Math.round(t.count/max*100)}%"></i></div><b>${t.count}</b></div>`).join('');
    }
    // inventory health
    const healthPanel = document.querySelectorAll('#admin-reports .panel')[1];
    if (healthPanel) {
      healthPanel.innerHTML = `<h3 class="admin-panel-heading">Inventory health</h3><div class="report-highlight"><strong>${r.health}%</strong><span>of total stock currently available</span></div><p class="hint">Reports recalculate automatically from actual borrowing and return transactions.</p>`;
    }
  } catch (e) { toast(e.message); }
}

// ---- Settings ----
async function loadSettings() {
  try {
    const s = await api('/settings');
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    set('stDisplayName', s.admin_display_name);
    set('stContact', s.contact_number);
    set('stEmail', s.email_address);
    set('stWhatsapp', s.whatsapp_number);
    set('stSmtpHost', s.smtp_host);
    set('stSmtpPort', s.smtp_port);
    set('stSmtpUser', s.smtp_user);
    set('stSmtpPass', s.smtp_pass ? '********' : '');
    set('stSmtpFrom', s.smtp_from);
    const sel = document.getElementById('stSmtpSecure');
    if (sel && s.smtp_secure) sel.value = s.smtp_secure;
    const fmt = document.getElementById('stBorrowFormat');
    if (fmt && s.borrow_email_format) fmt.value = s.borrow_email_format;
    updateBorrowFormatPreview();
  } catch (e) { toast(e.message); }
}

async function saveSettings() {
  const body = {
    admin_display_name: document.getElementById('stDisplayName')?.value || '',
    contact_number: document.getElementById('stContact')?.value || '',
    email_address: document.getElementById('stEmail')?.value || '',
    whatsapp_number: document.getElementById('stWhatsapp')?.value || ''
  };
  try {
    await api('/settings', { method: 'PUT', body: JSON.stringify(body) });
    toast('Settings saved.');
  } catch (e) { toast(e.message); }
}

async function saveSmtpSettings() {
  const passVal = document.getElementById('stSmtpPass')?.value || '';
  const body = {
    smtp_host: document.getElementById('stSmtpHost')?.value || '',
    smtp_port: document.getElementById('stSmtpPort')?.value || '',
    smtp_secure: document.getElementById('stSmtpSecure')?.value || 'false',
    smtp_user: document.getElementById('stSmtpUser')?.value || '',
    smtp_from: document.getElementById('stSmtpFrom')?.value || ''
  };
  if (passVal && passVal !== '********') body.smtp_pass = passVal;
  try {
    await api('/settings', { method: 'PUT', body: JSON.stringify(body) });
    toast('SMTP settings saved.');
  } catch (e) { toast(e.message); }
}

// ---- Export helpers ----
async function exportBorrowings() {
  try {
    const data = await api('/borrowings');
    const rows = [['Borrower','Team','Contact','Tools','Borrowed At','Status']];
    for (const b of data) {
      rows.push([b.borrower_name, b.team, b.contact || '', (b.items || []).map(i => i.name + ' x ' + i.quantity).join('; '), b.borrowed_at, b.status]);
    }
    downloadCSV(rows, 'borrowings.csv');
    toast('Export downloaded.');
  } catch (e) { toast(e.message); }
}
async function exportReport() {
  try {
    const r = await api('/dashboard/reports');
    const rows = [['Metric','Value']];
    rows.push(['Borrowings this month', r.thisMonth]);
    rows.push(['Most borrowed tool', r.topTools && r.topTools.length ? r.topTools[0].name + ' (' + r.topTools[0].qty + ')' : '-']);
    rows.push(['Most active team', r.byTeam && r.byTeam.length ? r.byTeam[0].team + ' (' + r.byTeam[0].count + ')' : '-']);
    rows.push(['Inventory health %', r.health]);
    if (r.byTeam) for (const t of r.byTeam) rows.push(['Team ' + t.team, t.count]);
    downloadCSV(rows, 'report.csv');
    toast('Report downloaded.');
  } catch (e) { toast(e.message); }
}
function downloadCSV(rows, filename) {
  const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ---- Change password ----
function openChangePassword() {
  showModal(`
    <h2>Change password</h2>
    <p class="modal-sub">An OTP will be sent to the tools in-charge email configured in Settings.</p>
    <div class="modal-actions" style="justify-content:flex-start">
      <button class="btn btn-primary" id="cpSendOtpBtn" onclick="requestPasswordOtp()">Send OTP to email</button>
    </div>
    <div id="cpOtpStatus" class="hint" style="margin-top:10px"></div>
    <div class="field" style="margin-top:12px"><label>Current password</label><input id="cpCurrent" type="password"></div>
    <div class="field"><label>OTP code</label><input id="cpOtp" type="text" inputmode="numeric"></div>
    <div class="field"><label>New password</label><input id="cpNew" type="password"></div>
    <div class="field"><label>Confirm new password</label><input id="cpConfirm" type="password"></div>
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="submitChangePassword()">Update password</button>
    </div>
  `);
}
async function requestPasswordOtp() {
  const btn = document.getElementById('cpSendOtpBtn');
  const status = document.getElementById('cpOtpStatus');
  if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
  try {
    const res = await api('/auth/request-password-otp', { method: 'POST' });
    if (status) status.textContent = res.message || 'OTP sent.';
    toast(res.message || 'OTP sent.');
  } catch (e) {
    if (status) status.textContent = e.message;
    toast(e.message);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Send OTP to email'; }
  }
}
async function submitChangePassword() {
  const current = document.getElementById('cpCurrent')?.value || '';
  const otp = (document.getElementById('cpOtp')?.value || '').trim();
  const nw = document.getElementById('cpNew')?.value || '';
  const confirm = document.getElementById('cpConfirm')?.value || '';
  if (!current || !otp || !nw) { toast('Current password, OTP and new password are required.'); return; }
  if (nw.length < 8) { toast('New password must be at least 8 characters.'); return; }
  if (nw !== confirm) { toast('New passwords do not match.'); return; }
  try {
    await api('/auth/change-password', { method: 'POST', body: JSON.stringify({ current_password: current, otp, new_password: nw }) });
    closeModal();
    toast('Password updated successfully.');
  } catch (e) { toast(e.message); }
}

// ---- Contact info from settings ----
async function loadContactInfo() {
  try {
    const s = await api('/settings');
    const phoneEl = document.getElementById('contactPhone');
    const emailEl = document.getElementById('contactEmail');
    if (phoneEl) {
      if (s.contact_number) {
        phoneEl.classList.remove('muted');
        phoneEl.innerHTML = '<a href="tel:' + escapeAttr(s.contact_number) + '">' + escapeHtml(s.contact_number) + '</a>';
      } else {
        phoneEl.textContent = 'To be added';
        phoneEl.classList.add('muted');
      }
    }
    if (emailEl) {
      if (s.email_address) {
        emailEl.classList.remove('muted');
        emailEl.innerHTML = '<a href="mailto:' + escapeAttr(s.email_address) + '">' + escapeHtml(s.email_address) + '</a>';
      } else {
        emailEl.textContent = 'To be added';
        emailEl.classList.add('muted');
      }
    }
  } catch (e) { /* ignore */ }
}

// ---- Borrow email format ----
async function saveBorrowFormat() {
  const fmt = document.getElementById('stBorrowFormat')?.value || 'detailed';
  try {
    await api('/settings', { method: 'PUT', body: JSON.stringify({ borrow_email_format: fmt }) });
    toast('Borrow email format saved.');
    updateBorrowFormatPreview();
  } catch (e) { toast(e.message); }
}
function updateBorrowFormatPreview() {
  const fmt = document.getElementById('stBorrowFormat')?.value || 'detailed';
  const preview = document.getElementById('borrowFormatPreview');
  if (!preview) return;
  const sample = {
    borrower_name: 'John Doe',
    team: 'BAJA',
    contact: '9876543210',
    purpose: 'Workshop fabrication',
    borrowed_at: '2026-11-05 10:30:00',
    items: [{ name: 'Hammer', quantity: 2 }, { name: 'Spanner set', quantity: 3 }]
  };
  const formats = {
    professional: 'SAE RIT Tool Management System\\n\\nA new borrowing request has been submitted.\\n\\nBorrower Details\\nName: John Doe\\nTeam: BAJA\\nContact: 9876543210\\nDate: 05 November 2026\\nTime: 10:30 AM\\n\\nTools Requested\\nHammer | 2 | 8\\nSpanner set | 3 | 12\\n\\nTotal: 5 items\\n\\nRequest successfully recorded',
    styled: 'NEW BORROWING REQUEST\\n\\nBorrower: John Doe\\nTeam: BAJA\\nContact: 9876543210\\nPurpose: Workshop fabrication\\nBorrowed at: 2026-11-05 10:30:00\\n\\nTools:\\n  - Hammer x 2\\n  - Spanner set x 3\\n\\nPlease update inventory and records accordingly.\\n(Headings in gold bold, values in normal text - HTML email)',
    detailed: 'New Borrowing Request\\n---------------------\\nBorrower: John Doe\\nTeam: BAJA\\nContact: 9876543210\\nPurpose: Workshop fabrication\\nBorrowed at: 2026-11-05 10:30:00\\n\\nTools:\\n  - Hammer x 2\\n  - Spanner set x 3\\n\\nPlease update inventory and records accordingly.',
    compact: 'New borrowing request: John Doe (BAJA) borrowed Hammer x 2, Spanner set x 3. Time: 2026-11-05 10:30:00.',
    minimal: 'Borrower: John Doe\\nTeam: BAJA\\nTools: Hammer x 2, Spanner set x 3',
    alert: '⚠️ NEW BORROWING REQUEST\\n\\nBorrower: John Doe\\nTeam: BAJA\\nContact: 9876543210\\nTools: Hammer x 2, Spanner set x 3\\nTime: 2026-11-05 10:30:00\\n\\nPlease process this request.'
  };
  preview.textContent = formats[fmt] || formats.detailed;
}
// update preview on change
document.getElementById('stBorrowFormat')?.addEventListener('change', updateBorrowFormatPreview);


// ---- Ownership Management ----
async function loadOwnership() {
  try {
    const owner = await api('/ownership/current');
    const card = document.getElementById('ownershipCurrentCard');
    if (card && owner) {
      card.innerHTML = '<div class="admin-user" style="width:100%"><span class="admin-avatar">' + escapeHtml((owner.display_name||'O').charAt(0)) + '</span><span><b>' + escapeHtml(owner.display_name) + '</b><small>' + escapeHtml(owner.username) + ' · ' + escapeHtml(owner.role) + '</small></span></div>' +
        '<p class="hint" style="margin-top:8px">Ownership started: ' + formatIST(owner.created_at) + '</p>';
    }
    const admins = await api('/ownership/admins');
    const t = document.getElementById('adminAccountsTable');
    if (t) {
      t.innerHTML = '<table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
        admins.map(a => '<tr><td>' + escapeHtml(a.display_name) + '</td><td>' + escapeHtml(a.username) + '</td><td>' + escapeHtml(a.role) + '</td><td>' + (a.active ? 'Active' : 'Inactive') + '</td><td>' +
        (a.role !== 'owner' ? '<button class="table-action" onclick="toggleAdmin(' + a.id + ',' + (a.active?0:1) + ')">' + (a.active?'Deactivate':'Reactivate') + '</button>' : '-') + '</td></tr>').join('') + '</tbody></table>';
    }
    const transfers = await api('/ownership/transfers');
    const ht = document.getElementById('ownershipHistoryTable');
    if (ht) {
      if (!transfers.length) { ht.innerHTML = '<div class="empty-state">No transfer history.</div>'; }
      else {
        ht.innerHTML = '<table class="data-table"><thead><tr><th>To</th><th>Email</th><th>Status</th><th>Created</th></tr></thead><tbody>' +
          transfers.map(t => '<tr><td>' + escapeHtml(t.to_name) + '</td><td>' + escapeHtml(t.to_email) + '</td><td>' + escapeHtml(t.status) + '</td><td>' + formatIST(t.created_at) + '</td></tr>').join('') + '</tbody></table>';
      }
    }
  } catch (e) { toast(e.message); }
}

async function toggleAdmin(id, active) {
  try {
    await api('/ownership/admins/' + id, { method: 'PUT', body: JSON.stringify({ active: active === 1 }) });
    toast('Admin updated.');
    loadOwnership();
  } catch (e) { toast(e.message); }
}

async function openInviteAdmin() {
  const name = prompt('Administrator name:');
  if (!name) return;
  const emailAddr = prompt('Administrator email:');
  if (!emailAddr) return;
  try {
    await api('/ownership/admins', { method: 'POST', body: JSON.stringify({ username: emailAddr, password: 'TempPass123', display_name: name, role: 'admin' }) });
    // Actually use invite endpoint instead? We'll just create admin with temp password.
    toast('Administrator invited (temp password: TempPass123).');
    loadOwnership();
  } catch (e) { toast(e.message); }
}

async function sendOwnershipInvite() {
  const name = document.getElementById('trName')?.value?.trim();
  const em = document.getElementById('trEmail')?.value?.trim();
  const contact = document.getElementById('trContact')?.value?.trim();
  const status = document.getElementById('trStatus');
  if (!name || !em) { if (status) status.textContent = 'Name and email are required.'; return; }
  try {
    const r = await api('/ownership/invite', { method: 'POST', body: JSON.stringify({ to_name: name, to_email: em, to_contact: contact }) });
    if (status) status.textContent = r.message || 'Invitation sent.';
    toast(r.message || 'Invitation sent.');
  } catch (e) {
    if (status) status.textContent = e.message;
    toast(e.message);
  }
}

function goOwnershipGuide() { adminTab('guide'); }

// ---- Email & Notifications ----
async function loadEmailSettings() {
  try {
    const s = await api('/settings');
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    set('stSmtpHost', s.smtp_host);
    set('stSmtpPort', s.smtp_port);
    set('stSmtpUser', s.smtp_user);
    set('stSmtpPass', s.smtp_pass ? '********' : '');
    set('stSmtpFrom', s.smtp_from);
    const sel = document.getElementById('stSmtpSecure');
    if (sel && s.smtp_secure) sel.value = s.smtp_secure;
    const fmt = document.getElementById('stBorrowFormat');
    if (fmt && s.borrow_email_format) fmt.value = s.borrow_email_format;
    updateBorrowFormatPreview();
    // recipients
    const recs = await api('/ownership/email-recipients');
    const rt = document.getElementById('recipientsTable');
    if (rt) {
      if (!recs.length) rt.innerHTML = '<div class="empty-state">No recipients configured.</div>';
      else rt.innerHTML = '<table class="data-table"><thead><tr><th>Email</th><th>Type</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
        recs.map(r => '<tr><td>' + escapeHtml(r.email) + '</td><td>' + escapeHtml(r.recipient_type) + '</td><td>' + (r.active ? 'Active' : 'Inactive') + '</td><td><button class="table-action" onclick="removeRecipient(' + r.id + ')">Remove</button></td></tr>').join('') + '</tbody></table>';
    }
  } catch (e) { toast(e.message); }
}

async function addRecipient() {
  const emailAddr = document.getElementById('newRecipientEmail')?.value?.trim();
  if (!emailAddr) { toast('Enter an email address.'); return; }
  try {
    await api('/ownership/email-recipients', { method: 'POST', body: JSON.stringify({ email: emailAddr, recipient_type: 'additional' }) });
    toast('Recipient added.');
    document.getElementById('newRecipientEmail').value = '';
    loadEmailSettings();
  } catch (e) { toast(e.message); }
}

async function removeRecipient(id) {
  if (!confirm('Remove this recipient?')) return;
  try {
    await api('/ownership/email-recipients/' + id, { method: 'DELETE' });
    toast('Recipient removed.');
    loadEmailSettings();
  } catch (e) { toast(e.message); }
}

async function testSmtp() {
  const status = document.getElementById('smtpTestStatus');
  if (status) status.textContent = 'Testing connection...';
  try {
    // Re-save SMTP settings first (in case password field has value)
    await saveSmtpSettings();
    // Send a test by requesting OTP (which uses SMTP)
    const r = await api('/auth/request-password-otp', { method: 'POST' });
    if (status) status.textContent = r.message || 'Test email sent.';
    toast(r.message || 'Test email sent.');
  } catch (e) {
    if (status) status.textContent = e.message;
    toast(e.message);
  }
}

// ---- Event wiring ----
const menuToggle = document.getElementById('menuToggle');
const menuPanel = document.getElementById('menuPanel');
if (menuToggle && menuPanel) {
  menuToggle.addEventListener('click', e => { e.stopPropagation(); menuPanel.classList.toggle('open'); });
  document.addEventListener('click', e => { if (!e.target.closest('.menu-wrap')) menuPanel.classList.remove('open'); });
}

// borrow/inventory search
const borrowSearch = document.getElementById('borrowSearch');
if (borrowSearch) borrowSearch.addEventListener('input', renderBorrow);
const inventorySearch = document.getElementById('inventorySearch');
if (inventorySearch) inventorySearch.addEventListener('input', renderInventory);

// pills setup (initial)
function setupPills(id, callback) {
  const container = document.getElementById(id);
  if (!container) return;
  container.querySelectorAll('.pill').forEach(b => {
    b.addEventListener('click', () => {
      container.querySelectorAll('.pill').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      callback(b.dataset.cat);
    });
  });
}

// admin nav
document.querySelectorAll('#adminNav button').forEach(b => {
  b.addEventListener('click', () => adminTab(b.dataset.adminTab));
});

// admin borrowings filters
const rbSearch = document.querySelector('#admin-borrowings .admin-search');
if (rbSearch) rbSearch.addEventListener('input', () => loadBorrowings());
document.querySelectorAll('#admin-borrowings select').forEach(s => s.addEventListener('change', () => loadBorrowings()));

// admin inventory filters
const invSearch = document.querySelector('#admin-inventoryAdmin .admin-search');
if (invSearch) invSearch.addEventListener('input', () => loadInventoryAdmin());
const invSelect = document.querySelector('#admin-inventoryAdmin select');
if (invSelect) invSelect.addEventListener('change', () => loadInventoryAdmin());

// settings save button
const settingsBtn = document.querySelector('#admin-settings .btn-primary');
if (settingsBtn) settingsBtn.addEventListener('click', (e) => { e.preventDefault(); saveSettings(); });

// login form
const loginForm = document.getElementById('adminLoginForm');
if (loginForm) {
  loginForm.addEventListener('submit', (e) => { e.preventDefault(); doLogin(e); });
}

// expose globals
window.go = go;
window.loadOwnership = loadOwnership;
window.toggleAdmin = toggleAdmin;
window.openInviteAdmin = openInviteAdmin;
window.sendOwnershipInvite = sendOwnershipInvite;
window.goOwnershipGuide = goOwnershipGuide;
window.loadEmailSettings = loadEmailSettings;
window.addRecipient = addRecipient;
window.removeRecipient = removeRecipient;
window.testSmtp = testSmtp;
window.exportBorrowings = exportBorrowings;
window.exportReport = exportReport;
window.openChangePassword = openChangePassword;
window.submitChangePassword = submitChangePassword;
window.adminTab = adminTab;
window.adminLogout = adminLogout;
window.toast = toast;
window.changeQty = changeQty;
window.openReview = openReview;
window.submitBorrow = submitBorrow;
window.resetBorrowForm = resetBorrowForm;
window.doLogin = doLogin;
window.closeModal = closeModal;
window.openToolForm = openToolForm;
window.openToolFormById = openToolFormById;
window.saveTool = saveTool;
window.deleteTool = deleteTool;
window.openCategoryForm = openCategoryForm;
window.openCategoryFormById = openCategoryFormById;
window.saveCategory = saveCategory;
window.deleteCategory = deleteCategory;
window.selectIcon = selectIcon;
window.selectToolIcon = selectToolIcon;
window.openReturnModalById = openReturnModalById;
window.openReturnModal = openReturnModal;
window.submitReturn = submitReturn;

// init
(async function init() {
  await loadCategories();
  await loadTools();
  setupPills('borrowCats', v => { borrowCat = v; renderBorrow(); });
  setupPills('inventoryCats', v => { inventoryCat = v; renderInventory(); });
  renderBorrow();
  renderInventory();
})();

<