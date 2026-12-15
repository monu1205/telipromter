(() => {
  'use strict';

  const SETTINGS_KEY = 'lensprompt_settings_v1';
  const SCRIPTS_KEY = 'lensprompt_scripts_v1';

  const DEFAULT_SETTINGS = {
    speed: 38,
    fontSize: 24,
    opacity: 38,
    height: 34,
    offset: 56,
    countdown: 3,
    quality: '1080',
    mirrorPreview: true,
    mirrorText: false,
    facingMode: 'user'
  };

  const DEFAULT_SCRIPTS = [
    {
      id: 'welcome-hinglish',
      title: 'Welcome Creator Script',
      body:
        'Hello everyone! Aaj main aapke saath ek simple trick share karne wala hoon.\n\n' +
        'Jab bhi aap camera ke saamne bolte hain, sabse badi problem hoti hai eye contact maintain karna.\n\n' +
        'Is teleprompter mein text bilkul front camera lens ke paas float hota hai, taaki aap bina atke aur seedha camera mein dekh kar bol sakein.\n\n' +
        'Aur sabse best baat? Final recorded video bilkul clean save hota hai — bina kisi text overlay ke!'
    },
    {
      id: 'short-hook',
      title: '60s Reel / Short Template',
      body:
        'Kya aapko pata hai ki 90 percent log video banate waqt script bhool jaate hain?\n\n' +
        'Aaj se aapko retakes ki zaroorat nahi padegi.\n\n' +
        'Bas apna script paste karein, speed set karein, aur Record dabakar seedha lens mein dekhein.\n\n' +
        'Pasand aaye toh like aur follow zaroor karein!'
    }
  ];

  // DOM Elements
  const el = {
    cameraPreview: document.getElementById('cameraPreview'),
    cameraStatusOverlay: document.getElementById('cameraStatusOverlay'),
    cameraStatusTitle: document.getElementById('cameraStatusTitle'),
    cameraStatusMessage: document.getElementById('cameraStatusMessage'),
    retryCameraBtn: document.getElementById('retryCameraBtn'),

    prompterBox: document.getElementById('prompterBox'),
    prompterViewport: document.getElementById('prompterViewport'),
    prompterContent: document.getElementById('prompterContent'),
    prompterHint: document.getElementById('prompterHint'),

    countdownOverlay: document.getElementById('countdownOverlay'),
    countdownNumber: document.getElementById('countdownNumber'),
    recBadge: document.getElementById('recBadge'),
    recTimer: document.getElementById('recTimer'),
    brandPill: document.getElementById('brandPill'),

    installAppBtn: document.getElementById('installAppBtn'),
    flipCameraBtn: document.getElementById('flipCameraBtn'),
    mirrorPreviewBtn: document.getElementById('mirrorPreviewBtn'),
    openScriptBtn: document.getElementById('openScriptBtn'),

    settingsPanel: document.getElementById('settingsPanel'),
    settingsBtn: document.getElementById('settingsBtn'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),

    speedRange: document.getElementById('speedRange'),
    speedValue: document.getElementById('speedValue'),
    fontSizeRange: document.getElementById('fontSizeRange'),
    fontSizeValue: document.getElementById('fontSizeValue'),
    opacityRange: document.getElementById('opacityRange'),
    opacityValue: document.getElementById('opacityValue'),
    heightRange: document.getElementById('heightRange'),
    heightValue: document.getElementById('heightValue'),
    offsetRange: document.getElementById('offsetRange'),
    offsetValue: document.getElementById('offsetValue'),
    countdownSelect: document.getElementById('countdownSelect'),
    qualitySelect: document.getElementById('qualitySelect'),
    mirrorTextToggle: document.getElementById('mirrorTextToggle'),

    resetScrollBtn: document.getElementById('resetScrollBtn'),
    playPauseBtn: document.getElementById('playPauseBtn'),
    recordBtn: document.getElementById('recordBtn'),
    speedDownBtn: document.getElementById('speedDownBtn'),
    speedUpBtn: document.getElementById('speedUpBtn'),

    scriptModal: document.getElementById('scriptModal'),
    closeScriptBtn: document.getElementById('closeScriptBtn'),
    savedScriptsSelect: document.getElementById('savedScriptsSelect'),
    newScriptBtn: document.getElementById('newScriptBtn'),
    deleteScriptBtn: document.getElementById('deleteScriptBtn'),
    scriptTitleInput: document.getElementById('scriptTitleInput'),
    scriptTextarea: document.getElementById('scriptTextarea'),
    wordCountInfo: document.getElementById('wordCountInfo'),
    saveAndCloseScriptBtn: document.getElementById('saveAndCloseScriptBtn'),

    previewModal: document.getElementById('previewModal'),
    closePreviewBtn: document.getElementById('closePreviewBtn'),
    recordedPreview: document.getElementById('recordedPreview'),
    recordedFileInfo: document.getElementById('recordedFileInfo'),
    discardTakeBtn: document.getElementById('discardTakeBtn'),
    downloadTakeBtn: document.getElementById('downloadTakeBtn')
  };

  // App State
  let settings = loadSettings();
  let scriptsData = loadScripts();
  let activeStream = null;
  let mediaRecorder = null;
  let recordedChunks = [];
  let recordedObjectUrl = null;
  let isScrolling = false;
  let isRecording = false;
  let isCountingDown = false;
  let virtualScrollTop = 0;
  let lastFrameTime = 0;
  let rafId = null;
  let recIntervalId = null;
  let recStartTime = 0;
  let deferredInstallPrompt = null;

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
      return { ...DEFAULT_SETTINGS, ...saved };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  function loadScripts() {
    try {
      const saved = JSON.parse(localStorage.getItem(SCRIPTS_KEY) || 'null');
      if (saved && Array.isArray(saved.items) && saved.items.length > 0) {
        return saved;
      }
    } catch {
      // Fallback to defaults
    }
    return {
      activeId: DEFAULT_SCRIPTS[0].id,
      items: DEFAULT_SCRIPTS.map((item) => ({ ...item }))
    };
  }

  function saveScripts() {
    localStorage.setItem(SCRIPTS_KEY, JSON.stringify(scriptsData));
  }

  function getActiveScript() {
    return (
      scriptsData.items.find((item) => item.id === scriptsData.activeId) ||
      scriptsData.items[0]
    );
  }

  function applySettingsToUI() {
    const root = document.documentElement;
    root.style.setProperty('--prompter-bg-alpha', String(settings.opacity / 100));
    root.style.setProperty('--prompter-font-size', `${settings.fontSize}px`);
    root.style.setProperty('--prompter-height', `${settings.height}vh`);
    root.style.setProperty('--prompter-top', `${settings.offset}px`);

    el.speedRange.value = String(settings.speed);
    el.speedValue.textContent = `${settings.speed} px/s`;

    el.fontSizeRange.value = String(settings.fontSize);
    el.fontSizeValue.textContent = `${settings.fontSize} px`;

    el.opacityRange.value = String(settings.opacity);
    el.opacityValue.textContent = `${settings.opacity}%`;

    el.heightRange.value = String(settings.height);
    el.heightValue.textContent = `${settings.height}%`;

    el.offsetRange.value = String(settings.offset);
    el.offsetValue.textContent = `${settings.offset} px`;

    el.countdownSelect.value = String(settings.countdown);
    el.qualitySelect.value = String(settings.quality);
    el.mirrorTextToggle.checked = Boolean(settings.mirrorText);

    el.cameraPreview.classList.toggle('mirrored', Boolean(settings.mirrorPreview));
    el.mirrorPreviewBtn.classList.toggle('active', Boolean(settings.mirrorPreview));
    el.prompterBox.classList.toggle('mirror-text', Boolean(settings.mirrorText));
  }

  function renderActiveScript() {
    const active = getActiveScript();
    el.prompterContent.textContent = active ? active.body : '';
    resetScroll();
  }

  function populateScriptEditor() {
    const active = getActiveScript();
    el.savedScriptsSelect.innerHTML = '';

    scriptsData.items.forEach((script) => {
      const option = document.createElement('option');
      option.value = script.id;
      option.textContent = script.title || 'Untitled Script';
      if (active && script.id === active.id) {
        option.selected = true;
      }
      el.savedScriptsSelect.appendChild(option);
    });

    if (active) {
      el.scriptTitleInput.value = active.title;
      el.scriptTextarea.value = active.body;
    }

    el.deleteScriptBtn.disabled = scriptsData.items.length <= 1;
    updateWordCount();
  }

  function updateWordCount() {
    const text = el.scriptTextarea.value.trim();
    const words = text ? text.split(/\s+/).length : 0;
    const approxSeconds = Math.max(1, Math.round((words / 130) * 60));
    el.wordCountInfo.textContent = `${words} words (~${approxSeconds}s read)`;
  }

  // Smooth Delta-Time Scrolling
  function setScrolling(nextState) {
    isScrolling = nextState;
    el.playPauseBtn.textContent = isScrolling ? '⏸ Pause' : '▶ Scroll';
    el.playPauseBtn.classList.toggle('active', isScrolling);
    el.prompterHint.classList.toggle('hidden', isScrolling);

    if (isScrolling) {
      virtualScrollTop = el.prompterViewport.scrollTop;
      lastFrameTime = performance.now();
      if (!rafId) {
        rafId = requestAnimationFrame(scrollTick);
      }
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function scrollTick(now) {
    if (!isScrolling) {
      rafId = null;
      return;
    }

    const dt = Math.min((now - lastFrameTime) / 1000, 0.1);
    lastFrameTime = now;

    const maxScroll =
      el.prompterViewport.scrollHeight - el.prompterViewport.clientHeight;

    if (virtualScrollTop >= maxScroll && maxScroll > 0) {
      setScrolling(false);
      return;
    }

    virtualScrollTop += settings.speed * dt;
    el.prompterViewport.scrollTop = virtualScrollTop;
    rafId = requestAnimationFrame(scrollTick);
  }

  function resetScroll() {
    setScrolling(false);
    virtualScrollTop = 0;
    el.prompterViewport.scrollTop = 0;
  }

  // Camera & Mic Setup
  function showCameraError(title, message) {
    el.cameraStatusTitle.textContent = title;
    el.cameraStatusMessage.textContent = message;
    el.cameraStatusOverlay.classList.remove('hidden');
  }

  function hideCameraError() {
    el.cameraStatusOverlay.classList.add('hidden');
  }

  function stopActiveStream() {
    if (!activeStream) return;
    activeStream.getTracks().forEach((track) => track.stop());
    activeStream = null;
  }

  async function initCamera() {
    if (!window.isSecureContext) {
      showCameraError(
        'HTTPS Required',
        'Mobile browsers block camera access on insecure http:// links. Host this page on GitHub Pages or Cloudflare Pages (HTTPS) or test on localhost.'
      );
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCameraError(
        'Browser Not Supported',
        'Please open this page in the latest Chrome (Android) or Safari (iOS) rather than an in-app browser.'
      );
      return;
    }

    stopActiveStream();

    const height = settings.quality === '1080' ? 1080 : 720;
    const width = settings.quality === '1080' ? 1920 : 1280;

    const constraints = {
      audio: {
        echoCancellation: true,
        noiseSuppression: true
      },
      video: {
        facingMode: { ideal: settings.facingMode },
        width: { ideal: width },
        height: { ideal: height }
      }
    };

    try {
      activeStream = await navigator.mediaDevices.getUserMedia(constraints);
      el.cameraPreview.srcObject = activeStream;
      await el.cameraPreview.play().catch(() => {});
      hideCameraError();
    } catch (err) {
      if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
        showCameraError(
          'Permission Denied',
          'Camera or microphone access was blocked. Allow Camera & Mic in your browser site settings, then tap Retry.'
        );
      } else if (err && err.name === 'NotFoundError') {
        showCameraError(
          'No Camera Found',
          'Could not detect a camera or microphone on this device.'
        );
      } else {
        showCameraError(
          'Camera Unavailable',
          err && err.message ? err.message : 'Unable to access camera. Please try again.'
        );
      }
    }
  }

  // Recording Engine (Records raw MediaStream -> clean video without overlay text)
  function pickSupportedMimeType() {
    const candidates = [
      'video/mp4;codecs=avc1,mp4a',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
    for (const mime of candidates) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    }
    return '';
  }

  function formatDuration(ms) {
    const totalSec = Math.floor(ms / 1000);
    const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  async function runCountdown(seconds) {
    if (seconds <= 0) return true;
    isCountingDown = true;
    el.countdownOverlay.classList.remove('hidden');

    for (let i = seconds; i > 0; i -= 1) {
      if (!isCountingDown) {
        el.countdownOverlay.classList.add('hidden');
        return false;
      }
      el.countdownNumber.textContent = String(i);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    el.countdownOverlay.classList.add('hidden');
    isCountingDown = false;
    return true;
  }

  async function toggleRecording() {
    if (isCountingDown) {
      isCountingDown = false;
      return;
    }

    if (isRecording) {
      stopRecording();
      return;
    }

    if (!activeStream) {
      await initCamera();
      if (!activeStream) return;
    }

    if (typeof MediaRecorder === 'undefined') {
      showCameraError(
        'Recording Not Supported',
        'Your current browser does not support MediaRecorder. Update Chrome or Safari to record directly in the browser.'
      );
      return;
    }

    el.settingsPanel.classList.add('hidden');
    el.settingsBtn.classList.remove('active');

    const proceed = await runCountdown(Number(settings.countdown));
    if (!proceed) return;

    startRecording();
  }

  function startRecording() {
    recordedChunks = [];
    const mimeType = pickSupportedMimeType();

    try {
      mediaRecorder = mimeType
        ? new MediaRecorder(activeStream, { mimeType })
        : new MediaRecorder(activeStream);
    } catch {
      mediaRecorder = new MediaRecorder(activeStream);
    }

    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = handleRecordingStopped;
    mediaRecorder.start(1000);

    isRecording = true;
    recStartTime = Date.now();
    el.recordBtn.classList.add('recording');
    el.recordBtn.setAttribute('aria-label', 'Stop Recording');
    el.recBadge.classList.remove('hidden');
    el.brandPill.classList.add('hidden');
    el.recTimer.textContent = '00:00';
    el.flipCameraBtn.disabled = true;
    el.qualitySelect.disabled = true;

    recIntervalId = setInterval(() => {
      el.recTimer.textContent = formatDuration(Date.now() - recStartTime);
    }, 500);

    if (!isScrolling) {
      setScrolling(true);
    }
  }

  function stopRecording() {
    isRecording = false;
    if (recIntervalId) {
      clearInterval(recIntervalId);
      recIntervalId = null;
    }

    el.recordBtn.classList.remove('recording');
    el.recordBtn.setAttribute('aria-label', 'Start Recording');
    el.recBadge.classList.add('hidden');
    el.brandPill.classList.remove('hidden');
    el.flipCameraBtn.disabled = false;
    el.qualitySelect.disabled = false;

    setScrolling(false);

    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    }
  }

  function handleRecordingStopped() {
    if (!recordedChunks.length) return;

    const mimeType = (mediaRecorder && mediaRecorder.mimeType) || 'video/webm';
    const blob = new Blob(recordedChunks, { type: mimeType });
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const filename = `lensprompt-${timestamp}.${ext}`;

    if (recordedObjectUrl) {
      URL.revokeObjectURL(recordedObjectUrl);
    }
    recordedObjectUrl = URL.createObjectURL(blob);

    el.recordedPreview.src = recordedObjectUrl;
    el.downloadTakeBtn.href = recordedObjectUrl;
    el.downloadTakeBtn.download = filename;

    const sizeMb = (blob.size / (1024 * 1024)).toFixed(2);
    el.recordedFileInfo.textContent = `${filename} • ${sizeMb} MB • Clean video (no script overlay)`;
    el.previewModal.classList.remove('hidden');
  }

  function closePreviewModal() {
    el.previewModal.classList.add('hidden');
    el.recordedPreview.pause();
    el.recordedPreview.removeAttribute('src');
    if (recordedObjectUrl) {
      URL.revokeObjectURL(recordedObjectUrl);
      recordedObjectUrl = null;
    }
  }

  // Event Bindings
  function bindEvents() {
    el.retryCameraBtn.addEventListener('click', initCamera);

    el.prompterViewport.addEventListener('click', () => {
      setScrolling(!isScrolling);
    });

    el.prompterViewport.addEventListener(
      'scroll',
      () => {
        if (!isScrolling) {
          virtualScrollTop = el.prompterViewport.scrollTop;
        }
      },
      { passive: true }
    );

    el.playPauseBtn.addEventListener('click', () => setScrolling(!isScrolling));
    el.resetScrollBtn.addEventListener('click', resetScroll);
    el.recordBtn.addEventListener('click', toggleRecording);

    el.flipCameraBtn.addEventListener('click', () => {
      if (isRecording) return;
      settings.facingMode = settings.facingMode === 'user' ? 'environment' : 'user';
      settings.mirrorPreview = settings.facingMode === 'user';
      saveSettings();
      applySettingsToUI();
      initCamera();
    });

    el.mirrorPreviewBtn.addEventListener('click', () => {
      settings.mirrorPreview = !settings.mirrorPreview;
      saveSettings();
      applySettingsToUI();
    });

    el.settingsBtn.addEventListener('click', () => {
      const hidden = el.settingsPanel.classList.toggle('hidden');
      el.settingsBtn.classList.toggle('active', !hidden);
    });

    el.closeSettingsBtn.addEventListener('click', () => {
      el.settingsPanel.classList.add('hidden');
      el.settingsBtn.classList.remove('active');
    });

    el.speedRange.addEventListener('input', (e) => {
      settings.speed = Number(e.target.value);
      saveSettings();
      applySettingsToUI();
    });

    el.speedDownBtn.addEventListener('click', () => {
      settings.speed = Math.max(10, settings.speed - 4);
      saveSettings();
      applySettingsToUI();
    });

    el.speedUpBtn.addEventListener('click', () => {
      settings.speed = Math.min(120, settings.speed + 4);
      saveSettings();
      applySettingsToUI();
    });

    el.fontSizeRange.addEventListener('input', (e) => {
      settings.fontSize = Number(e.target.value);
      saveSettings();
      applySettingsToUI();
    });

    el.opacityRange.addEventListener('input', (e) => {
      settings.opacity = Number(e.target.value);
      saveSettings();
      applySettingsToUI();
    });

    el.heightRange.addEventListener('input', (e) => {
      settings.height = Number(e.target.value);
      saveSettings();
      applySettingsToUI();
    });

    el.offsetRange.addEventListener('input', (e) => {
      settings.offset = Number(e.target.value);
      saveSettings();
      applySettingsToUI();
    });

    el.countdownSelect.addEventListener('change', (e) => {
      settings.countdown = Number(e.target.value);
      saveSettings();
    });

    el.qualitySelect.addEventListener('change', (e) => {
      settings.quality = e.target.value;
      saveSettings();
      if (!isRecording) initCamera();
    });

    el.mirrorTextToggle.addEventListener('change', (e) => {
      settings.mirrorText = e.target.checked;
      saveSettings();
      applySettingsToUI();
    });

    // Script Editor Modal
    el.openScriptBtn.addEventListener('click', () => {
      setScrolling(false);
      populateScriptEditor();
      el.scriptModal.classList.remove('hidden');
    });

    el.closeScriptBtn.addEventListener('click', () => {
      el.scriptModal.classList.add('hidden');
    });

    el.savedScriptsSelect.addEventListener('change', (e) => {
      scriptsData.activeId = e.target.value;
      saveScripts();
      populateScriptEditor();
    });

    el.newScriptBtn.addEventListener('click', () => {
      const id = `script-${Date.now()}`;
      scriptsData.items.unshift({
        id,
        title: `Script ${scriptsData.items.length + 1}`,
        body: ''
      });
      scriptsData.activeId = id;
      saveScripts();
      populateScriptEditor();
      el.scriptTextarea.focus();
    });

    el.deleteScriptBtn.addEventListener('click', () => {
      if (scriptsData.items.length <= 1) return;
      scriptsData.items = scriptsData.items.filter((item) => item.id !== scriptsData.activeId);
      scriptsData.activeId = scriptsData.items[0].id;
      saveScripts();
      populateScriptEditor();
      renderActiveScript();
    });

    el.scriptTextarea.addEventListener('input', updateWordCount);

    el.saveAndCloseScriptBtn.addEventListener('click', () => {
      const active = getActiveScript();
      if (active) {
        active.title = el.scriptTitleInput.value.trim() || 'Untitled Script';
        active.body = el.scriptTextarea.value;
        saveScripts();
        renderActiveScript();
      }
      el.scriptModal.classList.add('hidden');
    });

    // Preview Modal
    el.closePreviewBtn.addEventListener('click', closePreviewModal);
    el.discardTakeBtn.addEventListener('click', closePreviewModal);

    // Keyboard shortcuts for desktop testing
    document.addEventListener('keydown', (e) => {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setScrolling(!isScrolling);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        toggleRecording();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        settings.speed = Math.min(120, settings.speed + 4);
        saveSettings();
        applySettingsToUI();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        settings.speed = Math.max(10, settings.speed - 4);
        saveSettings();
        applySettingsToUI();
      }
    });

    // PWA Install Prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      el.installAppBtn.classList.remove('hidden');
    });

    el.installAppBtn.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      el.installAppBtn.classList.add('hidden');
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  // Initialize
  applySettingsToUI();
  renderActiveScript();
  bindEvents();
  registerServiceWorker();
  initCamera();
})();
