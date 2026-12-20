(function () {
  const storage = window.DTU_SERVICES.storage;
  const saved = storage.load();

  const appState = {
    mode: 'study', // 'study' | 'exam' | 'vocab' | 'history'
    activeUnitId: 'ticket1',
    studyFilter: 'all',
    studySearch: '',
    hideAnswers: false,
    ttsRate: saved.ttsRate || 0.95,
    examSession: null
  };

  const root = document.getElementById('app-root');
  const tabs = document.querySelectorAll('.nav-tab');
  const rateSelect = document.getElementById('tts-rate');
  const hideToggle = document.getElementById('toggle-global-hide');
  const quickNavToggle = document.getElementById('quick-nav-toggle');

  function highlightAndScrollTo(anchorId) {
    if (!anchorId) return;
    const target = document.getElementById(anchorId);
    if (!target) return;

    const topbar = document.querySelector('.topbar');
    const offset = (topbar ? topbar.getBoundingClientRect().height : 64) + 16;
    target.style.scrollMarginTop = `${Math.ceil(offset)}px`;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    target.classList.remove('is-jump-target');
    void target.offsetWidth;
    target.classList.add('is-jump-target');
    setTimeout(() => target.classList.remove('is-jump-target'), 1900);
  }

  function navigateToStudyTarget({ unitId, filter, anchorId }) {
    const alreadyVisible =
      appState.mode === 'study' &&
      appState.activeUnitId === unitId &&
      !appState.studySearch &&
      (!anchorId || Boolean(document.getElementById(anchorId)));

    if (!alreadyVisible) {
      appState.activeUnitId = unitId;
      appState.studySearch = '';
      appState.studyFilter = filter || 'all';
      switchMode('study');
    }

    requestAnimationFrame(() => highlightAndScrollTo(anchorId));
  }

  if (quickNavToggle && window.DTU_COMPONENTS && window.DTU_COMPONENTS.quickNavDrawer) {
    window.DTU_COMPONENTS.quickNavDrawer.create({
      toggleBtn: quickNavToggle,
      getAppState: () => appState,
      onNavigate: navigateToStudyTarget
    });
  }

  if (rateSelect) {
    rateSelect.value = String(appState.ttsRate);
    rateSelect.addEventListener('change', () => {
      appState.ttsRate = parseFloat(rateSelect.value) || 0.95;
      storage.setTtsRate(appState.ttsRate);
    });
  }

  if (hideToggle) {
    hideToggle.addEventListener('click', () => {
      appState.hideAnswers = !appState.hideAnswers;
      hideToggle.classList.toggle('btn-active', appState.hideAnswers);
      hideToggle.textContent = appState.hideAnswers ? 'Đang ẩn đáp án' : 'Ẩn đáp án mẫu';
      if (appState.mode === 'study') renderApp();
    });
  }

  function switchMode(nextMode, examPreset) {
    window.DTU_VIEWS.studyView.cleanup();
    window.DTU_VIEWS.examView.cleanup();

    appState.mode = nextMode;
    tabs.forEach(t => {
      t.setAttribute('aria-selected', t.dataset.mode === nextMode ? 'true' : 'false');
    });

    if (nextMode === 'exam' && examPreset) {
      appState.examSession = null;
    }

    renderApp(examPreset);
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      switchMode(tab.dataset.mode);
    });
  });

  function renderApp(examPreset) {
    if (appState.mode === 'study') {
      window.DTU_VIEWS.studyView.render(root, appState, preset => switchMode('exam', preset));
    } else if (appState.mode === 'exam') {
      window.DTU_VIEWS.examView.render(root, appState, examPreset);
    } else if (appState.mode === 'vocab') {
      window.DTU_VIEWS.vocabView.renderVocab(root, appState);
    } else if (appState.mode === 'history') {
      window.DTU_VIEWS.vocabView.renderHistory(root, appState, () => switchMode('exam'));
    }
  }

  renderApp();
})();
