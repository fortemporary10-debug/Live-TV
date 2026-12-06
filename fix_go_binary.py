path = r"D:\Antigravity\Projects\sae-rit-tool-management\public\index.html"

with open(path, 'rb') as f:
    content = f.read()

# Try both LF and CRLF
old_go_lf = b"""  if (id === 'inventory') renderInventory();
  if (id === 'borrow') renderBorrow();
  if (id === 'contact') loadContactInfo();
}

function navigateToPage(id, replace = false) {"""

old_go_crlf = b"""  if (id === 'inventory') renderInventory();\r\n  if (id === 'borrow') renderBorrow();\r\n  if (id === 'contact') loadContactInfo();\r\n}\r\n\r\nfunction navigateToPage(id, replace = false) {"""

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

if old_go_crlf in content:
    content = content.replace(old_go_crlf, new_go, 1)
    print("go() updated (CRLF)")
elif old_go_lf in content:
    content = content.replace(old_go_lf, new_go, 1)
    print("go() updated (LF)")
else:
    print("WARNING: go() marker not found in either format")

with open(path, 'wb') as f:
    f.write(content)

print("Done")
