import re

path = r"D:\Antigravity\Projects\sae-rit-tool-management\public\index.html"
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

return_page = '''<section class="page" id="return"><div class="page-heading"><div class="eyebrow">Return tools</div><h1 class="h1">Return borrowed tools</h1><p class="lead">Find your borrowing request and upload a photo of each tool you are handing back.</p></div>

<div class="panel">
  <div class="panel-title"><span class="step-number">1</span><div><h2>Find your borrowing</h2><p>Enter your borrower ID, or your name and team.</p></div></div>
  <div class="form-grid">
    <div class="field"><label>Borrower ID <span class="hint">(Optional)</span></label><input id="retBorrowerId" type="number" placeholder="e.g. 104"></div>
    <div class="field"><label>Full name</label><input id="retName" placeholder="Enter your full name"></div>
    <div class="field"><label>Team</label><input id="retTeam" placeholder="BAJA / eBAJA / BDC / DDC / Other"></div>
  </div>
  <div class="modal-actions" style="justify-content:flex-start;margin-top:12px">
    <button class="btn btn-primary" onclick="lookupReturn()">Find my borrowing →</button>
  </div>
  <div id="retLookupStatus" class="hint" style="margin-top:10px"></div>
</div>

<div id="retBorrowingBox" style="display:none;margin-top:18px">
  <div class="panel">
    <div class="panel-title"><span class="step-number">2</span><div><h2>Your borrowed tools</h2><p>Upload one photo of each tool you are returning.</p></div></div>
    <div id="retToolsList"></div>
    <div class="field" style="margin-top:14px">
      <label>Location <span class="hint">(Optional — where you are returning from)</span></label>
      <input id="retLocation" type="text" placeholder="e.g. SAE Workshop, Block A">
    </div>
    <div class="modal-actions" style="margin-top:16px">
      <button class="btn btn-ghost" onclick="resetReturn()">← Choose another borrowing</button>
      <button class="btn btn-primary" onclick="submitStudentReturn()">Submit return →</button>
    </div>
    <div id="retSubmitStatus" class="hint" style="margin-top:10px"></div>
  </div>
</div>

<div id="retSuccessBox" style="display:none;margin-top:18px">
  <div class="panel" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;">
    <div style="font-size:32px;margin-bottom:8px">✅</div>
    <h2 style="margin:0 0 8px">Return submitted</h2>
    <p style="margin:0">Your tools are back in stock. The SAE Tools In-charge will review your photos when they are available.</p>
    <button class="btn btn-primary" onclick="go('home')" style="margin-top:14px">Back to homepage</button>
  </div>
</div></section>

<section class="page" id="login">'''

content = content.replace(
    '</section>\n\n<section class="page" id="login">',
    return_page
)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Return page inserted successfully")
