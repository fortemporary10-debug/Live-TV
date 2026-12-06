const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const anchor='// ---- Event wiring ----';
const funcs=`
// ---- Change password (OTP via email) ----
function openChangePassword() {
  showModal(\`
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
  \`);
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

`;
if(!s.includes(anchor)){console.log('anchor not found');process.exit(1);}
const ns=s.replace(anchor, funcs+anchor, 1);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns,'utf8');
console.log('added openChangePassword');
"