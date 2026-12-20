const path = require('path');
global.window = {};
require(path.resolve(__dirname, '../js/data/dictionary.js'));
require(path.resolve(__dirname, '../js/services/glosser.js'));

const { glossSentence } = window.DTU_SERVICES.glosser;

const samples = [
  "Today, I'd like to share a recipe for fried rice and turn off fossil fuels.",
  'Traditional food, on the other hand, dropped from 55% to 20%.',
  'Without electricity, we would go back to the Stone Age.'
];

for (const s of samples) {
  const res = glossSentence(s);
  console.log('SENTENCE:', s);
  console.log(
    '  GLOSS:',
    res.glossItems.map(i => `${i.en}=>${i.vi}${i.isPhrase ? '[P]' : ''}`).join(' | ')
  );
  const missing = res.glossItems.filter(i => i.missing);
  if (missing.length > 0) {
    console.error('  MISSING:', missing);
    process.exit(1);
  }
}
