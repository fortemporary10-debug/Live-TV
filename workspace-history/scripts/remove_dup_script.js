const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const firstScript=s.indexOf('<script>');
const firstScriptEnd=s.indexOf('</script>', firstScript)+9;
// Check if there's a second script
const secondScript=s.indexOf('<script>', firstScriptEnd);
console.log('first:', firstScript, 'firstEnd:', firstScriptEnd, 'second:', secondScript);
if (secondScript !== -1) {
  // Remove the first script block
  const ns = s.slice(0, firstScript) + s.slice(firstScriptEnd);
  fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', ns, 'utf8');
  console.log('removed first script block. new len:', ns.length);
} else {
  console.log('only one script, nothing to remove');
}