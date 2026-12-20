window.DTU_VIEWS = window.DTU_VIEWS || {};

window.DTU_VIEWS.examView = (function () {
  const sb = window.DTU_COMPONENTS.sentenceBlock;
  const charts = window.DTU_COMPONENTS.charts;
  const speech = window.DTU_SERVICES.speech;
  const storage = window.DTU_SERVICES.storage;

  let activeTimer = null;
  let activeRecorders = [];

  function cleanup() {
    if (activeTimer) {
      clearInterval(activeTimer);
      activeTimer = null;
    }
    activeRecorders.forEach(r => r.stopIfRecording());
    activeRecorders = [];
    speech.stopSpeaking();
  }

  function formatMMSS(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function pickRandom(arr, count) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, count);
  }

  /**
   * Builds a 3-part DTU Speaking Level 3 exam packet from Ticket 1 or randomly from Units 1-4.
   */
  function buildExamPacket(presetId) {
    const data = window.DTU_DATA;
    if (presetId === 'ticket1') {
      const t = data.ticket1;
      const linkedTopic = data[t.parts.part3.linkedUnitId].topics[t.parts.part3.linkedTopicIndex];
      return {
        id: 'ticket1',
        title: 'Ticket 1 — Đề mẫu chính thức Speaking Level 3',
        part1: {
          title: t.parts.part1.title,
          intro: t.parts.part1.topic,
          introVi: t.parts.part1.topicVi,
          questions: t.parts.part1.questions
        },
        part2: {
          title: t.parts.part2.title,
          situation: t.parts.part2.situation,
          situationVi: t.parts.part2.situationVi,
          options: t.parts.part2.options,
          questions: t.parts.part2.questions
        },
        part3: {
          title: t.parts.part3.title,
          prompt: t.parts.part3.prompt,
          promptVi: t.parts.part3.promptVi,
          mindmap: t.parts.part3.mindmap,
          chartData: null,
          suggestions: linkedTopic.suggestions
        }
      };
    }

    // Random packet combining all 4 Units
    const allUnits = [data.unit1, data.unit2, data.unit3, data.unit4];
    const part1Pool = [
      ...data.unit1.questions.slice(0, 8),
      ...data.unit2.questions.slice(0, 12),
      ...data.unit3.questions.slice(0, 14),
      ...data.unit4.questions.slice(0, 10)
    ];
    const part2Pool = [
      ...data.unit2.questions.filter(q => q.level && q.level.includes('Discussion')),
      ...data.unit3.questions.filter(q => q.level && q.level.includes('Discussion')),
      ...data.unit4.questions.slice(10)
    ];
    const allTopics = allUnits.flatMap(u => u.topics || []);
    const chosenTopic = pickRandom(allTopics, 1)[0];
    const chosenP2 = pickRandom(part2Pool, 2);

    return {
      id: 'random-' + Date.now(),
      title: 'Đề thi ngẫu nhiên tổng hợp (Units 1–4)',
      part1: {
        title: 'PART I: Social Interaction (3 marks)',
        intro: 'Answer the examiner’s questions naturally in 2–4 sentences each.',
        introVi: 'Trả lời tự nhiên các câu hỏi của giám khảo, mỗi câu 2–4 câu đầy đủ ý.',
        questions: pickRandom(part1Pool, 3)
      },
      part2: {
        title: 'PART II: Solution Discussion (4 marks)',
        situation: 'Discuss and justify your opinion on the following prompts.',
        situationVi: 'Thảo luận và bảo vệ quan điểm của bạn cho các câu hỏi tình huống sau.',
        options: ['Nêu lựa chọn / quan điểm rõ ràng', 'Đưa ra ít nhất 2 lý do + ví dụ'],
        questions: chosenP2
      },
      part3: {
        title: `PART III: Topic Development (3 marks) — ${chosenTopic.title}`,
        prompt: chosenTopic.prompt,
        promptVi: chosenTopic.promptVi,
        mindmap: chosenTopic.mindmap || null,
        chartData: chosenTopic.chartData || null,
        suggestions: chosenTopic.suggestions
      }
    };
  }

  function render(root, appState, initialPreset) {
    cleanup();
    if (initialPreset && !appState.examSession) {
      startSession(root, appState, initialPreset, true);
      return;
    }

    if (!appState.examSession) {
      renderLobby(root, appState);
    } else {
      renderActiveExam(root, appState);
    }
  }

  function startSession(root, appState, presetId, timedMode) {
    const packet = buildExamPacket(presetId);
    appState.examSession = {
      packet,
      timedMode,
      step: 1, // 1: Part I, 2: Part II, 3: Part III, 4: Review & Rubric
      recordings: { part1: null, part2: null, part3: null },
      showHint: false
    };
    renderActiveExam(root, appState);
  }

  function renderLobby(root, appState) {
    const wrap = document.createElement('div');
    wrap.className = 'exam-container';

    const card = document.createElement('section');
    card.className = 'card';
    card.innerHTML = `
      <h1 class="section-heading">Mô phỏng Đề thi DTU Speaking Level 3</h1>
      <p class="section-sub">Cấu trúc mô phỏng theo đúng mẫu đề thi 3 phần (tổng 10 điểm): Part I (3đ) · Part II (4đ) · Part III (3đ). Hỗ trợ bấm giờ chuẩn bị + giờ nói, ghi âm nghe lại và đối chiếu dịch từng chữ sau khi thi.</p>
    `;

    const modeWrap = document.createElement('div');
    modeWrap.className = 'notice';
    modeWrap.innerHTML = `
      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;">
        <input type="checkbox" id="exam-timed-toggle" checked />
        Bật đồng hồ bấm giờ thi thật (Part I: 90s nói · Part II: 60s chuẩn bị + 120s nói · Part III: 60s chuẩn bị + 180s nói)
      </label>
    `;
    card.appendChild(modeWrap);

    const grid = document.createElement('div');
    grid.className = 'vocab-grid';

    // Option 1: Ticket 1
    const opt1 = document.createElement('div');
    opt1.className = 'vocab-card';
    opt1.innerHTML = `
      <span class="badge badge-brand">Đề chuẩn tài liệu</span>
      <h2 style="font-size:1.05rem;margin:0.5rem 0 0.25rem;">Ticket 1: Speaking Level 3</h2>
      <p class="unit-btn-meta" style="margin-bottom:1rem;">Part I: Food · Part II: Birthday party outfit · Part III: Healthy eating mindmap.</p>
    `;
    const btn1 = document.createElement('button');
    btn1.type = 'button';
    btn1.className = 'btn btn-primary';
    btn1.textContent = 'Bắt đầu thi Ticket 1';
    btn1.addEventListener('click', () => {
      const timed = document.getElementById('exam-timed-toggle').checked;
      startSession(root, appState, 'ticket1', timed);
    });
    opt1.appendChild(btn1);

    // Option 2: Random Generator
    const opt2 = document.createElement('div');
    opt2.className = 'vocab-card';
    opt2.innerHTML = `
      <span class="badge badge-amber">Luyện phản xạ</span>
      <h2 style="font-size:1.05rem;margin:0.5rem 0 0.25rem;">Đề ngẫu nhiên (Units 1–4)</h2>
      <p class="unit-btn-meta" style="margin-bottom:1rem;">Trộn ngẫu nhiên câu hỏi Food, Fashion, Energy, Globalisation + Topic/Biểu đồ bất kỳ.</p>
    `;
    const btn2 = document.createElement('button');
    btn2.type = 'button';
    btn2.className = 'btn btn-soft';
    btn2.textContent = 'Tạo đề ngẫu nhiên & Thi';
    btn2.addEventListener('click', () => {
      const timed = document.getElementById('exam-timed-toggle').checked;
      startSession(root, appState, 'random', timed);
    });
    opt2.appendChild(btn2);

    grid.appendChild(opt1);
    grid.appendChild(opt2);
    card.appendChild(grid);
    wrap.appendChild(card);

    root.innerHTML = '';
    root.appendChild(wrap);
  }

  function renderActiveExam(root, appState) {
    cleanup();
    const session = appState.examSession;
    const { packet, step, timedMode } = session;

    const wrap = document.createElement('div');
    wrap.className = 'exam-container';

    // Top Stage Header + Stepper + Timer
    const stageHeader = document.createElement('div');
    stageHeader.className = 'exam-stage-header';

    const left = document.createElement('div');
    const title = document.createElement('h1');
    title.className = 'section-heading';
    title.style.fontSize = '1.1rem';
    title.textContent = packet.title;
    left.appendChild(title);

    const stepper = document.createElement('div');
    stepper.className = 'exam-stepper';
    [
      { n: 1, label: '1. Part I (3đ)' },
      { n: 2, label: '2. Part II (4đ)' },
      { n: 3, label: '3. Part III (3đ)' },
      { n: 4, label: '4. Chấm điểm & Dịch từng chữ' }
    ].forEach(s => {
      const pill = document.createElement('span');
      pill.className = `step-pill${step === s.n ? ' is-active' : step > s.n ? ' is-done' : ''}`;
      pill.textContent = s.label;
      stepper.appendChild(pill);
    });
    left.appendChild(stepper);
    stageHeader.appendChild(left);

    // Timer Box for Steps 1..3
    if (step <= 3 && timedMode) {
      const timerConfig =
        step === 1
          ? { prep: 0, speak: 90 }
          : step === 2
          ? { prep: 60, speak: 120 }
          : { prep: 60, speak: 180 };

      let phase = timerConfig.prep > 0 ? 'prep' : 'speak';
      let remaining = phase === 'prep' ? timerConfig.prep : timerConfig.speak;
      let paused = false;

      const timerBox = document.createElement('div');
      timerBox.className = `timer-box ${phase === 'prep' ? 'is-prep' : 'is-speak'}`;

      const phaseLabel = document.createElement('div');
      phaseLabel.style.fontSize = '0.8rem';
      phaseLabel.style.fontWeight = '700';

      const digits = document.createElement('div');
      digits.className = 'timer-digits';

      const pauseBtn = document.createElement('button');
      pauseBtn.type = 'button';
      pauseBtn.className = 'btn btn-sm';
      pauseBtn.textContent = 'Tạm dừng';

      const skipPrepBtn = document.createElement('button');
      skipPrepBtn.type = 'button';
      skipPrepBtn.className = 'btn btn-sm';
      skipPrepBtn.textContent = 'Nói ngay';
      skipPrepBtn.hidden = phase !== 'prep';

      function syncTimerUi() {
        phaseLabel.textContent =
          phase === 'prep' ? 'Chuẩn bị ý' : remaining > 0 ? 'Đang thi nói' : 'Hết giờ!';
        digits.textContent = formatMMSS(remaining);
        timerBox.className = `timer-box ${
          remaining <= 10 && phase === 'speak'
            ? 'is-warning'
            : phase === 'prep'
            ? 'is-prep'
            : 'is-speak'
        }`;
        skipPrepBtn.hidden = phase !== 'prep';
      }

      syncTimerUi();

      pauseBtn.addEventListener('click', () => {
        paused = !paused;
        pauseBtn.textContent = paused ? 'Tiếp tục' : 'Tạm dừng';
      });

      skipPrepBtn.addEventListener('click', () => {
        phase = 'speak';
        remaining = timerConfig.speak;
        speech.playBeep(720, 180);
        syncTimerUi();
      });

      activeTimer = setInterval(() => {
        if (paused) return;
        if (remaining > 0) {
          remaining -= 1;
          if (remaining === 0) {
            speech.playBeep(phase === 'prep' ? 720 : 520, 260);
            if (phase === 'prep') {
              phase = 'speak';
              remaining = timerConfig.speak;
            }
          }
          syncTimerUi();
        }
      }, 1000);

      timerBox.appendChild(phaseLabel);
      timerBox.appendChild(digits);
      timerBox.appendChild(pauseBtn);
      timerBox.appendChild(skipPrepBtn);
      stageHeader.appendChild(timerBox);
    }

    wrap.appendChild(stageHeader);

    // Body Card
    if (step === 1) renderExamPart1(wrap, appState);
    else if (step === 2) renderExamPart2(wrap, appState);
    else if (step === 3) renderExamPart3(wrap, appState);
    else renderExamReview(wrap, appState, root);

    root.innerHTML = '';
    root.appendChild(wrap);
  }

  function renderExamNavFooter(wrap, appState, currentKey, recWidget) {
    const footer = document.createElement('div');
    footer.className = 'toolbar';
    footer.style.marginTop = '1rem';

    const quitBtn = document.createElement('button');
    quitBtn.type = 'button';
    quitBtn.className = 'btn';
    quitBtn.textContent = 'Thoát đề thi';
    quitBtn.addEventListener('click', () => {
      appState.examSession = null;
      render(document.getElementById('app-root'), appState);
    });

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'btn btn-primary';
    nextBtn.textContent =
      appState.examSession.step < 3 ? 'Chuyển sang phần tiếp theo →' : 'Nộp bài & Chấm điểm →';
    nextBtn.addEventListener('click', () => {
      if (recWidget) {
        recWidget.stopIfRecording();
        // Allow onstop micro-task a moment if user was recording, or save existing url
        setTimeout(() => {
          appState.examSession.recordings[currentKey] = recWidget.getAudioUrl();
          appState.examSession.step += 1;
          appState.examSession.showHint = false;
          renderActiveExam(document.getElementById('app-root'), appState);
        }, 120);
      } else {
        appState.examSession.step += 1;
        renderActiveExam(document.getElementById('app-root'), appState);
      }
    });

    footer.appendChild(quitBtn);
    footer.appendChild(nextBtn);
    wrap.appendChild(footer);
  }

  function renderExamPart1(wrap, appState) {
    const { part1 } = appState.examSession.packet;
    const card = document.createElement('section');
    card.className = 'card';
    card.innerHTML = `<h2 class="section-heading">${part1.title}</h2>`;

    card.appendChild(
      sb.create({
        sentenceEn: part1.intro,
        fullVi: part1.introVi,
        labelPrefix: 'Hướng dẫn',
        getRate: () => appState.ttsRate
      })
    );

    part1.questions.forEach((q, i) => {
      card.appendChild(
        sb.create({
          sentenceEn: q.question,
          fullVi: q.questionVi,
          isQuestion: true,
          labelPrefix: `Q${i + 1}`,
          getRate: () => appState.ttsRate
        })
      );
    });

    const rec = speech.createRecorderWidget('Ghi âm câu trả lời Part I');
    activeRecorders.push(rec);
    card.appendChild(rec.el);

    wrap.appendChild(card);
    renderExamNavFooter(wrap, appState, 'part1', rec);
  }

  function renderExamPart2(wrap, appState) {
    const { part2 } = appState.examSession.packet;
    const card = document.createElement('section');
    card.className = 'card';
    card.innerHTML = `<h2 class="section-heading">${part2.title}</h2>`;

    card.appendChild(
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
    part2.options.forEach(o => {
      const b = document.createElement('span');
      b.className = 'badge badge-amber';
      b.textContent = o;
      optWrap.appendChild(b);
    });
    card.appendChild(optWrap);

    part2.questions.forEach((q, i) => {
      card.appendChild(
        sb.create({
          sentenceEn: q.question,
          fullVi: q.questionVi,
          isQuestion: true,
          labelPrefix: `Q${i + 1}`,
          getRate: () => appState.ttsRate
        })
      );
    });

    const rec = speech.createRecorderWidget('Ghi âm câu trả lời Part II');
    activeRecorders.push(rec);
    card.appendChild(rec.el);

    wrap.appendChild(card);
    renderExamNavFooter(wrap, appState, 'part2', rec);
  }

  function renderExamPart3(wrap, appState) {
    const { part3 } = appState.examSession.packet;
    const card = document.createElement('section');
    card.className = 'card';
    card.innerHTML = `<h2 class="section-heading">${part3.title}</h2>`;

    card.appendChild(
      sb.create({
        sentenceEn: part3.prompt,
        fullVi: part3.promptVi,
        isQuestion: true,
        labelPrefix: 'Đề bài',
        getRate: () => appState.ttsRate
      })
    );

    if (part3.mindmap) card.appendChild(charts.renderMindmap(part3.mindmap));
    if (part3.chartData) card.appendChild(charts.renderEatingHabitsChart(part3.chartData));

    const rec = speech.createRecorderWidget('Ghi âm bài nói Part III');
    activeRecorders.push(rec);
    card.appendChild(rec.el);

    wrap.appendChild(card);
    renderExamNavFooter(wrap, appState, 'part3', rec);
  }

  function renderExamReview(wrap, appState, root) {
    const { packet, recordings } = appState.examSession;

    // Self-Grading Rubric Card (3 + 4 + 3 = 10 marks)
    const rubricCard = document.createElement('section');
    rubricCard.className = 'card';
    rubricCard.innerHTML = `
      <h2 class="section-heading">Tự chấm điểm theo thang DTU Speaking Level 3 (10 điểm)</h2>
      <p class="section-sub">Nghe lại bản ghi âm của bạn (nếu đã ghi), đối chiếu bài mẫu kèm "Dịch từng chữ" bên dưới rồi chấm điểm trung thực.</p>
    `;

    const scores = { p1: 2.0, p2: 3.0, p3: 2.0 };
    const criteria = [
      { key: 'p1', label: 'Part I: Social Interaction (tối đa 3.0đ)', max: 3.0, step: 0.5 },
      { key: 'p2', label: 'Part II: Solution Discussion (tối đa 4.0đ)', max: 4.0, step: 0.5 },
      { key: 'p3', label: 'Part III: Topic Development (tối đa 3.0đ)', max: 3.0, step: 0.5 }
    ];

    const totalEl = document.createElement('div');
    totalEl.className = 'badge badge-brand';
    totalEl.style.fontSize = '1rem';
    totalEl.style.padding = '0.4rem 0.85rem';

    function updateTotal() {
      const sum = scores.p1 + scores.p2 + scores.p3;
      totalEl.textContent = `Tổng điểm tự chấm: ${sum.toFixed(1)} / 10.0`;
    }
    updateTotal();

    criteria.forEach(c => {
      const row = document.createElement('div');
      row.className = 'rubric-row';

      const lbl = document.createElement('label');
      lbl.setAttribute('for', `score-${c.key}`);
      lbl.style.fontWeight = '600';
      lbl.textContent = c.label;

      const right = document.createElement('div');
      right.className = 'score-input-wrap';

      const range = document.createElement('input');
      range.type = 'range';
      range.id = `score-${c.key}`;
      range.min = '0';
      range.max = String(c.max);
      range.step = String(c.step);
      range.value = String(scores[c.key]);

      const valBadge = document.createElement('span');
      valBadge.className = 'badge badge-muted';
      valBadge.style.minWidth = '54px';
      valBadge.style.justifyContent = 'center';
      valBadge.textContent = `${scores[c.key].toFixed(1)}đ`;

      range.addEventListener('input', () => {
        scores[c.key] = parseFloat(range.value);
        valBadge.textContent = `${scores[c.key].toFixed(1)}đ`;
        updateTotal();
      });

      right.appendChild(range);
      right.appendChild(valBadge);
      row.appendChild(lbl);
      row.appendChild(right);
      rubricCard.appendChild(row);
    });

    const noteInput = document.createElement('textarea');
    noteInput.rows = 2;
    noteInput.placeholder = 'Ghi chú lỗi phát âm / từ vựng cần cải thiện sau lần thi này...';
    noteInput.style.width = '100%';
    noteInput.style.marginTop = '0.75rem';
    noteInput.style.padding = '0.5rem 0.75rem';
    noteInput.style.borderRadius = '8px';
    noteInput.style.border = '1px solid var(--border-default)';
    rubricCard.appendChild(noteInput);

    const saveRow = document.createElement('div');
    saveRow.className = 'toolbar';
    saveRow.style.marginTop = '0.75rem';
    saveRow.style.marginBottom = '0';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn btn-primary';
    saveBtn.textContent = 'Lưu kết quả vào Lịch sử';

    const newExamBtn = document.createElement('button');
    newExamBtn.type = 'button';
    newExamBtn.className = 'btn btn-soft';
    newExamBtn.textContent = 'Thi lại / Chọn đề khác';
    newExamBtn.addEventListener('click', () => {
      appState.examSession = null;
      render(root, appState);
    });

    saveBtn.addEventListener('click', () => {
      const total = Number((scores.p1 + scores.p2 + scores.p3).toFixed(1));
      storage.addExamResult({
        id: 'ex-' + Date.now(),
        date: new Date().toLocaleString('vi-VN'),
        title: packet.title,
        p1: scores.p1,
        p2: scores.p2,
        p3: scores.p3,
        total,
        note: noteInput.value.trim()
      });
      saveBtn.disabled = true;
      saveBtn.textContent = 'Đã lưu kết quả ✓';
    });

    saveRow.appendChild(totalEl);
    const btnGroup = document.createElement('div');
    btnGroup.style.display = 'flex';
    btnGroup.style.gap = '0.5rem';
    btnGroup.appendChild(saveBtn);
    btnGroup.appendChild(newExamBtn);
    saveRow.appendChild(btnGroup);
    rubricCard.appendChild(saveRow);
    wrap.appendChild(rubricCard);

    // Playback + Sample Comparison with Word-by-Word Gloss
    const reviewSections = [
      { key: 'part1', title: packet.part1.title, items: packet.part1.questions },
      { key: 'part2', title: packet.part2.title, items: packet.part2.questions }
    ];

    reviewSections.forEach(sec => {
      const c = document.createElement('section');
      c.className = 'card';
      c.innerHTML = `<h3 class="section-heading" style="font-size:1.05rem;">Đáp án tham khảo — ${sec.title}</h3>`;

      if (recordings[sec.key]) {
        const audioWrap = document.createElement('div');
        audioWrap.className = 'recorder-bar';
        audioWrap.style.marginBottom = '0.75rem';
        audioWrap.innerHTML = `<strong>Bản ghi của bạn:</strong> `;
        const audio = document.createElement('audio');
        audio.controls = true;
        audio.src = recordings[sec.key];
        audioWrap.appendChild(audio);
        c.appendChild(audioWrap);
      }

      sec.items.forEach((q, idx) => {
        c.appendChild(
          sb.create({
            sentenceEn: q.question,
            fullVi: q.questionVi,
            isQuestion: true,
            labelPrefix: `Q${idx + 1}`,
            getRate: () => appState.ttsRate
          })
        );
        c.appendChild(
          sb.createParagraphBlocks(q.answer, q.answerVi, {
            getRate: () => appState.ttsRate
          })
        );
      });
      wrap.appendChild(c);
    });

    // Part III Review
    const p3Review = document.createElement('section');
    p3Review.className = 'card';
    p3Review.innerHTML = `<h3 class="section-heading" style="font-size:1.05rem;">Đáp án tham khảo — ${packet.part3.title}</h3>`;
    if (recordings.part3) {
      const audioWrap = document.createElement('div');
      audioWrap.className = 'recorder-bar';
      audioWrap.style.marginBottom = '0.75rem';
      audioWrap.innerHTML = `<strong>Bản ghi Part III của bạn:</strong> `;
      const audio = document.createElement('audio');
      audio.controls = true;
      audio.src = recordings.part3;
      audioWrap.appendChild(audio);
      p3Review.appendChild(audioWrap);
    }

    const sug = packet.part3.suggestions[0];
    sug.paragraphs.forEach(p => {
      p3Review.appendChild(
        sb.createParagraphBlocks(p.en, p.vi, {
          getRate: () => appState.ttsRate
        })
      );
    });
    wrap.appendChild(p3Review);
  }

  return {
    render,
    cleanup
  };
})();
