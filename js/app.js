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
