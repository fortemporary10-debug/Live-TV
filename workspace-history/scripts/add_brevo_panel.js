const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const anchor='<div class="panel"><h3 class="admin-panel-heading">Notification Recipients</h3>';
const panel='<div class="panel"><h3 class="admin-panel-heading">Brevo Email Service Status</h3><p class="hint">Provider: Brevo Transactional Email API</p><div id="brevoStatus" class="hint" style="margin-top:8px;font-weight:bold;">Checking...</div><p class="hint" style="margin-top:8px;">To activate: set BREVO_API_KEY, BREVO_SENDER_EMAIL, BREVO_SENDER_NAME environment variables. See .env.example.</p></div>';
if(!s.includes(anchor)){console.log('anchor not found');process.exit(1);}
const ns=s.replace(anchor, panel+anchor, 1);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns,'utf8');
console.log('added brevo status panel');