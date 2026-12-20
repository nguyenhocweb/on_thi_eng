window.DTU_SERVICES = window.DTU_SERVICES || {};

window.DTU_SERVICES.storage = (function () {
  const KEY = 'dtu_speaking3_state_v1';

  const DEFAULT_STATE = {
    masteredIds: [],
    examHistory: [],
    ttsRate: 0.95
  };

  function load() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return { ...DEFAULT_STATE };
      const parsed = JSON.parse(raw);
      return {
        masteredIds: Array.isArray(parsed.masteredIds) ? parsed.masteredIds : [],
        examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
        ttsRate: typeof parsed.ttsRate === 'number' ? parsed.ttsRate : 0.95
      };
    } catch (_err) {
      return { ...DEFAULT_STATE };
    }
  }

  function save(next) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function toggleMastered(id) {
    const state = load();
    const exists = state.masteredIds.includes(id);
    state.masteredIds = exists
      ? state.masteredIds.filter(x => x !== id)
      : [...state.masteredIds, id];
    save(state);
    return !exists;
  }

  function addExamResult(record) {
    const state = load();
    state.examHistory = [record, ...state.examHistory].slice(0, 30);
    save(state);
    return state.examHistory;
  }

  function clearHistory() {
    const state = load();
    state.examHistory = [];
    save(state);
  }

  function setTtsRate(rate) {
    const state = load();
    state.ttsRate = rate;
    save(state);
  }

  return {
    load,
    toggleMastered,
    addExamResult,
    clearHistory,
    setTtsRate
  };
})();
