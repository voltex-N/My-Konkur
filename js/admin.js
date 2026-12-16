/* پنل مدیریت امیر */
window.NF = window.NF || {};
NF.admin = (() => {
  const d = NF.date, fa = d.fa;
  let unlocked = false, tab = 'report';
  const TABS = [['report','گزارش اعتبارسنجی'],['dates','تاریخ‌ها و برنامه'],['modules','پودمان‌ها'],['generals','دروس عمومی'],['messages','پیام‌ها'],['tips','نکته‌ها'],['status','وضعیت کارها'],['review','جمع‌بندی'],['backup','پشتیبان و امنیت']];
  const S = () => NF.store.data, esc = s => NF.app.esc(s), toast = (...a) => NF.app.toast(...a);
  const canWrite = () => { if (NF.store.previewDate != null) { toast('اول از حالت پیش‌نمایش تاریخ خارج شو.', 'bad'); return false; } return true; };
  const reportPlan = cfg => {
    let days = S().school.confirmed ? S().school.days : [];
    const a = d.parse(cfg.examStart), b = d.parse(cfg.examEnd);
    days = days.filter(n => n >= a && n <= b);
    if (days.length !== cfg.schoolDayCount) days = Array.from({ length: cfg.schoolDayCount }, (_, i) => a + i);
    return NF.planner.build(cfg, days);
  };
  function table(p) {
    const s = p.stats, dt = x => x != null ? d.long(x) : 'جا نمی‌شود';
    const rows = [
      ['روزهای مطالعه‌ی پودمان', fa(s.studyDays)], ['روزهای پودمان کامل', fa(s.fulls)], ['روزهای نیم‌پودمان', fa(s.halves)],
      ['جمع پودمان‌های برنامه‌ریزی‌شده', fa(s.modulesScheduled) + ' از ۸۵'], ['آزمون‌های هفتگی', fa(s.exams)],
      ['تاریخ پایان پودمان‌ها', dt(s.moduleEnd)], ['دروس عمومی در دوره‌ی امتحانات', fa(s.inPeriod)],
      ['دروس عمومی بعد از پودمان‌ها', fa(s.remaining)], ['تاریخ پایان آخرین درس عمومی', dt(s.generalEnd)],
      ['کل روزها از شروع تا جمع‌بندی', fa(s.daysBeforeReview)], ['روزهای حاشیه‌ی امن قبل از جمع‌بندی', s.buffer != null ? fa(s.buffer) : '—'],
      ['شروع جمع‌بندی (قفل)', d.long(p.review)], ['کنکور', d.long(p.konkur)]];
    return `<table>${rows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table>`;
  }
  function verdict(p) {
    return (p.feasible ? '<div class="notice card green">✓ همه‌ی ۸۵ پودمان و ۴۰ درس عمومی قبل از شروع جمع‌بندی تمام می‌شوند.</div>'
      : `<div class="notice card red"><b>⚠ برنامه شدنی نیست:</b><ul>${p.errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>`) +
      (p.notes.length ? `<div class="notice card orange"><ul>${p.notes.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>` : '');
  }
  function render(el) {
    if (!unlocked) {
      el.innerHTML = `<h1>پنل مدیریت امیر</h1><form class="card pin" id="pin-form"><label>رمز (پیش‌فرض: ۱۲۳۴)<input type="password" id="pin" inputmode="numeric" autocomplete="off"></label><button class="btn primary">ورود</button>
        <p class="muted">این رمز فقط یک قفلِ ظاهری سمت مرورگر است و احراز هویت امن نیست. هر کسی با دسترسی به این دستگاه می‌تواند آن را دور بزند.</p></form>`;
      el.querySelector('form').onsubmit = e => { e.preventDefault(); if (d.en(el.querySelector('#pin').value) === d.en(S().pin)) { unlocked = true; render(el); } else toast('رمز اشتباه است.', 'bad'); };
      return;
    }
    el.innerHTML = `<h1>پنل مدیریت امیر</h1><div class="tabs">${TABS.map(t => `<button class="btn ${t[0] === tab ? 'primary' : ''}" data-tab="${t[0]}">${t[1]}</button>`).join('')}</div><div id="tab"></div>`;
    el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(el); });
    views[tab](el.querySelector('#tab'), () => render(el));
  }
  function applyConfig(cfg, again) {
    if (!canWrite()) return;
    const sc = S().school, a = d.parse(cfg.examStart), b = d.parse(cfg.examEnd);
    if (sc.days.length && (sc.days.some(n => n < a || n > b) || sc.days.length !== cfg.schoolDayCount)) S().school = { days: [], confirmed: false };
    S().config = cfg; NF.store.save(); NF.examPeriod.reset(); NF.app.replan(); toast('اعمال شد.', 'good'); again();
  }
  const KIND = { full: 'پودمان کامل', half: 'نیم‌پودمان', exam: 'آزمون هفتگی' };
  const views = {
    report(el, again) {
      const cfg = S().config, p = reportPlan(cfg), orig = reportPlan({ ...cfg, adjustment: null }), props = NF.planner.proposals(cfg, S().school.confirmed ? S().school.days : Array.from({ length: cfg.schoolDayCount }, (_, i) => d.parse(cfg.examStart) + i));
      el.innerHTML = `${verdict(p)}<div class="card"><h3>برنامه‌ی فعال</h3>${S().school.confirmed ? '' : '<p class="muted">نسیم هنوز پنج روز امتحان را انتخاب نکرده؛ اعداد با فرض انتخاب هر پنج روزی در همان بازه درست‌اند.</p>'}${table(p)}</div>
      ${cfg.adjustment ? `<div class="card"><h3>برنامه‌ی اصلی (بدون اصلاح تأییدشده)</h3>${verdict(orig)}${table(orig)}<button class="btn warn" id="revert">لغو اصلاح و برگشت به برنامه‌ی اصلی</button></div>` : ''}
      ${!p.feasible ? `<div class="card"><h3>کمترین اصلاح‌های ممکن</h3><p class="muted">هیچ‌کدام بدون تأیید شما اعمال نمی‌شود. دوره‌ی سه‌ماهه‌ی جمع‌بندی دست نمی‌خورد.</p>${props.length ? props.map((x, i) => `<div class="proposal"><div><b>${x.label}</b><small>دلیل: ${p.errors.map(esc).join(' ')}<br>پایان جدید پودمان‌ها: ${d.long(x.plan.stats.moduleEnd)} · پایان جدید دروس عمومی: ${d.long(x.plan.stats.generalEnd)}</small></div><button class="btn primary" data-approve="${i}">تأیید و اعمال</button></div>`).join('') : '<p>با یک اصلاحِ تکی نمی‌شود برنامه را جا داد؛ تاریخ‌ها یا الگوی هفتگی را بازبینی کنید.</p>'}</div>` : ''}`;
      el.querySelectorAll('[data-approve]').forEach(b => b.onclick = () => { const x = props[b.dataset.approve]; if (confirm('این اصلاح اعمال شود؟\n' + x.label)) applyConfig({ ...cfg, adjustment: x.adjustment }, again); });
      const r = el.querySelector('#revert'); if (r) r.onclick = () => applyConfig({ ...cfg, adjustment: null }, again);
    },
    dates(el, again) {
      const c = S().config, order = [6, 0, 1, 2, 3, 4, 5];
      el.innerHTML = `<div class="card form"><h3>تاریخ‌ها (شمسی، مثل ۱۴۰۵/۰۹/۲۶)</h3>
        ${[['start','شروع برنامه'],['examStart','شروع امتحانات مدرسه'],['examEnd','پایان امتحانات مدرسه'],['konkur','تاریخ کنکور']].map(([k, l]) => `<label>${l}<input id="f-${k}" value="${fa(c[k])}" dir="ltr"></label>`).join('')}
        <p class="muted">شروع جمع‌بندی همیشه خودکار و دقیقاً سه ماه قبل از کنکور است و جداگانه قابل تغییر نیست.</p>
        <h3>الگوی هفتگی</h3>${order.map(i => `<label>${d.WEEKDAYS[i]}<select data-wd="${i}">${Object.entries(KIND).map(([v, l]) => `<option value="${v}" ${c.weekdays[i] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}
        <h3>اگر روزهای دوره‌ی امتحانات برای ۲۴ درس عمومی کم بود</h3>
        <label>روش<select id="f-mode"><option value="double" ${c.shortageMode === 'double' ? 'selected' : ''}>روز آخر بازه دو درس عمومی داشته باشد (۲۴ + ۱۶)</option><option value="carry" ${c.shortageMode === 'carry' ? 'selected' : ''}>درس کسری به بعد از پودمان‌ها برود (۲۳ + ۱۷)</option></select></label>
        <button class="btn primary" id="preview">محاسبه و پیش‌نمایش</button><div id="pv"></div></div>
        <div class="card"><h3>انتخاب روزهای امتحان</h3><p class="muted">${S().school.confirmed ? 'تأیید شده: ' + S().school.days.map(d.short).join('، ') : 'هنوز تأیید نشده.'}</p>${S().school.confirmed ? '<button class="btn warn" id="unlock">باز کردن قفل انتخاب روزها</button>' : ''}</div>
        <div class="card form"><h3>پیش‌نمایش سایت در یک تاریخ دیگر</h3><label>تاریخ<input id="f-preview" placeholder="۱۴۰۵/۱۰/۱۰" dir="ltr"></label><button class="btn" id="go-preview">نمایش</button><p class="muted">فقط برای تماشا؛ در این حالت هیچ وضعیتی ثبت نمی‌شود.</p></div>`;
      el.querySelector('#preview').onclick = () => {
        const cfg = { ...c, weekdays: [...c.weekdays], shortageMode: el.querySelector('#f-mode').value, adjustment: null };
        for (const k of ['start', 'examStart', 'examEnd', 'konkur']) {
          const n = d.parse(el.querySelector('#f-' + k).value);
          if (n == null) return toast('این تاریخ در تقویم وجود ندارد یا قالبش درست نیست: ' + el.querySelector('#f-' + k).value, 'bad');
          cfg[k] = d.iso(n);
        }
        el.querySelectorAll('[data-wd]').forEach(x => cfg.weekdays[x.dataset.wd] = x.value);
        if (d.parse(cfg.examEnd) - d.parse(cfg.examStart) + 1 < cfg.schoolDayCount) return toast('بازه‌ی امتحانات باید دست‌کم پنج روز باشد.', 'bad');
        const k = x => cfg.weekdays.filter(v => v === x).length;
        if (!k('full') && !k('half')) return toast('دست‌کم یک روز مطالعه لازم است.', 'bad');
        const now = reportPlan(c), next = reportPlan(cfg);
        const pace = k('full') !== 3 || k('half') !== 3 || k('exam') !== 1;
        el.querySelector('#pv').innerHTML = `${pace ? `<div class="notice card orange">⚠ این الگو با برنامه‌ی اصلی (۳ کامل + ۳ نیمه + ۱ آزمون، هفته‌ای ۴٫۵ پودمان) فرق دارد. حجم هفتگی جدید: ${fa(k('full') + k('half') / 2)} پودمان.</div>` : ''}
          ${verdict(next)}<div class="compare"><div><h4>فعلی</h4>${table(now)}</div><div><h4>بعد از تغییر</h4>${table(next)}</div></div><button class="btn primary" id="apply">تأیید می‌کنم، اعمال شود</button>`;
        el.querySelector('#apply').onclick = () => applyConfig(cfg, again);
      };
      const u = el.querySelector('#unlock'); if (u) u.onclick = () => { if (canWrite() && confirm('انتخاب روزها باز شود؟ نسیم باید دوباره تأیید کند.')) { S().school.confirmed = false; NF.store.save(); NF.examPeriod.reset(); NF.app.replan(); again(); } };
      el.querySelector('#go-preview').onclick = () => { const n = d.parse(el.querySelector('#f-preview').value); if (n == null) return toast('تاریخ نامعتبر است.', 'bad'); NF.store.setPreview(n); NF.app.replan(); location.hash = '#dashboard'; };
    },
    modules(el) {
      const list = S().modules || NF.data.modules;
      el.innerHTML = `<div class="card form"><h3>نام ۸۵ پودمان</h3>${list.map((m, i) => `<label>${fa(i + 1)} · ${NF.app.moduleGroup(i + 1).title}<input data-i="${i}" value="${esc(m.name)}"></label>`).join('')}<button class="btn primary sticky" id="save">ذخیره‌ی نام‌ها</button></div>`;
      el.querySelector('#save').onclick = () => {
        if (!canWrite()) return;
        const next = [...el.querySelectorAll('[data-i]')].map((x, i) => ({ group: list[i].group, name: x.value.trim() || list[i].name }));
        S().modules = next; if (NF.store.save()) toast('نام‌ها ذخیره شد.', 'good');
      };
    },
    generals(el) {
      const list = S().generals || NF.data.generals;
      el.innerHTML = `<div class="card form"><h3>نام و دسته‌ی ۴۰ درس عمومی</h3>${list.map((g, i) => `<label>${fa(i + 1)}<span class="pair"><input data-i="${i}" value="${esc(g.name)}"><select data-c="${i}">${NF.data.generalCategories.map(c => `<option ${c === g.category ? 'selected' : ''}>${c}</option>`).join('')}</select></span></label>`).join('')}<button class="btn primary sticky" id="save">ذخیره</button></div>`;
      el.querySelector('#save').onclick = () => {
        if (!canWrite()) return;
        S().generals = list.map((g, i) => ({ name: el.querySelector(`[data-i="${i}"]`).value.trim() || g.name, category: el.querySelector(`[data-c="${i}"]`).value }));
        if (NF.store.save()) toast('ذخیره شد.', 'good');
      };
    },
    messages: (el, again) => listEditor(el, again, 'messages', 'پیام‌های امیر'),
    tips: (el, again) => listEditor(el, again, 'tips', 'نکته‌های مطالعه'),
    status(el, again) {
      const P = reportPlan(S().config), open = NF.tasks.open();
      const rows = []; let doneCount = 0;
      for (const [n, day] of [...NF.app.plan.days].sort((a, b) => a[0] - b[0])) for (const t of day.tasks) {
        const st = NF.tasks.status(t); if (st === 'done') doneCount++;
        rows.push({ n, t, st });
      }
      el.innerHTML = `<div class="card"><h3>رفع نقص‌های باز (${fa(open.length)})</h3>${open.length ? `<ul class="list">${open.map(r => `<li class="row red">${d.long(r.date)} · ${esc(NF.tasks.title({ type: r.type, num: r.num, part: r.part, stage: 0 }))}</li>`).join('')}</ul>` : '<p class="muted">موردی نیست.</p>'}</div>
      <div class="card"><h3>اصلاح دستی وضعیت · انجام‌شده: ${fa(doneCount)}</h3><label class="inline">نمایش<select id="flt"><option value="all">همه</option><option value="done">انجام‌شده</option><option value="partial">ناقص</option><option value="none">ثبت‌نشده</option></select></label><div id="rows"></div></div>`;
      const draw = f => {
        const box = el.querySelector('#rows');
        box.innerHTML = rows.map((r, i) => f !== 'all' && NF.tasks.status(r.t) !== f ? '' : `<div class="status-row"><span>${d.short(r.n)} · ${esc(NF.tasks.title(r.t))}</span><select data-r="${i}" ${r.n > d.today() ? 'disabled' : ''}>${[['none','ثبت‌نشده'],['partial','ناقص'],['done','انجام‌شده']].map(([v, l]) => `<option value="${v}" ${NF.tasks.status(r.t) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`).join('') || '<p class="muted">موردی نیست.</p>';
        box.querySelectorAll('[data-r]').forEach(s => s.onchange = () => { const r = rows[s.dataset.r]; if (NF.tasks.force(r.t, r.n, s.value)) toast('وضعیت اصلاح شد.', 'good'); again(); });
      };
      el.querySelector('#flt').onchange = e => draw(e.target.value); draw('all');
    },
    review(el, again) {
      const r = S().review || NF.settings.review();
      el.innerHTML = `<div class="card form"><h3>کارهای روزانه‌ی دوره‌ی جمع‌بندی (هر خط یک کار)</h3>${r.map((x, i) => `<label>${NF.settings.stageTitles[i]}<textarea data-s="${i}" rows="6">${esc(x.join('\n'))}</textarea></label>`).join('')}<button class="btn primary" id="save">ذخیره</button></div>`;
      el.querySelector('#save').onclick = () => {
        if (!canWrite()) return;
        const next = [...el.querySelectorAll('[data-s]')].map(x => x.value.split('\n').map(s => s.trim()).filter(Boolean));
        if (next.some(x => !x.length)) return toast('هر مرحله دست‌کم یک کار لازم دارد.', 'bad');
        S().review = next; if (NF.store.save()) toast('ذخیره شد.', 'good');
      };
    },
    backup(el, again) {
      el.innerHTML = `<div class="card"><h3>خروجی گرفتن</h3><p class="muted">همه‌ی پیشرفت، نام‌ها، پیام‌ها و تنظیمات در یک فایل JSON.</p><button class="btn primary" id="export">دانلود فایل پشتیبان</button></div>
        <div class="card"><h3>بازیابی</h3><p class="muted">فایل اول بررسی می‌شود. قبل از جایگزینی، از داده‌ی فعلی یک نسخه‌ی ایمنی نگه داشته می‌شود.</p><input type="file" id="file" accept=".json,application/json">${NF.store.safety() ? '<p><button class="btn" id="undo">برگرداندن داده‌ی قبل از آخرین بازیابی/ریست</button></p>' : ''}</div>
        <div class="card form"><h3>تغییر رمز</h3><label>رمز جدید (دست‌کم ۴ رقم)<input id="newpin" type="password" inputmode="numeric"></label><button class="btn" id="savepin">ذخیره‌ی رمز</button><p class="muted">رمز سمت مرورگر، احراز هویت امن نیست.</p></div>
        <div class="card form danger"><h3>ریست برنامه</h3><label>برای تأیید بنویس: ریست<input id="resetword"></label><button class="btn warn" id="reset">پاک کردن همه‌چیز و شروع از نو</button></div>`;
      el.querySelector('#export').onclick = () => {
        const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(S(), null, 2)], { type: 'application/json' }));
        a.href = url; a.download = `nasims-future-backup-${d.iso(d.realToday()).replace(/\//g, '-')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      };
      const load = (data, msg) => { if (NF.store.replace(data)) { NF.examPeriod.reset(); NF.app.replan(); toast(msg, 'good'); again(); } };
      el.querySelector('#file').onchange = async e => {
        const f = e.target.files[0]; if (!f || !canWrite()) return; e.target.value = '';
        let data; try { data = JSON.parse(await f.text()); } catch { return toast('فایل JSON معتبر نیست. چیزی تغییر نکرد.', 'bad'); }
        const errs = NF.store.validate(data);
        if (errs.length) return toast(errs.join(' ') + ' چیزی تغییر نکرد.', 'bad');
        if (confirm('داده‌ی فعلی با محتوای این فایل جایگزین شود؟')) load(data, 'پشتیبان بازیابی شد.');
      };
      const u = el.querySelector('#undo'); if (u) u.onclick = () => { if (canWrite() && confirm('به داده‌ی قبلی برگردیم؟')) load(NF.store.safety(), 'برگشت انجام شد.'); };
      el.querySelector('#savepin').onclick = () => {
        if (!canWrite()) return;
        const v = d.en(el.querySelector('#newpin').value);
        if (!/^\d{4,}$/.test(v)) return toast('رمز باید دست‌کم ۴ رقم باشد.', 'bad');
        S().pin = v; if (NF.store.save()) toast('رمز عوض شد.', 'good');
      };
      el.querySelector('#reset').onclick = () => {
        if (!canWrite()) return;
        if (el.querySelector('#resetword').value.trim() !== 'ریست') return toast('برای تأیید، کلمه‌ی «ریست» را بنویس.', 'bad');
        if (confirm('همه‌ی پیشرفت پاک شود؟')) load(NF.store.fresh(), 'برنامه از نو شروع شد.');
      };
    }
  };
  function listEditor(el, again, key, title) {
    const list = [...(S()[key] || NF.data[key])];
    const commit = () => { S()[key] = list; if (NF.store.save()) toast('ذخیره شد.', 'good'); again(); };
    el.innerHTML = `<div class="card form"><h3>${title} (${fa(list.length)})</h3><label>مورد جدید<textarea id="new" rows="2"></textarea></label><button class="btn primary" id="add">افزودن</button></div>
      <div class="card">${list.map((t, i) => `<div class="edit-row"><textarea data-i="${i}" rows="2">${esc(t)}</textarea><div><button class="btn" data-save="${i}">ذخیره</button><button class="btn warn" data-del="${i}">حذف</button></div></div>`).join('')}</div>`;
    const check = (v, skip) => { if (!v) return 'متن خالی است.'; if (list.some((x, j) => j !== skip && x.trim() === v)) return 'این متن تکراری است.'; return null; };
    el.querySelector('#add').onclick = () => { if (!canWrite()) return; const v = el.querySelector('#new').value.trim().replace(/\s*\n\s*/g, ' '), e = check(v, -1); if (e) return toast(e, 'bad'); list.unshift(v); commit(); };
    el.querySelectorAll('[data-save]').forEach(b => b.onclick = () => { if (!canWrite()) return; const i = +b.dataset.save, v = el.querySelector(`[data-i="${i}"]`).value.trim(), e = check(v, i); if (e) return toast(e, 'bad'); list[i] = v; commit(); });
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (!canWrite()) return; if (list.length <= 2) return toast('دست‌کم دو مورد لازم است تا دو روز پشت سر هم تکراری نشود.', 'bad'); if (confirm('حذف شود؟')) { list.splice(+b.dataset.del, 1); commit(); } });
  }
  return { render };
})();
