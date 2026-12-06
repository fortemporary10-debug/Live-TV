const https = require('https');
const fs = require('fs');
const path = require('path');

// Brevo API configuration from environment
// Use env() wrapper to prevent esbuild from constant-folding process.env at build time
function env(key) {
  // First try process.env
  if (process.env[key]) return process.env[key];
  // Fallback: read .env file directly at runtime (for Prisma Compute where .env may not exist)
  try {
    const envPath = path.join(__dirname, '.env');
    if (fs.existsSync(envPath)) {
      for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const idx = trimmed.indexOf('=');
        if (idx === -1) continue;
        const k = trimmed.slice(0, idx).trim();
        const v = trimmed.slice(idx + 1).trim();
        if (k === key) return v;
      }
    }
  } catch (e) { /* ignore */ }
  return '';
}

function getBrevoConfig() {
  return {
    apiKey: env('BREVO_API_KEY'),
    senderEmail: env('BREVO_SENDER_EMAIL') || 'saerit.toolsincharge@gmail.com',
    senderName: env('BREVO_SENDER_NAME') || 'SAE RIT Tool Management'
  };
}

function isBrevoConfigured() {
  const cfg = getBrevoConfig();
  return !!(cfg.apiKey && cfg.senderEmail);
}

async function sendViaBrevo(to, subject, text, html) {
  const cfg = getBrevoConfig();
  const recipients = String(to).split(',').map(e => e.trim()).filter(Boolean).map(e => ({ email: e }));

  const payload = JSON.stringify({
    sender: { name: cfg.senderName, email: cfg.senderEmail },
    to: recipients,
    subject: subject,
    textContent: text,
    htmlContent: html || undefined
  });

  return new Promise((resolve) => {
    const req = https.request({
      hostname: 'api.brevo.com',
      path: '/v3/smtp/email',
      method: 'POST',
      headers: {
        'api-key': cfg.apiKey,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          let messageId = null;
          try { messageId = JSON.parse(data).messageId; } catch (e) {}
          resolve({ ok: true, messageId });
        } else {
          let err = data;
          try { err = JSON.parse(data).message || data; } catch (e) {}
          resolve({ ok: false, reason: `Brevo API ${res.statusCode}: ${err}` });
        }
      });
    });
    req.on('error', (e) => resolve({ ok: false, reason: e.message }));
    req.write(payload);
    req.end();
  });
}

function logEmail(recipient, subject, status, error, messageId) {
  console.log(`[EMAIL] to=${recipient} subject="${subject}" status=${status} ${error ? 'error='+error : ''} ${messageId ? 'id='+messageId : ''}`);
}

async function sendMail(to, subject, text, html) {
  const recipients = String(to).split(',').map(e => e.trim()).filter(Boolean);

  if (!isBrevoConfigured()) {
    // Mock email provider for dev/testing
    console.log('MOCK EMAIL to ' + recipients.join(', ') + ' | Subject: ' + subject);
    console.log('--- Body ---\n' + text + '\n--- End ---');
    for (const r of recipients) logEmail(r, subject, 'mock', 'Brevo not configured (mock)', null);
    return { ok: true, mock: true };
  }

  const result = await sendViaBrevo(to, subject, text, html);
  for (const r of recipients) {
    logEmail(r, subject, result.ok ? 'sent' : 'failed', result.ok ? null : result.reason, result.messageId);
  }
  return result;
}

async function getToolsInChargeEmail() {
  const { prisma } = require('./db');
  const row = await prisma.setting.findUnique({ where: { key: 'email_address' } });
  return row ? String(row.value || '').trim() : '';
}

async function getBorrowEmailFormat() {
  const { prisma } = require('./db');
  const row = await prisma.setting.findUnique({ where: { key: 'borrow_email_format' } });
  return row ? String(row.value || 'professional') : 'professional';
}

async function getOrgNotificationEmail() {
  const { prisma } = require('./db');
  const row = await prisma.setting.findUnique({ where: { key: 'org_notification_email' } });
  return row ? String(row.value || '').trim() : '';
}

function istDate(iso) {
  if (!iso) return '-';
  const d = new Date(String(iso).replace(' ', 'T') + 'Z');
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'long', year: 'numeric' });
}
function istTime(iso) {
  if (!iso) return '-';
  const d = new Date(String(iso).replace(' ', 'T') + 'Z');
  if (isNaN(d)) return iso;
  return d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true });
}

function formatBorrowEmail(borrowing, format) {
  const items = (borrowing.items || []).map(i => `${i.name} x ${i.quantity}`).join(', ');
  const ts = borrowing.borrowed_at;
  const lines = (borrowing.items || []).map(i => `  - ${i.name} x ${i.quantity}`).join('\n');
  const totalItems = (borrowing.items || []).reduce((a, i) => a + i.quantity, 0);

  let text = '';
  let html = '';

  switch (format) {
    case 'professional': {
      const toolRows = (borrowing.items || []).map(i =>
        `${i.name} | ${i.quantity} | ${i.available_stock != null ? i.available_stock : '-'}`
      ).join('\n');
      text = [
        'SAE RIT Tool Management System',
        '',
        'A new borrowing request has been submitted.',
        '',
        'Borrower Details',
        '----------------',
        'Name: ' + borrowing.borrower_name,
        'Team: ' + borrowing.team,
        'Contact: ' + (borrowing.contact || 'Not Provided'),
        'Date: ' + istDate(borrowing.borrowed_at),
        'Time: ' + istTime(borrowing.borrowed_at),
        '',
        'Tools Requested',
        '---------------',
        ...(borrowing.items || []).map(i => `${i.name} | ${i.quantity} | ${i.available_stock != null ? i.available_stock : '-'}`),
        '',
        'Total: ' + totalItems + ' items',
        '',
        'Request successfully recorded',
        '',
        'Automated notification from SAE RIT Tool Management System. Check the admin dashboard for complete details.'
      ].join('\n');
      html = `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#172033;">
          <h2 style="color:#2563eb;margin:0 0 4px;">SAE RIT Tool Management System</h2>
          <p style="margin:0 0 16px;color:#718096;">A new borrowing request has been submitted.</p>
          <h3 style="color:#2563eb;margin:16px 0 8px;">Borrower Details</h3>
          <table style="width:100%;border-collapse:collapse;margin:0 0 16px;">
            <tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;width:100px;">Name</td><td style="padding:6px 8px;">${esc(borrowing.borrower_name)}</td></tr>
            <tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;">Team</td><td style="padding:6px 8px;">${esc(borrowing.team)}</td></tr>
            <tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;">Contact</td><td style="padding:6px 8px;">${esc(borrowing.contact || 'Not Provided')}</td></tr>
            <tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;">Date</td><td style="padding:6px 8px;">${esc(istDate(borrowing.borrowed_at))}</td></tr>
            <tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;">Time</td><td style="padding:6px 8px;">${esc(istTime(borrowing.borrowed_at))}</td></tr>
          </table>
          <h3 style="color:#2563eb;margin:16px 0 8px;">Tools Requested</h3>
          <table style="width:100%;border-collapse:collapse;margin:0 0 16px;">
            <thead>
              <tr style="background:#2563eb;color:#fff;">
                <th style="padding:8px;text-align:left;">Tool</th>
                <th style="padding:8px;text-align:center;">Borrowed Quantity</th>
                <th style="padding:8px;text-align:center;">Available Stock</th>
              </tr>
            </thead>
            <tbody>${(borrowing.items || []).map(i => `<tr><td style="padding:8px;border:1px solid #e6ebf3;">${esc(i.name)}</td><td style="padding:8px;border:1px solid #e6ebf3;text-align:center;">${i.quantity}</td><td style="padding:8px;border:1px solid #e6ebf3;text-align:center;">${i.available_stock != null ? i.available_stock : '-'}</td></tr>`).join('')}</tbody>
          </table>
          <p style="font-weight:bold;margin:8px 0;">Total: ${totalItems} items</p>
          <p style="color:#15803d;font-weight:bold;margin:12px 0;">Request successfully recorded</p>
          <hr style="border:none;border-top:1px solid #e6ebf3;margin:16px 0;">
          <p style="color:#718096;font-size:12px;margin:0;">Automated notification from SAE RIT Tool Management System. Check the admin dashboard for complete details.</p>
        </div>
      `;
      break;
    }
    case 'styled': {
      html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;"><h2 style="color:#c9a227;border-bottom:2px solid #c9a227;padding-bottom:8px;">NEW BORROWING REQUEST</h2><table style="width:100%;border-collapse:collapse;margin:12px 0;"><tr><td style="padding:6px 0;font-weight:bold;color:#c9a227;width:120px;">Borrower</td><td style="padding:6px 0;">${esc(borrowing.borrower_name)}</td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#c9a227;">Team</td><td style="padding:6px 0;">${esc(borrowing.team)}</td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#c9a227;">Contact</td><td style="padding:6px 0;">${esc(borrowing.contact || '-')}</td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#c9a227;">Purpose</td><td style="padding:6px 0;">${esc(borrowing.purpose || '-')}</td></tr><tr><td style="padding:6px 0;font-weight:bold;color:#c9a227;">Borrowed at</td><td style="padding:6px 0;">${esc(ts)}</td></tr></table><h3 style="color:#c9a227;margin-top:16px;">Tools</h3><ul style="margin:8px 0;padding-left:20px;">${(borrowing.items || []).map(i => `<li>${esc(i.name)} <strong>x ${i.quantity}</strong></li>`).join('')}</ul><hr style="border:none;border-top:1px solid #ddd;margin:16px 0;"><p style="color:#666;font-size:12px;">Please update inventory and records accordingly.</p></div>`;
      text = ['NEW BORROWING REQUEST', '', 'Borrower: ' + borrowing.borrower_name, 'Team: ' + borrowing.team, 'Contact: ' + (borrowing.contact || '-'), 'Purpose: ' + (borrowing.purpose || '-'), 'Borrowed at: ' + ts, '', 'Tools:', lines, '', 'Please update inventory and records accordingly.'].join('\n');
      break;
    }
    case 'compact':
      text = `New borrowing request: ${borrowing.borrower_name} (${borrowing.team}) borrowed ${items}. Time: ${ts}.`;
      html = `<p><strong>New borrowing request:</strong> ${esc(borrowing.borrower_name)} (${esc(borrowing.team)}) borrowed ${esc(items)}. Time: ${esc(ts)}.</p>`;
      break;
    case 'minimal':
      text = `Borrower: ${borrowing.borrower_name}\nTeam: ${borrowing.team}\nTools: ${items}`;
      html = `<p><strong>Borrower:</strong> ${esc(borrowing.borrower_name)}<br><strong>Team:</strong> ${esc(borrowing.team)}<br><strong>Tools:</strong> ${esc(items)}</p>`;
      break;
    case 'alert':
      text = `⚠️ NEW BORROWING REQUEST\n\nBorrower: ${borrowing.borrower_name}\nTeam: ${borrowing.team}\nContact: ${borrowing.contact || '-'}\nTools: ${items}\nTime: ${ts}\n\nPlease process this request.`;
      html = `<h2 style="color:#c9a227;">⚠️ NEW BORROWING REQUEST</h2><p><strong>Borrower:</strong> ${esc(borrowing.borrower_name)}<br><strong>Team:</strong> ${esc(borrowing.team)}<br><strong>Contact:</strong> ${esc(borrowing.contact || '-')}<br><strong>Tools:</strong> ${esc(items)}<br><strong>Time:</strong> ${esc(ts)}</p><p>Please process this request.</p>`;
      break;
    case 'detailed':
    default:
      text = ['New Borrowing Request', '---------------------', `Borrower: ${borrowing.borrower_name}`, `Team: ${borrowing.team}`, `Contact: ${borrowing.contact || '-'}`, `Purpose: ${borrowing.purpose || '-'}`, `Borrowed at: ${ts}`, '', 'Tools:', lines, '', 'Please update inventory and records accordingly.'].join('\n');
      html = `<h2>New Borrowing Request</h2><p><strong>Borrower:</strong> ${esc(borrowing.borrower_name)}<br><strong>Team:</strong> ${esc(borrowing.team)}<br><strong>Contact:</strong> ${esc(borrowing.contact || '-')}<br><strong>Purpose:</strong> ${esc(borrowing.purpose || '-')}<br><strong>Borrowed at:</strong> ${esc(ts)}</p><p><strong>Tools:</strong></p><ul>${(borrowing.items || []).map(i => `<li>${esc(i.name)} x ${esc(i.quantity)}</li>`).join('')}</ul><p>Please update inventory and records accordingly.</p>`;
      break;
  }

  return { text, html };
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

module.exports = { sendMail, getToolsInChargeEmail, getOrgNotificationEmail, getBorrowEmailFormat, formatBorrowEmail, isBrevoConfigured, getBrevoConfig };
