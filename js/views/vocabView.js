window.DTU_VIEWS = window.DTU_VIEWS || {};

window.DTU_VIEWS.vocabView = (function () {
  const sb = window.DTU_COMPONENTS.sentenceBlock;
  const speech = window.DTU_SERVICES.speech;
  const storage = window.DTU_SERVICES.storage;

  function renderVocab(root, appState) {
    speech.stopSpeaking();
    const wrap = document.createElement('div');
    wrap.className = 'exam-container';

    // Exam Strategy Card
    const tipsCard = document.createElement('section');
    tipsCard.className = 'card';
    tipsCard.innerHTML = `
      <h1 class="section-heading">Từ vựng chuyên đề &amp; Chiến thuật thi Speaking Level 3</h1>
      <p class="section-sub">Tổng hợp từ vựng cốt lõi (Unit 3 Energy &amp; Resources) kèm phiên âm IPA, ví dụ dịch từng chữ và cấu trúc ghi điểm 3 phần thi DTU.</p>
      <div class="mindmap-branches">
        <div class="mindmap-node">
          <div class="mindmap-node-title">Part I: Social Interaction (3đ)</div>
          <ul>
            <li>Trả lời 2–4 câu/ý (không chỉ nói Yes/No).</li>
            <li>Công thức: Trả lời trực tiếp + Lý do (because) + Ví dụ ngắn.</li>
          </ul>
        </div>
        <div class="mindmap-node">
          <div class="mindmap-node-title">Part II: Solution Discussion (4đ)</div>
          <ul>
            <li>Chọn 1 phương án rõ ràng ngay câu đầu.</li>
            <li>Giải thích 2 ưu điểm của lựa chọn + 1 điểm hạn chế của phương án loại.</li>
          </ul>
        </div>
        <div class="mindmap-node">
          <div class="mindmap-node-title">Part III: Topic Development (3đ)</div>
          <ul>
            <li>Bám 3–4 nhánh mindmap + thêm 1 ý riêng (Your ideas).</li>
            <li>Dùng từ nối: First of all, In addition, On the other hand, To conclude.</li>
          </ul>
        </div>
      </div>
    `;
    wrap.appendChild(tipsCard);

    // Unit 3 Vocabulary Cards
    const vocabList = window.DTU_DATA.unit3.vocabulary || [];
    const vocabSection = document.createElement('section');
    vocabSection.className = 'card';
    vocabSection.innerHTML = `<h2 class="section-heading">Từ vựng tham khảo (Unit 3: Energy &amp; Resources)</h2>`;

    vocabList.forEach(item => {
      const itemBox = document.createElement('div');
      itemBox.className = 'vocab-card';
      itemBox.style.marginBottom = '0.75rem';

      const top = document.createElement('div');
      top.style.display = 'flex';
      top.style.justifyContent = 'space-between';
      top.style.alignItems = 'center';
      top.style.gap = '0.5rem';
      top.style.flexWrap = 'wrap';
      top.style.marginBottom = '0.5rem';

      const left = document.createElement('div');
      const termStrong = document.createElement('strong');
      termStrong.style.fontSize = '1.05rem';
      termStrong.style.color = 'var(--brand-primary)';
      termStrong.textContent = item.term;

      const ipaSpan = document.createElement('span');
      ipaSpan.className = 'gloss-pos';
      ipaSpan.style.marginLeft = '0.5rem';
      ipaSpan.textContent = item.ipa;

      const meaningP = document.createElement('div');
      meaningP.style.fontSize = '0.9rem';
      meaningP.textContent = `Nghĩa: ${item.meaning}`;

      left.appendChild(termStrong);
      left.appendChild(ipaSpan);
      left.appendChild(meaningP);

      const speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'btn btn-sm';
      speakBtn.textContent = 'Phát âm';
      speakBtn.addEventListener('click', () => {
        speech.speakText(item.term.split('/')[0].trim(), appState.ttsRate, speakBtn);
      });

      top.appendChild(left);
      top.appendChild(speakBtn);
      itemBox.appendChild(top);

      item.examples.forEach(ex => {
        itemBox.appendChild(
          sb.create({
            sentenceEn: ex.en,
            fullVi: ex.vi,
            labelPrefix: 'Ví dụ',
            getRate: () => appState.ttsRate
          })
        );
      });

      vocabSection.appendChild(itemBox);
    });

    wrap.appendChild(vocabSection);
    root.innerHTML = '';
    root.appendChild(wrap);
  }

  function renderHistory(root, appState, onStartExam) {
    speech.stopSpeaking();
    const saved = storage.load();
    const data = window.DTU_DATA;
    const units = [data.unit1, data.unit2, data.unit3, data.unit4];

    const wrap = document.createElement('div');
    wrap.className = 'exam-container';

    // Unit Progress Summary
    const progCard = document.createElement('section');
    progCard.className = 'card';
    progCard.innerHTML = `<h1 class="section-heading">Tiến độ ôn tập theo Unit</h1>`;

    const grid = document.createElement('div');
    grid.className = 'vocab-grid';
    units.forEach(u => {
      const total = u.questions.length;
      const done = u.questions.filter(q => saved.masteredIds.includes(q.id)).length;
      const pct = total ? Math.round((done / total) * 100) : 0;

      const box = document.createElement('div');
      box.className = 'vocab-card';
      box.innerHTML = `
        <div style="font-weight:700;">${u.badge}: ${u.title}</div>
        <div class="unit-btn-meta" style="margin:0.25rem 0 0.5rem;">Đã thuộc ${done} / ${total} câu (${pct}%)</div>
        <div style="height:8px;background:var(--bg-subtle);border-radius:999px;overflow:hidden;">
          <div style="height:100%;width:${pct}%;background:var(--brand-primary);"></div>
        </div>
      `;
      grid.appendChild(box);
    });
    progCard.appendChild(grid);
    wrap.appendChild(progCard);

    // Exam History
    const histCard = document.createElement('section');
    histCard.className = 'card';
    const head = document.createElement('div');
    head.className = 'card-header';
    head.innerHTML = `<h2 class="section-heading" style="margin:0;">Lịch sử thi thử (${saved.examHistory.length})</h2>`;

    if (saved.examHistory.length > 0) {
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'btn btn-sm btn-danger';
      clearBtn.textContent = 'Xóa lịch sử';
      clearBtn.addEventListener('click', () => {
        storage.clearHistory();
        renderHistory(root, appState, onStartExam);
      });
      head.appendChild(clearBtn);
    }
    histCard.appendChild(head);

    if (saved.examHistory.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `<p>Bạn chưa lưu bài thi thử nào.</p>`;
      const goBtn = document.createElement('button');
      goBtn.type = 'button';
      goBtn.className = 'btn btn-primary';
      goBtn.textContent = 'Làm bài thi thử đầu tiên';
      goBtn.addEventListener('click', () => onStartExam());
      empty.appendChild(goBtn);
      histCard.appendChild(empty);
    } else {
      saved.examHistory.forEach(item => {
        const row = document.createElement('div');
        row.className = 'rubric-row';

        const left = document.createElement('div');
        const titleEl = document.createElement('div');
        titleEl.style.fontWeight = '700';
        titleEl.textContent = item.title;

        const metaEl = document.createElement('div');
        metaEl.className = 'unit-btn-meta';
        metaEl.textContent = `${item.date} · Part I: ${item.p1}đ | Part II: ${item.p2}đ | Part III: ${item.p3}đ`;

        left.appendChild(titleEl);
        left.appendChild(metaEl);

        if (item.note) {
          const noteEl = document.createElement('div');
          noteEl.style.fontSize = '0.85rem';
          noteEl.style.marginTop = '4px';
          noteEl.textContent = `Ghi chú: ${item.note}`;
          left.appendChild(noteEl);
        }

        const scoreBadge = document.createElement('span');
        scoreBadge.className = `badge ${item.total >= 7 ? 'badge-success' : item.total >= 5 ? 'badge-amber' : 'badge-muted'}`;
        scoreBadge.style.fontSize = '0.95rem';
        scoreBadge.textContent = `${item.total.toFixed(1)} / 10`;

        row.appendChild(left);
        row.appendChild(scoreBadge);
        histCard.appendChild(row);
      });
    }

    wrap.appendChild(histCard);
    root.innerHTML = '';
    root.appendChild(wrap);
  }

  return {
    renderVocab,
    renderHistory
  };
})();
