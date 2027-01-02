(() => {
  'use strict';

  const QURAN_API = 'https://api.alquran.cloud/v1/';
  const ALADHAN_API = 'https://api.aladhan.com/v1/';
  const MP3QURAN_API = 'https://www.mp3quran.net/api/v3/reciters?language=ar';
  const COUNTER_BASE = 'https://abacus.jasoncameron.dev';
  const COUNTER_NS = 'rafiq-aldhaker-app';
  const ADHAN_CHANNEL_ID = 'adhan_channel_v2';
  const ADHAN_SOUND_FILE = 'adhan.mp3';

  const main = document.getElementById('appMain');
  const bottomNavInner = document.getElementById('bottomNavInner');
  const player = document.getElementById('player');
  const audioDock = document.getElementById('audioDock');
  const nowLabel = document.getElementById('now');
  const offlineBadge = document.getElementById('offlineBadge');
  const toastEl = document.getElementById('toast');

  const Cap = window.Capacitor || null;
  const isNative = !!(Cap && typeof Cap.isNativePlatform === 'function' && Cap.isNativePlatform());
  const Plugins = (Cap && Cap.Plugins) || {};
  const GeolocationPlugin = Plugins.Geolocation || null;
  const LocalNotificationsPlugin = Plugins.LocalNotifications || null;
  const HapticsPlugin = Plugins.Haptics || null;
  const StatusBarPlugin = Plugins.StatusBar || null;

  // --- Safe Helpers & Security Utilities ---
  const ALLOWED_AUDIO_HOSTS = ['mp3quran.net'];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function safeInt(val, fallback = 0, min = 0, max = 1000000000) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.floor(n)));
  }

  function sanitizeText(str, maxLen = 120) {
    return String(str !== undefined && str !== null ? str : '')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
  }

  function isSafeHttpsUrl(rawUrl, allowedHostSuffixes) {
    try {
      const u = new URL(rawUrl);
      if (u.protocol !== 'https:') return false;
      const host = u.hostname.toLowerCase();
      return allowedHostSuffixes.some(s => host === s || host.endsWith('.' + s));
    } catch (_e) {
      return false;
    }
  }

  function el(tag, text, cls, parent = main) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null && text !== '') node.textContent = String(text);
    if (cls) node.className = cls;
    if (parent) parent.append(node);
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  const ICONS = {
    home: [
      ['path', { d: 'M3 10.5L12 3l9 7.5' }],
      ['path', { d: 'M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5' }],
      ['path', { d: 'M9 21v-6h6v6' }]
    ],
    book: [
      ['path', { d: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22z' }],
      ['path', { d: 'M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2z' }]
    ],
    sun: [
      ['circle', { cx: '12', cy: '12', r: '4' }],
      ['path', { d: 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41' }]
    ],
    moon: [
      ['path', { d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z' }]
    ],
    beads: [
      ['circle', { cx: '12', cy: '5', r: '1.8' }],
      ['circle', { cx: '17', cy: '7.5', r: '1.8' }],
      ['circle', { cx: '19', cy: '12.5', r: '1.8' }],
      ['circle', { cx: '16.5', cy: '17.5', r: '1.8' }],
      ['circle', { cx: '12', cy: '19.5', r: '1.8' }],
      ['circle', { cx: '7.5', cy: '17.5', r: '1.8' }],
      ['circle', { cx: '5', cy: '12.5', r: '1.8' }],
      ['circle', { cx: '7', cy: '7.5', r: '1.8' }],
      ['path', { d: 'M12 21.3V23' }]
    ],
    clock: [
      ['circle', { cx: '12', cy: '12', r: '9' }],
      ['path', { d: 'M12 7v5l3.5 2' }]
    ],
    compass: [
      ['circle', { cx: '12', cy: '12', r: '9' }],
      ['polygon', { points: '16 8 13.5 13.5 8 16 10.5 10.5 16 8' }]
    ],
    mosque: [
      ['path', { d: 'M12 3c2 2 4 3.5 4 6H8c0-2.5 2-4 4-6z' }],
      ['path', { d: 'M6 9h12v11H6z' }],
      ['path', { d: 'M10 20v-4a2 2 0 0 1 4 0v4' }],
      ['path', { d: 'M3 20h18M4 11v9M20 11v9' }]
    ],
    bed: [
      ['path', { d: 'M3 18v-9' }],
      ['path', { d: 'M21 18v-5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v5' }],
      ['path', { d: 'M3 15h18' }],
      ['circle', { cx: '8.5', cy: '8.5', r: '1.5' }]
    ],
    shield: [
      ['path', { d: 'M12 2l7 3.5v6c0 4.5-3 8.5-7 10.5-4-2-7-6-7-10.5v-6L12 2z' }],
      ['path', { d: 'M9 12l2 2 4-4' }]
    ],
    heart: [
      ['path', { d: 'M12 20s-7-4.5-7-9.5A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7 3.5C19 15.5 12 20 12 20z' }]
    ],
    sparkles: [
      ['path', { d: 'M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z' }],
      ['path', { d: 'M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z' }]
    ],
    chart: [
      ['path', { d: 'M4 20h16' }],
      ['rect', { x: '6', y: '11', width: '3', height: '7', rx: '1' }],
      ['rect', { x: '11', y: '7', width: '3', height: '11', rx: '1' }],
      ['rect', { x: '16', y: '4', width: '3', height: '14', rx: '1' }]
    ],
    users: [
      ['path', { d: 'M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' }],
      ['circle', { cx: '9', cy: '7', r: '3.5' }],
      ['path', { d: 'M22 20v-2a3.5 3.5 0 0 0-2.5-3.3' }],
      ['path', { d: 'M16.5 3.7a3.5 3.5 0 0 1 0 6.6' }]
    ],
    play: [
      ['polygon', { points: '6 4 20 12 6 20 6 4' }]
    ],
    copy: [
      ['rect', { x: '9', y: '9', width: '11', height: '11', rx: '2' }],
      ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }]
    ],
    reset: [
      ['path', { d: 'M3 12a9 9 0 1 0 3-6.7L3 8' }],
      ['path', { d: 'M3 3v5h5' }]
    ],
    check: [
      ['path', { d: 'M5 12.5l4.2 4.2L19 7' }]
    ],
    plus: [
      ['path', { d: 'M12 5v14M5 12h14' }]
    ],
    flame: [
      ['path', { d: 'M12 22c4 0 7-3 7-7 0-4-3-6.5-4.5-9.5-.5 2-2 3.2-2.5 3.2C12 6 10.5 3.5 9.5 2 6.5 5 5 8.5 5 13c0 5 3 9 7 9z' }]
    ],
    download: [
      ['path', { d: 'M12 3v12m0 0l-4-4m4 4l4-4' }],
      ['path', { d: 'M4 19h16' }]
    ],
    trash: [
      ['path', { d: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13' }]
    ],
    refresh: [
      ['path', { d: 'M21 12a9 9 0 1 1-2.6-6.4L21 8' }],
      ['path', { d: 'M21 3v5h-5' }]
    ],
    back: [
      ['path', { d: 'M9 18l6-6-6-6' }]
    ],
    bell: [
      ['path', { d: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9' }],
      ['path', { d: 'M13.7 21a2 2 0 0 1-3.4 0' }]
    ],
    mapPin: [
      ['path', { d: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0z' }],
      ['circle', { cx: '12', cy: '10', r: '2.8' }]
    ]
  };

  function svgIcon(name, cls = 'icon-svg') {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.9');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add(...cls.split(' ').filter(Boolean));
    const shapes = ICONS[name] || ICONS.sparkles;
    for (const [tag, attrs] of shapes) {
      const node = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      svg.append(node);
    }
    return svg;
  }

  function createProgressRing(size, strokeWidth, pct, fgClass = 'sebha-ring-fg') {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.classList.add('sebha-ring-svg');
    const r = (size - strokeWidth) / 2;
    const c = 2 * Math.PI * r;

    const bg = document.createElementNS(SVG_NS, 'circle');
    bg.setAttribute('cx', String(size / 2));
    bg.setAttribute('cy', String(size / 2));
    bg.setAttribute('r', String(r));
    bg.setAttribute('class', 'sebha-ring-bg');
    bg.setAttribute('stroke-width', String(strokeWidth));

    const fg = document.createElementNS(SVG_NS, 'circle');
    fg.setAttribute('cx', String(size / 2));
    fg.setAttribute('cy', String(size / 2));
    fg.setAttribute('r', String(r));
    fg.setAttribute('class', fgClass);
    fg.setAttribute('stroke-width', String(strokeWidth));
    fg.setAttribute('stroke-dasharray', String(c));
    fg.setAttribute('stroke-dashoffset', String(c * (1 - Math.max(0, Math.min(1, pct)))));

    svg.append(bg, fg);
    return { svg, fg, circumference: c };
  }

  function createIslamicStarPattern() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 120 120');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.5');
    svg.classList.add('hero-pattern');
    svg.setAttribute('aria-hidden', 'true');
    const r1 = document.createElementNS(SVG_NS, 'rect');
    r1.setAttribute('x', '22'); r1.setAttribute('y', '22');
    r1.setAttribute('width', '76'); r1.setAttribute('height', '76');
    const r2 = document.createElementNS(SVG_NS, 'rect');
    r2.setAttribute('x', '22'); r2.setAttribute('y', '22');
    r2.setAttribute('width', '76'); r2.setAttribute('height', '76');
    r2.setAttribute('transform', 'rotate(45 60 60)');
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('cx', '60'); c.setAttribute('cy', '60'); c.setAttribute('r', '28');
    svg.append(r1, r2, c);
    return svg;
  }

  const STORAGE = {
    get(key, fallback = null) {
      try {
        const raw = localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (_e) {
        return fallback;
      }
    },
    set(key, val) {
      try {
        localStorage.setItem(key, JSON.stringify(val));
      } catch (_e) {}
    },
    remove(key) {
      try {
        localStorage.removeItem(key);
      } catch (_e) {}
    }
  };

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  function haptic(pattern = 'LIGHT') {
    if (isNative && HapticsPlugin) {
      HapticsPlugin.impact({ style: pattern === 'MEDIUM' ? 'MEDIUM' : 'LIGHT' }).catch(() => {});
    } else if (navigator.vibrate) {
      navigator.vibrate(pattern === 'MEDIUM' ? [25, 40, 35] : 20);
    }
  }

  // --- Theme Management ---
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    STORAGE.set('app_theme', t);
    clearNode(themeToggleBtn);
    themeToggleBtn.append(svgIcon(t === 'dark' ? 'sun' : 'moon', 'icon-svg sm'));
    if (isNative && StatusBarPlugin) {
      StatusBarPlugin.setBackgroundColor({ color: t === 'dark' ? '#0b312a' : '#0b312a' }).catch(() => {});
      StatusBarPlugin.setStyle({ style: 'DARK' }).catch(() => {});
    }
  }
  applyTheme(STORAGE.get('app_theme', 'light'));
  document.documentElement.setAttribute('data-senior', STORAGE.get('senior_mode', false) ? 'true' : 'false');
  const fmt12 = t => (window.RafiqFeatures ? window.RafiqFeatures.formatTime12(t) : String(t || ''));
  themeToggleBtn.onclick = () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    showToast(next === 'dark' ? 'تم تفعيل الوضع الليلي' : 'تم تفعيل الوضع النهاري');
  };

  // --- Audio Dock Control ---
  let playlistState = { reciterName: 'محمد صديق المنشاوي', moshaf: null, surahs: [], index: -1 };
  let autoPlayEnabled = STORAGE.get('audio_autoplay_next', true);
  let sleepTimerHandle = null;
  let sleepAtSurahEnd = false;

  const audioPrevBtn = document.getElementById('audioPrevBtn');
  const audioNextBtn = document.getElementById('audioNextBtn');
  const audioAutoBtn = document.getElementById('audioAutoBtn');
  const sleepTimerSel = document.getElementById('sleepTimerSel');

  function syncAutoBtn() {
    if (!audioAutoBtn) return;
    audioAutoBtn.classList.toggle('active', !!autoPlayEnabled);
    audioAutoBtn.textContent = autoPlayEnabled ? 'تشغيل تلقائي ✓' : 'تشغيل تلقائي: لا';
  }
  syncAutoBtn();

  if (audioAutoBtn) {
    audioAutoBtn.onclick = () => {
      autoPlayEnabled = !autoPlayEnabled;
      STORAGE.set('audio_autoplay_next', autoPlayEnabled);
      syncAutoBtn();
      showToast(autoPlayEnabled ? 'سيتم تشغيل السورة التالية تلقائياً' : 'تم إيقاف التشغيل التلقائي');
    };
  }

  if (sleepTimerSel) {
    sleepTimerSel.onchange = () => {
      clearTimeout(sleepTimerHandle);
      sleepTimerHandle = null;
      sleepAtSurahEnd = false;
      const val = sleepTimerSel.value;
      if (val === 'end') {
        sleepAtSurahEnd = true;
        showToast('وضع النوم: ستتوقف التلاوة بنهاية السورة');
      } else if (Number(val) > 0) {
        const mins = Number(val);
        sleepTimerHandle = setTimeout(() => {
          player.pause();
          sleepTimerSel.value = '0';
          showToast('انتهى مؤقت النوم — تم إيقاف التلاوة');
        }, mins * 60 * 1000);
        showToast(`مؤقت النوم: إيقاف بعد ${mins} دقيقة`);
      }
    };
  }

  function playSurahAtIndex(idx) {
    const { moshaf, surahs, reciterName } = playlistState;
    if (!moshaf || !Array.isArray(surahs) || !surahs.length) return false;
    const allowed = String(moshaf.surah_list || '').split(',').map(x => Number(x.trim()));
    const wrapped = (idx + surahs.length) % surahs.length;
    const target = surahs[wrapped];
    if (!target || !allowed.includes(target.number)) return false;
    playlistState.index = wrapped;
    const url = moshaf.server + String(target.number).padStart(3, '0') + '.mp3';
    showAudioDock(`${target.name} — ${reciterName} (${moshaf.name})`, url);
    return true;
  }

  function stepSurah(delta) {
    const { surahs, index } = playlistState;
    if (!surahs.length || index < 0) return;
    for (let step = 1; step <= surahs.length; step++) {
      if (playSurahAtIndex(index + delta * step)) return;
    }
  }

  if (audioPrevBtn) audioPrevBtn.onclick = () => stepSurah(-1);
  if (audioNextBtn) audioNextBtn.onclick = () => stepSurah(1);

  player.addEventListener('ended', () => {
    if (sleepAtSurahEnd) {
      sleepAtSurahEnd = false;
      if (sleepTimerSel) sleepTimerSel.value = '0';
      showToast('توقفت التلاوة بنهاية السورة');
      return;
    }
    if (autoPlayEnabled && playlistState.surahs.length && playlistState.index >= 0) {
      stepSurah(1);
    }
  });

  function showAudioDock(label, src) {
    if (!isSafeHttpsUrl(src, ALLOWED_AUDIO_HOSTS)) {
      showToast('رابط الصوت غير آمن أو غير مدعوم.');
      return;
    }
    player.src = src;
    nowLabel.textContent = label;
    audioDock.classList.remove('hidden');
    document.body.classList.add('has-audio');
    player.play().catch(() => {});
  }

  document.getElementById('audioCloseBtn').onclick = () => {
    player.pause();
    clearTimeout(sleepTimerHandle);
    audioDock.classList.add('hidden');
    document.body.classList.remove('has-audio');
  };

  // --- Date & Time Helpers ---
  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const yesterdayKey = () => {
    const d = new Date(Date.now() - 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  function formatNumber(n) {
    if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
    return new Intl.NumberFormat('en-US').format(Math.floor(Number(n)));
  }

  function getFormattedDates() {
    const now = new Date();
    let hijri = '';
    let gregorian = '';
    try {
      hijri = new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      }).format(now);
    } catch (_e) {
      try {
        hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
          day: 'numeric', month: 'long', year: 'numeric'
        }).format(now);
      } catch (_e) {
        hijri = '';
      }
    }
    try {
      gregorian = new Intl.DateTimeFormat('ar-EG', {
        day: 'numeric', month: 'long', year: 'numeric'
      }).format(now);
    } catch (_e) {
      gregorian = todayKey();
    }
    return { hijri, gregorian };
  }

  function getGreeting() {
    const h = new Date().getHours();
    if (h >= 4 && h < 12) return 'صباح الخير والبركة';
    if (h >= 12 && h < 17) return 'طاب يومك بذكر الله';
    return 'مساء الطمأنينة والذكر';
  }

  // --- Network Helpers ---
  async function getJson(url, timeoutMs = 10000) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(url, { signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally {
      clearTimeout(t);
    }
  }

  // --- Personal Stats & Daily Streak ---
  function recordDailySession() {
    const opens = safeInt(STORAGE.get('stats_app_opens', 0)) + 1;
    STORAGE.set('stats_app_opens', opens);

    const today = todayKey();
    const lastDay = STORAGE.get('stats_last_active_day', '');
    let streak = safeInt(STORAGE.get('stats_streak_days', 0));
    if (lastDay !== today) {
      if (lastDay === yesterdayKey()) streak += 1;
      else streak = 1;
      STORAGE.set('stats_streak_days', streak);
      STORAGE.set('stats_last_active_day', today);
    }
  }

  function logDailyActivity(delta = 1) {
    const hist = STORAGE.get('daily_activity_log', {});
    const k = todayKey();
    hist[k] = safeInt(hist[k], 0) + safeInt(delta, 0, 0, 1000);
    STORAGE.set('daily_activity_log', hist);
  }

  function incrementPersonalAdhkar(delta = 1) {
    const total = safeInt(STORAGE.get('stats_lifetime_adhkar', 0)) + delta;
    STORAGE.set('stats_lifetime_adhkar', total);
    logDailyActivity(delta);
    queueCommunityDhikr(delta);
  }

  function incrementPersonalTasbih(delta = 1) {
    const total = safeInt(STORAGE.get('stats_lifetime_tasbih', 0)) + delta;
    STORAGE.set('stats_lifetime_tasbih', total);
    logDailyActivity(delta);
    queueCommunityDhikr(delta);
  }

  // --- Anonymous Global User Count Statistics (Privacy-first, opt-out supported) ---
  function isPrivacyMode() {
    return !!STORAGE.get('privacy_strict_mode', false);
  }

  let globalStatsCache = STORAGE.get('cached_global_stats', {
    users: null,
    visits: null,
    dhikr: null,
    updatedAt: null
  });

  let pendingCommunityDhikr = safeInt(STORAGE.get('pending_community_dhikr', 0));
  let globalStatsPromise = null;
  const globalStatsListeners = new Set();

  function notifyGlobalStatsListeners() {
    globalStatsListeners.forEach(fn => {
      try { fn(globalStatsCache); } catch (_e) {}
    });
  }

  async function counterRequest(op, key) {
    if (isPrivacyMode()) return null;
    const safeOp = op === 'hit' ? 'hit' : 'get';
    const url = `${COUNTER_BASE}/${safeOp}/${COUNTER_NS}/${key}`;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 7000);
    try {
      const r = await fetch(url, { signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error' });
      if (r.status === 404) return 0;
      if (!r.ok) return null;
      const data = await r.json();
      return data && typeof data.value === 'number' && Number.isFinite(data.value) ? Math.floor(data.value) : null;
    } catch (_e) {
      return null;
    } finally {
      clearTimeout(t);
    }
  }

  async function syncGlobalStats({ countVisit = false } = {}) {
    if (isPrivacyMode()) return globalStatsCache;
    if (globalStatsPromise) return globalStatsPromise;

    globalStatsPromise = (async () => {
      try {
        const isRegistered = !!STORAGE.get('rafiq_user_registered_v1', false);
        let sessionCounted = false;
        try { sessionCounted = sessionStorage.getItem('rafiq_session_counted_v1') === '1'; } catch (_e) {}

        const usersOp = isRegistered ? 'get' : 'hit';
        const visitsOp = (countVisit && !sessionCounted) ? 'hit' : 'get';
        const dhikrOp = pendingCommunityDhikr >= 10 ? 'hit' : 'get';

        const [usersVal, visitsVal, dhikrVal] = await Promise.allSettled([
          counterRequest(usersOp, 'unique-users'),
          counterRequest(visitsOp, 'total-visits'),
          counterRequest(dhikrOp, 'dhikr-milestones')
        ]);

        const next = Object.assign({}, globalStatsCache);
        let anyOk = false;

        if (usersVal.status === 'fulfilled' && usersVal.value !== null) {
          next.users = usersVal.value;
          anyOk = true;
          if (!isRegistered) STORAGE.set('rafiq_user_registered_v1', true);
        }
        if (visitsVal.status === 'fulfilled' && visitsVal.value !== null) {
          next.visits = visitsVal.value;
          anyOk = true;
          if (countVisit && !sessionCounted) {
            try { sessionStorage.setItem('rafiq_session_counted_v1', '1'); } catch (_e) {}
          }
        }
        if (dhikrVal.status === 'fulfilled' && dhikrVal.value !== null) {
          next.dhikr = dhikrVal.value;
          anyOk = true;
          if (dhikrOp === 'hit') {
            pendingCommunityDhikr = Math.max(0, pendingCommunityDhikr - 10);
            STORAGE.set('pending_community_dhikr', pendingCommunityDhikr);
          }
        }

        if (anyOk) {
          next.updatedAt = new Date().toISOString();
          globalStatsCache = next;
          STORAGE.set('cached_global_stats', next);
          notifyGlobalStatsListeners();
        }
      } catch (_e) {
        // Offline or unreachable — keep cached numbers silently
      } finally {
        globalStatsPromise = null;
      }
      return globalStatsCache;
    })();

    return globalStatsPromise;
  }

  let flushTimer = null;
  function queueCommunityDhikr(delta) {
    if (isPrivacyMode()) return;
    pendingCommunityDhikr += safeInt(delta, 0, 0, 200);
    STORAGE.set('pending_community_dhikr', pendingCommunityDhikr);
    if (pendingCommunityDhikr >= 10 && !flushTimer) {
      flushTimer = setTimeout(() => {
        flushTimer = null;
        if (pendingCommunityDhikr >= 10 && navigator.onLine !== false) {
          counterRequest('hit', 'dhikr-milestones')
            .then(val => {
              if (val !== null) {
                pendingCommunityDhikr = Math.max(0, pendingCommunityDhikr - 10);
                STORAGE.set('pending_community_dhikr', pendingCommunityDhikr);
                globalStatsCache = Object.assign({}, globalStatsCache, { dhikr: val, updatedAt: new Date().toISOString() });
                STORAGE.set('cached_global_stats', globalStatsCache);
                notifyGlobalStatsListeners();
              }
            })
            .catch(() => {});
        }
      }, 3000);
    }
  }

  // --- Data & Constants ---
  const ADHKAR_KEYS = Object.keys(DATA);
  const ADHKAR_META = {
    'أذكار الصباح': { icon: 'sun', tone: 'tone-sun', short: 'الصباح' },
    'أذكار المساء': { icon: 'moon', tone: 'tone-moon', short: 'المساء' },
    'بعد الصلاة': { icon: 'mosque', tone: 'tone-green', short: 'بعد الصلاة' },
    'النوم والاستيقاظ': { icon: 'bed', tone: 'tone-slate', short: 'النوم' },
    'الرقية الشرعية': { icon: 'shield', tone: 'tone-teal', short: 'الرقية' },
    'الورد القرآني': { icon: 'book', tone: 'tone-gold', short: 'الورد' }
  };

  const MINSHAWI_FALLBACK = [
    { name: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/', surah_list: Array.from({ length: 114 }, (_, i) => i + 1).join(',') },
    { name: 'حفص عن عاصم - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r2/', surah_list: Array.from({ length: 114 }, (_, i) => i + 1).join(',') },
    { name: 'حفص عن عاصم - المصحف المعلم', server: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r3/', surah_list: Array.from({ length: 114 }, (_, i) => i + 1).join(',') },
    { name: 'حفص عن عاصم - تسجيل عام 1387 هـ - 1967م', server: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r4/', surah_list: Array.from({ length: 114 }, (_, i) => i + 1).join(',') }
  ];

  const CITIES = [
    { label: 'القاهرة', lat: 30.0444, lon: 31.2357 },
    { label: 'الإسكندرية', lat: 31.2001, lon: 29.9187 },
    { label: 'الجيزة', lat: 30.0131, lon: 31.2089 },
    { label: 'المنصورة', lat: 31.0409, lon: 31.3785 },
    { label: 'طنطا', lat: 30.7865, lon: 31.0004 },
    { label: 'أسيوط', lat: 27.1809, lon: 31.1837 },
    { label: 'أسوان', lat: 24.0889, lon: 32.8998 },
    { label: 'مكة المكرمة', lat: 21.3891, lon: 39.8579 },
    { label: 'المدينة المنورة', lat: 24.5247, lon: 39.5692 }
  ];

  const PRAYER_NAMES = {
    Fajr: 'الفجر',
    Dhuhr: 'الظهر',
    Asr: 'العصر',
    Maghrib: 'المغرب',
    Isha: 'العشاء'
  };
  const PRAYER_ICONS = {
    Fajr: 'moon',
    Dhuhr: 'sun',
    Asr: 'sun',
    Maghrib: 'sparkles',
    Isha: 'moon'
  };
  const PRAYER_KEYS = Object.keys(PRAYER_NAMES);

  let times = STORAGE.get('cached_prayers_today', null);
  let customAdhanAudio = null;
  let lastForegroundAdhan = '';
  let view = 0;
  let activeTab = 'الرئيسية';
  let cleanupFn = null;

  function getCategoryStats(name) {
    const items = DATA[name] || [];
    const progress = STORAGE.get(`adhkar_progress_${todayKey()}_${name}`, {});
    let totalItems = items.length;
    let doneItems = 0;
    let totalReps = 0;
    let doneReps = 0;

    items.forEach(([, target], idx) => {
      const t = safeInt(target, 1, 1, 10000);
      totalReps += t;
      const left = typeof progress[idx] === 'number' ? Math.max(0, Math.min(t, progress[idx])) : t;
      doneReps += (t - left);
      if (left <= 0) doneItems += 1;
    });

    return { totalItems, doneItems, remainingItems: totalItems - doneItems, totalReps, doneReps, remainingReps: totalReps - doneReps };
  }

  function getTodayAdhkarSummary() {
    let totalItems = 0;
    let doneItems = 0;
    let totalReps = 0;
    let doneReps = 0;
    for (const key of ADHKAR_KEYS) {
      const s = getCategoryStats(key);
      totalItems += s.totalItems;
      doneItems += s.doneItems;
      totalReps += s.totalReps;
      doneReps += s.doneReps;
    }
    return { totalItems, doneItems, totalReps, doneReps };
  }

  // --- Offline-First Quran Loader ---
  let quranPromise = null;
  function loadQuran() {
    if (!quranPromise) {
      quranPromise = fetch('quran-uthmani.json')
        .then(r => {
          if (!r.ok) throw new Error('missing local quran');
          return r.json();
        })
        .then(d => {
          if (offlineBadge) offlineBadge.textContent = 'أوفلاين جاهز';
          return d.surahs;
        })
        .catch(err => {
          quranPromise = null;
          throw err;
        });
    }
    return quranPromise;
  }

  function renderSurahElements(surah, container) {
    if (container && container.classList) container.classList.add('quran-parchment');
    el('div', surah.name, 'surah-title', container);
    el('div', surah.ayahs.map(a => `${a.t} ۝${a.n}`).join(' '), 'q', container);
  }

  async function verses(ref) {
    try {
      const surahs = await loadQuran();
      if (ref.startsWith('s')) {
        const s = surahs.find(x => x.number === Number(ref.slice(1)));
        if (s) return { isSurah: true, surah: s };
      } else if (ref.includes(':')) {
        const [sStr, aStr] = ref.split(':');
        const s = surahs.find(x => x.number === Number(sStr));
        const a = s && s.ayahs.find(x => x.n === Number(aStr));
        if (a) return { isSurah: false, text: a.t };
      }
    } catch (_e) {}
    if (ref.startsWith('s')) {
      const d = (await getJson(QURAN_API + 'surah/' + encodeURIComponent(ref.slice(1)) + '/quran-uthmani')).data;
      return {
        isSurah: true,
        surah: {
          number: d.number,
          name: d.name,
          ayahs: d.ayahs.map(a => ({ n: a.numberInSurah, t: a.text }))
        }
      };
    }
    const t = (await getJson(QURAN_API + 'ayah/' + encodeURIComponent(ref) + '/quran-uthmani')).data.text;
    return { isSurah: false, text: t };
  }

  function fail(msg = 'تعذر التحميل. تأكد من الاتصال بالإنترنت وحاول مجدداً.') {
    clearNode(main);
    const c = el('div', '', 'card compact text-center');
    el('div', msg, 'muted', c);
  }

  // --- Sebha (Tasbih) State Helpers ---
  function getCustomSebhaItems() {
    const raw = STORAGE.get('sebha_custom_items', []);
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(x => x && typeof x.id === 'string' && typeof x.name === 'string')
      .map(x => ({
        id: sanitizeText(x.id, 40),
        name: sanitizeText(x.name, 120),
        target: safeInt(x.target, 33, 0, 10000),
        custom: true
      }))
      .filter(x => x.id && x.name);
  }

  function getAllSebhaItems() {
    const defaults = (typeof SEBHA_PRESETS !== 'undefined' && Array.isArray(SEBHA_PRESETS))
      ? SEBHA_PRESETS.map(p => (Object.assign({}, p, { custom: false })))
      : [{ id: 'subhan', name: 'سُبْحَانَ اللَّهِ', target: 33, custom: false }];
    return [...defaults, ...getCustomSebhaItems()];
  }

  function getSebhaState() {
    const items = getAllSebhaItems();
    const state = STORAGE.get('sebha_state_v2', null) || {};
    const activeId = items.some(x => x.id === state.activeId) ? state.activeId : items[0].id;
    const perDhikr = (state.perDhikr && typeof state.perDhikr === 'object') ? state.perDhikr : {};
    const perDhikrCycles = (state.perDhikrCycles && typeof state.perDhikrCycles === 'object') ? state.perDhikrCycles : {};
    const legacyCount = safeInt(STORAGE.get('sebha_count', 0));
    const currentCount = safeInt(state.currentCount, 0);
    const totalCount = Math.max(legacyCount, safeInt(state.totalCount, 0));
    const customTarget = typeof state.targetOverride === 'number' ? safeInt(state.targetOverride, 33, 0, 10000) : null;
    const autoAdvance = !!state.autoAdvance;

    return {
      activeId,
      currentCount,
      totalCount,
      cycles: safeInt(perDhikrCycles[activeId], safeInt(state.cycles, 0)),
      perDhikr,
      perDhikrCycles,
      targetOverride: customTarget,
      autoAdvance
    };
  }

  function saveSebhaState(s) {
    STORAGE.set('sebha_state_v2', s);
    STORAGE.set('sebha_count', s.totalCount);
  }

  // --- Prayer Time Helpers ---
  const cleanTime = t => String(t || '').trim().split(' ')[0].slice(0, 5);

  function getNextPrayerKey(t) {
    if (!t) return null;
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    for (const k of PRAYER_KEYS) {
      const [h, m] = cleanTime(t[k]).split(':').map(Number);
      if (Number.isFinite(h) && Number.isFinite(m) && h * 60 + m > nowMin) {
        return { key: k, diff: h * 60 + m - nowMin };
      }
    }
    const [h, m] = cleanTime(t.Fajr).split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
    return { key: 'Fajr', diff: 24 * 60 - nowMin + h * 60 + m };
  }

  function formatDiff(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h && m) return `بعد ${h} ساعة و ${m} دقيقة`;
    if (h) return `بعد ${h} ساعة`;
    return `بعد ${m} دقيقة`;
  }

  // --- HOME VIEW (Hub + Icon Grid + User Count Stats) ---
  function renderHome() {
    const dates = getFormattedDates();
    const summary = getTodayAdhkarSummary();
    const pct = summary.totalItems ? summary.doneItems / summary.totalItems : 0;
    const nextP = times ? getNextPrayerKey(times) : null;

    // Hero Card with real photographic background
    const heroWp = window.RafiqFeatures ? window.RafiqFeatures.getSelectedWallpaper(nextP ? nextP.key : undefined) : null;
    const hero = el('section', '', 'hero-card');
    if (heroWp) hero.style.setProperty('--hero-photo', `url("${heroWp.image}")`);
    hero.append(createIslamicStarPattern());

    const heroTop = el('div', '', 'hero-top', hero);
    const greetingCol = el('div', '', '', heroTop);
    el('div', getGreeting(), 'hero-greeting', greetingCol);
    el('p', dates.hijri ? `${dates.hijri} • ${dates.gregorian}` : dates.gregorian, 'hero-date', greetingCol);

    const ringWrap = el('div', '', 'hero-ring-wrap', heroTop);
    const ring = createProgressRing(68, 6, pct, 'sebha-ring-fg');
    ringWrap.append(ring.svg);
    const ringLbl = el('div', '', 'hero-ring-label', ringWrap);
    el('span', `${summary.doneItems}/${summary.totalItems}`, '', ringLbl);
    el('small', 'الأذكار', '', ringLbl);

    const heroBottom = el('div', '', 'hero-bottom', hero);
    const pMeta = el('div', '', 'hero-prayer-meta', heroBottom);
    if (nextP) {
      el('span', `الصلاة القادمة • ${formatDiff(nextP.diff)}`, 'label', pMeta);
      el('span', PRAYER_NAMES[nextP.key], 'val', pMeta);
      el('span', fmt12(times[nextP.key]), 'hero-prayer-time', heroBottom);
    } else {
      el('span', 'مواقيت الصلاة والأذان', 'label', pMeta);
      el('span', 'حدد موقعك لعرض المواقيت', 'val', pMeta);
      const goP = el('button', 'عرض المواقيت', 'btn sm secondary', heroBottom);
      goP.onclick = () => openTab('الصلاة');
    }

    // Live Stats KPI Strip
    const kpiGrid = el('section', '', 'kpi-grid');
    const makeKpi = (iconName, iconCls, value, label, onClick) => {
      const card = el('div', '', 'kpi-card', kpiGrid);
      if (onClick) {
        card.style.cursor = 'pointer';
        card.onclick = onClick;
      }
      const ic = el('div', '', `kpi-icon ${iconCls}`, card);
      ic.append(svgIcon(iconName, 'icon-svg sm'));
      const valNode = el('div', value, 'kpi-val', card);
      el('div', label, 'kpi-lbl', card);
      return valNode;
    };

    const userCountNode = makeKpi(
      'users',
      'gold',
      isPrivacyMode() ? 'مخفي' : formatNumber(globalStatsCache.users),
      'عدد المستخدمين',
      () => openTab('الإحصائيات')
    );
    makeKpi(
      'beads',
      'green',
      formatNumber(getSebhaState().totalCount),
      'تسبيحاتك',
      () => openTab('السبحة')
    );
    makeKpi(
      'flame',
      '',
      `${safeInt(STORAGE.get('stats_streak_days', 1))} يوم`,
      'أيام الالتزام',
      () => openTab('الإحصائيات')
    );

    let statsTileSub = null;
    const onStatsUpdate = cache => {
      if (!isPrivacyMode()) {
        userCountNode.textContent = formatNumber(cache.users);
        if (statsTileSub) statsTileSub.textContent = `${formatNumber(cache.users)} مستخدم`;
      }
    };
    globalStatsListeners.add(onStatsUpdate);
    cleanupFn = () => globalStatsListeners.delete(onStatsUpdate);

    // Quick Navigation Icon Hub (3D tactile photographic icons)
    const head1 = el('div', '', 'section-heading');
    const h2a = el('h2', '', '', head1);
    h2a.append(svgIcon('sparkles', 'icon-svg sm'), document.createTextNode('أقسام التطبيق'));
    const allStatsBtn = el('button', 'الإحصائيات والحماية', 'muted-link', head1);
    allStatsBtn.type = 'button';
    allStatsBtn.onclick = () => openTab('الإحصائيات');

    const grid = el('section', '', 'hub-grid');
    const addTile = (title, sub, iconName, tone, targetTab, img3dSrc, customClick) => {
      const tile = el('button', '', 'hub-tile', grid);
      tile.type = 'button';
      const iw = el('div', '', `hub-icon-wrap ${tone}`, tile);
      if (img3dSrc) {
        const im = document.createElement('img');
        im.src = img3dSrc;
        im.alt = title;
        im.className = 'icon3d-img';
        iw.append(im);
      } else {
        iw.append(svgIcon(iconName, 'icon-svg lg'));
      }
      el('span', title, 'hub-title', tile);
      const subNode = el('span', sub, 'hub-sub', tile);
      tile.onclick = customClick || (() => openTab(targetTab));
      return subNode;
    };

    addTile('القرآن الكريم', '114 سورة أوفلاين', 'book', 'tone-gold', 'القرآن', 'assets/icon-quran.webp');
    addTile('السبحة الخرز 3D', `${formatNumber(getSebhaState().totalCount)} تسبيحة`, 'beads', 'tone-green', 'السبحة');
    addTile('مواقيت الصلاة', nextP ? `${PRAYER_NAMES[nextP.key]} ${fmt12(times[nextP.key])}` : 'حسب موقعك', 'clock', 'tone-teal', 'الصلاة');
    addTile('اتجاه القبلة', 'بوصلة ذكية', 'compass', 'tone-moon', 'القبلة');

    if (window.RafiqFeatures) {
      addTile('التقويم الهجري', 'هجري ومناسبات', 'clock', 'tone-sun', 'زاد', null, () => window.RafiqFeatures.renderCalendarView(main, window.RafiqAPI));
      addTile('أسماء الله الحسنى', 'لفظ الجلالة والـ 99', 'sparkles', 'tone-gold', 'زاد', null, () => window.RafiqFeatures.renderAsmaView(main, window.RafiqAPI));
      addTile('المتعقب اليومي', 'صلوات • أذكار', 'check', 'tone-green', 'زاد', null, () => window.RafiqFeatures.renderTrackerView(main, window.RafiqAPI));
      addTile('الأحاديث الموثقة', 'صحيحة بمصادرها', 'book', 'tone-teal', 'زاد', null, () => window.RafiqFeatures.renderHadithView(main, window.RafiqAPI));
      addTile('المساجد القريبة', 'بالقرب منك GPS', 'mosque', 'tone-moon', 'زاد', null, () => window.RafiqFeatures.renderMosquesView(main, window.RafiqAPI));
      addTile('تفسير الأحلام', 'رموز تراثية عامة', 'moon', 'tone-slate', 'زاد', null, () => window.RafiqFeatures.renderDreamsView(main, window.RafiqAPI));
    }

    for (const k of ADHKAR_KEYS) {
      const meta = ADHKAR_META[k] || { icon: 'sparkles', tone: 'tone-green' };
      const st = getCategoryStats(k);
      addTile(k, `${st.doneItems}/${st.totalItems} ذكر`, meta.icon, meta.tone, k);
    }

    addTile('زاد الذاكر', 'كل الأدوات الإضافية', 'sparkles', 'tone-gold', 'زاد');
    statsTileSub = addTile('الإحصائيات', isPrivacyMode() ? 'وضع الخصوصية' : `${formatNumber(globalStatsCache.users)} مستخدم`, 'chart', 'tone-sun', 'الإحصائيات');
    addTile('الحماية والأمان', 'بدون إعلانات', 'shield', 'tone-slate', 'الإحصائيات');
  }

  // --- ADHKAR VIEW (with full counts, progress bar, copy, reset) ---
  function renderAdhkarStrip(activeCategory) {
    const strip = el('div', '', 'chip-strip');
    for (const k of ADHKAR_KEYS) {
      const st = getCategoryStats(k);
      const chip = el('button', '', `chip${k === activeCategory ? ' active' : ''}`, strip);
      chip.type = 'button';
      chip.append(svgIcon(ADHKAR_META[k].icon, 'icon-svg sm'));
      el('span', ADHKAR_META[k].short, '', chip);
      el('span', `${st.doneItems}/${st.totalItems}`, 'chip-count', chip);
      chip.onclick = () => openTab(k);
    }
  }

  function renderAdhkar(name) {
    renderAdhkarStrip(name);
    const storeKey = `adhkar_progress_${todayKey()}_${name}`;
    const progress = STORAGE.get(storeKey, {});
    const items = DATA[name] || [];

    const summaryCard = el('div', '', 'card dhikr-summary');
    const topRow = el('div', '', 'row-between', summaryCard);
    const titleWrap = el('div', '', 'row', topRow);
    titleWrap.append(svgIcon(ADHKAR_META[name].icon, 'icon-svg lg'));
    el('h2', name, 'card-title mb-0', titleWrap);

    let confirmReset = false;
    const resetAllBtn = el('button', 'إعادة الكل', 'btn secondary sm', topRow);
    resetAllBtn.type = 'button';
    resetAllBtn.onclick = () => {
      if (!confirmReset) {
        confirmReset = true;
        resetAllBtn.textContent = 'تأكيد الإعادة؟';
        resetAllBtn.classList.remove('secondary');
        resetAllBtn.classList.add('danger');
        setTimeout(() => {
          confirmReset = false;
          resetAllBtn.textContent = 'إعادة الكل';
          resetAllBtn.classList.remove('danger');
          resetAllBtn.classList.add('secondary');
        }, 3000);
        return;
      }
      STORAGE.set(storeKey, {});
      openTab(name);
      showToast('تم إعادة ضبط أذكار القسم');
    };

    const metaPills = el('div', '', 'dhikr-meta-pills', summaryCard);
    const totalPill = el('span', '', 'badge gold', metaPills);
    const repsPill = el('span', '', 'badge', metaPills);
    const donePill = el('span', '', 'badge ok', metaPills);

    const progTrack = el('div', '', 'progress-track', summaryCard);
    const progFill = el('div', '', 'progress-fill', progTrack);

    const doneBanner = el('div', '', 'card compact text-center hidden');
    el('div', 'تقبّل الله طاعتك — أتممت أذكار هذا القسم اليوم ✓', 'fw-800', doneBanner);

    const refreshSummary = () => {
      const st = getCategoryStats(name);
      const pct = st.totalReps ? Math.round((st.doneReps / st.totalReps) * 100) : 0;
      totalPill.textContent = `عدد الأذكار: ${st.totalItems}`;
      repsPill.textContent = `إجمالي التكرار: ${st.totalReps}`;
      donePill.textContent = `تم: ${st.doneItems}/${st.totalItems} (${pct}%)`;
      progFill.style.width = `${pct}%`;
      doneBanner.classList.toggle('hidden', st.doneItems < st.totalItems || st.totalItems === 0);
    };
    refreshSummary();

    items.forEach(([rawText, count], idx) => {
      const target = safeInt(count, 1, 1, 10000);
      const isQ = /^(s?\d)/.test(rawText);
      const card = el('div', '', 'card');
      const head = el('div', '', 'dhikr-head', card);
      el('span', `ذكر ${idx + 1} من ${items.length}`, 'dhikr-num', head);

      const labelText = (typeof DHIKR_LABELS !== 'undefined' && DHIKR_LABELS[rawText]) ? DHIKR_LABELS[rawText] : null;
      if (labelText) el('span', labelText, 'badge gold', head);
      else el('span', `التكرار: ${target}`, 'badge', head);

      const body = el('div', '', isQ ? 'q' : 'dhikr-text', card);
      let loadedText = isQ ? '' : rawText;

      if (isQ) {
        body.textContent = 'جاري التحميل...';
        verses(rawText)
          .then(res => {
            clearNode(body);
            if (res.isSurah) {
              renderSurahElements(res.surah, body);
              loadedText = `${res.surah.name}\n${res.surah.ayahs.map(a => `${a.t} (${a.n})`).join(' ')}`;
            } else {
              body.textContent = res.text;
              loadedText = res.text;
            }
          })
          .catch(() => {
            body.textContent = 'تعذر تحميل الآيات، تأكد من الاتصال بالإنترنت.';
          });
      } else {
        body.textContent = rawText;
      }

      let left = typeof progress[idx] === 'number' ? Math.max(0, Math.min(target, progress[idx])) : target;
      if (left <= 0) card.classList.add('done');

      const actions = el('div', '', 'dhikr-actions', card);
      const countBtn = el('button', '', 'count-btn', actions);
      countBtn.type = 'button';
      const fill = el('span', '', 'count-fill', countBtn);
      const btnText = el('span', '', '', countBtn);

      const syncCardBtn = () => {
        const pct = ((target - left) / target) * 100;
        fill.style.width = `${pct}%`;
        btnText.textContent = left > 0 ? `اضغط للعد • المتبقي: ${left} من ${target}` : 'تم بحمد الله ✓';
        card.classList.toggle('done', left <= 0);
      };
      syncCardBtn();

      countBtn.onclick = () => {
        if (left > 0) {
          left--;
          progress[idx] = left;
          STORAGE.set(storeKey, progress);
          incrementPersonalAdhkar(1);
          haptic(left === 0 ? 'MEDIUM' : 'LIGHT');
          syncCardBtn();
          refreshSummary();
          if (left === 0) showToast(`تم إتمام الذكر رقم ${idx + 1}`);
        }
      };

      const copyBtn = el('button', '', 'btn secondary icon-only', actions);
      copyBtn.type = 'button';
      copyBtn.title = 'نسخ الذكر';
      copyBtn.setAttribute('aria-label', 'نسخ الذكر');
      copyBtn.append(svgIcon('copy', 'icon-svg sm'));
      copyBtn.onclick = () => {
        if (!loadedText) return;
        (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(loadedText) : Promise.reject())
          .then(() => showToast('تم نسخ النص'))
          .catch(() => showToast('تعذر النسخ'));
      };

      const resetBtn = el('button', '', 'btn secondary icon-only', actions);
      resetBtn.type = 'button';
      resetBtn.title = 'إعادة الذكر';
      resetBtn.setAttribute('aria-label', 'إعادة الذكر');
      resetBtn.append(svgIcon('reset', 'icon-svg sm'));
      resetBtn.onclick = () => {
        left = target;
        progress[idx] = left;
        STORAGE.set(storeKey, progress);
        syncCardBtn();
        refreshSummary();
      };
    });
  }

  // --- QURAN VIEW (Minshawi, Maher Al-Muaiqly, Yasser Al-Dosari + Auto-play) ---
  async function renderQuran(v) {
    el('div', 'جاري تحميل فهرس المصحف...', 'card compact text-center muted');
    let surahs = [];
    let reciters = (typeof HQ_RECITERS !== 'undefined' && HQ_RECITERS.length)
      ? HQ_RECITERS
      : [{ id: 'minshawi', name: 'محمد صديق المنشاوي', short: 'المنشاوي', moshaf: MINSHAWI_FALLBACK }];

    try {
      surahs = await loadQuran();
    } catch (_e) {
      const sRes = await getJson(QURAN_API + 'surah');
      surahs = sRes.data.map(s => ({ number: s.number, name: s.name, ayahs: null }));
    }

    if (v !== view) return;
    clearNode(main);

    const controlsCard = el('div', '', 'card compact');
    el('div', 'القرآن الكريم (أوفلاين) — تشغيل تلقائي سورة بعد سورة', 'fw-800', controlsCard);

    let activeReciterId = STORAGE.get('selected_reciter_id', 'minshawi');
    if (!reciters.some(r => r.id === activeReciterId)) activeReciterId = reciters[0].id;
    let currentReciter = reciters.find(r => r.id === activeReciterId) || reciters[0];
    let moshaf = currentReciter.moshaf;

    const reciterSel = el('select', '', 'w-full mt-8', controlsCard);
    reciters.forEach(r => reciterSel.add(new Option(`القارئ: الشيخ ${r.name}`, r.id)));
    reciterSel.value = activeReciterId;

    const sel = el('select', '', 'w-full mt-8', controlsCard);
    const fillSelect = list => {
      moshaf = list;
      const savedIdx = safeInt(STORAGE.get(`selected_moshaf_${currentReciter.id}`, 0));
      clearNode(sel);
      list.forEach((m, i) => sel.add(new Option(m.name, String(i))));
      sel.selectedIndex = Math.max(0, Math.min(savedIdx, list.length - 1));
    };
    fillSelect(moshaf);

    reciterSel.onchange = () => {
      activeReciterId = reciterSel.value;
      STORAGE.set('selected_reciter_id', activeReciterId);
      currentReciter = reciters.find(r => r.id === activeReciterId) || reciters[0];
      fillSelect(currentReciter.moshaf);
    };
    sel.onchange = () => STORAGE.set(`selected_moshaf_${currentReciter.id}`, sel.selectedIndex);

    const playHintRow = el('div', '', 'row-between mt-8', controlsCard);
    el('span', 'جودة صوت عالية من mp3quran.net', 'muted', playHintRow);
    const autoToggle = el('button', autoPlayEnabled ? 'التشغيل التلقائي: مفعّل ✓' : 'التشغيل التلقائي: متوقف', 'btn secondary sm', playHintRow);
    autoToggle.type = 'button';
    autoToggle.onclick = () => {
      autoPlayEnabled = !autoPlayEnabled;
      STORAGE.set('audio_autoplay_next', autoPlayEnabled);
      syncAutoBtn();
      autoToggle.textContent = autoPlayEnabled ? 'التشغيل التلقائي: مفعّل ✓' : 'التشغيل التلقائي: متوقف';
    };

    const search = el('input', '', 'search-input', controlsCard);
    search.type = 'search';
    search.placeholder = 'ابحث باسم السورة أو رقمها...';

    const listWrap = el('div', '', '');
    const norm = s => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه');

    const renderList = q => {
      clearNode(listWrap);
      const term = (q || '').trim();
      const nTerm = norm(term);
      let shown = 0;

      for (const sura of surahs) {
        if (term && !String(sura.number).includes(term) && !norm(sura.name).includes(nTerm)) continue;
        shown++;
        const b = el('button', '', 'surah-btn', listWrap);
        b.type = 'button';
        el('span', String(sura.number), 'surah-num-badge', b);
        const info = el('span', '', 'surah-btn-info', b);
        el('div', sura.name, 'surah-btn-name', info);
        if (sura.ayahs) el('div', `${sura.ayahs.length} آية`, 'surah-btn-meta', info);

        const playHint = el('span', '', 'badge', b);
        playHint.textContent = 'قراءة';

        b.onclick = async () => {
          const my = ++view;
          clearNode(main);
          scrollTo(0, 0);

          const topBar = el('div', '', 'row');
          topBar.style.marginBottom = '10px';
          const backBtn = el('button', '', 'btn secondary sm', topBar);
          backBtn.type = 'button';
          backBtn.append(svgIcon('back', 'icon-svg sm'), document.createTextNode('فهرس السور'));
          backBtn.onclick = () => openTab('القرآن');

          const playBtn = el('button', '', 'btn primary sm', topBar);
          playBtn.type = 'button';
          playBtn.append(svgIcon('play', 'icon-svg sm'), document.createTextNode(`استماع بصوت ${currentReciter.short || currentReciter.name}`));
          playBtn.onclick = () => {
            const m = moshaf[sel.selectedIndex] || moshaf[0];
            if (m && String(m.surah_list || '').split(',').includes(String(sura.number))) {
              playlistState = {
                reciterName: currentReciter.name,
                moshaf: m,
                surahs,
                index: surahs.findIndex(x => x.number === sura.number)
              };
              const audioUrl = m.server + String(sura.number).padStart(3, '0') + '.mp3';
              showAudioDock(`${sura.name} — ${currentReciter.name} (${m.name})`, audioUrl);
            } else {
              showToast('هذه السورة غير متاحة في هذه الرواية.');
            }
          };

          const c = el('div', '', 'card');
          if (sura.ayahs) {
            renderSurahElements(sura, c);
          } else {
            c.textContent = 'جاري التحميل...';
            try {
              const res = await verses('s' + sura.number);
              if (my !== view) return;
              clearNode(c);
              renderSurahElements(res.surah, c);
            } catch (_e) {
              if (my === view) c.textContent = 'تعذر تحميل السورة.';
            }
          }
        };
      }

      if (shown === 0) {
        el('div', 'لا توجد سورة مطابقة للبحث.', 'card compact text-center muted', listWrap);
      }
    };

    renderList('');
    search.oninput = () => renderList(search.value);
  }

  // --- PRAYER TIMES & NATIVE ADHAN NOTIFICATIONS ---
  async function getLocationCoords() {
    if (isNative && GeolocationPlugin) {
      try {
        const perm = await GeolocationPlugin.checkPermissions();
        if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
          await GeolocationPlugin.requestPermissions();
        }
        const pos = await GeolocationPlugin.getCurrentPosition({ enableHighAccuracy: true, timeout: 12000 });
        const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude, label: 'موقعك الحالي (GPS)' };
        STORAGE.set('last_coords', coords);
        return coords;
      } catch (e) {
        const cached = STORAGE.get('last_coords', null);
        if (cached) return cached;
        throw e;
      }
    }
    try {
      const pos = await new Promise((ok, no) =>
        navigator.geolocation.getCurrentPosition(ok, no, { enableHighAccuracy: true, timeout: 10000 })
      );
      const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude, label: 'موقعك الحالي (GPS)' };
      STORAGE.set('last_coords', coords);
      return coords;
    } catch (e) {
      const cached = STORAGE.get('last_coords', null);
      if (cached) return cached;
      throw e;
    }
  }

  async function ensureAdhanChannel() {
    if (!isNative || !LocalNotificationsPlugin) return false;
    let perm = await LocalNotificationsPlugin.checkPermissions();
    if (perm.display !== 'granted') perm = await LocalNotificationsPlugin.requestPermissions();
    if (perm.display !== 'granted') return false;
    try {
      await LocalNotificationsPlugin.createChannel({
        id: ADHAN_CHANNEL_ID,
        name: 'تنبيهات الأذان',
        description: 'تنبيهات مواقيت الصلاة بصوت الأذان',
        importance: 5,
        visibility: 1,
        sound: ADHAN_SOUND_FILE,
        vibration: true,
        lights: true,
        lightColor: '#0f3d34'
      });
    } catch (_e) {}
    return true;
  }

  async function cancelScheduledAdhans() {
    if (!isNative || !LocalNotificationsPlugin) return;
    try {
      const pending = await LocalNotificationsPlugin.getPending();
      if (pending && pending.notifications && pending.notifications.length) {
        await LocalNotificationsPlugin.cancel({
          notifications: pending.notifications.map(n => ({ id: n.id }))
        });
      }
    } catch (_e) {}
  }

  async function scheduleUpcomingAdhans(daysTimings) {
    if (!isNative || !LocalNotificationsPlugin) {
      return { ok: false, reason: 'الجدولة في الخلفية تعمل داخل تطبيق الأندرويد APK فقط.' };
    }
    const granted = await ensureAdhanChannel();
    if (!granted) return { ok: false, reason: 'يرجى السماح بصلاحية الإشعارات لتشغيل الأذان.' };
    await cancelScheduledAdhans();

    const now = Date.now();
    const notifications = [];
    let idCounter = 1001;

    for (const day of daysTimings) {
      const [dd, mm, yyyy] = day.date.split('-').map(Number);
      for (const key of PRAYER_KEYS) {
        const hhmm = cleanTime(day.timings[key]);
        if (!hhmm.includes(':')) continue;
        const [h, m] = hhmm.split(':').map(Number);
        const fireDate = new Date(yyyy, mm - 1, dd, h, m, 0, 0);
        if (fireDate.getTime() <= now + 5000) continue;
        notifications.push({
          id: idCounter++,
          title: `حان الآن موعد أذان ${PRAYER_NAMES[key]}`,
          body: `الساعة ${fmt12(hhmm)} - رفيق الذاكر`,
          channelId: ADHAN_CHANNEL_ID,
          sound: ADHAN_SOUND_FILE,
          smallIcon: 'ic_stat_icon',
          iconColor: '#0f3d34',
          schedule: { at: fireDate, allowWhileIdle: true }
        });
      }
    }

    if (notifications.length) await LocalNotificationsPlugin.schedule({ notifications });
    STORAGE.set('adhan_enabled', true);
    STORAGE.set('adhan_scheduled_count', notifications.length);
    return { ok: true, count: notifications.length };
  }

  async function fetchPrayerSchedule(coords) {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const lat = encodeURIComponent(String(coords.latitude));
    const lon = encodeURIComponent(String(coords.longitude));
    const days = [];

    try {
      const cal = await getJson(`${ALADHAN_API}calendar/${yyyy}/${now.getMonth() + 1}?latitude=${lat}&longitude=${lon}&method=5`);
      const todayIdx = now.getDate() - 1;
      for (let i = todayIdx; i < Math.min(cal.data.length, todayIdx + 7); i++) {
        days.push({ date: cal.data[i].date.gregorian.date, timings: cal.data[i].timings });
      }
      if (days.length < 7) {
        const next = new Date(yyyy, now.getMonth() + 1, 1);
        const cal2 = await getJson(`${ALADHAN_API}calendar/${next.getFullYear()}/${next.getMonth() + 1}?latitude=${lat}&longitude=${lon}&method=5`);
        const need = 7 - days.length;
        for (let i = 0; i < Math.min(cal2.data.length, need); i++) {
          days.push({ date: cal2.data[i].date.gregorian.date, timings: cal2.data[i].timings });
        }
      }
    } catch (_e) {
      const d = await getJson(`${ALADHAN_API}timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lon}&method=5`);
      days.push({ date: `${dd}-${mm}-${yyyy}`, timings: d.data.timings });
    }

    STORAGE.set('cached_prayer_days', days);
    STORAGE.set('cached_prayers_today', days[0].timings);
    times = days[0].timings;
    return days;
  }

  async function renderPrayers(v) {
    el('div', 'جاري تحديد الموقع وجلب مواقيت الصلاة...', 'card compact text-center muted');
    let coords = null;
    let days = null;
    let offlineNote = '';

    try {
      coords = await getLocationCoords();
    } catch (_e) {
      coords = STORAGE.get('last_coords', { latitude: 30.0444, longitude: 31.2357, label: 'القاهرة (افتراضي)' });
    }

    try {
      days = await fetchPrayerSchedule(coords);
    } catch (_e) {
      days = STORAGE.get('cached_prayer_days', null);
      if (days && days.length) {
        times = days[0].timings;
        offlineNote = 'يتم عرض آخر مواقيت محفوظة بدون إنترنت.';
      }
    }

    if (v !== view) return;
    clearNode(main);

    const locCard = el('div', '', 'card compact');
    const locTitle = el('div', '', 'row', locCard);
    locTitle.append(svgIcon('mapPin', 'icon-svg sm'));
    el('span', `الموقع: ${coords.label || 'موقع محدد'}`, 'fw-700', locTitle);
    if (offlineNote) el('div', offlineNote, 'muted mt-8', locCard);

    const locRow = el('div', '', 'row mt-8', locCard);
    const gpsBtn = el('button', 'تحديث بـ GPS', 'btn primary sm', locRow);
    gpsBtn.type = 'button';
    gpsBtn.onclick = () => {
      STORAGE.remove('last_coords');
      openTab('الصلاة');
    };
    const citySel = el('select', '', 'spacer', locRow);
    citySel.add(new Option('اختر مدينة يدوياً...', ''));
    CITIES.forEach((c, i) => citySel.add(new Option(c.label, String(i))));
    citySel.onchange = () => {
      if (citySel.value === '') return;
      const c = CITIES[Number(citySel.value)];
      if (!c) return;
      STORAGE.set('last_coords', { latitude: c.lat, longitude: c.lon, label: c.label });
      openTab('الصلاة');
    };

    if (!times) {
      el('div', 'تعذر تحميل مواقيت الصلاة. تأكد من الإنترنت وحاول مجدداً.', 'card compact text-center muted');
      return;
    }

    const next = getNextPrayerKey(times);
    if (next) {
      const nb = el('div', '', 'card prayer-next');
      const r = el('div', '', 'prayer-row', nb);
      el('span', `الصلاة القادمة: ${PRAYER_NAMES[next.key]}`, '', r);
      el('span', fmt12(times[next.key]), 'time', r);
      el('div', `${formatDiff(next.diff)} — الهيئة المصرية العامة للمساحة`, 'muted mt-8', nb);
    }

    for (const k of PRAYER_KEYS) {
      const card = el('div', '', 'card compact');
      const r = el('div', '', 'prayer-row', card);
      const nw = el('span', '', 'prayer-name-wrap', r);
      nw.append(svgIcon(PRAYER_ICONS[k], 'icon-svg sm'), document.createTextNode(PRAYER_NAMES[k]));
      el('span', fmt12(times[k]), 'time', r);
    }

    // Adhan notifications card
    const notifCard = el('div', '', 'card compact');
    const nHead = el('div', '', 'row', notifCard);
    nHead.append(svgIcon('bell', 'icon-svg sm'));
    el('span', 'تنبيهات الأذان (تعمل والتطبيق مغلق)', 'fw-700', nHead);
    const enabled = !!STORAGE.get('adhan_enabled', false);
    const count = safeInt(STORAGE.get('adhan_scheduled_count', 0));
    const statusWrap = el('div', '', 'mt-8', notifCard);
    const updateStatus = (ok, txt) => {
      clearNode(statusWrap);
      el('span', txt, `badge ${ok ? 'ok' : 'warn'}`, statusWrap);
    };
    updateStatus(isNative && enabled, isNative ? (enabled ? `مفعّلة (${count} أذان مجدول)` : 'غير مفعّلة بعد') : 'الجدولة في الخلفية تعمل داخل تطبيق الأندرويد APK');

    const btnRow = el('div', '', 'row mt-12', notifCard);
    const schedBtn = el('button', enabled ? 'تحديث جدول الأذان' : 'تفعيل الأذان التلقائي', 'btn primary sm', btnRow);
    schedBtn.type = 'button';
    schedBtn.onclick = async () => {
      if (!days || !days.length) {
        updateStatus(false, 'لا توجد مواقيت محملة حالياً');
        return;
      }
      const res = await scheduleUpcomingAdhans(days);
      updateStatus(res.ok, res.ok ? `تمت جدولة ${res.count} أذان بنجاح ✓` : res.reason);
    };

    if (isNative && enabled) {
      const offBtn = el('button', 'إيقاف', 'btn secondary sm', btnRow);
      offBtn.type = 'button';
      offBtn.onclick = async () => {
        await cancelScheduledAdhans();
        STORAGE.set('adhan_enabled', false);
        STORAGE.set('adhan_scheduled_count', 0);
        updateStatus(false, 'تم إيقاف تنبيهات الأذان');
      };
    }

    const testRow = el('div', '', 'row mt-8', notifCard);
    const previewBtn = el('button', 'تجربة صوت الأذان', 'btn secondary sm', testRow);
    previewBtn.type = 'button';
    previewBtn.onclick = () => {
      if (!customAdhanAudio) customAdhanAudio = new Audio('adhan.mp3');
      if (customAdhanAudio.paused) {
        player.pause();
        customAdhanAudio.currentTime = 0;
        customAdhanAudio.play().catch(() => {});
        previewBtn.textContent = 'إيقاف الأذان';
      } else {
        customAdhanAudio.pause();
        previewBtn.textContent = 'تجربة صوت الأذان';
      }
    };

    if (isNative) {
      const testNotifBtn = el('button', 'اختبار إشعار (5 ث)', 'btn secondary sm', testRow);
      testNotifBtn.type = 'button';
      testNotifBtn.onclick = async () => {
        const ok = await ensureAdhanChannel();
        if (!ok) {
          updateStatus(false, 'اسمح بصلاحية الإشعارات أولاً');
          return;
        }
        await LocalNotificationsPlugin.schedule({
          notifications: [{
            id: 9999,
            title: 'تجربة أذان رفيق الذاكر',
            body: 'إشعار الأذان يعمل بنجاح في الخلفية ✓',
            channelId: ADHAN_CHANNEL_ID,
            sound: ADHAN_SOUND_FILE,
            smallIcon: 'ic_stat_icon',
            iconColor: '#0f3d34',
            schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }
          }]
        });
        updateStatus(true, 'سيصلك إشعار تجريبي خلال 5 ثوانٍ...');
      };
    }

    // Prayer-linked Adhkar reminder note + Exact Alarm diagnostics
    const fixNote = el('div', '', 'meaning-box mt-8', notifCard);
    fixNote.textContent = 'ليه الأذان أحياناً مش بيشتغل في الخلفية؟ على أندرويد 12+ لازم تفتح إعدادات التطبيق ← المنبهات والتذكيرات (سماح) ← البطارية (غير مقيّد) ← الإشعارات (مفعّلة). تم تحديث قناة الصوت إلى v2 تلقائياً.';

    if (isNative && LocalNotificationsPlugin && typeof LocalNotificationsPlugin.changeExactNotificationSetting === 'function') {
      const exactBtn = el('button', 'فتح إذن المنبهات الدقيقة في أندرويد', 'btn secondary sm mt-8 w-full', notifCard);
      exactBtn.type = 'button';
      exactBtn.onclick = () => { try { const p = LocalNotificationsPlugin.changeExactNotificationSetting(); if (p && typeof p.catch === 'function') p.catch(() => {}); } catch (_e) {} };
    }

    // Real Photographic Wallpaper Selector for Adhan & App Background
    if (typeof PHOTO_WALLPAPERS !== 'undefined') {
      const wpCard = el('div', '', 'card compact');
      el('div', 'خلفيات فوتوغرافية حقيقية تشتغل مع الأذان', 'fw-800', wpCard);
      const wpGrid = el('div', '', 'wp-grid', wpCard);
      let activeWp = STORAGE.get('adhan_wallpaper', 'auto');
      const wpButtons = [];
      const autoBtn = el('button', 'تلقائي حسب الفرض (فجر • ظهر • مغرب • عشاء)', `btn sm w-full mt-8 ${activeWp === 'auto' ? 'primary' : 'secondary'}`, wpCard);
      autoBtn.type = 'button';
      autoBtn.onclick = () => {
        activeWp = 'auto';
        STORAGE.set('adhan_wallpaper', 'auto');
        wpButtons.forEach(({ btn }) => btn.classList.remove('active'));
        autoBtn.className = 'btn sm w-full mt-8 primary';
        if (window.RafiqFeatures && window.RafiqFeatures.applyAmbientBackground) window.RafiqFeatures.applyAmbientBackground();
        showToast('تم تفعيل تغيير الخلفية تلقائياً مع كل فرض');
      };
      for (const wp of PHOTO_WALLPAPERS) {
        const b = el('button', '', `wp-choice wp-${wp.id}${wp.id === activeWp ? ' active' : ''}`, wpGrid);
        b.type = 'button';
        b.style.backgroundImage = `url("${wp.image}")`;
        el('span', wp.name, '', b);
        b.onclick = () => {
          activeWp = wp.id;
          STORAGE.set('adhan_wallpaper', wp.id);
          autoBtn.className = 'btn sm w-full mt-8 secondary';
          wpButtons.forEach(({ id, btn }) => btn.classList.toggle('active', id === activeWp));
          if (window.RafiqFeatures && window.RafiqFeatures.applyAmbientBackground) window.RafiqFeatures.applyAmbientBackground();
          showToast(`تم اختيار خلفية: ${wp.name}`);
        };
        wpButtons.push({ id: wp.id, btn: b });
      }
      const previewWpBtn = el('button', 'معاينة الأذان بالخلفية الفوتوغرافية المتحركة', 'btn primary sm mt-12 w-full', wpCard);
      previewWpBtn.type = 'button';
      previewWpBtn.onclick = () => {
        if (!customAdhanAudio) customAdhanAudio = new Audio('adhan.mp3');
        player.pause();
        customAdhanAudio.currentTime = 0;
        customAdhanAudio.play().catch(() => {});
        const nextK = times ? (getNextPrayerKey(times)?.key || 'Fajr') : 'Fajr';
        if (window.RafiqFeatures) window.RafiqFeatures.showAdhanOverlay(`أذان ${PRAYER_NAMES[nextK] || 'الفجر'}`, times ? cleanTime(times[nextK]) : '05:12', customAdhanAudio, nextK);
      };
    }

    // Pre-prayer reminder selector (alert before Adhan)
    const preCard = el('div', '', 'card compact');
    el('div', 'تنبيه باقتراب موعد الصلاة', 'fw-800', preCard);
    const preSel = el('select', '', 'w-full mt-8', preCard);
    [
      [0, 'بدون تنبيه مسبق'],
      [10, 'تنبيه قبل الأذان بـ 10 دقائق'],
      [15, 'تنبيه قبل الأذان بـ 15 دقيقة'],
      [30, 'تنبيه قبل الأذان بـ 30 دقيقة']
    ].forEach(([val, label]) => preSel.add(new Option(label, String(val))));
    preSel.value = String(safeInt(STORAGE.get('pre_prayer_alert_min', 15)));
    preSel.onchange = () => {
      STORAGE.set('pre_prayer_alert_min', Number(preSel.value) || 0);
      showToast(Number(preSel.value) ? `تم ضبط تنبيه قبل الصلاة بـ ${preSel.value} دقيقة` : 'تم إيقاف التنبيه المسبق');
    };

    const qiblaBtn = el('button', '', 'btn secondary sm mt-8 w-full', notifCard);
    qiblaBtn.type = 'button';
    qiblaBtn.append(svgIcon('compass', 'icon-svg sm'), document.createTextNode('فتح بوصلة القبلة'));
    qiblaBtn.onclick = () => openTab('القبلة');

    el('div', 'أصوات المؤذن (اختر ملف أذان مخصص من جهازك للشيخ المفضل):', 'muted mt-12', notifCard);
    const f = el('input', '', 'file-input', notifCard);
    f.type = 'file';
    f.accept = 'audio/*';
    f.onchange = () => {
      const file = f.files && f.files[0];
      if (!file) return;
      customAdhanAudio = new Audio(URL.createObjectURL(file));
      customAdhanAudio.play().then(() => customAdhanAudio.pause()).catch(() => {});
      showToast('تم اختيار صوت المؤذن المخصص ✓');
    };

    if (isNative && enabled && days && days.length) {
      scheduleUpcomingAdhans(days)
        .then(res => { if (res.ok && v === view) updateStatus(true, `مفعّلة (${res.count} أذان مجدول)`); })
        .catch(() => {});
    }
  }

  // Foreground safeguard for Adhan + animated photographic wallpaper + pre-prayer alert
  let lastPreAlertKey = '';
  setInterval(() => {
    if (!times) return;
    const now = new Date();
    const nowStr = now.toTimeString().slice(0, 5);
    const preMin = safeInt(STORAGE.get('pre_prayer_alert_min', 15));
    if (preMin > 0) {
      const targetMs = now.getTime() + preMin * 60000;
      const tDate = new Date(targetMs);
      const tStr = tDate.toTimeString().slice(0, 5);
      const upcoming = PRAYER_KEYS.find(k => cleanTime(times[k]) === tStr);
      const alertKey = `${todayKey()}_${upcoming}_${tStr}`;
      if (upcoming && lastPreAlertKey !== alertKey) {
        lastPreAlertKey = alertKey;
        if (window.RafiqFeatures && window.RafiqFeatures.playPrePrayerChime) {
          window.RafiqFeatures.playPrePrayerChime();
        }
        showToast(`اقترب موعد صلاة ${PRAYER_NAMES[upcoming]} بعد ${preMin} دقيقة`);
      }
    }

    if (nowStr === lastForegroundAdhan) return;
    const hit = PRAYER_KEYS.find(k => cleanTime(times[k]) === nowStr);
    if (hit) {
      lastForegroundAdhan = nowStr;
      player.pause();
      if (!customAdhanAudio) customAdhanAudio = new Audio('adhan.mp3');
      customAdhanAudio.currentTime = 0;
      customAdhanAudio.play().catch(() => {});
      if (window.RafiqFeatures) {
        window.RafiqFeatures.showAdhanOverlay(`أذان ${PRAYER_NAMES[hit]}`, cleanTime(times[hit]), customAdhanAudio, hit);
      }
    }
  }, 10000);

  if (isNative && LocalNotificationsPlugin && typeof LocalNotificationsPlugin.addListener === 'function') {
    try {
      const listenerRet = LocalNotificationsPlugin.addListener('localNotificationReceived', n => {
        if (window.RafiqFeatures && n && n.title) {
          window.RafiqFeatures.showAdhanOverlay(n.title, new Date().toTimeString().slice(0, 5));
        }
      });
      if (listenerRet && typeof listenerRet.catch === 'function') {
        listenerRet.catch(() => {});
      }
    } catch (_e) {}
  }

  // --- QIBLA VIEW ---
  async function renderQibla(v) {
    el('div', 'جاري تحديد الموقع لحساب اتجاه القبلة...', 'card compact text-center muted');
    let coords;
    try {
      coords = await getLocationCoords();
    } catch (_e) {
      coords = STORAGE.get('last_coords', { latitude: 30.0444, longitude: 31.2357, label: 'القاهرة (افتراضي)' });
    }
    if (v !== view) return;

    const R = Math.PI / 180;
    const a = coords.latitude * R;
    const k = 21.4225 * R;
    const dl = (39.8262 - coords.longitude) * R;
    const dir = (Math.atan2(Math.sin(dl), Math.cos(a) * Math.tan(k) - Math.sin(a) * Math.cos(dl)) / R + 360) % 360;

    clearNode(main);
    const info = el('div', '', 'card compact');
    el('div', `اتجاه القبلة من ${coords.label || 'موقعك'}: ${dir.toFixed(0)}° من الشمال`, 'fw-800', info);
    el('div', 'ضع الهاتف أفقياً وبعيداً عن المعادن للحصول على أدق قراءة.', 'muted mt-8', info);

    const compass = el('div', '', 'compass');
    el('span', 'N', 'compass-label n', compass);
    el('span', 'S', 'compass-label s', compass);
    el('span', 'E', 'compass-label e', compass);
    el('span', 'W', 'compass-label w', compass);
    const needle = el('div', '🕋', '', compass);
    needle.id = 'needle';
    needle.style.transform = `rotate(${dir}deg)`;
    el('div', '', 'compass-center', compass);

    const readout = el('div', 'بانتظار قراءة حساس البوصلة...', 'card compact text-center fw-700');

    let currentAngle = dir;
    const onTurn = e => {
      const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.alpha != null ? (360 - e.alpha) % 360 : null);
      if (h == null) return;
      const target = ((dir - h) % 360 + 360) % 360;
      const delta = ((target - currentAngle + 540) % 360) - 180;
      currentAngle += delta;
      needle.style.transform = `rotate(${currentAngle}deg)`;
      const diff = Math.abs(((dir - h + 540) % 360) - 180);
      compass.classList.toggle('aligned', diff <= 7);
      readout.textContent = diff <= 7
        ? `أنت الآن متجه للقبلة ✓ (زاوية الهاتف: ${h.toFixed(0)}°)`
        : `لف الهاتف حتى تتجه الكعبة للأعلى (الفرق: ${diff.toFixed(0)}°)`;
    };

    const startCompass = () => {
      window.addEventListener('deviceorientationabsolute', onTurn);
      window.addEventListener('deviceorientation', onTurn);
    };

    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const permBtn = el('button', 'تفعيل بوصلة الجهاز', 'btn primary sm mt-8', info);
      permBtn.type = 'button';
      permBtn.onclick = async () => {
        try {
          const res = await DeviceOrientationEvent.requestPermission();
          if (res === 'granted') {
            permBtn.remove();
            startCompass();
          } else {
            readout.textContent = 'يرجى السماح بصلاحية البوصلة من الإعدادات.';
          }
        } catch (_e) {
          readout.textContent = 'تعذر تفعيل البوصلة.';
        }
      };
    } else {
      startCompass();
    }

    cleanupFn = () => {
      window.removeEventListener('deviceorientationabsolute', onTurn);
      window.removeEventListener('deviceorientation', onTurn);
    };
  }

  // --- ENHANCED SEBHA / TASBIH VIEW (dhikr name + presets + custom + progress ring) ---
  function renderSebha() {
    let items = getAllSebhaItems();
    const state = getSebhaState();
    let activeItem = items.find(x => x.id === state.activeId) || items[0];
    let currentTarget = state.targetOverride !== null ? state.targetOverride : activeItem.target;

    // Stage Card
    const stage = el('div', '', 'card sebha-stage');
    el('span', 'الذكر الحالي', 'badge gold', stage);
    const activeNameEl = el('div', activeItem.name, 'sebha-active-dhikr', stage);

    const beadStage = el('div', '', 'sebha-beads-stage', stage);
    el('div', '', 'sebha-thread-ring', beadStage);
    const beadRotor = el('div', '', 'sebha-beads-rotor', beadStage);
    const BEAD_TOTAL = 33;
    const BEAD_RADIUS = 117;
    const beadNodes = [];
    for (let i = 0; i < BEAD_TOTAL; i++) {
      const ang = (i / BEAD_TOTAL) * Math.PI * 2 - Math.PI / 2;
      const bx = 140 + Math.cos(ang) * BEAD_RADIUS;
      const by = 140 + Math.sin(ang) * BEAD_RADIUS;
      const b = document.createElement('span');
      b.className = 'sebha-bead' + (i % 11 === 0 ? ' marker' : '');
      b.style.left = `${bx}px`;
      b.style.top = `${by}px`;
      beadRotor.append(b);
      beadNodes.push(b);
    }
    el('div', '', 'sebha-tassel', beadStage);

    const ringPct = currentTarget > 0 ? Math.min(1, state.currentCount / currentTarget) : 0;
    const ring = createProgressRing(194, 6, ringPct, 'sebha-ring-fg');
    ring.svg.style.width = '194px';
    ring.svg.style.height = '194px';
    ring.svg.style.left = '43px';
    ring.svg.style.top = '43px';
    ring.svg.style.zIndex = '2';
    beadStage.append(ring.svg);

    const tapBtn = el('button', '', 'sebha-btn', beadStage);
    tapBtn.type = 'button';
    tapBtn.setAttribute('aria-label', 'عدّاد السبحة الخرز');
    const countNumEl = el('span', String(state.currentCount), 'sebha-count', tapBtn);
    const targetSubEl = el('span', '', 'sebha-target-sub', tapBtn);

    // Target selector pills
    const targetPills = el('div', '', 'target-pills', stage);
    const TARGET_OPTS = [
      { val: 33, label: '33' },
      { val: 99, label: '99' },
      { val: 100, label: '100' },
      { val: 0, label: 'مفتوح' }
    ];
    const targetBtns = [];

    // Live per-dhikr & total KPIs
    const kpis = el('div', '', 'kpi-grid mt-12', stage);
    const makeSmallStat = (val, lbl) => {
      const box = el('div', '', 'kpi-card', kpis);
      const vNode = el('div', val, 'kpi-val', box);
      el('div', lbl, 'kpi-lbl', box);
      return vNode;
    };
    const cyclesValEl = makeSmallStat(formatNumber(safeInt(state.perDhikrCycles[activeItem.id], 0)), 'الدورات المكتملة');
    const dhikrTotalValEl = makeSmallStat(formatNumber(safeInt(state.perDhikr[activeItem.id], 0)), 'إجمالي هذا الذكر');
    const grandTotalValEl = makeSmallStat(formatNumber(state.totalCount), 'إجمالي السبحة');

    const ctrlRow = el('div', '', 'row mt-12', stage);
    ctrlRow.style.justifyContent = 'center';
    const resetCurBtn = el('button', '', 'btn secondary sm', ctrlRow);
    resetCurBtn.type = 'button';
    resetCurBtn.append(svgIcon('reset', 'icon-svg sm'), document.createTextNode('تصفير الحالي'));

    const nextDhikrBtn = el('button', 'الذكر التالي', 'btn primary sm', ctrlRow);
    nextDhikrBtn.type = 'button';

    // Selectable Dhikr Names Card
    const listCard = el('div', '', 'card compact');
    const listHead = el('div', '', 'row-between', listCard);
    el('h2', 'اختر اسم الذكر', 'card-title mb-0', listHead);
    const toggleAddBtn = el('button', '', 'btn secondary sm', listHead);
    toggleAddBtn.type = 'button';
    toggleAddBtn.append(svgIcon('plus', 'icon-svg sm'), document.createTextNode('إضافة ذكر'));

    const presetGrid = el('div', '', 'preset-grid', listCard);

    // Custom dhikr form (collapsible)
    const addForm = el('form', '', 'custom-form hidden', listCard);
    const nameInput = el('input', '', 'w-full', addForm);
    nameInput.type = 'text';
    nameInput.maxLength = 120;
    nameInput.placeholder = 'اكتب اسم الذكر (مثال: يا حي يا قيوم برحمتك أستغيث)';
    const formRow = el('div', '', 'row', addForm);
    const targetInput = el('input', '', 'spacer', formRow);
    targetInput.type = 'number';
    targetInput.min = '0';
    targetInput.max = '10000';
    targetInput.value = '33';
    targetInput.placeholder = 'الهدف (0 = مفتوح)';
    const submitAdd = el('button', 'حفظ الذكر', 'btn primary sm', formRow);
    submitAdd.type = 'submit';

    toggleAddBtn.onclick = () => addForm.classList.toggle('hidden');

    // Auto-advance switch card
    const optCard = el('div', '', 'card compact');
    const swRow = el('label', '', 'toggle-row', optCard);
    el('span', 'انتقال تلقائي للذكر التالي عند إتمام الهدف', '', swRow);
    const swLabel = el('span', '', 'switch', swRow);
    const swInput = document.createElement('input');
    swInput.type = 'checkbox';
    swInput.checked = state.autoAdvance;
    swLabel.append(swInput);
    el('span', '', 'slider', swLabel);
    swInput.onchange = () => {
      state.autoAdvance = swInput.checked;
      saveSebhaState(state);
    };

    const syncUI = () => {
      activeNameEl.textContent = activeItem.name;
      countNumEl.textContent = String(state.currentCount);
      targetSubEl.textContent = currentTarget > 0 ? `من ${currentTarget}` : 'عدّ مفتوح';
      const pct = currentTarget > 0 ? Math.min(1, state.currentCount / currentTarget) : ((state.currentCount % 33) / 33);
      ring.fg.setAttribute('stroke-dashoffset', String(ring.circumference * (1 - pct)));
      ring.fg.classList.toggle('complete', currentTarget > 0 && state.currentCount >= currentTarget);
      if (beadRotor && beadNodes) {
        const deg = -state.currentCount * (360 / BEAD_TOTAL);
        beadRotor.style.transform = `rotate(${deg}deg)`;
        const litCount = state.currentCount % BEAD_TOTAL;
        beadNodes.forEach((bn, i) => bn.classList.toggle('lit', i === litCount && state.currentCount > 0));
      }

      cyclesValEl.textContent = formatNumber(safeInt(state.perDhikrCycles[activeItem.id], 0));
      dhikrTotalValEl.textContent = formatNumber(safeInt(state.perDhikr[activeItem.id], 0));
      grandTotalValEl.textContent = formatNumber(state.totalCount);

      targetBtns.forEach(({ val, btn }) => {
        btn.classList.toggle('active', currentTarget === val);
      });
    };

    const selectItem = item => {
      activeItem = item;
      state.activeId = item.id;
      state.currentCount = 0;
      state.targetOverride = null;
      currentTarget = item.target;
      saveSebhaState(state);
      renderPresets();
      syncUI();
    };

    const renderPresets = () => {
      clearNode(presetGrid);
      items = getAllSebhaItems();
      for (const item of items) {
        const pill = el('button', '', `preset-pill${item.id === activeItem.id ? ' active' : ''}`, presetGrid);
        pill.type = 'button';
        el('span', item.name, '', pill);
        el('small', item.target > 0 ? `(${item.target})` : '(مفتوح)', '', pill);
        pill.onclick = () => selectItem(item);

        if (item.custom) {
          const del = document.createElement('span');
          del.textContent = '×';
          del.className = 'preset-del';
          del.title = 'حذف الذكر المخصص';
          del.onclick = e => {
            e.stopPropagation();
            const remaining = getCustomSebhaItems().filter(x => x.id !== item.id);
            STORAGE.set('sebha_custom_items', remaining);
            items = getAllSebhaItems();
            if (activeItem.id === item.id) selectItem(items[0]);
            else renderPresets();
            showToast('تم حذف الذكر المخصص');
          };
          pill.append(del);
        }
      }
    };

    for (const opt of TARGET_OPTS) {
      const btn = el('button', opt.label, 'chip', targetPills);
      btn.type = 'button';
      btn.onclick = () => {
        currentTarget = opt.val;
        state.targetOverride = opt.val;
        saveSebhaState(state);
        syncUI();
      };
      targetBtns.push({ val: opt.val, btn });
    }

    tapBtn.onclick = () => {
      state.currentCount += 1;
      state.totalCount += 1;
      state.perDhikr[activeItem.id] = safeInt(state.perDhikr[activeItem.id], 0) + 1;
      incrementPersonalTasbih(1);
      if (STORAGE.get('sebha_sound', true) && window.RafiqFeatures && window.RafiqFeatures.playBeadClick) {
        window.RafiqFeatures.playBeadClick();
      }

      let completedRound = false;
      if (currentTarget > 0 && state.currentCount >= currentTarget) {
        completedRound = true;
        state.perDhikrCycles[activeItem.id] = safeInt(state.perDhikrCycles[activeItem.id], 0) + 1;
        state.currentCount = 0;
        haptic('MEDIUM');
        showToast(`أتممت ${currentTarget} من: ${activeItem.name}`);
        if (state.autoAdvance && items.length > 1) {
          const idx = items.findIndex(x => x.id === activeItem.id);
          activeItem = items[(idx + 1) % items.length];
          state.activeId = activeItem.id;
          state.targetOverride = null;
          currentTarget = activeItem.target;
          renderPresets();
        }
      } else {
        haptic('LIGHT');
      }

      saveSebhaState(state);
      syncUI();
      if (completedRound) {
        tapBtn.classList.add('pulse');
        setTimeout(() => tapBtn.classList.remove('pulse'), 180);
      }
    };

    resetCurBtn.onclick = () => {
      state.currentCount = 0;
      saveSebhaState(state);
      syncUI();
      showToast('تم تصفير العداد الحالي');
    };

    nextDhikrBtn.onclick = () => {
      if (items.length < 2) return;
      const idx = items.findIndex(x => x.id === activeItem.id);
      selectItem(items[(idx + 1) % items.length]);
    };

    addForm.onsubmit = e => {
      e.preventDefault();
      const name = sanitizeText(nameInput.value, 120);
      if (!name) {
        showToast('يرجى كتابة اسم الذكر أولاً');
        return;
      }
      const target = safeInt(targetInput.value, 33, 0, 10000);
      const customList = getCustomSebhaItems();
      const newItem = { id: 'c_' + Date.now().toString(36), name, target, custom: true };
      customList.push(newItem);
      STORAGE.set('sebha_custom_items', customList);
      nameInput.value = '';
      addForm.classList.add('hidden');
      selectItem(newItem);
      showToast('تمت إضافة الذكر إلى السبحة');
    };

    renderPresets();
    syncUI();
  }

  // --- STATISTICS, USER COUNTS & SECURITY VIEW ---
  function renderStats() {
    const summary = getTodayAdhkarSummary();

    // Global Users Card
    const globalCard = el('section', '', 'card');
    const gHead = el('div', '', 'row-between', globalCard);
    const gTitle = el('div', '', 'title-inline', gHead);
    gTitle.append(svgIcon('users', 'icon-svg lg'));
    el('h2', 'إحصائيات عدد المستخدمين', 'card-title mb-0', gTitle);
    const refreshBtn = el('button', '', 'btn secondary sm', gHead);
    refreshBtn.type = 'button';
    refreshBtn.append(svgIcon('refresh', 'icon-svg sm'), document.createTextNode('تحديث'));

    const gGrid = el('div', '', 'kpi-grid mt-12', globalCard);
    const makeStatBox = (val, lbl, parent) => {
      const box = el('div', '', 'kpi-card', parent);
      const vNode = el('div', val, 'kpi-val', box);
      el('div', lbl, 'kpi-lbl', box);
      return vNode;
    };

    const gUsersEl = makeStatBox('—', 'إجمالي المستخدمين', gGrid);
    const gVisitsEl = makeStatBox('—', 'إجمالي الزيارات', gGrid);
    const gDhikrEl = makeStatBox('—', 'جولات الذكر (×10)', gGrid);
    const gNote = el('div', '', 'muted mt-8', globalCard);

    const paintGlobal = cache => {
      if (isPrivacyMode()) {
        gUsersEl.textContent = 'مخفي';
        gVisitsEl.textContent = 'مخفي';
        gDhikrEl.textContent = 'مخفي';
        gNote.textContent = 'وضع الخصوصية الكاملة مفعّل: تم إيقاف الاتصال بالعداد الخارجي المجهول.';
        return;
      }
      gUsersEl.textContent = formatNumber(cache.users);
      gVisitsEl.textContent = formatNumber(cache.visits);
      gDhikrEl.textContent = formatNumber(cache.dhikr);
      if (cache.updatedAt) {
        const dt = new Date(cache.updatedAt);
        const timeStr = Number.isNaN(dt.getTime()) ? '' : dt.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
        gNote.textContent = `إحصائيات مجمّعة ومجهولة الهوية بدون بيانات شخصية أو تتبع. آخر تحديث: ${timeStr}`;
      } else {
        gNote.textContent = 'إحصائيات مجمّعة ومجهولة الهوية — تتحدث تلقائياً عند توفر الاتصال بالإنترنت.';
      }
    };

    paintGlobal(globalStatsCache);
    globalStatsListeners.add(paintGlobal);
    cleanupFn = () => globalStatsListeners.delete(paintGlobal);

    refreshBtn.onclick = async () => {
      if (isPrivacyMode()) {
        showToast('عطّل وضع الخصوصية الكاملة لتحديث العداد');
        return;
      }
      refreshBtn.disabled = true;
      await syncGlobalStats({ countVisit: false });
      refreshBtn.disabled = false;
      showToast('تم تحديث إحصائيات المستخدمين');
    };

    if (!isPrivacyMode()) syncGlobalStats({ countVisit: false });

    // Personal Stats Card
    const pCard = el('section', '', 'card');
    const pHead = el('div', '', 'title-inline', pCard);
    pHead.append(svgIcon('chart', 'icon-svg lg'));
    el('h2', 'إحصائياتك على هذا الجهاز', 'card-title mb-0', pHead);

    const pGrid = el('div', '', 'kpi-grid two mt-12', pCard);
    makeStatBox(`${summary.doneItems}/${summary.totalItems}`, 'أذكار مكتملة اليوم', pGrid);
    makeStatBox(formatNumber(getSebhaState().totalCount), 'إجمالي التسبيحات', pGrid);
    makeStatBox(formatNumber(safeInt(STORAGE.get('stats_lifetime_adhkar', 0))), 'إجمالي الأذكار الكلي', pGrid);
    makeStatBox(`${safeInt(STORAGE.get('stats_streak_days', 1))} يوم`, 'أيام الالتزام المتتالية', pGrid);

    // Today's Section Breakdown
    const bdCard = el('section', '', 'card');
    el('h2', 'تقدم أقسام الأذكار اليوم', 'card-title', bdCard);
    for (const k of ADHKAR_KEYS) {
      const st = getCategoryStats(k);
      const pct = st.totalReps ? Math.round((st.doneReps / st.totalReps) * 100) : 0;
      const row = el('div', '', 'bar-row', bdCard);
      const meta = el('div', '', 'bar-meta', row);
      el('span', `${k} (${st.doneItems}/${st.totalItems})`, '', meta);
      el('span', `${pct}%`, '', meta);
      const tr = el('div', '', 'progress-track', row);
      const fl = el('div', '', 'progress-fill', tr);
      fl.style.width = `${pct}%`;
    }

    // Security & Privacy Checklist Card
    const secCard = el('section', '', 'card');
    const sHead = el('div', '', 'title-inline', secCard);
    sHead.append(svgIcon('shield', 'icon-svg lg'));
    el('h2', 'الحماية والأمان والخصوصية', 'card-title mb-0', sHead);

    const checks = [
      ['سياسة أمان المحتوى (CSP) مفعّلة', 'حماية ضد حقن السكربتات الضارة (XSS) وتقييد المصادر المسموحة.'],
      ['اتصال مشفّر (HTTPS) فقط', 'التحقق من النطاق المسموح للقرآن ومواقيت الصلاة والتلاوات الصوتية.'],
      ['معالجة آمنة للنصوص (Zero innerHTML)', 'عرض كل المدخلات والأذكار المخصصة عبر DOM الآمن فقط.'],
      ['بدون إعلانات أو حسابات أو تتبع شخصي', 'لا نجمع موقعك أو هويتك على أي خادم خاص بنا.'],
      ['قرآن كريم وأذكار أوفلاين بالكامل', 'النصوص محفوظة محلياً داخل التطبيق للعمل بدون إنترنت.']
    ];
    for (const [title, desc] of checks) {
      const item = el('div', '', 'check-item', secCard);
      const dot = el('span', '', 'check-dot', item);
      dot.append(svgIcon('check', 'icon-svg sm'));
      const txt = el('div', '', '', item);
      el('div', title, 'check-title', txt);
      el('div', desc, 'check-desc', txt);
    }

    // Privacy Mode Toggle
    const privRow = el('label', '', 'toggle-row mt-8', secCard);
    el('span', 'وضع الخصوصية الكاملة (إيقاف العداد المجهول)', '', privRow);
    const swWrap = el('span', '', 'switch', privRow);
    const sw = document.createElement('input');
    sw.type = 'checkbox';
    sw.checked = isPrivacyMode();
    swWrap.append(sw);
    el('span', '', 'slider', swWrap);
    sw.onchange = () => {
      STORAGE.set('privacy_strict_mode', sw.checked);
      paintGlobal(globalStatsCache);
      showToast(sw.checked ? 'تم تفعيل وضع الخصوصية الكاملة' : 'تم إعادة تفعيل الإحصائيات المجهولة');
      if (!sw.checked) syncGlobalStats({ countVisit: false });
    };

    // Data Export & Clear
    const dataRow = el('div', '', 'row mt-12', secCard);
    const exportBtn = el('button', '', 'btn secondary sm', dataRow);
    exportBtn.type = 'button';
    exportBtn.append(svgIcon('download', 'icon-svg sm'), document.createTextNode('تصدير بياناتي (JSON)'));
    exportBtn.onclick = () => {
      const dump = {
        exportedAt: new Date().toISOString(),
        sebha: getSebhaState(),
        customSebha: getCustomSebhaItems(),
        lifetimeAdhkar: safeInt(STORAGE.get('stats_lifetime_adhkar', 0)),
        lifetimeTasbih: safeInt(STORAGE.get('stats_lifetime_tasbih', 0)),
        streakDays: safeInt(STORAGE.get('stats_streak_days', 1))
      };
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rafiq-aldhaker-backup-${todayKey()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('تم تحميل نسخة احتياطية من بياناتك');
    };

    let confirmClear = false;
    const clearBtn = el('button', '', 'btn danger sm', dataRow);
    clearBtn.type = 'button';
    clearBtn.append(svgIcon('trash', 'icon-svg sm'), document.createTextNode('مسح البيانات المحلية'));
    clearBtn.onclick = () => {
      if (!confirmClear) {
        confirmClear = true;
        clearBtn.textContent = 'تأكيد المسح النهائي؟';
        setTimeout(() => {
          confirmClear = false;
          clearNode(clearBtn);
          clearBtn.append(svgIcon('trash', 'icon-svg sm'), document.createTextNode('مسح البيانات المحلية'));
        }, 3200);
        return;
      }
      try { localStorage.clear(); } catch (_e) {}
      showToast('تم مسح البيانات المحلية');
      openTab('الرئيسية');
    };

    const policyLink = el('a', 'عرض سياسة الخصوصية والحماية الكاملة', 'btn ghost sm w-full mt-8', secCard);
    policyLink.href = 'privacy-policy.html';
    policyLink.rel = 'noopener noreferrer';
  }

  // --- Navigation Wiring ---
  const TABS = {
    'الرئيسية': renderHome,
    ...Object.fromEntries(ADHKAR_KEYS.map(k => [k, () => renderAdhkar(k)])),
    'القرآن': renderQuran,
    'الصلاة': renderPrayers,
    'القبلة': renderQibla,
    'السبحة': renderSebha,
    'زاد': () => window.RafiqFeatures && window.RafiqFeatures.renderZadHub(main, window.RafiqAPI),
    'الإحصائيات': renderStats
  };

  const BOTTOM_NAV_ITEMS = [
    { key: 'الرئيسية', label: 'الرئيسية', icon: 'home', match: t => t === 'الرئيسية' },
    { key: 'أذكار الصباح', label: 'الأذكار', icon: 'sun', match: t => ADHKAR_KEYS.includes(t) },
    { key: 'القرآن', label: 'القرآن', icon: 'book', match: t => t === 'القرآن' },
    { key: 'السبحة', label: 'السبحة', icon: 'beads', match: t => t === 'السبحة' },
    { key: 'الصلاة', label: 'الصلاة', icon: 'clock', match: t => t === 'الصلاة' || t === 'القبلة' },
    { key: 'زاد', label: 'زاد', icon: 'sparkles', match: t => t === 'زاد' }
  ];

  // Volume key tasbih support while Sebha screen is active
  window.addEventListener('keydown', e => {
    if (activeTab !== 'السبحة' || !STORAGE.get('volume_tasbih', false)) return;
    if (e.key === 'AudioVolumeUp' || e.key === 'AudioVolumeDown' || e.key === 'VolumeUp' || e.key === 'VolumeDown') {
      const btn = document.querySelector('.sebha-btn');
      if (btn) { e.preventDefault(); btn.click(); }
    }
  });

  window.RafiqAPI = {
    el,
    clearNode,
    storage: STORAGE,
    svgIcon,
    showToast,
    haptic,
    openTab,
    todayKey,
    sanitizeText,
    incrementDhikr: incrementPersonalAdhkar,
    incrementTasbih: incrementPersonalTasbih,
    stopAdhanAudio: () => { if (customAdhanAudio) customAdhanAudio.pause(); }
  };

  const bottomNavButtons = [];
  for (const item of BOTTOM_NAV_ITEMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-item';
    btn.id = `nav-${item.icon}`;
    btn.append(svgIcon(item.icon, 'icon-svg'), el('span', item.label, '', null));
    btn.onclick = () => openTab(item.key);
    bottomNavButtons.push({ item, btn });
    bottomNavInner.append(btn);
  }

  document.getElementById('brandHomeBtn').onclick = () => openTab('الرئيسية');
  const statsQuickBtn = document.getElementById('statsQuickBtn');
  statsQuickBtn.append(svgIcon('shield', 'icon-svg sm'));
  statsQuickBtn.onclick = () => openTab('الإحصائيات');

  async function openTab(name) {
    const target = TABS[name] ? name : 'الرئيسية';
    if (cleanupFn) {
      cleanupFn();
      cleanupFn = null;
    }
    activeTab = target;
    for (const { item, btn } of bottomNavButtons) {
      btn.classList.toggle('active', item.match(target));
    }
    const v = ++view;
    clearNode(main);
    scrollTo(0, 0);
    try {
      await TABS[target](v);
    } catch (_e) {
      if (v === view) fail();
    }
  }

  // Register Service Worker (Web/PWA only)
  if (!isNative && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // Boot safely (never leave a blank white screen)
  try { if (window.RafiqFeatures && window.RafiqFeatures.applyAmbientBackground) window.RafiqFeatures.applyAmbientBackground(); } catch (_e) {}
  try { recordDailySession(); } catch (_e) {}
  try { loadQuran().catch(function () {}); } catch (_e) {}
  try { syncGlobalStats({ countVisit: true }); } catch (_e) {}
  try { openTab('الرئيسية'); } catch (err) {
    if (main) {
      main.textContent = 'حدث خطأ أثناء تشغيل التطبيق: ' + (err && err.message ? err.message : String(err));
    }
  }
})();
