const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', 'utf8');

// Check admin-borrowings section for table-wrap
const borrowIdx = s.indexOf('id="admin-borrowings"');
if (borrowIdx >= 0) {
  const endIdx = s.indexOf('id="admin-categories"', borrowIdx);
  const section = s.substring(borrowIdx, endIdx);
  console.log('admin-borrowings section:');
  console.log(section);
  console.log('\nHas table-wrap:', section.includes('table-wrap'));
}

// Check admin-email section for table-wrap
const emailIdx = s.indexOf('id="admin-email"');
if (emailIdx >= 0) {
  const endIdx = s.indexOf('</main>', emailIdx);
  const section = s.substring(emailIdx, endIdx);
  console.log('\nadmin-email section:');
  console.log(section);
  console.log('\nHas table-wrap:', section.includes('table-wrap'));
}

// Check admin-ownership section for table-wrap
const ownerIdx = s.indexOf('id="admin-ownership"');
if (ownerIdx >= 0) {
  const endIdx = s.indexOf('</main>', ownerIdx);
  const section = s.substring(ownerIdx, endIdx);
  console.log('\nadmin-ownership section:');
  console.log(section);
  console.log('\nHas table-wrap:', section.includes('table-wrap'));
}
