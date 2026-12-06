const fs = require('fs');

const filePath = 'D:/Antigravity/sae-rit-tool-management/public/index.html';
const content = fs.readFileSync(filePath, 'utf8');

// Step 1: Find and temporarily replace all characters with code point > 255
// (these are already-proper emojis that would be corrupted by latin1 encoding)
const placeholders = [];
let working = content;
const highCharRegex = /[^\x00-\xFF]/g;
let match;
while ((match = highCharRegex.exec(working)) !== null) {
  const char = match[0];
  const placeholder = `__HIGH_CHAR_${placeholders.length}__`;
  placeholders.push({ placeholder, char });
  working = working.split(char).join(placeholder);
}

console.log('High-char placeholders created:', placeholders.length);

// Step 2: Do the latin1→utf8 round-trip on the rest (all mojibake is now Latin-1 range)
const fixed = Buffer.from(working, 'latin1').toString('utf8');

// Step 3: Restore placeholders
let result = fixed;
for (const p of placeholders) {
  result = result.split(p.placeholder).join(p.char);
}

fs.writeFileSync(filePath, result, 'utf8');

// Verify
const remainingMojibake = result.match(/[âðïî][^\x00-\x7F]/g);
if (remainingMojibake && remainingMojibake.length > 0) {
  console.log('WARNING: Possible remaining mojibake:', [...new Set(remainingMojibake)].slice(0, 20));
} else {
  console.log('No remaining mojibake patterns detected.');
}

// Check key emojis
const check = ['🔨','🔧','📏','⚙️','🦺','🥽','🧰','🔋','📐','🧪','🧲','🪚','🛠️','⚡','📦','🔩','🗜️','🧯','🔍','→','•','📧','👤','🔄','←','⚠','✅','✉','✎','™','📖','🔧','📝','🦺','⚡','📦'];
for (const e of check) {
  const count = (result.match(new RegExp(e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
  if (count > 0) console.log(`Found ${count}x "${e}"`);
}
