path = r"D:\Antigravity\Projects\sae-rit-tool-management\public\index.html"

with open(path, 'rb') as f:
    content = f.read()

old_func = b"""async function loadReturns() {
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
    tableWrap.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Borrower</th><th>Team</th><th>Tool</th><th>Borrowed</th><th>Returned</th><th>Outstanding</th><th>Action</th></tr></thead><tbody>${rows || '<tr><td colspan="7" class="empty-state">No outstanding items.</td></tr>'}</tbody></table></div>`;
  } catch (e) { toast(e.message); }
}"""

new_func = b"""async function loadReturns() {
  try {
    const data = await api('/returns/pending');
    returnsCache = data;
    const container = document.getElementById('adminReturnsTable');
    if (!container) return;
    const badge = document.getElementById('retPendingBadge');
    if (badge) badge.textContent = data.length + ' returns to review';
    if (!data.length) {
      container.innerHTML = '<div class="empty-state">No returns awaiting review.</div>';
      return;
    }
    let html = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Borrower</th><th>Team</th><th>Tool</th><th>Photo</th><th>Status</th><th>Action</th></tr></thead><tbody>';
    for (const b of data) {
      for (const i of (b.items || [])) {
        if (i.outstanding <= 0) continue;
        const hasPhoto = i.proof && i.proof.photo_url;
        html += `<tr>
          <td data-label="Borrower">${escapeHtml(b.borrower_name)}</td>
          <td data-label="Team">${escapeHtml(b.team)}</td>
          <td data-label="Tool">${escapeHtml(i.emoji || '')} ${escapeHtml(i.name)} \u00d7 ${i.outstanding}</td>
          <td data-label="Photo">${hasPhoto ? '<img src="' + escapeHtml(i.proof.photo_url) + '" style="width:40px;height:40px;object-fit:cover;border-radius:6px;border:1px solid var(--border);">' : '<span style="color:var(--muted);font-size:11px">No photo</span>'}</td>
          <td data-label="Location">${i.proof && i.proof.location ? escapeHtml(i.proof.location) : '<span style="color:var(--muted);font-size:11px">Not shared</span>'}</td>
          <td data-label="Action">
            <button class="table-action" onclick="verifyStudentReturn(${b.id}, 'verify')">Verify</button>
            <button class="table-action" style="color:#dc2626;border:1px solid #dc2626;" onclick="verifyStudentReturn(${b.id}, 'reject')">Flag</button>
          </td>
        </tr>`;
      }
    }
    html += '</tbody></table></div>';
    container.innerHTML = html;
  } catch (e) { toast(e.message); }
}"""

if old_func in content:
    content = content.replace(old_func, new_func, 1)
    print("loadReturns updated")
else:
    print("WARNING: loadReturns marker not found")

with open(path, 'wb') as f:
    f.write(content)

print("Done")
