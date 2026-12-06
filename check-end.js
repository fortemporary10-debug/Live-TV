const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', 'utf8');

// Find document.addEventListener('DOMContentLoaded')
const dcIdx = s.indexOf("document.addEventListener('DOMContentLoaded'");
if (dcIdx >= 0) {
  console.log('DOMContentLoaded at:', dcIdx);
  console.log('Context:');
  console.log(s.substring(dcIdx, dcIdx + 400));
} else {
  console.log('DOMContentLoaded not found');
}

// Find the end of the script tag
const scriptEnd = s.lastIndexOf('</script>');
if (scriptEnd >= 0) {
  console.log('\nLast 200 chars before </script>:');
  console.log(JSON.stringify(s.substring(scriptEnd - 200, scriptEnd)));
}
