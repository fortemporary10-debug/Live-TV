const fs = require('fs');

const filePath = 'D:/Antigravity/sae-rit-tool-management/public/index.html';
let content = fs.readFileSync(filePath, 'utf8');

// Count all known mojibake sequences before fix
const seqs = [
  { bad: 'â†’', good: '→' },   // right arrow
  { bad: 'â€¢', good: '•' },   // bullet
  { bad: 'ðŸ’¡', good: '👋' }, // waving hand
  { bad: 'ðŸ“§', good: '📧' }, // envelope
  { bad: 'ðŸ‘¤', good: '👤' }, // bust in silhouette
  { bad: 'ðŸ”„', good: '🔄' }, // counterclockwise arrows
  { bad: 'â†', good: '←' },   // left arrow
  { bad: 'âš ï¸', good: '⚠' }, // warning sign
  { bad: 'â€"', good: '–' },   // en dash
  { bad: 'â€”', good: '—' },   // em dash
  { bad: 'â€™', good: '’' },   // right single quote
  { bad: 'â€œ', good: '“' },   // left double quote
  { bad: 'â€\u009d', good: '”' }, // right double quote
];

let totalFixed = 0;
for (const s of seqs) {
  const count = (content.match(new RegExp(s.bad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
  if (count > 0) {
    content = content.split(s.bad).join(s.good);
    totalFixed += count;
    console.log(`Fixed ${count}x "${s.bad}" → "${s.good}"`);
  }
}

fs.writeFileSync(filePath, content, 'utf8');
console.log('\nTotal mojibake sequences fixed:', totalFixed);

// Now fix Read Guide buttons: move onclick from div to button
// Pattern: <div class="guide-card" onclick="openGuide('X')">...<button class="btn btn-primary guide-btn">Read Guide</button></div>
let btnFixed = 0;
content = content.replace(
  /<div class="guide-card" onclick="openGuide\('([^']+)'\)">/g,
  (match, guideId) => {
    btnFixed++;
    return `<div class="guide-card">`;
  }
);

content = content.replace(
  /<button class="btn btn-primary guide-btn">Read Guide<\/button>/g,
  (match) => {
    return `<button class="btn btn-primary guide-btn" onclick="openGuide('notification-recipients')">Read Guide</button>`;
  }
);

// Hmm, the above replaceAll won't work per-card. Let me do it properly by processing each card.
// Re-read and do it card by card
content = fs.readFileSync(filePath, 'utf8');

// Fix each guide card: move onclick from div to button
const cardRegex = /<div class="guide-card" onclick="openGuide\('([^']+)'\)">([\s\S]*?)<button class="btn btn-primary guide-btn">Read Guide<\/button>/g;
content = content.replace(cardRegex, (match, guideId, inner) => {
  return `<div class="guide-card">${inner}<button class="btn btn-primary guide-btn" onclick="openGuide('${guideId}')">Read Guide</button>`;
});

fs.writeFileSync(filePath, content, 'utf8');
console.log('Guide card buttons fixed with direct onclick');
