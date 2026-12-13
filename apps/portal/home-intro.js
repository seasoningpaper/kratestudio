(() => {
  const intro = document.querySelector('[data-home-intro]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const extraFonts = typeof FontFace === 'function' ? [
    ['Dela Gothic One','DelaGothicOne-Regular.ttf'],
    ['LXGW Marker Gothic','LXGWMarkerGothic-Regular.woff2'],
    ['WorksHandwritten','works-handwritten-068r5.ttf'],
    ['ComicHandwritten','works-handwritten-068r5.ttf'],
    ['TanukiMagic','tanuki-magic-068r7.ttf'],
  ].map(([family,file]) => new FontFace(family, 'url(/fonts/' + file + ')').load().then(face => document.fonts.add(face)).catch(() => undefined)) : [];
  if (!intro || document.hidden) return;

  // Only an entry from outside the site may play the intro in this tab.
  if (document.referrer && new URL(document.referrer).origin === location.origin) return;
  try {
    const seenKey = 'krate-home-intro-seen';
    if (sessionStorage.getItem(seenKey)) return;
    sessionStorage.setItem(seenKey, '1');
  } catch {
    // The referrer still prevents replay on ordinary internal navigation.
  }
  if (motion.matches) return;

  const root = document.documentElement;
  root.setAttribute('data-home-intro-active', '');
  document.body.append(intro);
  const blocked = [...document.body.children].filter(element =>
    element !== intro && !element.hasAttribute('inert') && !element.matches('script, style')
  );
  for (const element of blocked) element.setAttribute('inert', '');
  const spinDuration = 300;
  const spinCycle = spinDuration + 500;

  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let fontsReady = !document.fonts?.load;
  let openingShown = false;
  const opening = setTimeout(() => {
    openingShown = true;
    if (fontsReady) complete();
  }, 1600);
  const fontDeadline = setTimeout(complete, 15000);
  let spinStartedAt, hold, exitDeadline;

  function complete() {
    if (listeners.signal.aborted || intro.dataset.phase !== 'loading') return;
    clearTimeout(fontDeadline);
    intro.dataset.phase = 'complete';
    const minimumHold = 600;
    // Start the exit during the upright pause, past the spin boundary.
    const position = (performance.now() - spinStartedAt + minimumHold) % spinCycle;
    const waitForUpright = Math.max(0, spinDuration + 24 - position);
    hold = setTimeout(() => {
      intro.dataset.phase = 'leaving';
      exitDeadline = setTimeout(dismiss, 1800);
    }, minimumHold + waitForUpright);
  }

  function onFontsReady() {
    fontsReady = true;
    if (openingShown) complete();
  }

  function resumeHome() {
    document.dispatchEvent(new Event('krate-home-intro-done'));
  }

  function dismiss(event) {
    clearTimeout(opening);
    clearTimeout(fontDeadline);
    clearTimeout(hold);
    clearTimeout(exitDeadline);
    listeners.abort();
    intro.remove();
    root.removeAttribute('data-home-intro-active');
    for (const element of blocked) element.removeAttribute('inert');
    if (event?.type === 'pagehide') window.addEventListener('pageshow', resumeHome, {once: true});
    else resumeHome();
  }

  window.addEventListener('pagehide', dismiss, options);
  motion.addEventListener('change', () => { if (motion.matches) dismiss(); }, options);
  intro.addEventListener('animationend', event => {
    if (event.target === intro && event.animationName === 'home-intro-exit') dismiss();
  }, options);

  intro.hidden = false;
  // Establish the empty bar before starting its first transition.
  intro.querySelector('.home-intro-fill').getBoundingClientRect();
  spinStartedAt = performance.now();
  intro.dataset.phase = 'loading';

  // The start screen waits for the two local typefaces, independently of media.
  if (!fontsReady) {
    Promise.allSettled([
      document.fonts.load('400 16px Montserrat', 'Krate Studio 0123456789'),
      document.fonts.load('400 16px DotGothic16', '正在載入順手用一下即時新聞最新消息'),
      document.fonts.load('700 16px Montserrat', 'Krate Studio 0123456789'),
      document.fonts.load('400 16px DotGothic16', 'LOADING CONFIG PLAY NEWS 0123456789'),
      ...extraFonts,
    ]).then(onFontsReady);
  }
})();
