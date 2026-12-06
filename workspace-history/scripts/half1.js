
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
      await