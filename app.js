const nav = document.querySelector('nav');
const main = document.querySelector('main');
const player = document.getElementById('player');
const Q = 'https://api.alquran.cloud/v1/';
const ADHAN_CHANNEL_ID = 'adhan_channel_v1';
const ADHAN_SOUND_FILE = 'adhan.mp3';

const Cap = window.Capacitor || null;
const isNative = !!(Cap && typeof Cap.isNativePlatform === 'function' && Cap.isNativePlatform());
const Plugins = (Cap && Cap.Plugins) || {};
const GeolocationPlugin = Plugins.Geolocation || null;
const LocalNotificationsPlugin = Plugins.LocalNotifications || null;
const HapticsPlugin = Plugins.Haptics || null;
const StatusBarPlugin = Plugins.StatusBar || null;

// Init Android StatusBar styling
if (isNative && StatusBarPlugin) {
  StatusBarPlugin.setBackgroundColor({ color: '#123c34' }).catch(() => {});
  StatusBarPlugin.setStyle({ style: 'DARK' }).catch(() => {});
}

// Offline fallback Minshawi mushafs (from mp3quran.net api v3)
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

const STORAGE = {
  get(key, fallback = null) {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch { return fallback; }
  },
  set(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }
};

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const getJson = async (url, timeoutMs = 12000) => {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
};

const fail = (msg = 'تعذر التحميل. اتأكد من الإنترنت وجرب تاني.') => {
  main.innerHTML = '';
  el('div', msg, 'card compact');
};

function haptic() {
  if (isNative && HapticsPlugin) {
    HapticsPlugin.impact({ style: 'LIGHT' }).catch(() => {});
  } else {
    navigator.vibrate?.(30);
  }
}

let view = 0;
let activeTab = '';
let cleanupFn = null;

function el(tag, text, cls, parent = main) {
  const e = document.createElement(tag);
  if (text !== undefined && text !== null && text !== '') e.textContent = text;
  if (cls) e.className = cls;
  parent.append(e);
  return e;
}

// Offline-first Quran loader (exact verbatim text from api.alquran.cloud bundled in quran-uthmani.json)
let quranPromise = null;
function loadQuran() {
  if (!quranPromise) {
    quranPromise = fetch('quran-uthmani.json')
      .then(r => {
        if (!r.ok) throw new Error('missing local quran');
        return r.json();
      })
      .then(d => {
        const badge = document.getElementById('offlineBadge');
        if (badge) badge.textContent = 'أوفلاين جاهز';
        return d.surahs;
      })
      .catch(err => {
        quranPromise = null;
        throw err;
      });
  }
  return quranPromise;
}

// Format a surah card without modifying any Quran text
function renderSurahElements(surah, container) {
  el('div', surah.name, 'surah-title', container);
  const textDiv = el('div', surah.ayahs.map(a => `${a.t} ۝${a.n}`).join(' '), 'q', container);
  textDiv.style.whiteSpace = 'pre-line';
}

async function verses(ref) {
  try {
    const surahs = await loadQuran();
    if (ref.startsWith('s')) {
      const sNum = Number(ref.slice(1));
      const s = surahs.find(x => x.number === sNum);
      if (s) return { isSurah: true, surah: s };
    } else if (ref.includes(':')) {
      const [sStr, aStr] = ref.split(':');
      const s = surahs.find(x => x.number === Number(sStr));
      const a = s && s.ayahs.find(x => x.n === Number(aStr));
      if (a) return { isSurah: false, text: a.t };
    }
  } catch {}
  // Fallback to online api.alquran.cloud
  if (ref.startsWith('s')) {
    const d = (await getJson(Q + 'surah/' + ref.slice(1) + '/quran-uthmani')).data;
    return {
      isSurah: true,
      surah: {
        number: d.number,
        name: d.name,
        ayahs: d.ayahs.map(a => ({ n: a.numberInSurah, t: a.text }))
      }
    };
  }
  const t = (await getJson(Q + 'ayah/' + ref + '/quran-uthmani')).data.text;
  return { isSurah: false, text: t };
}

function adhkar(name) {
  const storeKey = `adhkar_progress_${todayKey()}_${name}`;
  const progress = STORAGE.get(storeKey, {});
  const topRow = el('div', '', 'card compact row');
  topRow.style.justifyContent = 'space-between';
  el('span', name, '', topRow).style.fontWeight = '700';
  const resetAll = el('button', 'إعادة الكل', 'secondary', topRow);
  resetAll.style.padding = '6px 12px';
  resetAll.style.fontSize = '13px';
  resetAll.onclick = () => {
    STORAGE.set(storeKey, {});
    openTab(name);
  };

  DATA[name].forEach(([t, n], idx) => {
    const isQ = /^(s?\d)/.test(t);
    const card = el('div', '', 'card');
    const p = el('div', '', isQ ? 'q' : '', card);
    p.style.whiteSpace = 'pre-line';

    let left = typeof progress[idx] === 'number' ? progress[idx] : n;
    if (left <= 0) {
      left = 0;
      card.classList.add('done');
    }

    if (isQ) {
      p.textContent = 'جاري التحميل...';
      verses(t)
        .then(res => {
          p.textContent = '';
          if (res.isSurah) renderSurahElements(res.surah, p);
          else p.textContent = res.text;
        })
        .catch(() => {
          p.textContent = 'تعذر تحميل الآيات، اتأكد من الإنترنت.';
        });
    } else {
      p.textContent = t;
    }

    const actions = el('div', '', 'dhikr-actions', card);
    const b = el('button', left ? `التكرار: ${left}` : 'تم ✓', 'count-btn', actions);
    const resetOne = el('button', '↺', 'secondary', actions);
    resetOne.title = 'إعادة';
    resetOne.onclick = () => {
      left = n;
      progress[idx] = left;
      STORAGE.set(storeKey, progress);
      card.classList.remove('done');
      b.textContent = `التكرار: ${left}`;
    };
    b.onclick = () => {
      if (left > 0) {
        left--;
        progress[idx] = left;
        STORAGE.set(storeKey, progress);
        haptic();
        b.textContent = left ? `التكرار: ${left}` : 'تم ✓';
        if (!left) card.classList.add('done');
      }
    };
  });
}

async function quran(v) {
  el('div', 'جاري تحميل فهرس المصحف...', 'card compact');
  let surahs = [];
  let moshaf = MINSHAWI_FALLBACK;

  try {
    surahs = await loadQuran();
  } catch {
    const sRes = await getJson(Q + 'surah');
    surahs = sRes.data.map(s => ({ number: s.number, name: s.name, ayahs: null }));
  }

  // Try refreshing reciter list online in background without blocking offline Quran
  const reciterPromise = getJson('https://mp3quran.net/api/v3/reciters?language=ar', 6000)
    .then(r => {
      const live = r.reciters
        .filter(x => x.name.includes('المنشاوي') && x.name.includes('صديق'))
        .flatMap(x => x.moshaf);
      return live.length ? live : MINSHAWI_FALLBACK;
    })
    .catch(() => MINSHAWI_FALLBACK);

  if (v !== view) return;
  main.textContent = '';

  const controlsCard = el('div', '', 'card compact');
  el('div', 'رواية التلاوة (القارئ: محمد صديق المنشاوي):', 'muted', controlsCard);
  const sel = el('select', '', '', controlsCard);
  sel.style.cssText = 'width:100%;margin-top:6px';
  const savedMoshafIdx = STORAGE.get('selected_moshaf_idx', 0);
  const fillSelect = list => {
    moshaf = list;
    const prev = Math.min(savedMoshafIdx, list.length - 1);
    sel.innerHTML = '';
    list.forEach((m, i) => sel.add(new Option(m.name, i)));
    sel.selectedIndex = Math.max(0, prev);
  };
  fillSelect(moshaf);
  sel.onchange = () => STORAGE.set('selected_moshaf_idx', sel.selectedIndex);
  reciterPromise.then(live => { if (v === view) fillSelect(live); });

  const search = el('input', '', 'search-input', controlsCard);
  search.placeholder = 'ابحث باسم السورة أو رقمها...';

  const listWrap = el('div');
  const renderList = q => {
    listWrap.textContent = '';
    const term = (q || '').trim();
    const norm = s => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه');
    const nTerm = norm(term);
    for (const sura of surahs) {
      if (term && !String(sura.number).includes(term) && !norm(sura.name).includes(nTerm)) continue;
      const b = el('button', '', 'surah-btn', listWrap);
      el('span', `${sura.number}. ${sura.name}`, '', b);
      const countText = sura.ayahs ? `${sura.ayahs.length} آية` : '';
      el('small', countText, '', b);
      b.onclick = async () => {
        const my = ++view;
        main.textContent = '';
        scrollTo(0, 0);
        const topBar = el('div', '', 'row');
        topBar.style.marginBottom = '10px';
        const backBtn = el('button', '← رجوع للفهرس', 'secondary', topBar);
        backBtn.onclick = () => openTab('القرآن');
        const playBtn = el('button', '▶ استماع بصوت المنشاوي', 'primary', topBar);
        playBtn.onclick = () => {
          const m = moshaf[sel.selectedIndex] || moshaf[0];
          if (m && m.surah_list.split(',').includes(String(sura.number))) {
            player.src = m.server + String(sura.number).padStart(3, '0') + '.mp3';
            player.play().catch(() => {});
            document.getElementById('now').textContent = `${sura.name} - المنشاوي (${m.name})`;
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
            c.textContent = '';
            renderSurahElements(res.surah, c);
          } catch {
            if (my === view) c.textContent = 'تعذر تحميل السورة';
          }
        }
      };
    }
  };
  renderList('');
  search.oninput = () => renderList(search.value);
}

// --- Prayer times, Geolocation, and Background Adhan Local Notifications ---
const PRAYER_NAMES = {
  Fajr: 'الفجر',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء'
};
const PRAYER_KEYS = Object.keys(PRAYER_NAMES);

let times = STORAGE.get('cached_prayers_today', null);
let customAdhanAudio = null;
let lastForegroundAdhan = '';

const cleanTime = t => String(t || '').trim().split(' ')[0].slice(0, 5);

async function getLocationCoords() {
  if (isNative && GeolocationPlugin) {
    try {
      const perm = await GeolocationPlugin.checkPermissions();
      if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
        await GeolocationPlugin.requestPermissions();
      }
      const pos = await GeolocationPlugin.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 12000
      });
      const coords = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        label: 'موقعك الحالي (GPS)'
      };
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
    const coords = {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      label: 'موقعك الحالي (GPS)'
    };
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
  if (perm.display !== 'granted') {
    perm = await LocalNotificationsPlugin.requestPermissions();
  }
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
      lightColor: '#123c34'
    });
  } catch {}
  return true;
}

async function cancelScheduledAdhans() {
  if (!isNative || !LocalNotificationsPlugin) return;
  try {
    const pending = await LocalNotificationsPlugin.getPending();
    if (pending.notifications && pending.notifications.length) {
      await LocalNotificationsPlugin.cancel({
        notifications: pending.notifications.map(n => ({ id: n.id }))
      });
    }
  } catch {}
}

// Schedule up to 7 upcoming days of exact Adhan notifications
async function scheduleUpcomingAdhans(daysTimings) {
  if (!isNative || !LocalNotificationsPlugin) {
    return { ok: false, reason: 'متاح داخل تطبيق الأندرويد APK فقط.' };
  }
  const granted = await ensureAdhanChannel();
  if (!granted) {
    return { ok: false, reason: 'يرجى السماح بصلاحية الإشعارات لتشغيل الأذان.' };
  }
  await cancelScheduledAdhans();

  const now = Date.now();
  const notifications = [];
  let idCounter = 1001;

  for (const day of daysTimings) {
    const [dd, mm, yyyy] = day.date.split('-').map(Number);
    for (const key of PRAYER_KEYS) {
      const hhmm = cleanTime(day.timings[key]);
      if (!hhmm || !hhmm.includes(':')) continue;
      const [h, m] = hhmm.split(':').map(Number);
      const fireDate = new Date(yyyy, mm - 1, dd, h, m, 0, 0);
      if (fireDate.getTime() <= now + 5000) continue;
      notifications.push({
        id: idCounter++,
        title: `حان الآن موعد أذان ${PRAYER_NAMES[key]}`,
        body: `الساعة ${hhmm} - رفيق الذاكر`,
        channelId: ADHAN_CHANNEL_ID,
        sound: ADHAN_SOUND_FILE,
        smallIcon: 'ic_stat_icon',
        iconColor: '#123c34',
        schedule: {
          at: fireDate,
          allowWhileIdle: true
        }
      });
    }
  }

  if (notifications.length) {
    await LocalNotificationsPlugin.schedule({ notifications });
  }
  STORAGE.set('adhan_enabled', true);
  STORAGE.set('adhan_scheduled_count', notifications.length);
  return { ok: true, count: notifications.length };
}

async function fetchPrayerSchedule(coords) {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();

  const days = [];
  try {
    const cal = await getJson(
      `https://api.aladhan.com/v1/calendar/${yyyy}/${now.getMonth() + 1}?latitude=${coords.latitude}&longitude=${coords.longitude}&method=5`
    );
    const todayIdx = now.getDate() - 1;
    for (let i = todayIdx; i < Math.min(cal.data.length, todayIdx + 7); i++) {
      days.push({
        date: cal.data[i].date.gregorian.date, // DD-MM-YYYY
        timings: cal.data[i].timings
      });
    }
    // If near end of month, fetch next month too
    if (days.length < 7) {
      const next = new Date(yyyy, now.getMonth() + 1, 1);
      const cal2 = await getJson(
        `https://api.aladhan.com/v1/calendar/${next.getFullYear()}/${next.getMonth() + 1}?latitude=${coords.latitude}&longitude=${coords.longitude}&method=5`
      );
      const need = 7 - days.length;
      for (let i = 0; i < Math.min(cal2.data.length, need); i++) {
        days.push({
          date: cal2.data[i].date.gregorian.date,
          timings: cal2.data[i].timings
        });
      }
    }
  } catch {
    // Fallback to single-day timings endpoint
    const d = await getJson(
      `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${coords.latitude}&longitude=${coords.longitude}&method=5`
    );
    days.push({ date: `${dd}-${mm}-${yyyy}`, timings: d.data.timings });
  }

  STORAGE.set('cached_prayer_days', days);
  STORAGE.set('cached_prayers_today', days[0].timings);
  times = days[0].timings;
  return days;
}

function getNextPrayerKey(t) {
  if (!t) return null;
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  for (const k of PRAYER_KEYS) {
    const [h, m] = cleanTime(t[k]).split(':').map(Number);
    if (h * 60 + m > nowMin) return { key: k, diff: h * 60 + m - nowMin };
  }
  const [h, m] = cleanTime(t.Fajr).split(':').map(Number);
  return { key: 'Fajr', diff: 24 * 60 - nowMin + h * 60 + m };
}

function formatDiff(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h && m) return `بعد ${h} ساعة و ${m} دقيقة`;
  if (h) return `بعد ${h} ساعة`;
  return `بعد ${m} دقيقة`;
}

async function prayers(v) {
  el('div', 'جاري تحديد الموقع وجلب مواقيت الصلاة...', 'card compact');
  let coords = null;
  let days = null;
  let offlineNote = '';

  try {
    coords = await getLocationCoords();
  } catch {
    // Default to Cairo if GPS is unavailable on first load
    coords = STORAGE.get('last_coords', { latitude: 30.0444, longitude: 31.2357, label: 'القاهرة (افتراضي - اختر موقعك)' });
  }

  try {
    days = await fetchPrayerSchedule(coords);
  } catch {
    days = STORAGE.get('cached_prayer_days', null);
    if (days && days.length) {
      times = days[0].timings;
      offlineNote = 'يتم عرض آخر مواقيت محفوظة بدون إنترنت.';
    }
  }

  if (v !== view) return;
  main.textContent = '';

  // City selector + GPS refresh
  const locCard = el('div', '', 'card compact');
  el('div', `الموقع: ${coords.label || 'موقع محدد'}`, '', locCard).style.fontWeight = '700';
  if (offlineNote) el('div', offlineNote, 'muted', locCard);
  const locRow = el('div', '', 'row', locCard);
  locRow.style.marginTop = '8px';
  const gpsBtn = el('button', 'تحديث بـ GPS', 'primary', locRow);
  gpsBtn.style.fontSize = '14px';
  gpsBtn.onclick = async () => {
    STORAGE.set('last_coords', null);
    openTab('الصلاة');
  };
  const citySel = el('select', '', '', locRow);
  citySel.style.fontSize = '14px';
  citySel.style.flex = '1';
  citySel.add(new Option('اختر مدينة يدوياً...', ''));
  CITIES.forEach((c, i) => citySel.add(new Option(c.label, i)));
  citySel.onchange = () => {
    if (citySel.value === '') return;
    const c = CITIES[Number(citySel.value)];
    STORAGE.set('last_coords', { latitude: c.lat, longitude: c.lon, label: c.label });
    openTab('الصلاة');
  };

  if (!times) {
    el('div', 'تعذر تحميل مواقيت الصلاة. اتأكد من الإنترنت وجرب تاني.', 'card compact');
    return;
  }

  // Next prayer banner
  const next = getNextPrayerKey(times);
  if (next) {
    const nb = el('div', '', 'card next-prayer');
    const r = el('div', '', 'prayer-row is-next', nb);
    el('span', `الصلاة القادمة: ${PRAYER_NAMES[next.key]}`, '', r);
    el('span', cleanTime(times[next.key]), 'time', r);
    el('div', `${formatDiff(next.diff)} — الهيئة المصرية العامة للمساحة`, 'muted', nb).style.marginTop = '4px';
  }

  // Prayer rows
  for (const k of PRAYER_KEYS) {
    const card = el('div', '', 'card compact');
    const r = el('div', '', 'prayer-row', card);
    el('span', PRAYER_NAMES[k], '', r);
    el('span', cleanTime(times[k]), 'time', r);
  }

  // Background Adhan Local Notifications Card
  const notifCard = el('div', '', 'card compact');
  el('div', 'تنبيهات الأذان (تعمل والتطبيق مغلق)', '', notifCard).style.fontWeight = '700';
  const enabled = STORAGE.get('adhan_enabled', false);
  const count = STORAGE.get('adhan_scheduled_count', 0);
  const statusEl = el('div', '', '', notifCard);
  statusEl.style.margin = '6px 0 10px';
  const updateStatus = (ok, txt) => {
    statusEl.innerHTML = '';
    const b = el('span', txt, 'badge ' + (ok ? 'ok' : 'warn'), statusEl);
    return b;
  };
  if (isNative) {
    updateStatus(enabled, enabled ? `مفعّلة (${count} أذان مجدول)` : 'غير مفعّلة بعد');
  } else {
    updateStatus(false, 'الجدولة في الخلفية تعمل داخل تطبيق الأندرويد APK');
  }

  const btnRow = el('div', '', 'row', notifCard);
  const schedBtn = el('button', enabled ? 'تحديث جدول الأذان' : 'تفعيل الأذان التلقائي', 'primary', btnRow);
  schedBtn.style.fontSize = '14px';
  schedBtn.onclick = async () => {
    if (!days || !days.length) {
      updateStatus(false, 'لا توجد مواقيت محملة حالياً');
      return;
    }
    const res = await scheduleUpcomingAdhans(days);
    if (res.ok) updateStatus(true, `تمت جدولة ${res.count} أذان بنجاح ✓`);
    else updateStatus(false, res.reason);
  };

  if (isNative && enabled) {
    const offBtn = el('button', 'إيقاف', 'secondary', btnRow);
    offBtn.style.fontSize = '14px';
    offBtn.onclick = async () => {
      await cancelScheduledAdhans();
      STORAGE.set('adhan_enabled', false);
      STORAGE.set('adhan_scheduled_count', 0);
      updateStatus(false, 'تم إيقاف تنبيهات الأذان');
    };
  }

  const testRow = el('div', '', 'row', notifCard);
  testRow.style.marginTop = '8px';
  const previewBtn = el('button', '🔊 تجربة صوت الأذان', 'secondary', testRow);
  previewBtn.style.fontSize = '13.5px';
  previewBtn.onclick = () => {
    if (!customAdhanAudio) customAdhanAudio = new Audio('adhan.mp3');
    if (customAdhanAudio.paused) {
      player.pause();
      customAdhanAudio.currentTime = 0;
      customAdhanAudio.play().catch(() => {});
      previewBtn.textContent = '⏹ إيقاف الأذان';
    } else {
      customAdhanAudio.pause();
      previewBtn.textContent = '🔊 تجربة صوت الأذان';
    }
  };

  if (isNative) {
    const testNotifBtn = el('button', '⏰ اختبار إشعار بعد 5 ث', 'secondary', testRow);
    testNotifBtn.style.fontSize = '13.5px';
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
          iconColor: '#123c34',
          schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }
        }]
      });
      updateStatus(true, 'سيصلك إشعار تجريبي خلال 5 ثوانٍ...');
    };
  }

  // Optional custom audio file picker for foreground playback
  const customWrap = el('div', '', 'muted', notifCard);
  customWrap.style.marginTop = '10px';
  customWrap.textContent = 'اختيار صوت مؤذن مخصص للتشغيل داخل التطبيق (اختياري):';
  const f = el('input', '', '', notifCard);
  f.type = 'file';
  f.accept = 'audio/*';
  f.style.cssText = 'width:100%;margin-top:6px;font-size:13px';
  f.onchange = () => {
    const file = f.files && f.files[0];
    if (!file) return;
    customAdhanAudio = new Audio(URL.createObjectURL(file));
    customAdhanAudio.play().then(() => customAdhanAudio.pause()).catch(() => {});
  };

  // Auto-refresh schedule silently if user already enabled adhan notifications
  if (isNative && enabled && days && days.length) {
    scheduleUpcomingAdhans(days).then(res => {
      if (res.ok && v === view) updateStatus(true, `مفعّلة (${res.count} أذان مجدول)`);
    }).catch(() => {});
  }
}

// Foreground adhan safeguard when app is open
setInterval(() => {
  if (!times) return;
  const nowStr = new Date().toTimeString().slice(0, 5);
  if (nowStr === lastForegroundAdhan) return;
  const hit = PRAYER_KEYS.find(k => cleanTime(times[k]) === nowStr);
  if (hit && !isNative && customAdhanAudio) {
    lastForegroundAdhan = nowStr;
    player.pause();
    customAdhanAudio.currentTime = 0;
    customAdhanAudio.play().catch(() => {});
  }
}, 10000);

// --- Qibla Compass (with proper listener cleanup!) ---
async function qibla(v) {
  el('div', 'جاري تحديد الموقع لحساب اتجاه القبلة...', 'card compact');
  let coords;
  try {
    coords = await getLocationCoords();
  } catch {
    coords = STORAGE.get('last_coords', { latitude: 30.0444, longitude: 31.2357, label: 'القاهرة (افتراضي)' });
  }
  if (v !== view) return;

  const R = Math.PI / 180;
  const a = coords.latitude * R;
  const k = 21.4225 * R;
  const dl = (39.8262 - coords.longitude) * R;
  const dir = (Math.atan2(Math.sin(dl), Math.cos(a) * Math.tan(k) - Math.sin(a) * Math.cos(dl)) / R + 360) % 360;

  main.textContent = '';
  const info = el('div', '', 'card compact');
  el('div', `اتجاه القبلة من ${coords.label || 'موقعك'}: ${dir.toFixed(0)}° من الشمال`, '', info).style.fontWeight = '700';
  el('div', 'ضع الهاتف أفقياً وبعيداً عن المعادن. (اختبر البوصلة على جهاز حقيقي للتأكد من دقة الحساس).', 'muted', info);

  const compass = el('div', '', 'compass');
  el('span', 'N', 'compass-label n', compass);
  el('span', 'S', 'compass-label s', compass);
  el('span', 'E', 'compass-label e', compass);
  el('span', 'W', 'compass-label w', compass);
  const needle = el('div', '🕋', '', compass);
  needle.id = 'needle';
  needle.style.transform = `rotate(${dir}deg)`;
  el('div', '', 'compass-center', compass);

  const readout = el('div', 'بانتظار قراءة حساس البوصلة...', 'card compact');
  readout.style.textAlign = 'center';

  let currentAngle = dir;
  const onTurn = e => {
    const h = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? (360 - e.alpha) % 360 : (e.alpha != null ? (360 - e.alpha) % 360 : null));
    if (h == null) return;
    const target = ((dir - h) % 360 + 360) % 360;
    let delta = ((target - currentAngle + 540) % 360) - 180;
    currentAngle += delta;
    needle.style.transform = `rotate(${currentAngle}deg)`;
    const diff = Math.abs(((dir - h + 540) % 360) - 180);
    compass.classList.toggle('aligned', diff <= 7);
    readout.textContent = diff <= 7
      ? `أنت الآن متجه للقبلة ✓ (زاوية الهاتف: ${h.toFixed(0)}°)`
      : `لف الهاتف حتى تقترب الكعبة للأعلى (الفرق: ${diff.toFixed(0)}°)`;
  };

  const startCompass = () => {
    window.addEventListener('deviceorientationabsolute', onTurn);
    window.addEventListener('deviceorientation', onTurn);
  };

  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    const permBtn = el('button', 'تفعيل بوصلة الآيفون', 'primary', info);
    permBtn.style.marginTop = '8px';
    permBtn.onclick = async () => {
      try {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res === 'granted') {
          permBtn.remove();
          startCompass();
        } else {
          readout.textContent = 'يرجى السماح بصلاحية البوصلة من إعدادات Safari.';
        }
      } catch {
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

// --- Persistent Sebha ---
function sebha() {
  let n = STORAGE.get('sebha_count', 0);
  const wrap = el('div', '', 'sebha-wrap');
  const b = el('button', String(n), 'sebha-btn', wrap);
  b.onclick = () => {
    n++;
    b.textContent = String(n);
    STORAGE.set('sebha_count', n);
    haptic();
  };
  const row = el('div', '', 'row', wrap);
  row.style.justifyContent = 'center';
  const reset = el('button', 'تصفير العداد', 'secondary', row);
  reset.onclick = () => {
    n = 0;
    b.textContent = '0';
    STORAGE.set('sebha_count', 0);
  };
}

const tabs = {
  ...Object.fromEntries(Object.keys(DATA).map(k => [k, () => adhkar(k)])),
  'القرآن': quran,
  'الصلاة': prayers,
  'القبلة': qibla,
  'السبحة': sebha
};

const navButtons = {};
async function openTab(name) {
  if (cleanupFn) {
    cleanupFn();
    cleanupFn = null;
  }
  activeTab = name;
  Object.entries(navButtons).forEach(([k, btn]) => btn.classList.toggle('active', k === name));
  const v = ++view;
  main.textContent = '';
  scrollTo(0, 0);
  try {
    await tabs[name](v);
  } catch {
    if (v === view) fail();
  }
}

for (const k in tabs) {
  const b = document.createElement('button');
  b.textContent = k;
  b.onclick = () => openTab(k);
  navButtons[k] = b;
  nav.append(b);
}

if (!isNative && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Preload Quran JSON silently so Adhkar verses show immediately offline
loadQuran().catch(() => {});
openTab('أذكار الصباح');
