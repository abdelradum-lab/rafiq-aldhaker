(() => {
  'use strict';
  const KEY = 'rafiq-extras', FIRST_ID = 6000, LAST_ID = 8999, CHANNEL = 'rafiq_extras_v1';
  let S = { bg: 'stars', adj: 0, on: false, adhkar: true, salah: 30, tasbih: 60 };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} };
  const plugin = () => (window.RafiqPlugins && window.RafiqPlugins.LocalNotifications) || (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications);
  const native = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && plugin());
  const svg = b => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" fill="none" stroke="#1d6b55" stroke-opacity=".16" stroke-width="1.5">' + b + '</svg>') + '")';
  const BG = {
    stars: ['نجمة ثمانية', svg('<path d="M35 35h50v50H35z"/><path d="M60 25l35 35-35 35-35-35z"/>')],
    moon: ['هلال ونجوم', svg('<path d="M70 30a30 30 0 1 0 20 50 25 25 0 1 1-20-50z"/><path d="M25 20v10M20 25h10M100 95v10M95 100h10"/>')],
    arch: ['محراب', svg('<path d="M20 115V55Q20 30 60 8q40 22 40 47v60M32 115V58q0-18 28-35 28 17 28 35v57"/>')],
    salawat: ['الصلاة على النبي ﷺ', 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="130"><text x="150" y="70" text-anchor="middle" direction="rtl" font-size="20" fill="#1d6b55" fill-opacity=".17">اللهم صلِّ وسلم على نبينا محمد</text></svg>') + '")'],
    none: ['بدون', 'none']
  };
  const paint = () => { document.body.style.backgroundImage = (BG[S.bg] || BG.none)[1]; };
  const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
  const hijri = d => {
    const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() + Number(S.adj || 0));
    const p = Object.fromEntries(fmt.formatToParts(x).map(i => [i.type, parseInt(i.value, 10)]));
    return { d: p.day, m: p.month, y: p.year };
  };
  const fast = date => {
    const h = hijri(date), w = date.getDay(), d = h.d, m = h.m;
    if (m === 9 || (m === 10 && d === 1) || (m === 12 && d >= 10 && d <= 13)) return '';
    if (m === 12 && d === 9) return 'يوم عرفة';
    if (m === 1 && d === 10) return 'عاشوراء';
    if (m === 1 && d === 9) return 'تاسوعاء';
    if (d >= 13 && d <= 15) return 'الأيام البيض';
    if (w === 1) return 'صيام الاثنين';
    if (w === 4) return 'صيام الخميس';
    return '';
  };
  const day = i => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); return d; };
  const show = d => d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
  function ramadan() {
    if (hijri(day(0)).m === 9) return 'رمضان كريم 🌙 النهاردة ' + hijri(day(0)).d + ' رمضان';
    for (let i = 1; i < 400; i++) if (hijri(day(i)).m === 9) return 'باقي حوالي ' + i + ' يوم على رمضان (' + show(day(i)) + ')';
    return '';
  }
  function toast(t) {
    const n = document.createElement('div'); n.className = 'x-toast'; n.textContent = t; document.body.append(n);
    setTimeout(() => n.remove(), 5000);
  }
  const css = document.createElement('style');
  css.textContent = '.x-fab{position:fixed;left:12px;bottom:170px;z-index:50;width:52px;height:52px;border-radius:50%;border:0;background:#123c34;color:#f4e3b2;font-size:24px}dialog.x{width:92%;max-width:460px;max-height:85vh;border:0;border-radius:16px;padding:16px;direction:rtl;background:#fff;color:#132a24;line-height:1.9}dialog.x select,dialog.x button{font:inherit;padding:8px;margin:4px 0;width:100%}.x-toast{position:fixed;top:12px;inset-inline:12px;z-index:99;background:#123c34;color:#f4e3b2;padding:14px;border-radius:12px;text-align:center}';
  document.head.append(css);
  const dlg = document.createElement('dialog'); dlg.className = 'x';
  const opts = (items, value) => items.map(x => '<option value="' + x[0] + '"' + (String(x[0]) === String(value) ? ' selected' : '') + '>' + x[1] + '</option>').join('');
  async function scheduleNative() {
    const p = plugin();
    if (!native()) return { ok: false, reason: 'التذكيرات المجدولة تعمل داخل نسخة Android.' };
    let permission = await p.checkPermissions();
    if (permission.display !== 'granted') permission = await p.requestPermissions();
    if (permission.display !== 'granted') return { ok: false, reason: 'لم يتم منح صلاحية الإشعارات.' };
    try { await p.createChannel({ id: CHANNEL, name: 'تذكيرات رفيق الذاكر', description: 'تذكيرات الأذكار والتسبيح والأيام الفاضلة', importance: 4, visibility: 1, vibration: true, lights: true }); } catch (_) {}
    const pending = await p.getPending();
    const old = (pending.notifications || []).filter(n => n.id >= FIRST_ID && n.id <= LAST_ID).map(n => ({ id: n.id }));
    if (old.length) await p.cancel({ notifications: old });
    const notifications = [];
    const addDaily = (id, title, body, hour, minute) => notifications.push({
      id, title, body, channelId: CHANNEL,
      schedule: { every: 'day', on: { hour, minute }, allowWhileIdle: true }
    });
    if (S.adhkar) {
      addDaily(8001, 'رفيق الذاكر — أذكار الصباح', 'حان وقت أذكار الصباح 🌅', 6, 0);
      addDaily(8002, 'رفيق الذاكر — أذكار المساء', 'حان وقت أذكار المساء 🌙', 17, 0);
    }
    const addInterval = (base, title, body, interval) => {
      if (!interval) return;
      for (let minute = 8 * 60; minute <= 22 * 60; minute += interval) {
        addDaily(base + minute, title, body, Math.floor(minute / 60), minute % 60);
      }
    };
    addInterval(6000, 'رفيق الذاكر — الصلاة على النبي ﷺ', 'اللهم صلِّ وسلم على نبينا محمد ﷺ', Number(S.salah));
    addInterval(7000, 'رفيق الذاكر — ورد التسبيح', 'سبحان الله وبحمده، سبحان الله العظيم', Number(S.tasbih));
    for (let i = 1; i <= 30; i++) {
      const f = fast(day(i));
      if (!f) continue;
      const when = new Date(day(i - 1)); when.setHours(21, 0, 0, 0);
      if (when <= new Date()) continue;
      notifications.push({ id: 8100 + i, title: 'رفيق الذاكر — تذكير بالصيام', body: 'غدًا ' + f + '، إن أحببت الصيام فانوِه.', channelId: CHANNEL, schedule: { at: when, allowWhileIdle: true } });
    }
    if (notifications.length) await p.schedule({ notifications });
    return { ok: true, count: notifications.length };
  }
  let syncing = false;
  async function syncSchedule() {
    if (!S.on || syncing || !native()) return;
    syncing = true;
    try {
      const r = await scheduleNative();
      if (!r.ok) toast(r.reason);
    } catch (_) {
      toast('تعذر تحديث التذكيرات المجدولة. تحقق من صلاحية الإشعارات.');
    } finally { syncing = false; }
  }
  function ics() {
    const pad = n => String(n).padStart(2, '0'), ymd = d => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
    const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//rafiq//AR']; let id = 0;
    const add = (d, time, title, daily) => out.push('BEGIN:VEVENT', 'UID:rafiq-' + title.length + '-' + ymd(d) + time + '-' + (id++), 'DTSTAMP:' + ymd(new Date()) + 'T000000Z', 'DTSTART:' + ymd(d) + 'T' + time + '00', 'DURATION:PT10M', ...(daily ? ['RRULE:FREQ=DAILY;COUNT=365'] : []), 'SUMMARY:' + title, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:' + title, 'END:VALARM', 'END:VEVENT');
    add(day(0), '0600', 'أذكار الصباح', 1); add(day(0), '1700', 'أذكار المساء', 1); add(day(0), '1300', 'صلِّ على النبي ﷺ', 1); add(day(0), '2200', 'ورد التسبيح', 1);
    for (let i = 1; i <= 365; i++) { const f = fast(day(i)); if (f) add(day(i - 1), '2100', 'بكرة ' + f); const h = hijri(day(i)); if (h.m === 9 && h.d === 1) add(day(i - 1), '2100', 'رمضان على الأبواب (حسب الرؤية)'); }
    out.push('END:VCALENDAR');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out.join('\r\n')], { type: 'text/calendar' })); a.download = 'rafiq-reminders.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function render() {
    const mins = [[0, 'إيقاف'], [15, 'كل ربع ساعة'], [30, 'كل نص ساعة'], [60, 'كل ساعة'], [180, 'كل ٣ ساعات']], h = hijri(day(0));
    const list = []; for (let i = 0; i < 60 && list.length < 8; i++) { const f = fast(day(i)); if (f) list.push('<li>' + show(day(i)) + ': ' + f + '</li>'); }
    dlg.innerHTML = '<b>التقويم والتذكيرات</b><div>التاريخ الهجري: ' + h.d + '/' + h.m + '/' + h.y + '</div><div>' + ramadan() + '</div>' +
      '<b>أيام الصيام الجاية</b><ul>' + list.join('') + '</ul>' +
      '<label>تعديل الهجري حسب الرؤية<select data-k="adj">' + opts([[-1, 'يوم قبل'], [0, 'بدون'], [1, 'يوم بعد']], S.adj) + '</select></label>' +
      '<label>الخلفية<select data-k="bg">' + opts(Object.entries(BG).map(x => [x[0], x[1][0]]), S.bg) + '</select></label>' +
      '<label>تذكير الصلاة على النبي<select data-k="salah">' + opts(mins, S.salah) + '</select></label>' +
      '<label>تذكير التسبيح<select data-k="tasbih">' + opts(mins, S.tasbih) + '</select></label>' +
      '<button data-a="on">' + (S.on ? 'إيقاف التذكيرات' : 'تشغيل التذكيرات') + '</button>' +
      '<button data-a="ics">إضافة التذكيرات لتقويم الموبايل</button><button data-a="x">إغلاق</button>';
  }
  dlg.onchange = async e => {
    const k = e.target.dataset.k; if (!k) return;
    S[k] = k === 'bg' ? e.target.value : Number(e.target.value); save(); paint(); render();
    if (S.on) await syncSchedule();
  };
  dlg.onclick = async e => {
    const a = e.target.dataset.a;
    if (a === 'x') dlg.close();
    if (a === 'ics') ics();
    if (a === 'on') {
      if (S.on) {
        S.on = false; save();
        try {
          const p = plugin(), pending = await p.getPending();
          const old = (pending.notifications || []).filter(n => n.id >= FIRST_ID && n.id <= LAST_ID).map(n => ({ id: n.id }));
          if (old.length) await p.cancel({ notifications: old });
        } catch (_) {}
        toast('تم إيقاف التذكيرات المجدولة.');
      } else {
        if (!native()) { toast('التذكيرات المجدولة متاحة في نسخة Android فقط.'); return; }
        try {
          const r = await scheduleNative();
          if (!r.ok) { toast(r.reason); return; }
          S.on = true; save(); toast('تم تفعيل ' + r.count + ' تذكيرًا مجدولًا.');
        } catch (_) { toast('تعذر تفعيل الإشعارات. تحقق من صلاحيات التطبيق.'); }
      }
      render();
    }
  };
  const fab = document.createElement('button'); fab.className = 'x-fab'; fab.textContent = '🌙';
  fab.setAttribute('aria-label', 'التقويم والتذكيرات'); fab.onclick = () => { render(); dlg.showModal(); };
  document.body.append(dlg, fab); paint();
  // Rebuild the rolling 30-day fasting reminders whenever the app starts
  // or returns to the foreground. Daily reminders are also safely refreshed.
  if (S.on) setTimeout(syncSchedule, 1200);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncSchedule();
  });
  window.addEventListener('pageshow', () => syncSchedule());
})();
