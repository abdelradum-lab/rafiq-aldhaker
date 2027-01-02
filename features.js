// Enhanced interactive features module for Rafiq Aldhaker v4.0
(() => {
  'use strict';

  let audioCtx = null;
  function getAudioCtx() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch (_e) {
      return null;
    }
  }

  function playBeadClick() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.045);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } catch (_e) {}
  }

  function playPrePrayerChime() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const now = ctx.currentTime + i * 0.22;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.10, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.7);
      });
    } catch (_e) {}
  }

  function fadeInAudio(audioEl, durationMs = 2600) {
    if (!audioEl) return;
    try {
      audioEl.volume = 0.08;
      const stepMs = 120;
      const steps = Math.max(1, Math.floor(durationMs / stepMs));
      let cur = 0;
      const timer = setInterval(() => {
        cur++;
        if (audioEl.paused || cur >= steps) {
          audioEl.volume = 1;
          clearInterval(timer);
          return;
        }
        audioEl.volume = Math.min(1, 0.08 + (0.92 * cur) / steps);
      }, stepMs);
    } catch (_e) {}
  }

  function formatTime12(hhmm) {
    const clean = String(hhmm || '').trim().split(' ')[0].slice(0, 5);
    const [hStr, mStr] = clean.split(':');
    const h = Number(hStr);
    const m = Number(mStr);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return clean;
    const period = h >= 12 ? 'م' : 'ص';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, '0')} ${period}`;
  }

  function getAutoPhotoForHour(hour) {
    const list = (typeof PHOTO_WALLPAPERS !== 'undefined' && PHOTO_WALLPAPERS) || [];
    if (!list.length) return { id: 'makkah', name: 'المسجد الحرام', image: 'assets/bg-makkah.webp' };
    if (hour >= 3 && hour < 8) return list.find(w => w.id === 'madinah') || list[0];
    if (hour >= 8 && hour < 15) return list.find(w => w.id === 'lanterns') || list[0];
    if (hour >= 15 && hour < 19) return list.find(w => w.id === 'aqsa') || list[0];
    return list.find(w => w.id === 'makkah') || list[0];
  }

  function getSelectedWallpaper(prayerKey) {
    const list = (typeof PHOTO_WALLPAPERS !== 'undefined' && PHOTO_WALLPAPERS) || [];
    const saved = window.RafiqAPI && window.RafiqAPI.storage.get('adhan_wallpaper', 'auto');
    if (prayerKey && saved === 'auto') {
      const match = list.find(w => w.prayerKey === prayerKey);
      if (match) return match;
    }
    if (!saved || saved === 'auto') return getAutoPhotoForHour(new Date().getHours());
    // Support legacy ids smoothly
    const legacyMap = { emerald: 'makkah', andalus: 'lanterns', noor: 'aqsa', madinah: 'madinah' };
    const resolved = legacyMap[saved] || saved;
    return list.find(w => w.id === resolved) || getAutoPhotoForHour(new Date().getHours());
  }

  function applyAmbientBackground() {
    try {
      const wp = getSelectedWallpaper();
      document.body.setAttribute('data-bg-wp', wp.id);
      const tex = window.RafiqAPI ? window.RafiqAPI.storage.get('texture_theme', 'emerald-night') : 'emerald-night';
      document.documentElement.setAttribute('data-texture', tex);
      const bat = window.RafiqAPI ? !!window.RafiqAPI.storage.get('battery_saver', false) : false;
      document.documentElement.setAttribute('data-battery', bat ? 'true' : 'false');
    } catch (_e) {}
  }

  function showAdhanOverlay(prayerTitle, hhmm, audioEl, prayerKey) {
    const existing = document.getElementById('adhanOverlay');
    if (existing) existing.remove();

    const wp = getSelectedWallpaper(prayerKey);
    const overlay = document.createElement('div');
    overlay.id = 'adhanOverlay';
    overlay.className = 'adhan-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const bgImg = document.createElement('div');
    bgImg.className = 'adhan-bg-img';
    bgImg.style.backgroundImage = `url("${wp.image}")`;

    const veil = document.createElement('div');
    veil.className = 'adhan-bg-veil';

    const particles = document.createElement('div');
    particles.className = 'adhan-particles';

    const inner = document.createElement('div');
    inner.className = 'adhan-overlay-inner';

    const emblem = document.createElement('img');
    emblem.className = 'adhan-emblem-img';
    emblem.src = 'assets/app-icon-3d.webp';
    emblem.alt = 'رفيق الذاكر';

    const tag = document.createElement('div');
    tag.className = 'adhan-tag';
    tag.textContent = 'حان الآن موعد الأذان';

    const title = document.createElement('h2');
    title.className = 'adhan-prayer-title';
    title.textContent = prayerTitle;

    const timeEl = document.createElement('div');
    timeEl.className = 'adhan-time-12';
    timeEl.textContent = formatTime12(hhmm);

    const wave = document.createElement('div');
    wave.className = 'adhan-wave';
    for (let i = 0; i < 7; i++) wave.append(document.createElement('span'));

    const wpLabel = document.createElement('div');
    wpLabel.className = 'adhan-wp-sub';
    wpLabel.textContent = `${wp.name} • رفيق الذاكر`;

    const duaBox = document.createElement('div');
    duaBox.className = 'adhan-dua-box hidden';
    if (typeof POST_ADHAN_DUA !== 'undefined') {
      const dt = document.createElement('div');
      dt.textContent = POST_ADHAN_DUA.text;
      const ds = document.createElement('div');
      ds.className = 'muted mt-8';
      ds.style.fontFamily = 'inherit';
      ds.style.fontSize = '11.5px';
      ds.textContent = POST_ADHAN_DUA.source;
      duaBox.append(dt, ds);
    }

    const actions = document.createElement('div');
    actions.className = 'adhan-actions-row';

    const stopBtn = document.createElement('button');
    stopBtn.type = 'button';
    stopBtn.className = 'btn adhan-stop-btn';
    stopBtn.textContent = 'إيقاف وإغلاق';
    stopBtn.onclick = () => {
      try {
        if (window.RafiqAPI.stopAdhanAudio) window.RafiqAPI.stopAdhanAudio();
      } catch (_e) {}
      overlay.remove();
    };

    const minBtn = document.createElement('button');
    minBtn.type = 'button';
    minBtn.className = 'btn adhan-min-btn';
    minBtn.textContent = 'إخفاء بالخلفية';
    minBtn.onclick = () => {
      overlay.remove();
      if (window.RafiqAPI && window.RafiqAPI.showToast) {
        window.RafiqAPI.showToast('الأذان مستمر في الخلفية');
      }
    };

    const showDuaBtn = document.createElement('button');
    showDuaBtn.type = 'button';
    showDuaBtn.className = 'btn secondary sm w-full mt-8';
    showDuaBtn.textContent = 'دعاء ما بعد الأذان';
    showDuaBtn.onclick = () => duaBox.classList.toggle('hidden');

    if (audioEl) {
      fadeInAudio(audioEl, 2400);
      audioEl.addEventListener('ended', () => {
        wave.classList.add('hidden');
        tag.textContent = 'تم الأذان — دعاء ما بعد الأذان';
        duaBox.classList.remove('hidden');
      }, { once: true });
    }

    actions.append(stopBtn, minBtn);
    inner.append(emblem, tag, title, timeEl, wave, wpLabel, duaBox, actions, showDuaBtn);
    overlay.append(bgImg, veil, particles, inner);
    document.body.append(overlay);
  }

  function shareOnWhatsApp(text) {
    const msg = `${text}\n\n— من تطبيق رفيق الذاكر`;
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  // Generate Shareable Photo Card using Canvas + real photograph + Amiri Quran font
  function openPhotoShareCard(mainText, subText) {
    const existing = document.getElementById('sharePhotoModal');
    if (existing) existing.remove();

    const wp = getSelectedWallpaper();
    const modal = document.createElement('div');
    modal.id = 'sharePhotoModal';
    modal.className = 'share-modal';

    const inner = document.createElement('div');
    inner.className = 'share-modal-inner';

    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');

    const drawCard = img => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (img) {
        const ir = img.width / img.height;
        const cr = canvas.width / canvas.height;
        let dw = canvas.width, dh = canvas.height, dx = 0, dy = 0;
        if (ir > cr) { dw = dh * ir; dx = (canvas.width - dw) / 2; }
        else { dh = dw / ir; dy = (canvas.height - dh) / 2; }
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        ctx.fillStyle = '#0d312a';
        ctx.fillRect(0, 0, 720, 900);
      }
      const grad = ctx.createLinearGradient(0, 0, 0, 900);
      grad.addColorStop(0, 'rgba(6, 18, 16, 0.56)');
      grad.addColorStop(0.5, 'rgba(6, 18, 16, 0.68)');
      grad.addColorStop(1, 'rgba(6, 18, 16, 0.86)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 720, 900);

      // Gold inner frame
      ctx.strokeStyle = 'rgba(244, 211, 125, 0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(32, 32, 656, 836);

      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillStyle = '#fff9ec';
      ctx.font = '38px "Amiri Quran", serif';

      // Simple word wrap
      const words = String(mainText || '').split(/\s+/);
      const lines = [];
      let line = '';
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > 580 && line) {
          lines.push(line);
          line = w;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
      const lineH = 68;
      let y = 430 - ((lines.length - 1) * lineH) / 2;
      for (const l of lines) {
        ctx.fillText(l, 360, y);
        y += lineH;
      }

      if (subText) {
        ctx.fillStyle = '#f4d98c';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(String(subText).slice(0, 90), 360, Math.min(760, y + 36));
      }

      ctx.fillStyle = 'rgba(244, 227, 178, 0.82)';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('تطبيق رفيق الذاكر', 360, 822);
    };

    drawCard(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => drawCard(img);
    img.src = wp.image;

    const btnRow = document.createElement('div');
    btnRow.className = 'row mt-12';
    btnRow.style.justifyContent = 'center';

    const dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.className = 'btn primary sm';
    dlBtn.textContent = 'تحميل الصورة';
    dlBtn.onclick = () => {
      const a = document.createElement('a');
      a.download = 'rafiq-aldhaker-card.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    };

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn secondary sm';
    closeBtn.textContent = 'إغلاق';
    closeBtn.onclick = () => modal.remove();

    btnRow.append(dlBtn, closeBtn);
    inner.append(canvas, btnRow);
    modal.append(inner);
    modal.onclick = e => { if (e.target === modal) modal.remove(); };
    document.body.append(modal);
  }

  function addBackBtn(main, api, label = 'رجوع إلى زاد الذاكر') {
    const row = api.el('div', '', 'row', main);
    row.style.marginBottom = '10px';
    const b = api.el('button', '', 'btn secondary sm', row);
    b.type = 'button';
    b.append(api.svgIcon('back', 'icon-svg sm'), document.createTextNode(label));
    b.onclick = () => api.openTab('زاد');
  }

  function renderZadHub(main, api) {
    const { el, clearNode, storage, svgIcon, showToast, openTab } = api;
    clearNode(main);

    const wp = getSelectedWallpaper();
    const intro = el('div', '', 'card dhikr-summary', main);
    const head = el('div', '', 'title-inline', intro);
    head.append(svgIcon('sparkles', 'icon-svg lg'));
    el('h2', 'زاد الذاكر — أدواتك الإسلامية الشاملة', 'card-title mb-0', head);
    el('p', 'كل الأدوات أوفلاين وبدون إعلانات: التقويم الهجري، أسماء الله الحسنى، المتعقب اليومي، الأحاديث الموثقة، المساجد القريبة، وتفسير الأحلام التراثي.', 'muted mt-8 mb-0', intro);

    // Quick Photo Hadith/Ayah Widget Card
    const dayIdx = Math.floor(Date.now() / 86400000) % DAILY_AYAH_ACTIONS.length;
    const todayAyah = DAILY_AYAH_ACTIONS[dayIdx];
    const now12 = formatTime12(new Date().toTimeString().slice(0, 5));
    const widgetCard = el('section', '', 'card widget-preview', main);
    widgetCard.style.backgroundImage = `url("${wp.image}")`;
    el('span', `معاينة البطاقة اليومية • ${now12}`, 'widget-badge', widgetCard);
    el('div', todayAyah.ayah, 'widget-ayah', widgetCard);
    el('div', `${todayAyah.ref} — ${todayAyah.action}`, 'widget-action', widgetCard);
    const wRow = el('div', '', 'row mt-8', widgetCard);
    const cardBtn = el('button', 'تصدير كصورة فوتوغرافية', 'btn primary sm', wRow);
    cardBtn.type = 'button';
    cardBtn.onclick = () => openPhotoShareCard(todayAyah.ayah, `${todayAyah.ref} — ${todayAyah.action}`);
    const shareBtn = el('button', 'واتساب', 'btn sm widget-btn', wRow);
    shareBtn.type = 'button';
    shareBtn.onclick = () => shareOnWhatsApp(`${todayAyah.ayah} (${todayAyah.ref})\n${todayAyah.action}`);

    // Sub-tabs Grid (All requested new features front and center!)
    const grid = el('section', '', 'hub-grid mt-12', main);
    const items = [
      ['التقويم الهجري', 'هجري + ميلادي ومناسبات', 'clock', 'tone-sun', () => renderCalendarView(main, api)],
      ['أسماء الله الحسنى', 'لفظ الجلالة والـ 99 اسماً', 'sparkles', 'tone-gold', () => renderAsmaView(main, api)],
      ['المتعقب اليومي', 'صلوات • أذكار • ورد', 'check', 'tone-green', () => renderTrackerView(main, api)],
      ['الأحاديث الموثقة', 'صحيحة بمصادرها', 'book', 'tone-teal', () => renderHadithView(main, api)],
      ['المساجد القريبة', 'تحديد بالموقع GPS', 'mosque', 'tone-moon', () => renderMosquesView(main, api)],
      ['تفسير الأحلام', 'رموز تراثية عامة', 'moon', 'tone-slate', () => renderDreamsView(main, api)],
      ['معرض الخلفيات', 'صور حقيقية وثيمات', 'sun', 'tone-gold', () => renderGalleryView(main, api)],
      ['ورد على قد وقتك', '3 أو 10 دقايق', 'clock', 'tone-green', () => renderWerdView(main, api, 'short3')],
      ['فاتني الورد', 'تعويض سريع', 'reset', 'tone-sun', () => renderWerdView(main, api, 'missed')],
      ['أذكار حسب حالك', 'بالمصدر والمعنى', 'heart', 'tone-teal', () => renderMoodView(main, api)],
      ['دعاء المناسبات', 'رمضان • الجمعة', 'moon', 'tone-moon', () => renderOccasionsView(main, api)],
      ['نيتك وقائمة الدعاء', 'دعواتك اليوم', 'sparkles', 'tone-gold', () => renderIntentionDuaView(main, api)],
      ['صدقة جارية', 'إهداء لمتوفي', 'heart', 'tone-green', () => renderSadaqahView(main, api)],
      ['قضاء الصلاة والصيام', 'سجل محلي', 'check', 'tone-slate', () => renderQadaView(main, api)],
      ['حاسبة الزكاة', '2.5% أوفلاين', 'chart', 'tone-gold', () => renderZakatView(main, api)],
      ['وضع الشغل', 'تسبيح وبريك', 'beads', 'tone-teal', () => renderWorkModeView(main, api)],
      ['الورد بصوت بتحبه', 'ملف صوتي محلي', 'play', 'tone-moon', () => renderVoiceWerdView(main, api)],
      ['حصاد الأسبوع', 'ملخص 7 أيام', 'chart', 'tone-green', () => renderWeeklyHarvest(main, api)],
      ['الأذان والخلفيات', 'تنبيه + صوت مؤذن', 'bell', 'tone-sun', () => openTab('الصلاة')]
    ];

    for (const [title, sub, icon, tone, fn] of items) {
      const tile = el('button', '', 'hub-tile', grid);
      tile.type = 'button';
      const iw = el('div', '', `hub-icon-wrap ${tone}`, tile);
      iw.append(svgIcon(icon, 'icon-svg lg'));
      el('span', title, 'hub-title', tile);
      el('span', sub, 'hub-sub', tile);
      tile.onclick = fn;
    }

    // Modes & Performance Switches
    const modesCard = el('section', '', 'card compact mt-12', main);
    el('h2', 'أوضاع مخصصة وتوفير البطارية', 'card-title', modesCard);
    const addSwitch = (label, key, onToggle) => {
      const row = el('label', '', 'toggle-row', modesCard);
      el('span', label, '', row);
      const sw = el('span', '', 'switch', row);
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = !!storage.get(key, false);
      sw.append(inp);
      el('span', '', 'slider', sw);
      inp.onchange = () => {
        storage.set(key, inp.checked);
        onToggle(inp.checked);
      };
    };
    addSwitch('صوت خرز خفيف عند التسبيح', 'sebha_sound', on => showToast(on ? 'تم تفعيل صوت خرز السبحة' : 'تم كتم صوت الخرز'));
    addSwitch('وضع توفير البطارية (يوقف الحركة فقط)', 'battery_saver', on => {
      document.documentElement.setAttribute('data-battery', on ? 'true' : 'false');
      showToast(on ? 'تم تفعيل وضع توفير البطارية' : 'تم إعادة الحركة السينمائية');
    });
    addSwitch('وضع كبار السن (خط كبير وزر واضح)', 'senior_mode', on => {
      document.documentElement.setAttribute('data-senior', on ? 'true' : 'false');
      showToast(on ? 'تم تفعيل وضع كبار السن' : 'تم العودة للخط العادي');
    });
    addSwitch('تسبيح بزرار الصوت داخل التطبيق', 'volume_tasbih', on => {
      showToast(on ? 'فعّال أثناء فتح السبحة' : 'تم إيقاف تسبيح زر الصوت');
    });

    // Honest Transparency Note
    const noteCard = el('div', '', 'card compact mt-12', main);
    el('div', 'ملاحظة تقنية صريحة', 'fw-800', noteCard);
    el('p', 'ويدجت الشاشة الرئيسية والتطبيق مغلق يتطلب إعادة بناء تطبيق أندرويد (Native Kotlin/Jetpack Glance) ولا يدعمه المتصفح أو PWA وحده. كما تم تضمين باقة مختارة موثقة من الأحاديث الصحيحة بمصادرها لضمان الدقة الكاملة بدون اختلاق أي حديث.', 'muted mt-8 mb-0', noteCard);
  }

  // --- 1. Interactive Hijri + Gregorian Calendar ---
  function renderCalendarView(main, api) {
    const { el, clearNode } = api;
    clearNode(main);
    addBackBtn(main, api);

    const now = new Date();
    let viewYear = now.getFullYear();
    let viewMonth = now.getMonth();

    const hijriFmt = (() => {
      try {
        return new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
      } catch (_e) {
        return null;
      }
    })();
    const hijriTitleFmt = (() => {
      try {
        return new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { month: 'long', year: 'numeric' });
      } catch (_e) {
        return null;
      }
    })();
    const gregTitleFmt = new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' });

    const card = el('div', '', 'card', main);
    const draw = () => {
      clearNode(card);
      const refDate = new Date(viewYear, viewMonth, 1);
      const head = el('div', '', 'row-between', card);
      const prevBtn = el('button', '‹ السابق', 'btn secondary sm', head);
      prevBtn.type = 'button';
      const titleBox = el('div', '', 'text-center', head);
      el('div', gregTitleFmt.format(refDate), 'fw-800', titleBox);
      if (hijriTitleFmt) {
        el('div', hijriTitleFmt.format(new Date(viewYear, viewMonth, 15)), 'badge gold mt-8', titleBox);
      }
      const nextBtn = el('button', 'التالي ›', 'btn secondary sm', head);
      nextBtn.type = 'button';

      prevBtn.onclick = () => {
        viewMonth--;
        if (viewMonth < 0) { viewMonth = 11; viewYear--; }
        draw();
      };
      nextBtn.onclick = () => {
        viewMonth++;
        if (viewMonth > 11) { viewMonth = 0; viewYear++; }
        draw();
      };

      const dows = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
      const grid = el('div', '', 'cal-grid', card);
      dows.forEach(d => el('div', d, 'cal-dow', grid));

      const firstDow = refDate.getDay();
      const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
      for (let i = 0; i < firstDow; i++) el('div', '', 'cal-cell empty', grid);

      const eventsInMonth = [];
      for (let day = 1; day <= totalDays; day++) {
        const dt = new Date(viewYear, viewMonth, day);
        const isToday = dt.toDateString() === now.toDateString();
        let hDay = '';
        let matchedEv = null;
        if (hijriFmt) {
          const parts = hijriFmt.formatToParts(dt);
          const dPart = parts.find(p => p.type === 'day');
          const mPart = parts.find(p => p.type === 'month');
          hDay = dPart ? dPart.value : '';
          const hDayNum = Number(String(hDay).replace(/[^\d]/g, '')) || 0;
          const hMonNum = Number(String(mPart ? mPart.value : '').replace(/[^\d]/g, '')) || 0;
          // Arabic digits fallback conversion
          const arToEn = s => String(s || '').replace(/[٠-٩]/g, ch => '٠١٢٣٤٥٦٧٨٩'.indexOf(ch));
          const dd = Number(arToEn(dPart ? dPart.value : ''));
          const mm = Number(arToEn(mPart ? mPart.value : ''));
          if (typeof HIJRI_EVENTS !== 'undefined') {
            matchedEv = HIJRI_EVENTS.find(ev => ev.month === mm && ev.day === dd);
            if (matchedEv) eventsInMonth.push(`${day}: ${matchedEv.title}`);
          }
          if (!hDayNum && dd) hDay = String(dd);
          void hMonNum;
        }
        const cell = el('div', '', `cal-cell${isToday ? ' today' : ''}${matchedEv ? ' event' : ''}`, grid);
        el('span', String(day), 'cal-g', cell);
        if (hDay) el('span', `${hDay} هـ`, 'cal-h', cell);
      }

      const evWrap = el('div', '', 'mt-12', card);
      el('div', 'المناسبات الإسلامية في هذا الشهر:', 'fw-700', evWrap);
      if (eventsInMonth.length) {
        eventsInMonth.forEach(txt => el('div', `• ${txt}`, 'muted mt-8', evWrap));
      } else {
        el('div', 'لا توجد مناسبات كبرى مسجلة في هذا الشهر.', 'muted mt-8', evWrap);
      }
    };
    draw();

    const allEv = el('div', '', 'card compact', main);
    el('h3', 'أبرز المناسبات الهجرية السنوية', 'card-title', allEv);
    if (typeof HIJRI_EVENTS !== 'undefined') {
      HIJRI_EVENTS.forEach(ev => {
        el('div', `• ${ev.day}/${ev.month} هـ — ${ev.title}`, 'muted mt-8', allEv);
      });
    }
  }

  // --- 2. All 99 Names of Allah with concise explanations ---
  function renderAsmaView(main, api) {
    const { el, clearNode } = api;
    clearNode(main);
    addBackBtn(main, api);

    const head = el('div', '', 'card dhikr-summary', main);
    el('h2', 'أسماء الله الحسنى وشرحها', 'card-title', head);
    el('p', 'لفظ الجلالة والـ 99 اسماً الحسنى مع معنى مبسّط لكل اسم. اضغط على أي اسم لتصديره كبطاقة فوتوغرافية أو مشاركته.', 'muted mb-0', head);
    const search = el('input', '', 'search-input', head);
    search.type = 'search';
    search.placeholder = 'ابحث باسم أو معنى (مثال: الرزاق، اللطيف، المغفرة)...';

    const grid = el('div', '', 'asma-grid', main);
    const draw = q => {
      clearNode(grid);
      const list = (typeof ASMA_ALLAH !== 'undefined' ? ASMA_ALLAH : []).filter(([, name, mean]) => {
        if (!q) return true;
        return name.includes(q) || mean.includes(q);
      });
      list.forEach(([num, name, mean]) => {
        const c = el('button', '', 'asma-card', grid);
        c.type = 'button';
        el('div', num === 0 ? 'لفظ الجلالة' : `#${num}`, 'asma-num', c);
        el('div', name, 'asma-name', c);
        el('div', mean, 'asma-meaning', c);
        c.onclick = () => openPhotoShareCard(name, mean);
      });
    };
    search.oninput = () => draw(search.value.trim());
    draw('');
  }

  // --- 3. Daily Ibadah Tracker (المتعقب اليومي) ---
  function renderTrackerView(main, api) {
    const { el, clearNode, storage, haptic, showToast } = api;
    clearNode(main);
    addBackBtn(main, api);

    const tKey = `tracker_${api.todayKey()}`;
    const state = storage.get(tKey, {});
    const tasks = [
      ['fajr', 'صلاة الفجر'],
      ['dhuhr', 'صلاة الظهر'],
      ['asr', 'صلاة العصر'],
      ['maghrib', 'صلاة المغرب'],
      ['isha', 'صلاة العشاء'],
      ['morning_adhkar', 'أذكار الصباح'],
      ['evening_adhkar', 'أذكار المساء'],
      ['quran_page', 'ورد القرآن اليومي (صفحة على الأقل)'],
      ['salawat', 'الصلاة على النبي ﷺ'],
      ['sadaqah', 'صدقة أو كلمة طيبة']
    ];

    const summaryCard = el('div', '', 'card dhikr-summary', main);
    const listCard = el('div', '', 'card', main);

    const draw = () => {
      clearNode(summaryCard);
      clearNode(listCard);
      const done = tasks.filter(([k]) => !!state[k]).length;
      const pct = Math.round((done / tasks.length) * 100);
      el('h2', `المتعقب اليومي — ${done}/${tasks.length} (${pct}%)`, 'card-title', summaryCard);
      const track = el('div', '', 'progress-track', summaryCard);
      const fill = el('div', '', 'progress-fill', track);
      fill.style.width = `${pct}%`;
      el('p', done === tasks.length ? 'ما شاء الله! أتممت جميع أعمال اليوم بنجاح.' : 'تابع يومك بخطوات ثابتة وهادئة، وكل البيانات محفوظة على جهازك فقط.', 'muted mt-8 mb-0', summaryCard);

      tasks.forEach(([key, label]) => {
        const checked = !!state[key];
        const row = el('div', '', `tracker-row${checked ? ' checked' : ''}`, listCard);
        el('span', label, 'fw-700', row);
        const btn = el('button', checked ? 'تم ✓' : 'تحديد', 'tracker-btn', row);
        btn.type = 'button';
        btn.onclick = () => {
          state[key] = !state[key];
          storage.set(tKey, state);
          haptic(state[key] ? 'MEDIUM' : 'LIGHT');
          if (state[key] && tasks.every(([k]) => !!state[k])) showToast('أتممت المتعقب اليومي بالكامل ما شاء الله!');
          draw();
        };
      });
    };
    draw();
  }

  // --- 4. Verified Authentic Hadith Library ---
  function renderHadithView(main, api) {
    const { el, clearNode, showToast } = api;
    clearNode(main);
    addBackBtn(main, api);

    const head = el('div', '', 'card dhikr-summary', main);
    el('h2', 'الأحاديث النبوية الموثقة بمصادرها', 'card-title', head);
    el('p', 'مختارات صحيحة وموثقة من صحيح البخاري وصحيح مسلم وسنن أبي داود والترمذي بدون أي أحاديث مشكوك فيها أو غير موثقة.', 'muted mb-0', head);
    const search = el('input', '', 'search-input', head);
    search.type = 'search';
    search.placeholder = 'ابحث في نص الحديث أو الموضوع أو المصدر...';

    const wrap = el('div', '', '', main);
    const draw = q => {
      clearNode(wrap);
      const list = (typeof VERIFIED_HADITHS !== 'undefined' ? VERIFIED_HADITHS : []).filter(h => {
        if (!q) return true;
        return h.text.includes(q) || h.topic.includes(q) || h.source.includes(q) || h.lesson.includes(q);
      });
      if (!list.length) {
        el('div', 'لا توجد نتائج مطابقة للبحث.', 'card compact text-center muted', wrap);
        return;
      }
      list.forEach(h => {
        const c = el('div', '', 'card', wrap);
        const top = el('div', '', 'row-between', c);
        el('span', h.topic, 'badge gold', top);
        el('span', h.grade, 'badge ok', top);
        el('div', `«${h.text}»`, 'dhikr-text mt-8', c);
        const box = el('div', '', 'meaning-box mt-8', c);
        el('strong', 'الفائدة: ', '', box);
        box.append(document.createTextNode(h.lesson));
        el('div', `المصدر: ${h.source}`, 'muted mt-8', c);
        const row = el('div', '', 'row mt-8', c);
        const cardBtn = el('button', 'بطاقة صورة', 'btn primary sm', row);
        cardBtn.type = 'button';
        cardBtn.onclick = () => openPhotoShareCard(`«${h.text}»`, h.source);
        const wa = el('button', 'واتساب', 'btn secondary sm', row);
        wa.type = 'button';
        wa.onclick = () => shareOnWhatsApp(`«${h.text}»\nالمصدر: ${h.source}`);
        const cp = el('button', 'نسخ', 'btn secondary sm', row);
        cp.type = 'button';
        cp.onclick = () => navigator.clipboard && navigator.clipboard.writeText(`${h.text}\n(${h.source})`).then(() => showToast('تم نسخ الحديث والمصدر'));
      });
    };
    search.oninput = () => draw(search.value.trim());
    draw('');
  }

  // --- 5. Nearby Mosques (GPS + OpenStreetMap Overpass API) ---
  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function renderMosquesView(main, api) {
    const { el, clearNode, showToast } = api;
    clearNode(main);
    addBackBtn(main, api);

    const card = el('div', '', 'card dhikr-summary', main);
    el('h2', 'المساجد القريبة منك', 'card-title', card);
    el('p', 'يستخدم موقعك الحالي (GPS) للبحث عن أقرب المساجد عبر خرائط OpenStreetMap المفتوحة وفتح الاتجاهات على خرائط Google.', 'muted mb-0', card);
    const findBtn = el('button', 'تحديث والبحث عن أقرب المساجد', 'btn primary w-full mt-12', card);
    findBtn.type = 'button';
    const results = el('div', '', 'mt-12', main);

    const doSearch = () => {
      if (!navigator.geolocation) {
        clearNode(results);
        el('div', 'تحديد الموقع غير مدعوم على هذا المتصفح.', 'card compact muted', results);
        return;
      }
      clearNode(results);
      el('div', 'جاري تحديد موقعك والبحث عن المساجد القريبة...', 'card compact text-center muted', results);
      navigator.geolocation.getCurrentPosition(async pos => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        try {
          const query = `[out:json][timeout:12];(node["amenity"="place_of_worship"]["religion"="muslim"](around:2500,${lat},${lon});way["amenity"="place_of_worship"]["religion"="muslim"](around:2500,${lat},${lon}););out center 25;`;
          const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
          if (!res.ok) throw new Error('network');
          const json = await res.json();
          const list = (json.elements || [])
            .map(item => {
              const mLat = item.lat ?? (item.center && item.center.lat);
              const mLon = item.lon ?? (item.center && item.center.lon);
              if (mLat == null || mLon == null) return null;
              const name = (item.tags && (item.tags['name:ar'] || item.tags.name)) || 'مسجد قريب';
              return { name, lat: mLat, lon: mLon, dist: haversineKm(lat, lon, mLat, mLon) };
            })
            .filter(Boolean)
            .sort((a, b) => a.dist - b.dist);

          clearNode(results);
          if (!list.length) {
            el('div', 'لم يتم العثور على مساجد مسجلة خلال 2.5 كم — جرّب فتح خرائط Google مباشرة.', 'card compact muted', results);
            const gLink = el('a', 'البحث عن مساجد في خرائط Google', 'btn primary sm mt-8', results);
            gLink.href = `https://www.google.com/maps/search/mosque/@${lat},${lon},15z`;
            gLink.target = '_blank';
            gLink.rel = 'noopener noreferrer';
            return;
          }
          list.slice(0, 15).forEach(m => {
            const c = el('div', '', 'card compact', results);
            const top = el('div', '', 'row-between', c);
            el('span', m.name, 'fw-800', top);
            el('span', m.dist < 1 ? `${Math.round(m.dist * 1000)} م` : `${m.dist.toFixed(1)} كم`, 'badge gold', top);
            const go = el('a', 'فتح الاتجاهات على الخريطة', 'btn secondary sm mt-8', c);
            go.href = `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lon}`;
            go.target = '_blank';
            go.rel = 'noopener noreferrer';
          });
          showToast(`تم العثور على ${list.length} مسجد`);
        } catch (_e) {
          clearNode(results);
          el('div', 'تعذّر الاتصال بخدمة الخرائط (تحتاج إنترنت). يمكنك الفتح مباشرة على خرائط Google.', 'card compact muted', results);
          const gLink = el('a', 'فتح المساجد القريبة في خرائط Google', 'btn primary sm mt-8', results);
          gLink.href = `https://www.google.com/maps/search/mosque/@${lat},${lon},15z`;
          gLink.target = '_blank';
          gLink.rel = 'noopener noreferrer';
        }
      }, () => {
        clearNode(results);
        el('div', 'يرجى السماح بصلاحية الموقع GPS للعثور على أقرب المساجد.', 'card compact muted', results);
      }, { enableHighAccuracy: false, timeout: 10000 });
    };

    findBtn.onclick = doSearch;
    doSearch();
  }

  // --- 6. Classical Dream Symbols Reference (دليل تفسير الأحلام) ---
  function renderDreamsView(main, api) {
    const { el, clearNode } = api;
    clearNode(main);
    addBackBtn(main, api);

    const head = el('div', '', 'card dhikr-summary', main);
    el('h2', 'دليل رموز تفسير الأحلام التراثي', 'card-title', head);
    el('p', 'تنبيه مهم: هذه إشارات عامة مستخلصة من كتب التعبير التراثية وتختلف دلالتها باختلاف حال الرائي وظروفه، وليست فتوى أو حكماً قطعياً. عند الرؤيا المزعجة استعذ بالله ثلاثاً ولا تحدّث بها أحداً.', 'meaning-box mb-0', head);
    const search = el('input', '', 'search-input', head);
    search.type = 'search';
    search.placeholder = 'ابحث عن رمز (مثال: الماء، المطر، المسجد، القرآن)...';

    const wrap = el('div', '', '', main);
    const draw = q => {
      clearNode(wrap);
      const list = (typeof DREAM_SYMBOLS !== 'undefined' ? DREAM_SYMBOLS : []).filter(d => !q || d.symbol.includes(q) || d.meaning.includes(q));
      if (!list.length) {
        el('div', 'لم يتم العثور على هذا الرمز في الدليل المختصر.', 'card compact text-center muted', wrap);
        return;
      }
      list.forEach(d => {
        const c = el('div', '', 'card compact', wrap);
        el('span', d.symbol, 'badge gold', c);
        el('div', d.meaning, 'muted mt-8', c);
      });
    };
    search.oninput = () => draw(search.value.trim());
    draw('');
  }

  // --- 7. Real Photographic Wallpapers & Texture Themes Gallery ---
  function renderGalleryView(main, api) {
    const { el, clearNode, storage, showToast } = api;
    clearNode(main);
    addBackBtn(main, api);

    const c = el('div', '', 'card', main);
    el('h2', 'معرض الخلفيات الفوتوغرافية الحقيقية', 'card-title', c);
    el('p', 'اختر خلفية التطبيق والأذان (أو اتركها تلقائية تتغير مع كل فرض: فجر/ظهر/مغرب/عشاء).', 'muted', c);

    const autoBtn = el('button', 'تغيير تلقائي حسب وقت الصلاة', `btn sm w-full ${storage.get('adhan_wallpaper', 'auto') === 'auto' ? 'primary' : 'secondary'}`, c);
    autoBtn.type = 'button';
    autoBtn.onclick = () => {
      storage.set('adhan_wallpaper', 'auto');
      applyAmbientBackground();
      showToast('تم تفعيل التغيير التلقائي للخلفية حسب الفرض');
      renderGalleryView(main, api);
    };

    const grid = el('div', '', 'wp-grid', c);
    const saved = storage.get('adhan_wallpaper', 'auto');
    (typeof PHOTO_WALLPAPERS !== 'undefined' ? PHOTO_WALLPAPERS : []).forEach(wp => {
      const b = el('button', '', `wp-choice wp-${wp.id}${saved === wp.id ? ' active' : ''}`, grid);
      b.type = 'button';
      b.style.backgroundImage = `url("${wp.image}")`;
      el('span', wp.name, '', b);
      b.onclick = () => {
        storage.set('adhan_wallpaper', wp.id);
        applyAmbientBackground();
        showToast(`تم تطبيق خلفية: ${wp.name}`);
        renderGalleryView(main, api);
      };
    });

    const texCard = el('div', '', 'card compact', main);
    el('h3', 'خامات ومظاهر واقعية', 'card-title', texCard);
    const curTex = storage.get('texture_theme', 'emerald-night');
    const row = el('div', '', 'row mt-8', texCard);
    const themes = [
      ['emerald-night', 'ليل الحرم الزمردي'],
      ['marble', 'رخام وذهب فاتح'],
      ['andalus', 'قناديل وخشب دافئ']
    ];
    themes.forEach(([id, lbl]) => {
      const btn = el('button', lbl, `btn sm ${curTex === id ? 'primary' : 'secondary'}`, row);
      btn.type = 'button';
      btn.onclick = () => {
        storage.set('texture_theme', id);
        applyAmbientBackground();
        showToast(`تم تفعيل مظهر: ${lbl}`);
        renderGalleryView(main, api);
      };
    });
  }

  // --- Existing Zad sub-views preserved ---
  function renderWerdView(main, api, initialKey) {
    const { el, clearNode, storage, haptic, showToast } = api;
    clearNode(main);
    addBackBtn(main, api);

    const tabsRow = el('div', '', 'chip-strip', main);
    const makeChip = (key, label) => {
      const c = el('button', label, `chip${key === initialKey ? ' active' : ''}`, tabsRow);
      c.type = 'button';
      c.onclick = () => renderWerdView(main, api, key);
    };
    makeChip('short3', 'ورد 3 دقائق');
    makeChip('full10', 'ورد 10 دقائق');
    makeChip('missed', 'فاتني الورد');

    const plan = WERD_PLANS[initialKey] || WERD_PLANS.short3;
    const headCard = el('div', '', 'card dhikr-summary', main);
    el('h2', plan.title, 'card-title', headCard);
    el('p', plan.desc, 'muted mb-0', headCard);

    const storeKey = `werd_${api.todayKey()}_${initialKey}`;
    const progress = storage.get(storeKey, {});

    plan.items.forEach(([text, target, hint], idx) => {
      const card = el('div', '', 'card', main);
      el('div', text, 'dhikr-text', card);
      el('div', hint, 'muted mt-8', card);
      let left = typeof progress[idx] === 'number' ? Math.max(0, Math.min(target, progress[idx])) : target;
      const btn = el('button', left ? `اضغط للعد • المتبقي: ${left}` : 'تم بحمد الله ✓', 'count-btn mt-12 w-full', card);
      btn.type = 'button';
      card.classList.toggle('done', left <= 0);
      btn.onclick = () => {
        if (left <= 0) return;
        left--;
        progress[idx] = left;
        storage.set(storeKey, progress);
        api.incrementDhikr(1);
        haptic(left === 0 ? 'MEDIUM' : 'LIGHT');
        btn.textContent = left ? `اضغط للعد • المتبقي: ${left}` : 'تم بحمد الله ✓';
        card.classList.toggle('done', left <= 0);
        if (left === 0) showToast('أتممت الذكر ✓');
      };
    });
  }

  function renderMoodView(main, api) {
    const { el, clearNode, showToast } = api;
    clearNode(main);
    addBackBtn(main, api);
    el('h2', 'أذكار حسب حالك (بالمصدر والمعنى)', 'card-title', main);
    for (const item of MOOD_ADHKAR) {
      const c = el('div', '', 'card', main);
      const top = el('div', '', 'row-between', c);
      el('span', item.mood, 'badge gold', top);
      el('span', item.grade, 'badge ok', top);
      el('div', item.text, 'dhikr-text mt-8', c);
      const mBox = el('div', '', 'meaning-box mt-8', c);
      el('strong', 'المعنى بالعامية: ', '', mBox);
      mBox.append(document.createTextNode(item.meaning));
      el('div', `المصدر: ${item.source}`, 'muted mt-8', c);
      const row = el('div', '', 'row mt-8', c);
      const cardBtn = el('button', 'بطاقة صورة', 'btn primary sm', row);
      cardBtn.type = 'button';
      cardBtn.onclick = () => openPhotoShareCard(item.text, item.source);
      const wa = el('button', 'واتساب', 'btn secondary sm', row);
      wa.type = 'button';
      wa.onclick = () => shareOnWhatsApp(`${item.text}\n(${item.source})`);
      const cp = el('button', 'نسخ', 'btn secondary sm', row);
      cp.type = 'button';
      cp.onclick = () => (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(item.text).then(() => showToast('تم النسخ')) : showToast('النسخ غير مدعوم'));
    }
  }

  function renderOccasionsView(main, api) {
    const { el, clearNode, showToast } = api;
    clearNode(main);
    addBackBtn(main, api);
    el('h2', 'دعاء المناسبات', 'card-title', main);
    for (const d of OCCASION_DUAS) {
      const c = el('div', '', 'card', main);
      el('span', d.title, 'badge gold', c);
      el('div', d.text, 'dhikr-text mt-8', c);
      el('div', `المصدر: ${d.source}`, 'muted mt-8', c);
      const row = el('div', '', 'row mt-8', c);
      const wa = el('button', 'مشاركة واتساب', 'btn primary sm', row);
      wa.type = 'button';
      wa.onclick = () => shareOnWhatsApp(`${d.title}:\n${d.text}`);
      const cp = el('button', 'نسخ', 'btn secondary sm', row);
      cp.type = 'button';
      cp.onclick = () => (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(d.text).then(() => showToast('تم النسخ')) : showToast('النسخ غير مدعوم'));
    }
  }

  function renderIntentionDuaView(main, api) {
    const { el, clearNode, storage, showToast, sanitizeText } = api;
    clearNode(main);
    addBackBtn(main, api);

    const nKey = `intention_${api.todayKey()}`;
    const nCard = el('div', '', 'card', main);
    el('h2', 'نيتك النهارده', 'card-title', nCard);
    const nInput = el('input', '', 'w-full', nCard);
    nInput.type = 'text';
    nInput.maxLength = 160;
    nInput.placeholder = 'مثال: إني أشتغل بإتقان وأسعد أهلي وأتجنب الغيبة...';
    nInput.value = storage.get(nKey, '');
    const saveN = el('button', 'حفظ النية', 'btn primary sm mt-8', nCard);
    saveN.type = 'button';
    saveN.onclick = () => {
      storage.set(nKey, sanitizeText(nInput.value, 160));
      showToast('تم حفظ نية اليوم ✓');
    };

    const dCard = el('div', '', 'card', main);
    el('h2', 'قايمة ناس تدعي لهم', 'card-title', dCard);
    const form = el('form', '', 'row', dCard);
    const inp = el('input', '', 'spacer', form);
    inp.type = 'text';
    inp.maxLength = 100;
    inp.placeholder = 'اكتب الاسم والدعاء...';
    const add = el('button', 'إضافة', 'btn primary sm', form);
    add.type = 'submit';
    const listWrap = el('div', '', 'mt-12', dCard);

    const drawList = () => {
      clearNode(listWrap);
      const arr = Array.isArray(storage.get('dua_people_list', [])) ? storage.get('dua_people_list', []) : [];
      if (!arr.length) {
        el('div', 'لم تضف أسماء بعد.', 'muted text-center', listWrap);
        return;
      }
      arr.forEach((item, idx) => {
        const r = el('div', '', 'check-item row-between', listWrap);
        el('span', String(item), 'fw-700', r);
        const del = el('button', 'حذف', 'btn danger sm', r);
        del.type = 'button';
        del.onclick = () => {
          arr.splice(idx, 1);
          storage.set('dua_people_list', arr);
          drawList();
        };
      });
    };
    form.onsubmit = e => {
      e.preventDefault();
      const v = sanitizeText(inp.value, 100);
      if (!v) return;
      const arr = Array.isArray(storage.get('dua_people_list', [])) ? storage.get('dua_people_list', []) : [];
      arr.push(v);
      storage.set('dua_people_list', arr);
      inp.value = '';
      drawList();
      showToast('تمت الإضافة لقائمة الدعاء');
    };
    drawList();
  }

  function renderSadaqahView(main, api) {
    const { el, clearNode, storage, haptic, sanitizeText, showToast } = api;
    clearNode(main);
    addBackBtn(main, api);
    const state = storage.get('sadaqah_state', { name: '', count: 0 });

    const c = el('div', '', 'card', main);
    el('h2', 'صدقة جارية (إهداء ذكر لمتوفي)', 'card-title', c);
    const nameIn = el('input', '', 'w-full', c);
    nameIn.type = 'text';
    nameIn.maxLength = 100;
    nameIn.placeholder = 'اكتب اسم المتوفي (رحمه الله)...';
    nameIn.value = state.name || '';
    const saveName = el('button', 'حفظ الاسم', 'btn secondary sm mt-8', c);
    saveName.type = 'button';
    const countView = el('div', `${state.count} تسبيحة مهداة`, 'kpi-val text-center mt-12', c);
    const tap = el('button', 'سبحان الله وبحمده — إهداء (+1)', 'count-btn w-full mt-12', c);
    tap.type = 'button';
    saveName.onclick = () => {
      state.name = sanitizeText(nameIn.value, 100);
      storage.set('sadaqah_state', state);
      showToast('تم حفظ الاسم');
    };
    tap.onclick = () => {
      state.count = (Number(state.count) || 0) + 1;
      storage.set('sadaqah_state', state);
      api.incrementTasbih(1);
      haptic('LIGHT');
      countView.textContent = `${state.count} تسبيحة مهداة${state.name ? ' لروح ' + state.name : ''}`;
    };
    if (state.name) countView.textContent = `${state.count} تسبيحة مهداة لروح ${state.name}`;
  }

  function renderQadaView(main, api) {
    const { el, clearNode, storage } = api;
    clearNode(main);
    addBackBtn(main, api);
    const keys = [
      ['fajr', 'قضاء الفجر'],
      ['dhuhr', 'قضاء الظهر'],
      ['asr', 'قضاء العصر'],
      ['maghrib', 'قضاء المغرب'],
      ['isha', 'قضاء العشاء'],
      ['fast', 'قضاء الصيام (أيام)']
    ];
    const data = storage.get('qada_tracker', { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, fast: 0 });
    const c = el('div', '', 'card', main);
    el('h2', 'سجل قضاء الصلاة والصيام', 'card-title', c);
    el('p', 'تابع ما عليك أو ما قضيته محلياً على جهازك فقط.', 'muted', c);
    for (const [k, label] of keys) {
      const row = el('div', '', 'check-item row-between', c);
      el('span', label, 'fw-700', row);
      const ctrl = el('div', '', 'row', row);
      const minus = el('button', '−', 'btn secondary sm', ctrl);
      minus.type = 'button';
      const val = el('span', String(Math.max(0, Number(data[k]) || 0)), 'badge gold', ctrl);
      const plus = el('button', '+', 'btn primary sm', ctrl);
      plus.type = 'button';
      minus.onclick = () => {
        data[k] = Math.max(0, (Number(data[k]) || 0) - 1);
        val.textContent = String(data[k]);
        storage.set('qada_tracker', data);
      };
      plus.onclick = () => {
        data[k] = Math.max(0, (Number(data[k]) || 0) + 1);
        val.textContent = String(data[k]);
        storage.set('qada_tracker', data);
      };
    }
  }

  function renderZakatView(main, api) {
    const { el, clearNode } = api;
    clearNode(main);
    addBackBtn(main, api);
    const c = el('div', '', 'card', main);
    el('h2', 'حاسبة الزكاة (2.5%)', 'card-title', c);
    el('p', 'النصاب: قيمة 85 جرام ذهب عيار 24 بعد مرور عام هجري كامل. راجع جهة إفتائية للحالات الخاصة.', 'muted', c);

    const makeField = (label, placeholder, val) => {
      el('label', label, 'fw-700 mt-8', c);
      const i = el('input', '', 'w-full mt-8', c);
      i.type = 'number';
      i.min = '0';
      i.step = 'any';
      i.placeholder = placeholder;
      if (val) i.value = val;
      return i;
    };
    const cash = makeField('النقدية والمدخرات البنكية:', '0', '');
    const goldPrice = makeField('سعر جرام الذهب عيار 24 اليوم (بعملتك):', 'مثال: 4500', '');
    const debt = makeField('الديون الحالية المستحقة عليك:', '0', '0');
    const calc = el('button', 'احسب الزكاة', 'btn primary w-full mt-12', c);
    calc.type = 'button';
    const res = el('div', '', 'card compact mt-12 text-center hidden', c);

    calc.onclick = () => {
      const m = Math.max(0, Number(cash.value) || 0);
      const d = Math.max(0, Number(debt.value) || 0);
      const gp = Math.max(0, Number(goldPrice.value) || 0);
      const net = Math.max(0, m - d);
      const nisab = gp * 85;
      clearNode(res);
      res.classList.remove('hidden');
      if (gp <= 0) {
        el('div', 'أدخل سعر جرام الذهب عيار 24 لحساب النصاب بدقة.', 'muted', res);
        return;
      }
      el('div', `صافي المال الخاضع: ${net.toLocaleString('en-US')} • النصاب (85 جم): ${nisab.toLocaleString('en-US')}`, 'muted', res);
      if (net >= nisab) {
        const z = net * 0.025;
        el('div', `الزكاة الواجبة: ${z.toLocaleString('en-US', { maximumFractionDigits: 2 })}`, 'kpi-val mt-8', res);
      } else {
        el('div', 'لم يبلغ المال النصاب بعد — لا زكاة واجبة حالياً.', 'fw-700 mt-8', res);
      }
    };
  }

  function renderWorkModeView(main, api) {
    const { el, clearNode, haptic, showToast } = api;
    clearNode(main);
    addBackBtn(main, api);
    const c = el('div', '', 'card text-center', main);
    el('h2', 'وضع الشغل (تسبيح بالاهتزاز + تذكير البريك)', 'card-title', c);
    let count = 0;
    const tap = el('button', '0', 'sebha-btn', c);
    tap.type = 'button';
    tap.style.margin = '14px auto';
    tap.onclick = () => {
      count++;
      tap.textContent = String(count);
      api.incrementTasbih(1);
      haptic('LIGHT');
      if (api.storage.get('sebha_sound', true)) playBeadClick();
    };
    const row = el('div', '', 'row', c);
    row.style.justifyContent = 'center';
    const b1 = el('button', 'تذكير بريك بعد 30 د', 'btn primary sm', row);
    b1.type = 'button';
    b1.onclick = () => {
      showToast('تم ضبط تذكير استراحة الذكر بعد 30 دقيقة');
      setTimeout(() => {
        haptic('MEDIUM');
        playPrePrayerChime();
        showToast('حان وقت البريك — اذكر الله وصلِّ على النبي ﷺ');
      }, 30 * 60 * 1000);
    };
  }

  function renderVoiceWerdView(main, api) {
    const { el, clearNode, showToast } = api;
    clearNode(main);
    addBackBtn(main, api);
    const c = el('div', '', 'card', main);
    el('h2', 'الورد بصوت حد بتحبه', 'card-title', c);
    el('p', 'اختر تسجيلاً صوتياً من جهازك ليشتغل محلياً بدون رفعه على أي خادم.', 'muted', c);
    const f = el('input', '', 'file-input', c);
    f.type = 'file';
    f.accept = 'audio/*';
    const au = document.createElement('audio');
    au.controls = true;
    au.className = 'w-full mt-12 hidden';
    c.append(au);
    f.onchange = () => {
      const file = f.files && f.files[0];
      if (!file) return;
      au.src = URL.createObjectURL(file);
      au.classList.remove('hidden');
      au.play().catch(() => {});
      showToast('تم تحميل التسجيل محلياً');
    };
  }

  function renderWeeklyHarvest(main, api) {
    const { el, clearNode, storage } = api;
    clearNode(main);
    addBackBtn(main, api);
    const c = el('div', '', 'card', main);
    el('h2', 'حصاد الأسبوع (آخر 7 أيام)', 'card-title', c);
    const hist = storage.get('daily_activity_log', {});
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const val = Number(hist[key]) || 0;
      const pct = Math.min(100, Math.round((val / 100) * 100));
      const row = el('div', '', 'bar-row', c);
      const meta = el('div', '', 'bar-meta', row);
      el('span', key, '', meta);
      el('span', `${val} ذكر/تسبيحة`, '', meta);
      const tr = el('div', '', 'progress-track', row);
      const fl = el('div', '', 'progress-fill', tr);
      fl.style.width = `${pct}%`;
    }
  }

  window.RafiqFeatures = {
    formatTime12,
    getSelectedWallpaper,
    applyAmbientBackground,
    showAdhanOverlay,
    shareOnWhatsApp,
    openPhotoShareCard,
    playBeadClick,
    playPrePrayerChime,
    renderZadHub,
    renderCalendarView,
    renderAsmaView,
    renderTrackerView,
    renderHadithView,
    renderMosquesView,
    renderDreamsView,
    renderGalleryView
  };
})();
