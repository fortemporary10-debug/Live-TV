path = r"D:\Antigravity\Projects\sae-rit-tool-management\public\index.html"
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Find the exact marker
marker = "  } catch (e) { toast(e.message); }\n}\n\n// ---- History ----"
if marker not in content:
    # Try with \r\n
    marker = "  } catch (e) { toast(e.message); }\r\n}\r\n\r\n// ---- History ----"
    print("Using CRLF line endings")
else:
    print("Using LF line endings")

return_js = '''
// ---- Student Return Tools ----
let currentReturnBorrowing = null;
let returnPhotos = {}; // tool_id -> File object

async function lookupReturn() {
  const borrowerId = document.getElementById('retBorrowerId')?.value;
  const name = document.getElementById('retName')?.value?.trim();
  const team = document.getElementById('retTeam')?.value?.trim();
  const statusEl = document.getElementById('retLookupStatus');
  if (!borrowerId && (!name || !team)) {
    statusEl.textContent = 'Enter a borrower ID, or your name and team.';
    statusEl.style.color = '#dc2626';
    return;
  }
  try {
    const res = await fetch('/api/returns/lookup?borrower_id=' + encodeURIComponent(borrowerId || '') + '&name=' + encodeURIComponent(name || '') + '&team=' + encodeURIComponent(team || ''));
    let data;
    try { data = await res.json(); } catch { data = {}; }
    if (!res.ok) throw new Error((data && data.error) || 'No active borrowing found.');
    currentReturnBorrowing = data;
    returnPhotos = {};
    statusEl.textContent = '';
    const box = document.getElementById('retBorrowingBox');
    if (box) box.style.display = 'block';
    renderReturnTools(data);
  } catch (e) {
    statusEl.textContent = e.message;
    statusEl.style.color = '#dc2626';
  }
}

function renderReturnTools(b) {
  const list = document.getElementById('retToolsList');
  if (!list) return;
  const outstandingItems = (b.items || []).filter(i => i.outstanding > 0);
  if (!outstandingItems.length) {
    list.innerHTML = '<div class="empty-state">All tools in this borrowing have already been returned.</div>';
    return;
  }
  list.innerHTML = outstandingItems.map(i => `<div class="field" style="margin-bottom:12px;padding:12px;background:var(--surface2);border-radius:10px;border:1px solid var(--border);">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
      <div style="flex:1;">
        <div style="font-weight:700;font-size:15px;margin-bottom:4px">${escapeHtml(i.emoji || '\uD83D\uDD27')} ${escapeHtml(i.name)}</div>
        <div style="font-size:12px;color:var(--muted);">Borrowed ${i.quantity} \u00b7 Already returned ${i.returned_qty} \u00b7 Outstanding ${i.outstanding}</div>
      </div>
      <div style="min-width:200px;">
        <label style="display:block;font-size:12px;margin-bottom:6px;color:var(--muted)">Photo of ${escapeHtml(i.name)} <span class="required">*</span></label>
        <input type="file" id="retPhoto_${i.tool_id}" accept="image/*" onchange="selectReturnPhoto(${i.tool_id}, this)">
        <div id="retPhotoPreview_${i.tool_id}" style="margin-top:6px"></div>
      </div>
    </div>
  </div>`).join('');
}

function selectReturnPhoto(toolId, input) {
  const file = input.files && input.files[0];
  if (!file) return;
  returnPhotos[toolId] = file;
  const preview = document.getElementById('retPhotoPreview_' + toolId);
  if (preview) {
    preview.innerHTML = '<div style="font-size:12px;color:var(--blue);margin-top:4px">\uD83D\uDCF7 Photo selected: ' + escapeHtml(file.name) + ' (' + Math.round(file.size / 1024) + ' KB)</div>';
  }
}

function resetReturn() {
  currentReturnBorrowing = null;
  returnPhotos = {};
  document.getElementById('retBorrowerId')?.value = '';
  document.getElementById('retName')?.value = '';
  document.getElementById('retTeam')?.value = '';
  document.getElementById('retLocation')?.value = '';
  document.getElementById('retBorrowingBox')?.style?.setProperty('display', 'none');
  document.getElementById('retSuccessBox')?.style?.setProperty('display', 'none');
  document.getElementById('retToolsList')?.innerHTML = '';
  document.getElementById('retLookupStatus')?.textContent = '';
  document.getElementById('retSubmitStatus')?.textContent = '';
  document.querySelectorAll('input[type="file"][id^="retPhoto_"]').forEach(el => el.value = '');
}

async function submitStudentReturn() {
  if (!currentReturnBorrowing) { toast('No borrowing selected.'); return; }
  const b = currentReturnBorrowing;
  const outstandingItems = (b.items || []).filter(i => i.outstanding > 0);
  const missing = outstandingItems.filter(i => !returnPhotos[i.tool_id]);
  if (missing.length) {
    toast('Please upload a photo for each tool: ' + missing.map(i => i.name).join(', '));
    return;
  }
  const location = document.getElementById('retLocation')?.value?.trim() || null;
  try {
    const formData = new FormData();
    formData.append('borrower_name', b.borrower_name);
    formData.append('team', b.team);
    formData.append('location', location || '');
    const toolIds = outstandingItems.map(i => ({ tool_id: i.tool_id, quantity: i.outstanding }));
    formData.append('tool_ids', JSON.stringify(toolIds));
    outstandingItems.forEach(i => {
      if (returnPhotos[i.tool_id]) {
        formData.append('photos', returnPhotos[i.tool_id], 'tool_' + i.tool_id + '_' + returnPhotos[i.tool_id].name);
      }
    });
    const res = await fetch('/api/returns', { method: 'POST', body: formData, credentials: 'include' });
    let data;
    try { data = await res.json(); } catch { data = {}; }
    if (!res.ok) throw new Error((data && data.error) || 'Return submission failed.');
    document.getElementById('retBorrowingBox')?.style?.setProperty('display', 'none');
    document.getElementById('retSuccessBox')?.style?.setProperty('display', 'block');
    document.getElementById('retSubmitStatus')?.textContent = '';
    toast('Return submitted successfully!');
  } catch (e) {
    document.getElementById('retSubmitStatus')?.textContent = e.message;
    document.getElementById('retSubmitStatus')?.style?.setProperty('color', '#dc2626');
  }
}
'''

# Update go() to handle 'return' page
old_go = """  if (id === 'inventory') renderInventory();
  if (id === 'borrow') renderBorrow();
  if (id === 'contact') loadContactInfo();
}"""
new_go = """  if (id === 'inventory') renderInventory();
  if (id === 'borrow') renderBorrow();
  if (id === 'contact') loadContactInfo();
  if (id === 'return') {
    document.getElementById('retBorrowerId')?.value = '';
    document.getElementById('retName')?.value = '';
    document.getElementById('retTeam')?.value = '';
    document.getElementById('retLocation')?.value = '';
    document.getElementById('retBorrowingBox')?.style?.setProperty('display', 'none');
    document.getElementById('retSuccessBox')?.style?.setProperty('display', 'none');
    document.getElementById('retLookupStatus')?.textContent = '';
    document.getElementById('retSubmitStatus')?.textContent = '';
    document.getElementById('retToolsList')?.innerHTML = '';
  }"""
content = content.replace(old_go, new_go)

# Insert JS after submitReturn closing brace and before History
content = content.replace(marker, "  } catch (e) { toast(e.message); }\n}\n\n" + return_js + "\n// ---- History ----")

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Inserted successfully")
