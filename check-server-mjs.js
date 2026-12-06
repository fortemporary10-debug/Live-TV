const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/dist/server.mjs', 'utf8');
const count = (s.match(/table-wrap/g) || []).length;
console.log('table-wrap mentions in dist/server.mjs:', count);
// Check if embedded HTML is in the bundle
const embIdx = s.indexOf('EMBEDDED_HTML');
console.log('EMBEDDED_HTML reference:', embIdx);
// Check if there's any HTML content
const htmlIdx = s.indexOf('<!DOCTYPE html>');
console.log('DOCTYPE html in bundle:', htmlIdx >= 0);
// Check for table-wrap in the escaped form
const wrapped = s.includes('table-wrap\\"><table class=\\"data-table\\"');
console.log('Admin accounts wrapped:', wrapped);
