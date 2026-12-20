const fs = require('fs');
const path = require('path');

global.window = {};
const files = [
  'js/data/dictionary.js',
  'js/data/ticket1.js',
  'js/data/unit1.js',
  'js/data/unit2.js',
  'js/data/unit3.js',
  'js/data/unit4.js',
  'js/services/glosser.js'
];

for (const f of files) {
  require(path.resolve(__dirname, '..', f));
}

const { glossSentence, splitSentences } = window.DTU_SERVICES.glosser;
const data = window.DTU_DATA;

const missingMap = new Map();
let totalSentences = 0;

function scanText(text, source) {
  for (const s of splitSentences(text)) {
    totalSentences++;
    const { glossItems } = glossSentence(s);
    for (const item of glossItems) {
      if (item.missing) {
        const key = item.en.toLowerCase();
        if (!missingMap.has(key)) missingMap.set(key, source);
      }
    }
  }
}

// Ticket 1
scanText(data.ticket1.parts.part1.topic, 'ticket1.part1.topic');
data.ticket1.parts.part1.questions.forEach(q => {
  scanText(q.question, q.id);
  scanText(q.answer, q.id + '.ans');
});
scanText(data.ticket1.parts.part2.situation, 'ticket1.part2.situation');
data.ticket1.parts.part2.questions.forEach(q => {
  scanText(q.question, q.id);
  scanText(q.answer, q.id + '.ans');
});
scanText(data.ticket1.parts.part3.prompt, 'ticket1.part3.prompt');

// Units 1-4
['unit1', 'unit2', 'unit3', 'unit4'].forEach(uid => {
  const u = data[uid];
  u.questions.forEach(q => {
    scanText(q.question, q.id);
    scanText(q.answer, q.id + '.ans');
  });
  (u.vocabulary || []).forEach((v, vidx) => {
    (v.examples || []).forEach((ex, eidx) => {
      scanText(ex.en, `${uid}-vocab-${vidx}-ex${eidx}`);
    });
  });
  (u.topics || []).forEach(t => {
    scanText(t.prompt, t.id);
    t.suggestions.forEach((sg, idx) => {
      sg.paragraphs.forEach((p, pidx) => {
        scanText(p.en, `${t.id}-s${idx}-p${pidx}`);
      });
    });
  });
});

console.log(`Scanned ${totalSentences} sentences.`);
console.log(`Missing unique words (${missingMap.size}):`);
for (const [word, src] of missingMap.entries()) {
  console.log(`  "${word}" (from ${src})`);
}
if (missingMap.size > 0) process.exit(1);
