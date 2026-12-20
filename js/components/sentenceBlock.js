window.DTU_COMPONENTS = window.DTU_COMPONENTS || {};

window.DTU_COMPONENTS.sentenceBlock = (function () {
  const glosser = window.DTU_SERVICES.glosser;
  const speech = window.DTU_SERVICES.speech;

  /**
   * Renders an interactive sentence block with:
   * - Clickable words
   * - "Dịch từng chữ" toggle (word-by-word interlinear gloss + full sentence translation)
   * - "Nghe câu" TTS audio button
   */
  function create(opts) {
    const {
      sentenceEn,
      fullVi,
      isQuestion = false,
      labelPrefix = '',
      getRate = () => 0.95,
      defaultOpenGloss = false,
      onTtsError = () => {}
    } = opts;

    const { tokens, glossItems } = glosser.glossSentence(sentenceEn);
    const block = document.createElement('div');
    block.className = `sentence-block${isQuestion ? ' sentence-question' : ''}`;

    const top = document.createElement('div');
    top.className = 'sentence-top';

    const enWrap = document.createElement('div');
    enWrap.className = 'sentence-en';

    if (labelPrefix) {
      const prefixEl = document.createElement('span');
      prefixEl.className = 'badge badge-brand';
      prefixEl.style.marginRight = '8px';
      prefixEl.textContent = labelPrefix;
      enWrap.appendChild(prefixEl);
    }

    const tokenSpanRefs = [];
    tokens.forEach(tok => {
      if (tok.type === 'word') {
        const span = document.createElement('span');
        span.className = 'word-token';
        span.textContent = tok.text;
        span.dataset.glossId = tok.glossId;
        span.tabIndex = 0;
        span.setAttribute('role', 'button');
        span.setAttribute('aria-label', `Xem nghĩa từ ${tok.text}`);
        span.addEventListener('click', () => selectGloss(tok.glossId, true));
        span.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectGloss(tok.glossId, true);
          }
        });
        enWrap.appendChild(span);
        tokenSpanRefs.push(span);
      } else {
        enWrap.appendChild(document.createTextNode(tok.text));
      }
    });

    const actions = document.createElement('div');
    actions.className = 'sentence-actions';

    const glossBtn = document.createElement('button');
    glossBtn.type = 'button';
    glossBtn.className = 'btn btn-sm btn-soft';
    glossBtn.textContent = 'Dịch từng chữ';
    glossBtn.setAttribute('aria-expanded', defaultOpenGloss ? 'true' : 'false');

    const speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'btn btn-sm';
    speakBtn.textContent = 'Nghe câu';
    speakBtn.addEventListener('click', () => {
      speech.speakText(sentenceEn, getRate(), speakBtn, onTtsError);
    });

    actions.appendChild(glossBtn);
    actions.appendChild(speakBtn);
    top.appendChild(enWrap);
    top.appendChild(actions);
    block.appendChild(top);

    // Gloss Panel
    const glossPanel = document.createElement('div');
    glossPanel.className = 'gloss-panel';
    glossPanel.hidden = !defaultOpenGloss;

    const glossGrid = document.createElement('div');
    glossGrid.className = 'gloss-grid';

    const inspector = document.createElement('div');
    inspector.className = 'word-inspector';
    inspector.hidden = true;

    const tileRefs = new Map();

    glossItems.forEach(item => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `gloss-tile${item.isPhrase ? ' is-phrase' : ''}`;
      tile.dataset.glossId = item.id;

      const enEl = document.createElement('span');
      enEl.className = 'gloss-en';
      enEl.textContent = item.en;

      const posEl = document.createElement('span');
      posEl.className = 'gloss-pos';
      posEl.textContent = item.pos;

      const viEl = document.createElement('span');
      viEl.className = 'gloss-vi';
      viEl.textContent = item.vi;

      tile.appendChild(enEl);
      tile.appendChild(posEl);
      tile.appendChild(viEl);
      tile.addEventListener('click', () => selectGloss(item.id, false));

      glossGrid.appendChild(tile);
      tileRefs.set(item.id, { tile, item });
    });

    glossPanel.appendChild(glossGrid);
    glossPanel.appendChild(inspector);

    if (fullVi) {
      const fullViEl = document.createElement('div');
      fullViEl.className = 'gloss-full-vi';
      fullViEl.innerHTML = `<strong>Dịch nghĩa tự nhiên:</strong> `;
      const textNode = document.createTextNode(fullVi);
      fullViEl.appendChild(textNode);
      glossPanel.appendChild(fullViEl);
    }

    block.appendChild(glossPanel);

    let selectedId = null;

    function togglePanel(forceOpen) {
      const willOpen = typeof forceOpen === 'boolean' ? forceOpen : glossPanel.hidden;
      glossPanel.hidden = !willOpen;
      glossBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      glossBtn.classList.toggle('btn-active', willOpen);
      glossBtn.textContent = willOpen ? 'Ẩn dịch từng chữ' : 'Dịch từng chữ';
    }

    if (defaultOpenGloss) {
      glossBtn.classList.add('btn-active');
      glossBtn.textContent = 'Ẩn dịch từng chữ';
    }

    glossBtn.addEventListener('click', () => togglePanel());

    function selectGloss(glossId, openIfClosed) {
      if (openIfClosed && glossPanel.hidden) {
        togglePanel(true);
      }
      selectedId = selectedId === glossId ? null : glossId;

      tokenSpanRefs.forEach(sp => {
        sp.classList.toggle('is-selected', sp.dataset.glossId === selectedId);
      });

      tileRefs.forEach(({ tile }, id) => {
        tile.classList.toggle('is-selected', id === selectedId);
      });

      if (!selectedId) {
        inspector.hidden = true;
        inspector.innerHTML = '';
        return;
      }

      const entry = tileRefs.get(selectedId);
      if (!entry) return;
      const { item } = entry;

      inspector.hidden = false;
      inspector.innerHTML = '';

      const info = document.createElement('div');
      const strongEn = document.createElement('strong');
      strongEn.textContent = item.en;
      info.appendChild(strongEn);

      if (item.ipa) {
        const ipaSpan = document.createElement('span');
        ipaSpan.className = 'gloss-pos';
        ipaSpan.textContent = ` ${item.ipa}`;
        info.appendChild(ipaSpan);
      }

      const posEm = document.createElement('em');
      posEm.textContent = ` · (${item.pos})`;
      info.appendChild(posEm);

      info.appendChild(document.createTextNode(' → '));
      const strongVi = document.createElement('strong');
      strongVi.textContent = item.vi;
      info.appendChild(strongVi);

      const speakWordBtn = document.createElement('button');
      speakWordBtn.type = 'button';
      speakWordBtn.className = 'btn btn-sm';
      speakWordBtn.textContent = 'Phát âm từ này';
      speakWordBtn.addEventListener('click', () => {
        speech.speakText(item.en, getRate(), speakWordBtn, onTtsError);
      });

      inspector.appendChild(info);
      inspector.appendChild(speakWordBtn);
    }

    return block;
  }

  /**
   * Splits a multi-sentence paragraph into individual interactive sentence blocks.
   */
  function createParagraphBlocks(paragraphEn, paragraphVi, opts) {
    const sentences = glosser.splitSentences(paragraphEn);
    const viSentences = glosser.splitSentences(paragraphVi || '');
    const container = document.createElement('div');

    sentences.forEach((sEn, idx) => {
      // Match sentence-level Vietnamese if sentence counts align; otherwise show full paragraph translation with context tag
      const matchedVi =
        viSentences.length === sentences.length
          ? viSentences[idx]
          : paragraphVi
          ? `(Nghĩa cả đoạn): ${paragraphVi}`
          : '';

      const block = create({
        ...opts,
        sentenceEn: sEn,
        fullVi: matchedVi
      });
      container.appendChild(block);
    });

    return container;
  }

  return {
    create,
    createParagraphBlocks
  };
})();
