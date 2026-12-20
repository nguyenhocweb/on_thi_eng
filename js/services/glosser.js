window.DTU_SERVICES = window.DTU_SERVICES || {};

/**
 * Sentence Splitter & Contextual Word-by-Word Glosser.
 * Breaks English text into clean sentences and matches multi-word phrases before single words.
 */
window.DTU_SERVICES.glosser = (function () {
  const PHRASES = window.DTU_DATA.PHRASES || {};
  const WORDS = window.DTU_DATA.WORDS || {};

  // Pre-sort phrases longest-first so multi-word idioms match greedily
  const SORTED_PHRASE_KEYS = Object.keys(PHRASES).sort(
    (a, b) => b.split(' ').length - a.split(' ').length || b.length - a.length
  );

  function normalizeApostrophe(str) {
    return (str || '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
  }

  /**
   * Splits an English paragraph into individual sentences.
   */
  function splitSentences(text) {
    const clean = normalizeApostrophe(text).trim();
    if (!clean) return [];
    const matches = clean.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g);
    return (matches || [clean]).map(s => s.trim()).filter(Boolean);
  }

  /**
   * Tokenizes a sentence into raw word/punctuation tokens preserving surface text.
   */
  function tokenize(sentence) {
    const clean = normalizeApostrophe(sentence);
    const regex = /([A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*'?)|([^\w\s]+|\s+)/g;
    const tokens = [];
    let match;
    while ((match = regex.exec(clean)) !== null) {
      if (match[1]) {
        tokens.push({ type: 'word', text: match[1], lower: match[1].toLowerCase() });
      } else if (match[2]) {
        tokens.push({ type: /\s+/.test(match[2]) ? 'space' : 'punct', text: match[2] });
      }
    }
    return tokens;
  }

  function lookupWord(lower) {
    if (WORDS[lower]) return WORDS[lower];
    // Handle numeric tokens like 8, 10, 25, 30, 2020, 2025, 55, 60
    if (/^\d+$/.test(lower)) return [`số ${lower}`, 'num'];
    // Handle simple plural/verb inflections if exact form wasn't listed
    if (lower.endsWith('s') && WORDS[lower.slice(0, -1)]) {
      return WORDS[lower.slice(0, -1)];
    }
    if (lower.endsWith('es') && WORDS[lower.slice(0, -2)]) {
      return WORDS[lower.slice(0, -2)];
    }
    if (lower.endsWith('ed') && WORDS[lower.slice(0, -2)]) {
      return WORDS[lower.slice(0, -2)];
    }
    if (lower.endsWith('ing') && WORDS[lower.slice(0, -3)]) {
      return WORDS[lower.slice(0, -3)];
    }
    return null;
  }

  /**
   * Builds word-by-word gloss items (with greedy multi-word phrase matching) for a sentence.
   * Returns { surfaceTokens, glossItems }
   */
  function glossSentence(sentence) {
    const tokens = tokenize(sentence);
    const wordIndices = [];
    tokens.forEach((t, idx) => {
      if (t.type === 'word') wordIndices.push(idx);
    });

    const glossItems = [];
    let wi = 0;

    while (wi < wordIndices.length) {
      const startTokIdx = wordIndices[wi];
      let matchedPhrase = null;
      let matchedWordCount = 1;

      // Check up to 5-word phrases starting at wi
      for (const phraseKey of SORTED_PHRASE_KEYS) {
        const phraseWords = phraseKey.split(' ');
        const len = phraseWords.length;
        if (wi + len > wordIndices.length) continue;

        let allMatch = true;
        for (let k = 0; k < len; k++) {
          const tok = tokens[wordIndices[wi + k]];
          if (tok.lower !== phraseWords[k]) {
            allMatch = false;
            break;
          }
          // Ensure no heavy punctuation (comma/period/semicolon) separates phrase words
          if (k > 0) {
            for (let between = wordIndices[wi + k - 1] + 1; between < wordIndices[wi + k]; between++) {
              if (tokens[between].type === 'punct' && /[,.;:!?]/.test(tokens[between].text)) {
                allMatch = false;
                break;
              }
            }
          }
          if (!allMatch) break;
        }

        if (allMatch) {
          matchedPhrase = phraseKey;
          matchedWordCount = len;
          break;
        }
      }

      if (matchedPhrase) {
        const endTokIdx = wordIndices[wi + matchedWordCount - 1];
        const surface = tokens.slice(startTokIdx, endTokIdx + 1).map(t => t.text).join('');
        const entry = PHRASES[matchedPhrase];
        const itemId = `g-${glossItems.length}`;
        for (let k = 0; k < matchedWordCount; k++) {
          tokens[wordIndices[wi + k]].glossId = itemId;
        }
        glossItems.push({
          id: itemId,
          en: surface,
          vi: entry[0],
          pos: entry[1],
          ipa: entry[2] || '',
          isPhrase: true
        });
        wi += matchedWordCount;
      } else {
        const tok = tokens[startTokIdx];
        const entry = lookupWord(tok.lower);
        const itemId = `g-${glossItems.length}`;
        tok.glossId = itemId;
        glossItems.push({
          id: itemId,
          en: tok.text,
          vi: entry ? entry[0] : `(từ mới: ${tok.text})`,
          pos: entry ? entry[1] : '?',
          ipa: entry && entry[2] ? entry[2] : '',
          isPhrase: false,
          missing: !entry
        });
        wi += 1;
      }
    }

    return { tokens, glossItems };
  }

  return {
    splitSentences,
    glossSentence
  };
})();
