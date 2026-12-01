(function () {
  const C = window.WEDDING_CONFIG, $ = s => document.querySelector(s), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const get = (o, p) => p.split('.').reduce((a, k) => a && a[k], o);
  document.querySelectorAll('[data-cfg]').forEach(el => { const v = get(C, el.dataset.cfg); if (v) el.textContent = v; });

  // --- automatic background music with robust NotAllowedError gesture fallback ---
  const audio = $('#bgm'), mb = $('#music');
  const TARGET_VOL = (C.music && typeof C.music.volume === 'number') ? C.music.volume : 0.7;
  const FADE_MS = (C.music && C.music.fadeMs) ? C.music.fadeMs : 900;
  const FALLBACK_EVENTS = ['click', 'touchstart', 'touchend', 'pointerdown', 'mousedown', 'keydown'];

  let fadeTimer = null;
  let playbackConfirmed = false;
  let userPaused = false;
  let pausedByVisibility = false;
  let fallbackArmed = false;

  function syncMusicButton() {
    if (!mb || !audio) return;
    const playing = !userPaused && !audio.paused && !audio.ended;
    mb.classList.toggle('on', playing);
    mb.setAttribute('aria-pressed', playing ? 'true' : 'false');
    mb.setAttribute('aria-label', playing ? 'Pause background music' : 'Play background music');
  }

  function rampVolume(to, done, ms = FADE_MS) {
    if (!audio) return;
    clearInterval(fadeTimer);
    const steps = Math.max(1, Math.round(ms / 50));
    const step = (to - audio.volume) / steps;
    let count = 0;
    fadeTimer = setInterval(() => {
      count++;
      if (count >= steps) {
        audio.volume = Math.min(1, Math.max(0, to));
        clearInterval(fadeTimer);
        done && done();
        return;
      }
      audio.volume = Math.min(1, Math.max(0, audio.volume + step));
    }, 50);
  }

  function disarmFallback() {
    if (!fallbackArmed) return;
    fallbackArmed = false;
    FALLBACK_EVENTS.forEach(ev => document.removeEventListener(ev, onFirstGesture, true));
  }

  function onPlaybackSuccess(fadeIn) {
    playbackConfirmed = true;
    disarmFallback();
    if (fadeIn && audio.volume < TARGET_VOL) {
      rampVolume(TARGET_VOL);
    } else {
      audio.volume = TARGET_VOL;
    }
    syncMusicButton();
  }

  function handlePlayPromise(promise, fadeIn) {
    if (promise && typeof promise.then === 'function') {
      promise.then(() => {
        onPlaybackSuccess(fadeIn);
      }).catch(err => {
        // NotAllowedError (autoplay blocked) or interrupted: keep fallback armed without looping retries
        playbackConfirmed = false;
        syncMusicButton();
        if (!userPaused && (!err || err.name !== 'AbortError')) armFallback();
      });
    } else if (audio && !audio.paused) {
      onPlaybackSuccess(fadeIn);
    }
  }

  function attemptPlay(fromGesture) {
    if (!audio || userPaused) return;
    if (playbackConfirmed && !audio.paused) return;
    clearInterval(fadeTimer);
    audio.muted = false;
    audio.volume = fromGesture ? Math.min(0.25, TARGET_VOL) : TARGET_VOL;
    try {
      const p = audio.play();
      handlePlayPromise(p, fromGesture);
    } catch (_) {
      playbackConfirmed = false;
      syncMusicButton();
      armFallback();
    }
  }

  function onFirstGesture(e) {
    if (!audio || userPaused) return;
    if (e && e.target && e.target.closest && e.target.closest('#music')) return;
    if (playbackConfirmed && !audio.paused) { disarmFallback(); return; }
    // Call audio.play() directly inside the user interaction handler so the browser trusts the gesture
    attemptPlay(true);
  }

  function armFallback() {
    if (fallbackArmed || userPaused || (playbackConfirmed && !audio.paused)) return;
    fallbackArmed = true;
    FALLBACK_EVENTS.forEach(ev => document.addEventListener(ev, onFirstGesture, { passive: true, capture: true }));
  }

  if (audio) {
    audio.muted = false;
    audio.loop = true;
    audio.preload = 'auto';
    if (!audio.getAttribute('src') && C.music && C.music.src) audio.src = C.music.src;
    audio.volume = TARGET_VOL;

    ['play', 'playing', 'pause', 'ended'].forEach(ev => audio.addEventListener(ev, syncMusicButton));
    audio.addEventListener('error', () => {
      disarmFallback();
      if (mb) mb.hidden = true;
    });

    // Attach to the early inline autoplay attempt (before loader) or start immediately
    armFallback();
    if (window.__bgmBoot) {
      handlePlayPromise(window.__bgmBoot, false);
      window.__bgmBoot = null;
    } else {
      attemptPlay(false);
    }

    if (mb) {
      mb.addEventListener('click', () => {
        if (!audio) return;
        clearInterval(fadeTimer);
        if (audio.paused || audio.ended || userPaused) {
          userPaused = false;
          pausedByVisibility = false;
          audio.muted = false;
          audio.volume = Math.min(0.3, TARGET_VOL);
          try {
            handlePlayPromise(audio.play(), true);
          } catch (_) {
            syncMusicButton();
          }
        } else {
          userPaused = true;
          pausedByVisibility = false;
          disarmFallback();
          syncMusicButton();
          rampVolume(0, () => {
            if (!userPaused) return;
            audio.pause();
            audio.volume = TARGET_VOL;
            syncMusicButton();
          }, 220);
        }
      });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (!audio.paused) {
          pausedByVisibility = true;
          audio.pause();
        }
      } else if (pausedByVisibility && !userPaused) {
        pausedByVisibility = false;
        attemptPlay(false);
      }
    });

    syncMusicButton();
  }

  // --- loader (waits for audio buffer before arriving, holds ~3.6s, fades 1s), floaters, heart ---
  const fl = PetalEngine.Floaters($('#floaters'), C.petals.floating), hero = $('#hero'), loader = $('#loader');
  const heart = PetalEngine.HeartEngine($('#heart'), C.petals, {
    onTouch() {
      hero.classList.add('touched');
      // Start music directly inside the petal interaction handler if autoplay was blocked
      if (audio && !userPaused && (audio.paused || !playbackConfirmed)) {
        attemptPlay(true);
      }
    },
    onReveal() { hero.classList.add('done'); fl.setCount(C.petals.floatingAfterReveal); }
  });
  $('#skip').addEventListener('click', () => heart.reveal());
  if (reduce) heart.reveal();

  const audioReady = !audio || audio.readyState >= 3
    ? Promise.resolve()
    : Promise.race([
        new Promise(r => { audio.addEventListener('canplay', r, { once: true }); audio.addEventListener('error', r, { once: true }); }),
        new Promise(r => setTimeout(r, 800))
      ]);
  const imgs = [...document.querySelectorAll('#loader img')].map(i => new Promise(r => { i.complete ? r() : (i.onload = i.onerror = r); }));
  const fonts = Promise.race([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 2000))]);

  let loaderDone = false, loaderTimer = null;
  function dismissLoader() {
    if (loaderDone || !loader) return;
    loaderDone = true;
    clearTimeout(loaderTimer);
    loader.classList.add('out');
    setTimeout(() => loader.remove(), 1000);
  }
  if (loader) {
    loader.addEventListener('click', () => {
      if (audio && !userPaused && (audio.paused || !playbackConfirmed)) attemptPlay(true);
      setTimeout(dismissLoader, 350);
    });
  }

  Promise.all([audioReady, ...imgs]).then(() => {
    loader.classList.add('ready');
    loaderTimer = setTimeout(dismissLoader, reduce ? 100 : 3600);
  });
})();
