path = r"D:\Antigravity\Projects\sae-rit-tool-management\public\index.html"

with open(path, 'rb') as f:
    content = f.read()

# Find the start of loadReturns function
start_marker = b"async function loadReturns() {"
start_pos = content.find(start_marker)
if start_pos == -1:
    print("ERROR: Could not find start of loadReturns")
    # Try to find any loadReturns
    idx = content.find(b"loadReturns")
    print("Found loadReturns at:", idx)
else:
    print("Found loadReturns at:", start_pos)

# Find the end - look for }\n\n// ---- History ----
end_marker = b"\n// ---- History ----"
end_pos = content.find(end_marker, start_pos)
if end_pos == -1:
    end_marker = b"\r\n// ---- History ----"
    end_pos = content.find(end_marker, start_pos)

if end_pos != -1:
    # Include the closing } of the function
    # The end_marker starts with \n, so the } is right before it
    func_end = end_pos  # position of \n before // ----
    # Go back to find the }
    brace_pos = content.rfind(b"}", start_pos, func_end)
    if brace_pos != -1:
        func_end = brace_pos + 1
    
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
    let html = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Borrower</th><th>Team</th><th>Tool</th><th>Photo</th><th>Location</th><th>Action</th></tr></thead><tbody>';
    for (const b of data) {
      for (const i of (b.items || [])) {
        if (i.outstanding <= 0) continue;
        const hasPhoto = i.proof && i.proof.photo_url;
        html += '<tr>' +
          '<td data-label="Borrower">' + escapeHtml(b.borrower_name) + '</td>' +
          '<td data-label="Team">' + escapeHtml(b.team) + '</td>' +
          '<td data-label="Tool">' + escapeHtml(i.emoji || '') + ' ' + escapeHtml(i.name) + ' × ' + i.outstanding + '</td>' +
          '<td data-label="Photo">' + (hasPhoto ? '<img src="' + escapeHtml(i.proof.photo_url) + '" style="width:40px;height:40px;object-fit:cover;border-radius:6px;border:1px solid var(--border);">' : '<span style="color:var(--muted);font-size:11px">No photo</span>') + '</td>' +
          '<td data-label="Location">' + (i.proof && i.proof.location ? escapeHtml(i.proof.location) : '<span style="color:var(--muted);font-size:11px">Not shared</span>') + '</td>' +
          '<td data-label="Action">' +
          '<button class="table-action" onclick="verifyStudentReturn(' + b.id + ", 'verify')\">Verify</button> ' +
          '<button class="table-action" style="color:#dc2626;border:1px solid #dc2626;" onclick="verifyStudentReturn(' + b.id + ", 'reject')\">Flag</button>' +
          '</td>' +
          '</tr>';
      }
    }
    html += '</tbody></table></div>';
    container.innerHTML = html;
  } catch (e) { toast(e.message); }
}"""

    content = content[:start_pos] + new_func + content[func_end:]
    
    with open(path, 'wb') as f:
        f.write(content)
    
    print("loadReturns replaced successfully")
else:
    print("ERROR: Could not find end marker")

print("Done")
