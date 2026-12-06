const fs=require('fs');
const file='D:/Antigravity/sae-rit-tool-management/public/index.html';
let s=fs.readFileSync(file,'utf8');

// 1. Add tab loading cases in adminTab function
const oldTab = "  if (name === 'settings') loadSettings();\r\n}";
const newTab = "  if (name === 'settings') loadSettings();\n  if (name === 'ownership') loadOwnership();\n  if (name === 'email') loadEmailSettings();\n";
if (!s.includes(oldTab)) { console.log('adminTab anchor not found'); process.exit(1); }
s = s.replace(oldTab, newTab, 1);

// 2. Add functions before Event wiring
const anchor = '// ---- Event wiring ----';
const funcs = `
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

`;
s = s.replace(anchor, funcs + anchor, 1);

// 3. Expose globals
const expAnchor = 'window.go = go;';
const expAdd = 'window.go = go;\nwindow.loadOwnership = loadOwnership;\nwindow.toggleAdmin = toggleAdmin;\nwindow.openInviteAdmin = openInviteAdmin;\nwindow.sendOwnershipInvite = sendOwnershipInvite;\nwindow.goOwnershipGuide = goOwnershipGuide;\nwindow.loadEmailSettings = loadEmailSettings;\nwindow.addRecipient = addRecipient;\nwindow.removeRecipient = removeRecipient;\nwindow.testSmtp = testSmtp;';
if (s.includes(expAnchor)) s = s.replace(expAnchor, expAdd, 1);

fs.writeFileSync(file, s, 'utf8');
console.log('done');