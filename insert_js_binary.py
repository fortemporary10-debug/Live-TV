path = r"D:\Antigravity\Projects\sae-rit-tool-management\public\index.html"
js_path = r"D:\Antigravity\Projects\sae-rit-tool-management\return_functions.js"

with open(path, 'rb') as f:
    content = f.read()

with open(js_path, 'rb') as f:
    js = f.read()

# 1. Update go() to handle 'return' page
old_go = b"""  if (id === 'inventory') renderInventory();
  if (id === 'borrow') renderBorrow();
  if (id === 'contact') loadContactInfo();
}

function navigateToPage(id, replace = false) {"""

new_go = b"""  if (id === 'inventory') renderInventory();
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
  }
}

function navigateToPage(id, replace = false) {"""

if old_go in content:
    content = content.replace(old_go, new_go, 1)
    print("go() updated")
else:
    print("WARNING: go() marker not found")

# 2. Insert JS functions before // ---- History ----
marker = b"\n// ---- History ----"
if marker in content:
    insert_pos = content.index(marker)
    content = content[:insert_pos] + b"\n" + js + b"\n" + content[insert_pos:]
    print("JS inserted before History section")
else:
    print("WARNING: History marker not found")

with open(path, 'wb') as f:
    f.write(content)

print("Done")
