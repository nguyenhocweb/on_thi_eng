window.DTU_SERVICES = window.DTU_SERVICES || {};

window.DTU_SERVICES.speech = (function () {
  let activeButton = null;

  function isTtsSupported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  }

  function getEnglishVoice() {
    if (!isTtsSupported()) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    return (
      voices.find(v => v.lang && v.lang.toLowerCase() === 'en-us') ||
      voices.find(v => v.lang && v.lang.toLowerCase().startsWith('en-')) ||
      null
    );
  }

  function stopSpeaking() {
    if (isTtsSupported()) {
      window.speechSynthesis.cancel();
    }
    if (activeButton) {
      activeButton.classList.remove('btn-active');
      const block = activeButton.closest('.sentence-block');
      if (block) block.classList.remove('is-speaking');
      activeButton = null;
    }
  }

  function speakText(text, rate, btnEl, onFail) {
    if (!isTtsSupported()) {
      if (onFail) onFail('Trình duyệt hiện tại không hỗ trợ đọc giọng nói (Web Speech API).');
      return;
    }

    const wasSame = activeButton && activeButton === btnEl;
    stopSpeaking();
    if (wasSame) return;

    const utter = new SpeechSynthesisUtterance(text);
    const voice = getEnglishVoice();
    if (voice) utter.voice = voice;
    utter.lang = 'en-US';
    utter.rate = rate || 0.95;

    if (btnEl) {
      activeButton = btnEl;
      btnEl.classList.add('btn-active');
      const block = btnEl.closest('.sentence-block');
      if (block) block.classList.add('is-speaking');
    }

    utter.onend = function () {
      if (btnEl) {
        btnEl.classList.remove('btn-active');
        const block = btnEl.closest('.sentence-block');
        if (block) block.classList.remove('is-speaking');
      }
      if (activeButton === btnEl) activeButton = null;
    };

    utter.onerror = function () {
      stopSpeaking();
    };

    window.speechSynthesis.speak(utter);
  }

  function playBeep(freq, durationMs) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq || 660;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (durationMs || 180) / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (durationMs || 180) / 1000);
    } catch (_err) {
      // Ignore audio context restriction errors
    }
  }

  /**
   * Creates an inline audio recorder widget for a question or exam part.
   */
  function createRecorderWidget(labelText) {
    const wrap = document.createElement('div');
    wrap.className = 'recorder-bar';

    const supported =
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined';

    if (!supported) {
      const msg = document.createElement('span');
      msg.className = 'badge badge-muted';
      msg.textContent = 'Trình duyệt/ngữ cảnh hiện tại chưa hỗ trợ ghi âm micro.';
      wrap.appendChild(msg);
      return { el: wrap, getAudioUrl: () => null, stopIfRecording: () => {} };
    }

    const recBtn = document.createElement('button');
    recBtn.type = 'button';
    recBtn.className = 'btn btn-sm btn-soft';
    recBtn.textContent = labelText || 'Ghi âm tự luyện';

    const statusSpan = document.createElement('span');
    statusSpan.className = 'unit-btn-meta';
    statusSpan.textContent = 'Chưa có bản ghi';

    const audioEl = document.createElement('audio');
    audioEl.controls = true;
    audioEl.hidden = true;

    wrap.appendChild(recBtn);
    wrap.appendChild(statusSpan);
    wrap.appendChild(audioEl);

    let mediaRecorder = null;
    let chunks = [];
    let stream = null;
    let audioUrl = null;
    let isRecording = false;
    let timerInterval = null;
    let seconds = 0;

    function cleanupStream() {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
        stream = null;
      }
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
    }

    function stopRecording() {
      if (mediaRecorder && isRecording) {
        mediaRecorder.stop();
        isRecording = false;
      }
    }

    recBtn.addEventListener('click', async function () {
      if (isRecording) {
        stopRecording();
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = [];
        mediaRecorder = new MediaRecorder(stream);

        mediaRecorder.ondataavailable = function (e) {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        mediaRecorder.onstop = function () {
          cleanupStream();
          if (audioUrl) URL.revokeObjectURL(audioUrl);
          const blob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' });
          audioUrl = URL.createObjectURL(blob);
          audioEl.src = audioUrl;
          audioEl.hidden = false;
          recBtn.className = 'btn btn-sm btn-soft';
          recBtn.textContent = 'Ghi lại';
          statusSpan.textContent = `Đã lưu (${seconds}s)`;
        };

        mediaRecorder.start();
        isRecording = true;
        seconds = 0;
        recBtn.className = 'btn btn-sm btn-danger';
        recBtn.innerHTML = '<span class="rec-dot" aria-hidden="true"></span> Dừng ghi';
        statusSpan.textContent = 'Đang ghi âm: 0s';
        timerInterval = setInterval(() => {
          seconds += 1;
          statusSpan.textContent = `Đang ghi âm: ${seconds}s`;
        }, 1000);
      } catch (_err) {
        cleanupStream();
        statusSpan.textContent = 'Không thể truy cập micro (cần cấp quyền hoặc chạy qua localhost/HTTPS).';
      }
    });

    return {
      el: wrap,
      getAudioUrl: () => audioUrl,
      stopIfRecording: stopRecording
    };
  }

  return {
    speakText,
    stopSpeaking,
    playBeep,
    createRecorderWidget
  };
})();
