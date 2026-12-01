(function () {
  const C = window.WEDDING_CONFIG, $ = s => document.querySelector(s), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const get = (o, p) => p.split('.').reduce((a, k) => a && a[k], o);
  document.querySelectorAll('[data-cfg]').forEach(el => { const v = get(C, el.dataset.cfg); if (v) el.textContent = v; });

  // --- music (optional) ---
  const mb = $('#music'); let audio, fade;
  function ramp(to, done) { clearInterval(fade); const step = C.music.volume / (C.music.fadeMs / 50); fade = setInterval(() => { const v = audio.volume + (to > audio.volume ? step : -step); audio.volume = Math.min(1, Math.max(0, v)); if (Math.abs(audio.volume - to) < step) { audio.volume = to; clearInterval(fade); done && done(); } }, 50); }
  function play() { audio.volume = 0; audio.play().then(() => { mb.classList.add('on'); mb.setAttribute('aria-pressed', 'true'); ramp(C.music.volume); }).catch(() => { }); }
  function pause() { mb.classList.remove('on'); mb.setAttribute('aria-pressed', 'false'); ramp(0, () => audio.pause()); }
  try { audio = new Audio(); audio.loop = true; audio.preload = 'metadata'; audio.addEventListener('loadedmetadata', () => { mb.hidden = false; }); audio.addEventListener('error', () => { mb.hidden = true; audio = null; }); audio.src = C.music.src; } catch (e) { }
  mb.addEventListener('click', () => { if (!audio) return; audio.paused ? (mb.dataset.user = 1, play()) : pause(); });
  document.addEventListener('visibilitychange', () => { if (audio && document.hidden && !audio.paused) audio.pause(); else if (audio && mb.classList.contains('on')) audio.play().catch(() => { }); });

  // --- loader, floaters, heart ---
  const fl = PetalEngine.Floaters($('#floaters'), C.petals.floating), hero = $('#hero');
  const heart = PetalEngine.HeartEngine($('#heart'), C.petals, {
    onTouch() {
      hero.classList.add('touched');
      if (audio && !mb.dataset.user && !mb.classList.contains('on') && !audio.error) { mb.dataset.user = 1; play(); }
    },
    onReveal() { hero.classList.add('done'); fl.setCount(C.petals.floatingAfterReveal); }
  });
  $('#skip').addEventListener('click', () => heart.reveal());
  if (reduce) heart.reveal();
  const imgs = [...document.querySelectorAll('#loader img')].map(i => new Promise(r => { i.complete ? r() : (i.onload = i.onerror = r); }));
  const fonts = Promise.race([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 2000))]);
  Promise.all([...imgs, fonts]).then(() => setTimeout(() => { $('#loader').classList.add('out'); setTimeout(() => $('#loader').remove(), 1100); }, reduce ? 100 : 1800));
})();
