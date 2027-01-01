// Extra interactive features module for Rafiq Aldhaker v3.0
(() => {
  'use strict';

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

  function getSelectedWallpaper() {
    const id = window.RafiqAPI.storage.get('adhan_wallpaper', 'emerald');
    return (ADHAN_WALLPAPERS || []).find(w => w.id === id) || ADHAN_WALLPAPERS[0];
  }

  function showAdhanOverlay(prayerTitle, hhmm) {
    const existing = document.getElementById('adhanOverlay');
    if (existing) existing.remove();

    const wp = getSelectedWallpaper();
    const overlay = document.createElement('div');
    overlay.id = 'adhanOverlay';
    overlay.className = `adhan-overlay ${wp.cls}`;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const inner = document.createElement('div');
    inner.className = 'adhan-overlay-inner';

    const moon = document.createElement('div');
    moon.className = 'adhan-emblem';
    moon.textContent = '🕌';

    const tag = document.createElement('div');
    tag.className = 'adhan-tag';
    tag.textContent = 'حان الآن موعد الأذان';

    const title = document.createElement('h2');
    title.className = 'adhan-prayer-title';
    title.textContent = prayerTitle;

    const timeEl = document.createElement('div');
    timeEl.className = 'adhan-time-12';
    timeEl.textContent = formatTime12(hhmm);

    const wpLabel = document.createElement('div');
    wpLabel.className = 'adhan-wp-sub';
    wpLabel.textContent = `خلفية: ${wp.name} • رفيق الذاكر`;

    const stopBtn = document.createElement('button');
    stopBtn.type = 'button';
    stopBtn.className = 'btn adhan-stop-btn';
    stopBtn.textContent = 'إيقاف الأذان وإغلاق';
    stopBtn.onclick = () => {
      try {
        if (window.RafiqAPI.stopAdhanAudio) window.RafiqAPI.stopAdhanAudio();
      } catch (_e) {}
      overlay.remove();
    };

    inner.append(moon, tag, title, timeEl, wpLabel, stopBtn);
    overlay.append(inner);
    document.body.append(overlay);
  }

  function shareOnWhatsApp(text) {
    const msg = `${text}\n\n— من تطبيق رفيق الذاكر`;
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function renderZadHub(main, api) {
    const { el, clearNode, storage, svgIcon, showToast, openTab } = api;
    clearNode(main);

    const intro = el('div', '', 'card dhikr-summary', main);
    const head = el('div', '', 'title-inline', intro);
    head.append(svgIcon('sparkles', 'icon-svg lg'));
    el('h2', 'زاد الذاكر — أدواتك اليومية', 'card-title mb-0', head);
    el('p', 'كل المميزات الإضافية تعمل أوفلاين بدون إعلانات ولا جمع بيانات، ومعروضة بنظام 12 ساعة (ص/م).', 'muted mt-8 mb-0', intro);

    // Quick Widget Preview Card
    const dayIdx = Math.floor(Date.now() / 86400000) % DAILY_AYAH_ACTIONS.length;
    const todayAyah = DAILY_AYAH_ACTIONS[dayIdx];
    const now12 = formatTime12(new Date().toTimeString().slice(0, 5));
    const widgetCard = el('section', '', `card widget-preview ${getSelectedWallpaper().cls}`, main);
    el('span', `معاينة الويدجت • ${now12}`, 'widget-badge', widgetCard);
    el('div', todayAyah.ayah, 'widget-ayah', widgetCard);
    el('div', `${todayAyah.ref} — ${todayAyah.action}`, 'widget-action', widgetCard);
    const wRow = el('div', '', 'row mt-8', widgetCard);
    const shareBtn = el('button', 'مشاركة على واتساب', 'btn sm widget-btn', wRow);
    shareBtn.type = 'button';
    shareBtn.onclick = () => shareOnWhatsApp(`${todayAyah.ayah} (${todayAyah.ref})\n${todayAyah.action}`);
    const copyW = el('button', 'نسخ البطاقة', 'btn sm widget-btn', wRow);
    copyW.type = 'button';
    copyW.onclick = () => (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(`${todayAyah.ayah} (${todayAyah.ref})\n${todayAyah.action}`).then(() => showToast('تم نسخ الآية والعمل')) : showToast('النسخ غير مدعوم'));

    // Senior Mode & Work Mode quick switches
    const modesCard = el('section', '', 'card compact', main);
    el('h2', 'أوضاع مخصصة', 'card-title', modesCard);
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
    addSwitch('وضع كبار السن (خط كبير وزر واضح)', 'senior_mode', on => {
      document.documentElement.setAttribute('data-senior', on ? 'true' : 'false');
      showToast(on ? 'تم تفعيل وضع كبار السن' : 'تم العودة للخط العادي');
    });
    addSwitch('تسبيح بزرار الصوت داخل التطبيق', 'volume_tasbih', on => {
      showToast(on ? 'فعّال أثناء فتح السبحة (على الأجهزة التي تدعم مفتاح الصوت)' : 'تم إيقاف تسبيح زر الصوت');
    });

    // Sub-tabs Grid
    const grid = el('section', '', 'hub-grid mt-12', main);
    const items = [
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
      ['خلفيات الأذان', '4 خلفيات إسلامية', 'bell', 'tone-sun', () => openTab('الصلاة')]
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

    // Honest Transparency Note about OS-native / server features
    const noteCard = el('div', '', 'card compact mt-12', main);
    el('div', 'ملاحظة تقنية صريحة', 'fw-800', noteCard);
    el('p', 'ميزات «الختمة الجماعية بين مستخدمين متعددين» تحتاج سيرفر مشترك، و«ويدجت شاشة أندرويد الرئيسية» و«الصامت التلقائي (DND)» و«زر الصوت أثناء قفل الشاشة» تتطلب إضافة Native Android Java/Kotlin منفصلة (حفظنا على تحديث التطبيق الحالي بدون حذف النسخة القديمة وبنفس توقيع الأمان).', 'muted mt-8 mb-0', noteCard);
  }

  function addBackBtn(main, api) {
    const row = api.el('div', '', 'row', main);
    row.style.marginBottom = '10px';
    const b = api.el('button', '', 'btn secondary sm', row);
    b.type = 'button';
    b.append(api.svgIcon('back', 'icon-svg sm'), document.createTextNode('رجوع إلى زاد الذاكر'));
    b.onclick = () => api.openTab('زاد');
  }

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
      const wa = el('button', 'واتساب', 'btn primary sm', row);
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
    el('p', 'النصاب: قيمة 85 جرام ذهب عيار 24 (حسب دار الإفتاء والجهات الموثوقة) بعد مرور عام هجري كامل. راجع جهة إفتائية للحالات الخاصة.', 'muted', c);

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
    };
    const row = el('div', '', 'row', c);
    row.style.justifyContent = 'center';
    const b1 = el('button', 'تذكير بريك بعد 30 د', 'btn primary sm', row);
    b1.type = 'button';
    b1.onclick = () => {
      showToast('تم ضبط تذكير استراحة الذكر بعد 30 دقيقة (أثناء فتح التطبيق)');
      setTimeout(() => {
        haptic('MEDIUM');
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
    showAdhanOverlay,
    shareOnWhatsApp,
    renderZadHub
  };
})();
