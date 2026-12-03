(() => {
  const pagePath = window.location.pathname === '/mirror' || window.location.pathname === '/mirror/' ? '/mirror' : '/';
  if (pagePath !== '/' && pagePath !== '/mirror') return;
  const ADMIN_TOKEN_KEY = 'arabesqueTop2027AdminToken';
  let adminIsLoggedIn = false;
  try { adminIsLoggedIn = Boolean(sessionStorage.getItem(ADMIN_TOKEN_KEY)); } catch (_error) { }
  if (adminIsLoggedIn) {
    window.arabesqueVisitId = '';
    window.arabesqueTrackRefreshVisitId = () => '';
    window.arabesqueTrackFormStep = () => {};
    window.arabesqueTrackCompleted = () => {};
    return;
  }
  const API = 'https://fluentlevelup.com/api/arabesque/top-2027/track';
  const ID_KEY = 'arabesqueTop2027VisitId:' + pagePath;
  const ACTIVITY_KEY = 'arabesqueTop2027LastActivity:' + pagePath;
  const HOUR = 60 * 60 * 1000;
  let visitId = sessionStorage.getItem(ID_KEY) || '';
  let activeSeconds = 0;
  let maxFormStep = 0;
  let formStarted = false;
  let formCompleted = false;
  let lastInputAt = Number(sessionStorage.getItem(ACTIVITY_KEY) || 0);
  let lastCountedSecond = 0;
  let dirty = false;
  let needsCreate = true;

  if (!visitId || (lastInputAt && Date.now() - lastInputAt >= HOUR)) startVisit();
  function startVisit() {
    visitId = crypto.randomUUID();
    sessionStorage.setItem(ID_KEY, visitId);
    lastInputAt = 0;
    lastCountedSecond = 0;
    sessionStorage.removeItem(ACTIVITY_KEY);
    window.arabesqueVisitId = visitId;
    activeSeconds = 0;
    maxFormStep = 0;
    formStarted = false;
    formCompleted = false;
    needsCreate = true;
  }
  function noteActivity() {
    const now = Date.now();
    if (lastInputAt && now - lastInputAt >= HOUR) startVisit();
    lastInputAt = now;
    dirty = true;
  }
  ['pointerdown','keydown','scroll','touchstart','mousemove'].forEach(type =>
    document.addEventListener(type, noteActivity, { passive: true })
  );
  document.addEventListener('click', event => {
    if (event.target.closest('[data-start]')) {
      formStarted = true;
      maxFormStep = Math.max(maxFormStep, 1);
      dirty = true;
    }
  }, true);

  window.arabesqueTrackFormStep = step => {
    const value = Math.max(0, Math.min(8, Number(step) || 0));
    maxFormStep = Math.max(maxFormStep, value);
    formStarted = formStarted || value > 0;
    dirty = true;
  };
  window.arabesqueTrackCompleted = () => {
    formStarted = true;
    formCompleted = true;
    maxFormStep = 8;
    dirty = true;
    flush(false);
  };
  window.arabesqueVisitId = visitId;
  window.arabesqueTrackRefreshVisitId = () => visitId;

  setInterval(() => {
    const now = Date.now();
    if (lastInputAt && now - lastInputAt <= 60 * 1000 && now - lastCountedSecond >= 950) {
      activeSeconds += Math.max(1, Math.floor((now - Math.max(lastCountedSecond, now - 1000)) / 1000));
      lastCountedSecond = now;
      dirty = true;
    } else if (lastInputAt && now - lastInputAt > 60 * 1000) {
      lastCountedSecond = 0;
    }
  }, 1000);

  async function flush(keepalive) {
    if (!dirty && !needsCreate) return;
    if (lastInputAt) sessionStorage.setItem(ACTIVITY_KEY, String(lastInputAt));
    const body = JSON.stringify({
      visitId, pagePath, activeSeconds, formStep: maxFormStep, formStarted, formCompleted
    });
    dirty = false;
    needsCreate = false;
    try {
      await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body,
        keepalive: Boolean(keepalive)
      });
    } catch (_error) {
      dirty = true;
    }
  }
  setInterval(() => flush(false), 30000);
  window.addEventListener('pagehide', () => {
    if (lastInputAt) sessionStorage.setItem(ACTIVITY_KEY, String(lastInputAt));
    const body = JSON.stringify({ visitId, pagePath, activeSeconds, formStep: maxFormStep, formStarted, formCompleted });
    navigator.sendBeacon(API, new Blob([body], { type: 'text/plain;charset=UTF-8' }));
  });
})();
