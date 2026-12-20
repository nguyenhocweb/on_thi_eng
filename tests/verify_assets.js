const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');

const assetRefs = [];
const linkRe = /<link[^>]+href="([^"]+)"/g;
const scriptRe = /<script[^>]+src="([^"]+)"/g;

let m;
while ((m = linkRe.exec(html)) !== null) assetRefs.push(m[1]);
while ((m = scriptRe.exec(html)) !== null) assetRefs.push(m[1]);

let missingAssets = 0;
for (const rel of assetRefs) {
  const full = path.join(rootDir, rel);
  if (!fs.existsSync(full)) {
    console.error(`MISSING ASSET: ${rel}`);
    missingAssets++;
  }
}

global.window = {};
for (const rel of assetRefs.filter(r => r.startsWith('js/data/') || r === 'js/services/glosser.js')) {
  require(path.join(rootDir, rel));
}

const d = window.DTU_DATA;
const stats = {
  ticket1Questions: d.ticket1.parts.part1.questions.length + d.ticket1.parts.part2.questions.length,
  unit1: { q: d.unit1.questions.length, t: d.unit1.topics.length },
  unit2: { q: d.unit2.questions.length, t: d.unit2.topics.length },
  unit3: { q: d.unit3.questions.length, t: d.unit3.topics.length, v: d.unit3.vocabulary.length },
  unit4: { q: d.unit4.questions.length, t: d.unit4.topics.length }
};

console.log('Verified assets count:', assetRefs.length, '| Missing:', missingAssets);
console.log('Corpus stats:', JSON.stringify(stats));
if (missingAssets > 0) process.exit(1);
