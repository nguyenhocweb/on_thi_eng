window.DTU_COMPONENTS = window.DTU_COMPONENTS || {};

/**
 * Slide-over quick navigation drawer showing an overview of all Units,
 * Exam Parts, and individual Questions / Topics for instant jump navigation.
 */
window.DTU_COMPONENTS.quickNavDrawer = (function () {
  const storage = window.DTU_SERVICES.storage;

  const FILTER_MODES = [
    { id: 'all', label: 'Tất cả' },
    { id: 'unmastered', label: 'Chưa thuộc' },
    { id: 'topics', label: 'Topic Part III' }
  ];

  const CHEVRON_SVG =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';
  const CLOSE_SVG =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

  function normalizeSubgroupLabel(level) {
    if (!level) return '';
    if (/^Part 1 & 2 \(Câu \d+\)$/i.test(level)) {
      return 'Câu bổ sung (16–18)';
    }
    return level;
  }

  function getCurriculumUnits() {
    const d = window.DTU_DATA;
    return [d.ticket1, d.unit1, d.unit2, d.unit3, d.unit4];
  }

  function buildUnitDescriptor(unit) {
    if (unit.id === 'ticket1') {
      const { part1, part2, part3 } = unit.parts;
      return {
        unit,
        allQuestions: [...part1.questions, ...part2.questions],
        parts: [
          {
            id: 'nav-ticket1-part1',
            title: part1.title,
            filter: 'all',
            questions: part1.questions,
            topics: []
          },
          {
            id: 'nav-ticket1-part2',
            title: part2.title,
            filter: 'all',
            questions: part2.questions,
            topics: []
          },
          {
            id: 'nav-ticket1-part3',
            title: part3.title,
            filter: 'all',
            questions: [],
            topics: [{ id: 'ticket1-part3', title: part3.topicTitle, prompt: part3.prompt, anchorId: 'nav-ticket1-part3' }]
          }
        ]
      };
    }

    return {
      unit,
      allQuestions: unit.questions || [],
      parts: [
        {
          id: `nav-${unit.id}-questions`,
          title: `Phần I & II — Câu hỏi ôn tập (${(unit.questions || []).length})`,
          filter: 'questions',
          questions: unit.questions || [],
          topics: []
        },
        {
          id: `nav-${unit.id}-topics`,
          title: `Phần III — Topic Development (${(unit.topics || []).length})`,
          filter: 'topics',
          questions: [],
          topics: (unit.topics || []).map(t => ({
            id: t.id,
            title: t.title,
            prompt: t.prompt,
            anchorId: `nav-${t.id}`
          }))
        }
      ]
    };
  }

  function matchesQuery(text, query) {
    return text && text.toLowerCase().includes(query);
  }

  function create({ toggleBtn, getAppState, onNavigate }) {
    const state = {
      isOpen: false,
      query: '',
      filterMode: 'all',
      expandedIds: new Set(['ticket1'])
    };

    const backdrop = document.createElement('div');
    backdrop.id = 'quick-nav-drawer';
    backdrop.className = 'qnav-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'quick-nav-title');
    backdrop.hidden = true;

    const drawer = document.createElement('nav');
    drawer.className = 'qnav-drawer';
    drawer.setAttribute('aria-label', 'Tổng quan nhanh các Unit, phần và câu');

    // Header
    const header = document.createElement('div');
    header.className = 'qnav-header';

    const titleWrap = document.createElement('div');
    const titleEl = document.createElement('h2');
    titleEl.id = 'quick-nav-title';
    titleEl.className = 'qnav-title';
    titleEl.textContent = 'Tổng quan nội dung';

    const summaryEl = document.createElement('div');
    summaryEl.className = 'qnav-summary';
    titleWrap.appendChild(titleEl);
    titleWrap.appendChild(summaryEl);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'qnav-close-btn';
    closeBtn.setAttribute('aria-label', 'Đóng mục lục tổng quan');
    closeBtn.innerHTML = CLOSE_SVG;

    header.appendChild(titleWrap);
    header.appendChild(closeBtn);

    // Controls
    const controls = document.createElement('div');
    controls.className = 'qnav-controls';

    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.id = 'qnav-search-input';
    searchInput.className = 'search-input qnav-search';
    searchInput.placeholder = 'Tìm nhanh câu hỏi, chủ đề, số câu...';
    searchInput.setAttribute('aria-label', 'Tìm nhanh trong mục lục tổng quan');

    const controlRow = document.createElement('div');
    controlRow.className = 'qnav-control-row';

    const filterGroup = document.createElement('div');
    filterGroup.className = 'pill-tabs';

    const expandAllBtn = document.createElement('button');
    expandAllBtn.type = 'button';
    expandAllBtn.className = 'btn btn-sm';

    controlRow.appendChild(filterGroup);
    controlRow.appendChild(expandAllBtn);
    controls.appendChild(searchInput);
    controls.appendChild(controlRow);

    const body = document.createElement('div');
    body.className = 'qnav-body';

    drawer.appendChild(header);
    drawer.appendChild(controls);
    drawer.appendChild(body);
    backdrop.appendChild(drawer);
    document.body.appendChild(backdrop);

    function triggerJump(target) {
      close({ restoreFocus: false });
      onNavigate(target);
    }

    function renderFilterPills() {
      filterGroup.innerHTML = '';
      FILTER_MODES.forEach(mode => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn btn-sm ${state.filterMode === mode.id ? 'btn-active' : ''}`;
        btn.textContent = mode.label;
        btn.addEventListener('click', () => {
          state.filterMode = mode.id;
          renderContent();
        });
        filterGroup.appendChild(btn);
      });
    }

    function renderContent() {
      const descriptors = getCurriculumUnits().map(buildUnitDescriptor);
      const saved = storage.load();
      const masteredSet = new Set(saved.masteredIds || []);
      const appState = getAppState();
      const kw = state.query.trim().toLowerCase();
      const forceExpandAll = Boolean(kw) || state.filterMode !== 'all';

      // Global summary
      const totalQuestions = descriptors.reduce((acc, d) => acc + d.allQuestions.length, 0);
      const totalMastered = descriptors.reduce(
        (acc, d) => acc + d.allQuestions.filter(q => masteredSet.has(q.id)).length,
        0
      );
      const totalTopics = descriptors.reduce(
        (acc, d) => acc + d.parts.reduce((pAcc, p) => pAcc + p.topics.length, 0),
        0
      );
      summaryEl.textContent = `${descriptors.length} phần thi · ${totalQuestions} câu (${totalMastered} đã thuộc) · ${totalTopics} Topic`;

      renderFilterPills();

      const allExpanded = descriptors.every(d => state.expandedIds.has(d.unit.id));
      expandAllBtn.textContent = allExpanded ? 'Thu gọn' : 'Mở tất cả';
      expandAllBtn.disabled = forceExpandAll;

      body.innerHTML = '';
      let renderedUnits = 0;

      descriptors.forEach(desc => {
        const { unit, allQuestions, parts } = desc;
        const unitMatch = matchesQuery(`${unit.badge} ${unit.title}`, kw);

        // Filter parts and items according to search query and filter mode
        const filteredParts = parts
          .map(part => {
            const partMatch = unitMatch || matchesQuery(part.title, kw);

            const visibleQuestions =
              state.filterMode === 'topics'
                ? []
                : part.questions
                    .map((q, idx) => ({ q, displayNum: idx + 1 }))
                    .filter(({ q, displayNum }) => {
                      if (state.filterMode === 'unmastered' && masteredSet.has(q.id)) return false;
                      if (!kw || partMatch) return true;
                      return (
                        matchesQuery(`câu ${displayNum} ${q.id}`, kw) ||
                        matchesQuery(q.question, kw) ||
                        matchesQuery(q.questionVi, kw) ||
                        matchesQuery(q.level, kw)
                      );
                    });

            const visibleTopics =
              state.filterMode === 'unmastered'
                ? []
                : part.topics.filter(t => {
                    if (!kw || partMatch) return true;
                    return matchesQuery(t.title, kw) || matchesQuery(t.prompt, kw);
                  });

            if (visibleQuestions.length === 0 && visibleTopics.length === 0) return null;
            return { part, visibleQuestions, visibleTopics };
          })
          .filter(Boolean);

        if (filteredParts.length === 0) return;
        renderedUnits++;

        const isUnitActive = appState.mode === 'study' && appState.activeUnitId === unit.id;
        const isExpanded = forceExpandAll || state.expandedIds.has(unit.id);

        const unitCard = document.createElement('section');
        unitCard.className = `qnav-unit${isUnitActive ? ' is-active' : ''}`;

        const unitHead = document.createElement('div');
        unitHead.className = 'qnav-unit-head';

        const unitGoBtn = document.createElement('button');
        unitGoBtn.type = 'button';
        unitGoBtn.className = 'qnav-unit-go';
        unitGoBtn.addEventListener('click', () => {
          triggerJump({ unitId: unit.id, filter: 'all', anchorId: `nav-unit-${unit.id}` });
        });

        const unitTitle = document.createElement('span');
        unitTitle.className = 'qnav-unit-title';
        unitTitle.textContent = `${unit.badge}: ${unit.title}`;

        const unitMeta = document.createElement('span');
        unitMeta.className = 'qnav-unit-meta';
        const doneCount = allQuestions.filter(q => masteredSet.has(q.id)).length;
        if (unit.id === 'ticket1') {
          unitMeta.textContent = `3 phần · ${allQuestions.length} câu (${doneCount} đã thuộc)`;
        } else {
          unitMeta.textContent = `${doneCount}/${allQuestions.length} câu đã thuộc · ${(unit.topics || []).length} Topic`;
        }

        unitGoBtn.appendChild(unitTitle);
        unitGoBtn.appendChild(unitMeta);

        const unitToggleBtn = document.createElement('button');
        unitToggleBtn.type = 'button';
        unitToggleBtn.className = 'qnav-unit-toggle';
        unitToggleBtn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
        unitToggleBtn.setAttribute('aria-label', `Mở hoặc thu gọn chi tiết ${unit.badge}`);
        unitToggleBtn.innerHTML = CHEVRON_SVG;

        const unitBody = document.createElement('div');
        unitBody.className = 'qnav-unit-body';
        unitBody.hidden = !isExpanded;

        unitToggleBtn.addEventListener('click', () => {
          if (state.expandedIds.has(unit.id)) {
            state.expandedIds.delete(unit.id);
          } else {
            state.expandedIds.add(unit.id);
          }
          const nextOpen = state.expandedIds.has(unit.id);
          unitToggleBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
          unitBody.hidden = !nextOpen;
        });

        unitHead.appendChild(unitGoBtn);
        unitHead.appendChild(unitToggleBtn);
        unitCard.appendChild(unitHead);

        // Parts inside Unit
        filteredParts.forEach(({ part, visibleQuestions, visibleTopics }) => {
          const partBox = document.createElement('div');
          partBox.className = 'qnav-part';

          const partBtn = document.createElement('button');
          partBtn.type = 'button';
          partBtn.className = 'qnav-part-btn';
          const partText = document.createElement('span');
          partText.textContent = part.title;
          const partArrow = document.createElement('span');
          partArrow.setAttribute('aria-hidden', 'true');
          partArrow.textContent = '→';
          partBtn.appendChild(partText);
          partBtn.appendChild(partArrow);
          partBtn.addEventListener('click', () => {
            triggerJump({
              unitId: unit.id,
              filter: 'all',
              anchorId: part.id
            });
          });
          partBox.appendChild(partBtn);

          if (visibleQuestions.length > 0) {
            // Preserve original question numbering when filtered
            const groups = [];
            visibleQuestions.forEach(({ q, displayNum }) => {
              const label = normalizeSubgroupLabel(q.level);
              const prev = groups[groups.length - 1];
              if (prev && prev.label === label) {
                prev.items.push({ q, displayNum });
              } else {
                groups.push({ label, items: [{ q, displayNum }] });
              }
            });
            const showGroupLabels = groups.length > 1 && groups.some(g => g.label);

            groups.forEach(group => {
              if (showGroupLabels && group.label) {
                const subLabel = document.createElement('div');
                subLabel.className = 'qnav-subgroup-label';
                subLabel.textContent = group.label;
                partBox.appendChild(subLabel);
              }

              const list = document.createElement('div');
              list.className = 'qnav-items';

              group.items.forEach(({ q, displayNum }) => {
                const isMastered = masteredSet.has(q.id);
                const itemBtn = document.createElement('button');
                itemBtn.type = 'button';
                itemBtn.className = `qnav-item${isMastered ? ' is-mastered' : ''}`;
                itemBtn.title = q.questionVi ? `${q.question} — ${q.questionVi}` : q.question;

                const numSpan = document.createElement('span');
                numSpan.className = 'qnav-num';
                numSpan.textContent = isMastered ? `Câu ${displayNum} ✓` : `Câu ${displayNum}`;

                const textSpan = document.createElement('span');
                textSpan.className = 'qnav-text';
                textSpan.textContent = q.question;

                itemBtn.appendChild(numSpan);
                itemBtn.appendChild(textSpan);
                itemBtn.addEventListener('click', () => {
                  triggerJump({
                    unitId: unit.id,
                    filter: 'all',
                    anchorId: `nav-${q.id}`
                  });
                });
                list.appendChild(itemBtn);
              });

              partBox.appendChild(list);
            });
          }

          if (visibleTopics.length > 0) {
            const list = document.createElement('div');
            list.className = 'qnav-items';

            visibleTopics.forEach((t, idx) => {
              const itemBtn = document.createElement('button');
              itemBtn.type = 'button';
              itemBtn.className = 'qnav-item';

              const numSpan = document.createElement('span');
              numSpan.className = 'qnav-num';
              numSpan.textContent = unit.id === 'ticket1' ? 'Topic' : `Topic ${idx + 1}`;

              const textSpan = document.createElement('span');
              textSpan.className = 'qnav-text';
              textSpan.textContent = t.title.replace(/^Topic \d+:\s*/i, '');

              itemBtn.appendChild(numSpan);
              itemBtn.appendChild(textSpan);
              itemBtn.addEventListener('click', () => {
                triggerJump({
                  unitId: unit.id,
                  filter: 'all',
                  anchorId: t.anchorId
                });
              });
              list.appendChild(itemBtn);
            });

            partBox.appendChild(list);
          }

          unitBody.appendChild(partBox);
        });

        unitCard.appendChild(unitBody);
        body.appendChild(unitCard);
      });

      if (renderedUnits === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent =
          state.filterMode === 'unmastered' && !kw
            ? 'Tuyệt vời! Bạn đã đánh dấu thuộc toàn bộ câu hỏi.'
            : 'Không tìm thấy Unit, phần hoặc câu hỏi phù hợp.';
        body.appendChild(empty);
      }
    }

    function open() {
      const appState = getAppState();
      if (appState.activeUnitId) {
        state.expandedIds.add(appState.activeUnitId);
      }
      renderContent();
      state.isOpen = true;
      backdrop.hidden = false;
      toggleBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => {
        backdrop.classList.add('is-open');
        searchInput.focus();
      });
    }

    function close(opts = { restoreFocus: true }) {
      if (!state.isOpen) return;
      state.isOpen = false;
      backdrop.classList.remove('is-open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      setTimeout(() => {
        if (!state.isOpen) backdrop.hidden = true;
      }, 200);
      if (opts.restoreFocus) {
        toggleBtn.focus();
      }
    }

    toggleBtn.addEventListener('click', () => {
      if (state.isOpen) close();
      else open();
    });

    closeBtn.addEventListener('click', () => close());

    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) close();
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && state.isOpen) {
        e.preventDefault();
        close();
      }
    });

    searchInput.addEventListener('input', e => {
      state.query = e.target.value;
      renderContent();
    });

    expandAllBtn.addEventListener('click', () => {
      const units = getCurriculumUnits();
      const allExpanded = units.every(u => state.expandedIds.has(u.id));
      if (allExpanded) {
        state.expandedIds.clear();
      } else {
        units.forEach(u => state.expandedIds.add(u.id));
      }
      renderContent();
    });

    return { open, close };
  }

  return { create };
})();
