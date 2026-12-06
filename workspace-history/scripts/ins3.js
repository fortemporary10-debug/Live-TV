const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const marker='Change password</button></div></div>\r\n</div></div></section>';
const idx=s.indexOf(marker);
if (idx===-1) { console.log('marker not found'); process.exit(1); }
const insert = 'Change password</button></div></div>\r\n' +
'<div class="admin-tab" id="admin-ownership"><div class="admin-section-head"><div><h2>Ownership Management</h2><p>Manage administrators and transfer website ownership.</p></div></div>' +
'<div class="panel"><h3 class="admin-panel-heading">Current Ownership</h3><div id="ownershipCurrentCard" class="stack"></div></div>' +
'<div class="panel"><h3 class="admin-panel-heading">Administrator Accounts</h3><div id="adminAccountsTable"></div><button class="btn btn-primary" style="margin-top:12px" onclick="openInviteAdmin()">+ Invite Administrator</button></div>' +
'<div class="panel"><h3 class="admin-panel-heading">Transfer Ownership</h3><p class="hint">Hand over the SAE RIT Tool Management System to the next Tools In-charge.</p>' +
'<div class="field"><label>New owner full name</label><input id="trName"></div>' +
'<div class="field"><label>New owner email</label><input id="trEmail" type="email"></div>' +
'<div class="field"><label>New owner contact</label><input id="trContact"></div>' +
'<button class="btn btn-primary" style="margin-top:12px" onclick="sendOwnershipInvite()">Send Ownership Invitation</button>' +
'<p id="trStatus" class="hint" style="margin-top:10px"></p></div>' +
'<div class="panel"><h3 class="admin-panel-heading">Transfer History</h3><div id="ownershipHistoryTable"></div></div>' +
'<div class="panel"><h3 class="admin-panel-heading">Guide</h3><button class="btn btn-secondary" onclick="goOwnershipGuide()">Read Ownership Transfer Guide</button></div>' +
'</div>' +
'<div class="admin-tab" id="admin-email"><div class="admin-section-head"><div><h2>Email &amp; Notifications</h2><p>Manage borrowing notifications, recipients and SMTP.</p></div></div>' +
'<div class="panel"><h3 class="admin-panel-heading">Notification Recipients</h3><div id="recipientsTable"></div>' +
'<div class="field" style="margin-top:12px"><label>Add recipient email</label><input id="newRecipientEmail"></div>' +
'<button class="btn btn-primary" style="margin-top:8px" onclick="addRecipient()">+ Add Recipient</button></div>' +
'<div class="panel"><h3 class="admin-panel-heading">SMTP Setup Guide</h3>' +
'<ol style="padding-left:20px;line-height:1.8;font-size:13px;">' +
'<li>Prepare your Gmail account (use your own, not the previous owners).</li>' +
'<li>Enable 2-Step Verification: <a href="https://myaccount.google.com/security" target="_blank">Google Security</a>.</li>' +
'<li>Create an App Password: <a href="https://myaccount.google.com/apppasswords" target="_blank">App Passwords</a>.</li>' +
'<li>Enter SMTP details below and save.</li>' +
'<li>Click "Test Email Connection" to verify.</li>' +
'</ol></div>' +
'<div class="panel"><h3 class="admin-panel-heading">SMTP Configuration</h3>' +
'<div class="form-grid">' +
'<div class="field"><label>SMTP host</label><input id="stSmtpHost" placeholder="smtp.gmail.com"></div>' +
'<div class="field"><label>SMTP port</label><input id="stSmtpPort" placeholder="587"></div>' +
'<div class="field"><label>SMTP secure (TLS)</label><select id="stSmtpSecure"><option value="false">No (STARTTLS)</option><option value="true">Yes (SSL)</option></select></div>' +
'<div class="field"><label>SMTP username</label><input id="stSmtpUser" placeholder="your@email.com"></div>' +
'<div class="field"><label>SMTP password / app password</label><input id="stSmtpPass" type="password" placeholder="App password"></div>' +
'<div class="field"><label>From address</label><input id="stSmtpFrom" placeholder="your@email.com"></div>' +
'</div>' +
'<div class="modal-actions" style="justify-content:flex-start;margin-top:12px">' +
'<button class="btn btn-primary" onclick="saveSmtpSettings()">Save SMTP</button>' +
'<button class="btn btn-secondary" onclick="testSmtp()">Test Email Connection</button>' +
'</div>' +
'<div id="smtpTestStatus" class="hint" style="margin-top:10px"></div>' +
'</div>' +
'<div class="panel"><h3 class="admin-panel-heading">Borrowing Email Format</h3>' +
'<div class="field"><label>Format</label><select id="stBorrowFormat"><option value="professional">Professional (clean HTML)</option><option value="styled">Styled (gold headings)</option><option value="detailed">Detailed</option><option value="compact">Compact</option><option value="minimal">Minimal</option><option value="alert">Alert</option></select></div>' +
'<button class="btn btn-primary" style="margin-top:8px" onclick="saveBorrowFormat()">Save format</button>' +
'<div id="borrowFormatPreview" class="hint" style="margin-top:12px;white-space:pre-wrap;font-family:monospace;font-size:11px;background:var(--surface2);padding:10px;border-radius:8px"></div>' +
'</div>' +
'</div>' +
'<div class="admin-tab" id="admin-guide"><div class="admin-section-head"><div><h2>Ownership Transfer Guide</h2><p>Complete guide for handing over the website.</p></div></div>' +
'<div class="panel"><h3 class="admin-panel-heading">For the Current Tools In-Charge</h3>' +
'<ol style="padding-left:20px;line-height:1.8;font-size:13px;">' +
'<li>Confirm the next Tools In-Charge full name, email, and contact number.</li>' +
'<li>Go to Admin &rarr; Ownership Management &rarr; Transfer Ownership.</li>' +
'<li>Enter the new owner details and click Send Ownership Invitation.</li>' +
'<li>Wait for the new owner to accept the invitation.</li>' +
'<li>Review and confirm the transfer.</li>' +
'<li>Ensure email notifications are configured by the new owner.</li>' +
'</ol></div>' +
'<div class="panel"><h3 class="admin-panel-heading">For the New Tools In-Charge</h3>' +
'<ol style="padding-left:20px;line-height:1.8;font-size:13px;">' +
'<li>Open the invitation email and click Accept.</li>' +
'<li>Verify your email address.</li>' +
'<li>Create your administrator password (min 8 characters).</li>' +
'<li>Review ownership details and accept.</li>' +
'<li>Configure notification recipients in Email &amp; Notifications.</li>' +
'<li>Follow the SMTP Setup Guide to connect your Gmail.</li>' +
'<li>Send a test email to verify.</li>' +
'<li>Verify access to all admin sections.</li>' +
'</ol></div>' +
'<div class="panel"><h3 class="admin-panel-heading">Data Preservation</h3>' +
'<p class="hint">All existing data remains untouched during ownership transfer: tools, stock, borrowing records, return records, history, categories, reports, and audit logs. Only administrative responsibility changes.</p></div>' +
'</div>' +
'\r\n</div></div></section>';
const newS = s.replace(marker, insert, 1);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', newS, 'utf8');
console.log('inserted, new len:', newS.length);