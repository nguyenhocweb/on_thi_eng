window.DTU_VIEWS = window.DTU_VIEWS || {};

window.DTU_VIEWS.studyView = (function () {
  const sb = window.DTU_COMPONENTS.sentenceBlock;
  const charts = window.DTU_COMPONENTS.charts;
  const speech = window.DTU_SERVICES.speech;
  const storage = window.DTU_SERVICES.storage;

  let activeRecorders = [];

  function cleanup() {
    activeRecorders.forEach(r => r.stopIfRecording());
    activeRecorders = [];
    speech.stopSpeaking();
  }

  function render(root, appState, onNavigateExam) {
    cleanup();
    const data = window.DTU_DATA;
    const items = [data.ticket1, data.unit1, data.unit2, data.unit3, data.unit4];
    const currentItem = items.find(i => i.id === appState.activeUnitId) || data.unit1;
    const saved = storage.load();

    const layout = document.createElement('div');
    layout.className = 'study-layout';

    // Sidebar
    const sidebar = document.createElement('aside');
    sidebar.className = 'sidebar';
    sidebar.setAttribute('aria-label', 'Danh sách Unit và Đề mẫu');

    const label1 = document.createElement('div');
    label1.className = 'sidebar-label';
    label1.textContent = 'Đề thi & Giáo trình Smooth Skills';
    sidebar.appendChild(label1);

    items.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'unit-btn';
      btn.setAttribute('aria-current', item.id === currentItem.id ? 'true' : 'false');

      const title = document.createElement('span');
      title.className = 'unit-btn-title';
      title.textContent = `${item.badge}: ${item.title}`;

      const meta = document.createElement('span');
      meta.className = 'unit-btn-meta';
      if (item.id === 'ticket1') {
        meta.textContent = '3 phần · Đề mẫu chính thức';
      } else {
        const qCount = (item.questions || []).length;
        const doneCount = (item.questions || []).filter(q => saved.masteredIds.includes(q.id)).length;
        meta.textContent = `${doneCount}/${qCount} câu đã thuộc · ${(item.topics || []).length} Topic`;
      }

      btn.appendChild(title);
      btn.appendChild(meta);
      btn.addEventListener('click', () => {
        appState.activeUnitId = item.id;
        appState.studySearch = '';
        appState.studyFilter = 'all';
        render(root, appState, onNavigateExam);
      });
      sidebar.appendChild(btn);
    });

    // Main Column
    const main = document.createElement('div');
    main.className = 'main-column';

    const headerCard = document.createElement('section');
    headerCard.className = 'card';
    headerCard.id = `nav-unit-${currentItem.id}`;
    const h1 = document.createElement('h1');
    h1.className = 'section-heading';
    h1.textContent = `${currentItem.badge} — ${currentItem.title}`;

    const sub = document.createElement('p');
    sub.className = 'section-sub';
    sub.textContent = currentItem.subtitle;

    headerCard.appendChild(h1);
    headerCard.appendChild(sub);

    if (currentItem.sourceNote) {
      const note = document.createElement('div');
      note.className = 'notice notice-amber';
      note.textContent = currentItem.sourceNote;
      headerCard.appendChild(note);
    }

    const tip = document.createElement('div');
    tip.className = 'notice';
    tip.innerHTML = '<strong>Mẹo học nhanh:</strong> Bấm <strong>Dịch từng chữ</strong> trên bất kỳ câu nào (hoặc bấm trực tiếp vào từng từ tiếng Anh) để xem nghĩa theo ngữ cảnh, từ loại và nghe phát âm.';
    headerCard.appendChild(tip);

    main.appendChild(headerCard);

    if (currentItem.id === 'ticket1') {
      renderTicket1(main, currentItem, appState, onNavigateExam);
    } else {
      renderUnit(main, currentItem, appState, saved, onNavigateExam);
    }

    layout.appendChild(sidebar);
    layout.appendChild(main);
    root.innerHTML = '';
    root.appendChild(layout);
  }

  function renderTicket1(main, ticket, appState, onNavigateExam) {
    const { part1, part2, part3 } = ticket.parts;

    // Action bar to jump straight into Ticket 1 Simulator
    const simCard = document.createElement('div');
    simCard.className = 'card';
    simCard.style.display = 'flex';
    simCard.style.alignItems = 'center';
    simCard.style.justifyContent = 'space-between';
    simCard.style.gap = '1rem';
    simCard.style.flexWrap = 'wrap';

    const simText = document.createElement('div');
    simText.innerHTML = '<strong>Muốn thi thử đúng Ticket 1 có bấm giờ?</strong><div class="unit-btn-meta">Chuyển sang chế độ Mô phỏng Đề thi để luyện cả 3 phần liên hoàn.</div>';
    const simBtn = document.createElement('button');
    simBtn.type = 'button';
    simBtn.className = 'btn btn-primary';
    simBtn.textContent = 'Thi thử Ticket 1 ngay';
    simBtn.addEventListener('click', () => onNavigateExam('ticket1'));

    simCard.appendChild(simText);
    simCard.appendChild(simBtn);
    main.appendChild(simCard);

    // Part I
    const p1Card = document.createElement('section');
    p1Card.className = 'card';
    p1Card.id = 'nav-ticket1-part1';
    p1Card.innerHTML = `<h2 class="section-heading">${part1.title}</h2>`;
    p1Card.appendChild(
      sb.create({
        sentenceEn: part1.topic,
        fullVi: part1.topicVi,
        labelPrefix: 'Chủ đề',
        getRate: () => appState.ttsRate
      })
    );
    part1.questions.forEach((q, idx) => {
      p1Card.appendChild(renderQuestionCard(q, idx + 1, appState, storage.load()));
    });
    main.appendChild(p1Card);

    // Part II
    const p2Card = document.createElement('section');
    p2Card.className = 'card';
    p2Card.id = 'nav-ticket1-part2';
    p2Card.innerHTML = `<h2 class="section-heading">${part2.title}</h2>`;
    p2Card.appendChild(
      sb.create({
        sentenceEn: part2.situation,
        fullVi: part2.situationVi,
        labelPrefix: 'Tình huống',
        getRate: () => appState.ttsRate
      })
    );

    const optWrap = document.createElement('div');
    optWrap.style.display = 'flex';
    optWrap.style.gap = '0.5rem';
    optWrap.style.flexWrap = 'wrap';
    optWrap.style.marginBottom = '0.75rem';
    part2.options.forEach(opt => {
      const b = document.createElement('span');
      b.className = 'badge badge-amber';
      b.textContent = opt;
      optWrap.appendChild(b);
    });
    p2Card.appendChild(optWrap);

    if (part2.imageNote) {
      const imgNote = document.createElement('div');
      imgNote.className = 'notice';
      imgNote.textContent = part2.imageNote;
      p2Card.appendChild(imgNote);
    }

    part2.questions.forEach((q, idx) => {
      p2Card.appendChild(renderQuestionCard(q, idx + 1, appState, storage.load()));
    });
    main.appendChild(p2Card);

    // Part III
    const p3Card = document.createElement('section');
    p3Card.className = 'card';
    p3Card.id = 'nav-ticket1-part3';
    p3Card.innerHTML = `<h2 class="section-heading">${part3.title}</h2>`;
    p3Card.appendChild(
      sb.create({
        sentenceEn: part3.prompt,
        fullVi: part3.promptVi,
        labelPrefix: part3.topicTitle,
        getRate: () => appState.ttsRate
      })
    );
    p3Card.appendChild(charts.renderMindmap(part3.mindmap));

    const linkNote = document.createElement('div');
    linkNote.className = 'notice';
    linkNote.textContent = part3.sampleNote;
    p3Card.appendChild(linkNote);

    const jumpBtn = document.createElement('button');
    jumpBtn.type = 'button';
    jumpBtn.className = 'btn btn-soft';
    jumpBtn.textContent = 'Mở bài nói mẫu Healthy Eating (Unit 1 · Topic 2)';
    jumpBtn.addEventListener('click', () => {
      appState.activeUnitId = 'unit1';
      appState.studyFilter = 'topics';
      render(document.getElementById('app-root'), appState, onNavigateExam);
    });
    p3Card.appendChild(jumpBtn);

    main.appendChild(p3Card);
  }

  function renderUnit(main, unit, appState, saved, onNavigateExam) {
    // Filter + Search Toolbar
    const toolbar = document.createElement('div');
    toolbar.className = 'toolbar';

    const tabs = document.createElement('div');
    tabs.className = 'pill-tabs';
    [
      { id: 'all', label: 'Tất cả' },
      { id: 'questions', label: `Câu hỏi (${unit.questions.length})` },
      { id: 'topics', label: `Topic Development (${unit.topics.length})` }
    ].forEach(f => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn btn-sm ${appState.studyFilter === f.id ? 'btn-active' : ''}`;
      btn.textContent = f.label;
      btn.addEventListener('click', () => {
        appState.studyFilter = f.id;
        render(document.getElementById('app-root'), appState, onNavigateExam);
      });
      tabs.appendChild(btn);
    });

    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'search-input';
    search.placeholder = 'Tìm câu hỏi hoặc từ khóa tiếng Anh...';
    search.setAttribute('aria-label', 'Tìm kiếm câu hỏi trong Unit');
    search.value = appState.studySearch || '';
    search.addEventListener('input', e => {
      appState.studySearch = e.target.value;
      renderFilteredBody(bodyWrap, unit, appState, storage.load());
    });

    toolbar.appendChild(tabs);
    toolbar.appendChild(search);
    main.appendChild(toolbar);

    const bodyWrap = document.createElement('div');
    main.appendChild(bodyWrap);
    renderFilteredBody(bodyWrap, unit, appState, saved);
  }

  function renderFilteredBody(container, unit, appState, saved) {
    container.innerHTML = '';
    const kw = (appState.studySearch || '').trim().toLowerCase();
    const filter = appState.studyFilter || 'all';

    let renderedCount = 0;

    if (filter === 'all' || filter === 'questions') {
      const matchedQs = unit.questions.filter(q => {
        if (!kw) return true;
        return (
          q.question.toLowerCase().includes(kw) ||
          q.answer.toLowerCase().includes(kw) ||
          (q.questionVi && q.questionVi.toLowerCase().includes(kw))
        );
      });

      if (matchedQs.length > 0) {
        const qHeading = document.createElement('h2');
        qHeading.className = 'section-heading';
        qHeading.id = `nav-${unit.id}-questions`;
        qHeading.style.marginTop = '0.5rem';
        qHeading.textContent = `Phần I & II — Câu hỏi ôn tập (${matchedQs.length})`;
        container.appendChild(qHeading);

        matchedQs.forEach((q, idx) => {
          container.appendChild(renderQuestionCard(q, idx + 1, appState, saved));
          renderedCount++;
        });
      }
    }

    if (filter === 'all' || filter === 'topics') {
      const matchedTopics = (unit.topics || []).filter(t => {
        if (!kw) return true;
        const inSug = t.suggestions.some(s =>
          s.paragraphs.some(p => p.en.toLowerCase().includes(kw) || p.vi.toLowerCase().includes(kw))
        );
        return t.title.toLowerCase().includes(kw) || t.prompt.toLowerCase().includes(kw) || inSug;
      });

      if (matchedTopics.length > 0) {
        const tHeading = document.createElement('h2');
        tHeading.className = 'section-heading';
        tHeading.id = `nav-${unit.id}-topics`;
        tHeading.style.marginTop = '1.25rem';
        tHeading.textContent = `Phần III — Topic Development (${matchedTopics.length})`;
        container.appendChild(tHeading);

        matchedTopics.forEach(t => {
          container.appendChild(renderTopicCard(t, appState));
          renderedCount++;
        });
      }
    }

    if (renderedCount === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `<p>Không tìm thấy nội dung phù hợp với từ khóa "<strong></strong>".</p>`;
      empty.querySelector('strong').textContent = appState.studySearch;
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'btn btn-soft';
      resetBtn.textContent = 'Xóa bộ lọc';
      resetBtn.addEventListener('click', () => {
        appState.studySearch = '';
        appState.studyFilter = 'all';
        render(document.getElementById('app-root'), appState, null);
      });
      empty.appendChild(resetBtn);
      container.appendChild(empty);
    }
  }

  function renderQuestionCard(q, displayIndex, appState, saved) {
    const card = document.createElement('article');
    card.className = 'card';
    card.id = `nav-${q.id}`;

    const header = document.createElement('div');
    header.className = 'card-header';

    const leftBadges = document.createElement('div');
    leftBadges.style.display = 'flex';
    leftBadges.style.gap = '0.5rem';
    leftBadges.style.flexWrap = 'wrap';

    const numBadge = document.createElement('span');
    numBadge.className = 'badge badge-brand';
    numBadge.textContent = `Câu ${displayIndex}`;
    leftBadges.appendChild(numBadge);

    if (q.level) {
      const lvl = document.createElement('span');
      lvl.className = 'badge badge-muted';
      lvl.textContent = q.level;
      leftBadges.appendChild(lvl);
    }

    if (q.isGeneratedHint) {
      const hint = document.createElement('span');
      hint.className = 'badge badge-amber';
      hint.textContent = 'Gợi ý tham khảo (đề gốc chỉ có câu hỏi)';
      leftBadges.appendChild(hint);
    }

    const masterBtn = document.createElement('button');
    masterBtn.type = 'button';
    let isMastered = saved.masteredIds.includes(q.id);
    masterBtn.className = `btn btn-sm ${isMastered ? 'btn-active' : ''}`;
    masterBtn.textContent = isMastered ? 'Đã thuộc ✓' : 'Đánh dấu đã thuộc';
    masterBtn.addEventListener('click', () => {
      isMastered = storage.toggleMastered(q.id);
      masterBtn.className = `btn btn-sm ${isMastered ? 'btn-active' : ''}`;
      masterBtn.textContent = isMastered ? 'Đã thuộc ✓' : 'Đánh dấu đã thuộc';
    });

    header.appendChild(leftBadges);
    header.appendChild(masterBtn);
    card.appendChild(header);

    // Question Sentence
    card.appendChild(
      sb.create({
        sentenceEn: q.question,
        fullVi: q.questionVi,
        isQuestion: true,
        labelPrefix: 'Question',
        getRate: () => appState.ttsRate
      })
    );

    // Answer Wrap with Hide/Show self-test toggle
    const answerWrap = document.createElement('div');
    let localHidden = Boolean(appState.hideAnswers);
    answerWrap.className = `answer-wrap${localHidden ? ' answer-hidden' : ''}`;

    const revealBar = document.createElement('div');
    revealBar.className = 'answer-reveal-bar';

    const label = document.createElement('span');
    label.textContent = 'Câu trả lời mẫu (tách từng câu để dịch từng chữ):';

    const toggleAnsBtn = document.createElement('button');
    toggleAnsBtn.type = 'button';
    toggleAnsBtn.className = 'btn btn-sm';
    toggleAnsBtn.textContent = localHidden ? 'Hiện đáp án mẫu' : 'Ẩn để tự nói';
    toggleAnsBtn.addEventListener('click', () => {
      localHidden = !localHidden;
      answerWrap.classList.toggle('answer-hidden', localHidden);
      toggleAnsBtn.textContent = localHidden ? 'Hiện đáp án mẫu' : 'Ẩn để tự nói';
    });

    revealBar.appendChild(label);
    revealBar.appendChild(toggleAnsBtn);

    const answerContent = document.createElement('div');
    answerContent.className = 'answer-content';
    answerContent.appendChild(
      sb.createParagraphBlocks(q.answer, q.answerVi, {
        getRate: () => appState.ttsRate
      })
    );

    answerWrap.appendChild(revealBar);
    answerWrap.appendChild(answerContent);
    card.appendChild(answerWrap);

    const rec = speech.createRecorderWidget('Ghi âm trả lời câu này');
    activeRecorders.push(rec);
    card.appendChild(rec.el);

    return card;
  }

  function renderTopicCard(topic, appState) {
    const card = document.createElement('article');
    card.className = 'card';
    card.id = `nav-${topic.id}`;

    const title = document.createElement('h3');
    title.className = 'section-heading';
    title.style.fontSize = '1.1rem';
    title.textContent = topic.title;
    card.appendChild(title);

    card.appendChild(
      sb.create({
        sentenceEn: topic.prompt,
        fullVi: topic.promptVi,
        isQuestion: true,
        labelPrefix: 'Đề bài',
        getRate: () => appState.ttsRate
      })
    );

    if (topic.mindmap) {
      card.appendChild(charts.renderMindmap(topic.mindmap));
    }

    if (topic.chartData) {
      card.appendChild(charts.renderEatingHabitsChart(topic.chartData));
    }

    // Suggestion selector if multiple
    let activeSugIdx = 0;
    const sugBar = document.createElement('div');
    sugBar.className = 'toolbar';
    sugBar.style.marginBottom = '0.75rem';

    const sugTabs = document.createElement('div');
    sugTabs.className = 'pill-tabs';

    const sugContent = document.createElement('div');

    function renderSuggestion() {
      sugContent.innerHTML = '';
      const sug = topic.suggestions[activeSugIdx];
      const fullText = sug.paragraphs.map(p => p.en).join(' ');

      const audioBar = document.createElement('div');
      audioBar.style.display = 'flex';
      audioBar.style.justifyContent = 'space-between';
      audioBar.style.alignItems = 'center';
      audioBar.style.flexWrap = 'wrap';
      audioBar.style.gap = '0.5rem';
      audioBar.style.marginBottom = '0.75rem';

      const playAllBtn = document.createElement('button');
      playAllBtn.type = 'button';
      playAllBtn.className = 'btn btn-sm btn-soft';
      playAllBtn.textContent = 'Nghe toàn bài nói mẫu';
      playAllBtn.addEventListener('click', () => {
        speech.speakText(fullText, appState.ttsRate, playAllBtn);
      });

      let hiddenTopic = Boolean(appState.hideAnswers);
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'btn btn-sm';
      toggleBtn.textContent = hiddenTopic ? 'Hiện bài mẫu' : 'Ẩn bài mẫu để tự nói theo sơ đồ';

      audioBar.appendChild(playAllBtn);
      audioBar.appendChild(toggleBtn);
      sugContent.appendChild(audioBar);

      const answerWrap = document.createElement('div');
      answerWrap.className = `answer-wrap${hiddenTopic ? ' answer-hidden' : ''}`;
      const inner = document.createElement('div');
      inner.className = 'answer-content';

      sug.paragraphs.forEach(p => {
        inner.appendChild(
          sb.createParagraphBlocks(p.en, p.vi, {
            getRate: () => appState.ttsRate
          })
        );
      });

      toggleBtn.addEventListener('click', () => {
        hiddenTopic = !hiddenTopic;
        answerWrap.classList.toggle('answer-hidden', hiddenTopic);
        toggleBtn.textContent = hiddenTopic ? 'Hiện bài mẫu' : 'Ẩn bài mẫu để tự nói theo sơ đồ';
      });

      answerWrap.appendChild(inner);
      sugContent.appendChild(answerWrap);
    }

    topic.suggestions.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn btn-sm ${idx === 0 ? 'btn-active' : ''}`;
      btn.textContent = s.label;
      btn.addEventListener('click', () => {
        activeSugIdx = idx;
        Array.from(sugTabs.children).forEach((b, bi) => {
          b.classList.toggle('btn-active', bi === idx);
        });
        renderSuggestion();
      });
      sugTabs.appendChild(btn);
    });

    sugBar.appendChild(sugTabs);
    card.appendChild(sugBar);
    card.appendChild(sugContent);
    renderSuggestion();

    const rec = speech.createRecorderWidget('Ghi âm bài nói Topic này');
    activeRecorders.push(rec);
    card.appendChild(rec.el);

    return card;
  }

  return {
    render,
    cleanup
  };
})();
