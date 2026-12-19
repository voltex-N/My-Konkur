/* هسته‌ی برنامه: مسیریابی، داشبورد، برنامه‌ی مطالعاتی، دروس عمومی، رفع نقص‌ها */
window.NF = window.NF || {};
NF.app = (() => {
  const d = NF.date, fa = d.fa, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let plan = null;
  const moduleName = i => (NF.store.data.modules || NF.data.modules)[i - 1].name;
  const moduleGroup = i => NF.data.moduleGroups[i <= 40 ? 0 : i <= 65 ? 1 : 2];
  const general = i => (NF.store.data.generals || NF.data.generals)[i - 1];
  function replan() { plan = NF.planner.build(NF.store.data.config, NF.store.data.school.confirmed ? NF.store.data.school.days : []); }

  const ROUTES = [
    ['dashboard', 'داشبورد', '🏠', dashboard], ['calendar', 'تقویم', '🗓️', el => NF.calendar.render(el)],
    ['plan', 'برنامه مطالعاتی', '🧭', planPage], ['generals', 'دروس عمومی', '📖', generalsPage], ['notebook', 'دفتر یادداشت', '📒', el => NF.notebook.render(el)],
    ['incomplete', 'رفع نقص‌ها', '🩹', incompletePage], ['stats', 'آمار و پیشرفت', '📊', el => NF.progress.render(el)],
    ['messages', 'پیام‌های روزانه', '💌', el => NF.messages.render(el)], ['guide', 'راهنمای مسیر من', '💡', el => NF.guide.render(el)],
    ['admin', 'تنظیمات امیر', '⚙️', el => NF.admin.render(el)]
  ];
  const BOTTOM = ['dashboard', 'calendar', 'incomplete', 'stats'];
  const current = () => location.hash.slice(1) || 'dashboard';

  function nav() {
    const open = NF.tasks.open().length;
    const link = ([id, t, i]) => `<a href="#${id}" class="${id === current() ? 'active' : ''}"><i>${i}</i><span>${t}</span>${id === 'incomplete' && open ? `<em>${fa(open)}</em>` : ''}</a>`;
    $('#side-nav').innerHTML = ROUTES.map(link).join('');
    $('#bottom-nav').innerHTML = ROUTES.filter(r => BOTTOM.includes(r[0])).map(link).join('') +
      `<button type="button" id="more-btn" class="${BOTTOM.includes(current()) ? '' : 'active'}"><i>☰</i><span>بیشتر</span></button>`;
    $('#more-menu').innerHTML = ROUTES.filter(r => !BOTTOM.includes(r[0])).map(link).join('');
    $('#more-btn').onclick = () => { $('#more-menu').hidden = !$('#more-menu').hidden; };
    const items = NF.notify.items();
    $('#bell-count').textContent = fa(items.length); $('#bell-count').hidden = !items.length;
    $('#bell-menu').innerHTML = (items.length ? items.map(x => `<a href="${x.href}"><i>${x.icon}</i><span>${esc(x.text)}</span></a>`).join('') : '<p class="muted">اعلانی نیست.</p>') +
      ('Notification' in window ? (Notification.permission === 'granted' && NF.store.data.notif.browser ? '<p class="muted">اعلان مرورگر فعال است.</p>' : '<button class="btn" id="enable-notif">فعال کردن اعلان مرورگر</button>') : '<p class="muted">این مرورگر از اعلان پشتیبانی نمی‌کند.</p>');
    const b = $('#enable-notif');
    if (b) b.onclick = async () => { const r = await NF.notify.enable(); toast(r === 'granted' ? 'اعلان‌ها فعال شد.' : 'اجازه‌ی اعلان داده نشد. از تنظیمات مرورگر می‌توانی فعالش کنی.', r === 'granted' ? 'good' : 'bad'); nav(); };
  }
  function render() {
    const r = current() === 'exams' ? ['exams', '', '', el => NF.examPeriod.render(el)] : ROUTES.find(x => x[0] === current()) || ROUTES[0];
    nav(); r[3]($('#view'));
    const b = $('#banner'), msgs = [];
    if (NF.store.problem) msgs.push(esc(NF.store.problem));
    if (NF.store.previewDate != null) msgs.push(`حالت پیش‌نمایش: ${d.long(d.today())} (فقط تماشا، چیزی ثبت نمی‌شود) <button class="btn" id="exit-preview">خروج</button>`);
    b.innerHTML = msgs.map(m => `<div>${m}</div>`).join(''); b.hidden = !msgs.length;
    const x = $('#exit-preview'); if (x) x.onclick = () => { NF.store.setPreview(null); render(); };
  }

  function toast(text, kind = '') {
    const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = text;
    $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3500);
  }
  function celebrate() {
    const c = document.createElement('div'); c.className = 'celebrate';
    c.innerHTML = '<b>✓</b>' + Array.from({ length: 28 }, (_, i) => `<i style="--a:${i * 12.86}deg;--d:${110 + i % 4 * 35}px;--h:${185 + i % 6 * 22}"></i>`).join('');
    document.body.appendChild(c); setTimeout(() => c.remove(), 1500);
  }
  function ring(p) {
    return `<div class="ring" style="--p:${p}"><span>${fa(p > 0 && p < 10 ? p.toFixed(1).replace('.', '٫') : Math.floor(p))}٪</span></div>`;
  }

  function taskRow(t, date) {
    const st = NF.tasks.status(t), today = d.today();
    let act = '';
    if (st === 'done') act = '<span class="badge green">انجام شد ✓</span>';
    else if (st === 'partial') {
      const rec = NF.tasks.open().find(r => r.type === t.type && (t.type === 'module' ? r.units.some(u => t.units.includes(u)) : r.taskId === t.id));
      act = `<span class="badge yellow">ناقص</span>${rec ? `<button class="btn good" data-resolve="${rec.id}">رفع نقص انجام شد</button>` : ''}`;
    } else if (date > today) act = '<span class="badge blue">پیش رو</span>';
    else act = `<button class="btn good" data-done="${t.id}" data-date="${date}">مطالعه شد</button><button class="btn warn" data-partial="${t.id}" data-date="${date}">ناقص مطالعه شد</button>`;
    let steps = '';
    if (t.type === 'module') steps = `<ol><li>مطالعه ${esc(NF.tasks.title(t))}</li><li>حل تست‌های ${esc(NF.tasks.title(t))}</li></ol>`;
    else if (t.type === 'review') steps = `<ol>${(NF.store.data.review || NF.settings.review())[t.stage].map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;
    return `<div class="task ${st}"><div><small>${esc(NF.tasks.subject(t))}</small><h4>${esc(NF.tasks.title(t))}</h4>${steps}</div><div class="actions">${act}</div></div>`;
  }
  function dayBody(n) {
    const day = plan.days.get(n);
    if (!day) return `<p class="muted">${n < plan.start ? `برنامه از ${d.long(plan.start)} شروع می‌شود.` : 'مسیر کنکور به پایان رسیده. خسته نباشی نسیم.'}</p>`;
    if (day.phase === 'konkur') return '<p class="big">🌟 روز کنکور. نفس عمیق بکش نسیم، تو آماده‌ای.</p>';
    if (day.phase === 'pending') return '<p>برای دیدن برنامه‌ی دی‌ماه، اول پنج روز امتحانات مدرسه را انتخاب کن.</p><a class="btn primary" href="#exams" data-close>انتخاب روزها</a>';
    if (!day.tasks.length) return '<p class="muted">برای این روز کاری برنامه‌ریزی نشده. وقت مرور آزاد یا رفع نقص‌هاست.</p>';
    return day.tasks.map(t => taskRow(t, n)).join('');
  }
  function openDay(n) {
    const m = $('#modal'), recs = NF.tasks.open().filter(r => r.date === n);
    m.innerHTML = `<div class="sheet card"><div class="sheet-head"><h3>${d.WEEKDAYS[d.weekday(n)]} ${d.long(n)}</h3><button class="btn" data-close>بستن</button></div>${dayBody(n)}
      ${recs.length ? `<p class="muted">این روز ${fa(recs.length)} رفع نقص باز دارد.</p>` : ''}</div>`;
    m.dataset.day = n; m.hidden = false;
  }
  function closeModal() { $('#modal').hidden = true; delete $('#modal').dataset.day; }

  function unlogged() {
    const out = [], t = d.today();
    for (let n = plan.start; n < Math.min(t, plan.review); n++) {
      const day = plan.days.get(n);
      (day ? day.tasks : []).forEach(k => { if (['module', 'general', 'weekly'].includes(k.type) && NF.tasks.status(k) === 'none') out.push([n, k]); });
    }
    return out;
  }
  function dashboard(el) {
    const t = d.today(), left = plan.konkur - t, s = NF.progress.compute(), open = NF.tasks.open(), miss = unlogged();
    const day = plan.days.get(t), S = NF.store.data;
    let exam = '';
    if (!S.school.confirmed && t <= plan.examEnd) {
      if (t >= plan.examStart) exam = '<section id="exam-inline"></section>';
      else exam = `<div class="card notice orange"><p>امتحانات دی از ${d.long(plan.examStart)} شروع می‌شه. اگه روزهای آمادگی‌ت رو می‌دونی، از الان انتخابشون کن.</p><a class="btn" href="#exams">انتخاب پنج روز</a></div>`;
    }
    el.innerHTML = `
      <header class="hero card">
        <div><p class="eyebrow">${d.WEEKDAYS[d.weekday(t)]}</p><h1>امروز ${d.long(t)}</h1><p class="slogan">«آینده منتظر ساخته شدن نیست، منتظر سازنده‌هاشه!»</p></div>
        <div class="count-box"><b>${left >= 0 ? fa(left) : '✓'}</b><span>${left > 0 ? 'روز تا کنکور' : left === 0 ? 'امروز کنکوره' : 'کنکور تموم شد'}</span></div>
      </header>
      ${open.length ? `<a class="card notice red" href="#incomplete">نسیم، هنوز چند بخش از برنامه قبلیت باقی مونده. <b>(${fa(open.length)} مورد)</b></a>` : ''}
      ${day && day.phase === 'pending' ? '' : exam}
      <div class="grid">
        <section class="card span2"><h2>برنامه امروز نسیم</h2>${day && day.phase === 'pending' ? '<section id="exam-inline"></section>' : dayBody(t)}</section>
        <section class="card center"><h3>پیشرفت کلی</h3>${ring(s.percent)}<p class="muted">${fa(s.modules)} از ۸۵ پودمان · ${fa(s.generals)} از ۴۰ درس عمومی</p></section>
        <section class="card msg"><h3>💌 پیام امروز از امیر</h3><p>${esc(NF.messages.forDay(t))}</p></section>
        <section class="card msg"><h3>💡 نکته امروز برای مطالعه بهتر</h3><p>${esc(NF.tips.forDay(t))}</p></section>
        <section class="card"><h3>🩹 کارهای ناقص</h3>${open.length ? `<ul class="list">${open.slice(0, 4).map(r => `<li class="row red">${esc(NF.tasks.title(recTask(r)))} <small>${d.short(r.date)}</small></li>`).join('')}</ul><a class="btn" href="#incomplete">مشاهده‌ی همه</a>` : '<p class="muted">هیچ نقصی باز نیست. عالی!</p>'}</section>
        ${NF.notebook.reminders().length ? `<section class="card"><h3>📌 یادآوری‌ها</h3><ul class="list">${NF.notebook.reminders().slice(0, 4).map(r => `<li class="row orange"><span dir="auto" class="pre">${esc(r.text)}</span></li>`).join('')}</ul><a class="btn" href="#notebook">دفتر یادداشت</a></section>` : ''}
        ${miss.length ? `<section class="card span2"><h3>روزهای قبل که هنوز ثبت نشدن (${fa(miss.length)})</h3><p class="muted">اگه خوندی تیک بزن، اگه نه «ناقص» بزن تا بره توی رفع نقص‌ها.</p><ul class="list">${miss.slice(0, 8).map(([n, k]) => `<li class="row"><span>${d.short(n)} · ${esc(NF.tasks.title(k))}</span><button class="btn" data-open="${n}">ثبت</button></li>`).join('')}</ul></section>` : ''}
      </div>`;
    const slot = el.querySelector('#exam-inline'); if (slot) NF.examPeriod.render(slot);
  }
  const recTask = r => ({ type: r.type, id: r.taskId, num: r.num, part: r.part, units: r.units, stage: (plan.days.get(r.date) || {}).stage || 0 });

  function planPage(el) {
    const s = plan.stats, t = d.today();
    let html = '', month = null, buf = '';
    const flush = () => { if (month) html += `<details class="card month" ${month.open ? 'open' : ''}><summary>${month.name}</summary><ul class="list">${buf}</ul></details>`; buf = ''; };
    const tj = d.fromNum(Math.max(t, plan.start));
    for (let n = plan.start; n <= plan.konkur; n++) {
      const j = d.fromNum(n);
      if (!month || month.m !== j.m || month.y !== j.y) { flush(); month = { m: j.m, y: j.y, name: `${d.MONTHS[j.m - 1]} ${fa(j.y)}`, open: j.m === tj.m && j.y === tj.y }; }
      const day = plan.days.get(n), c = NF.calendar.classify(n).c;
      let txt = day.tasks.map(k => esc(NF.tasks.title(k))).join(' + ') || { konkur: '🌟 کنکور', pending: 'در انتظار انتخاب روزهای امتحان', buffer: 'روز آزاد' }[day.phase] || '—';
      buf += `<li class="row click ${c} ${n === t ? 'now' : ''}" data-open="${n}"><span class="date">${d.WEEKDAYS[d.weekday(n)]} ${fa(j.d)}</span><span>${txt}</span></li>`;
    }
    flush();
    el.innerHTML = `<h1>برنامه مطالعاتی</h1>
      <div class="stats">
        <div class="card stat"><b>${s.moduleEnd != null ? d.short(s.moduleEnd) : '—'}</b><span>پایان ۸۵ پودمان</span></div>
        <div class="card stat"><b>${s.generalEnd != null ? d.short(s.generalEnd) : '—'}</b><span>پایان ۴۰ درس عمومی</span></div>
        <div class="card stat"><b>${d.short(plan.review)}</b><span>شروع جمع‌بندی سه‌ماهه</span></div>
        <div class="card stat"><b>${d.short(plan.konkur)}</b><span>کنکور</span></div>
      </div>${html}`;
  }
  function generalsPage(el) {
    const S = NF.store.data, t = d.today(), dates = {};
    for (const [n, day] of plan.days) day.tasks.forEach(k => { if (k.type === 'general') dates[k.num] = [n, k]; });
    let done = 0, cur = null, rows = '';
    for (let i = 1; i <= 40; i++) {
      const rec = dates[i], st = S.tasks['g:' + i] ? S.tasks['g:' + i].s : 'none', g = general(i);
      if (st === 'done') done++; else if (!cur && st === 'none') cur = i;
      if (i === 1) rows += `<h3>دوره‌ی امتحانات دی (${fa(plan.stats.inPeriod)} درس)</h3>`;
      if (i === plan.stats.inPeriod + 1) rows += `<h3>بعد از پایان پودمان‌ها (${fa(plan.stats.remaining)} درس)</h3>`;
      const lab = { done: ['green', 'انجام شد'], partial: ['yellow', 'ناقص'], none: ['blue', 'انجام نشده'] }[st];
      rows += `<div class="lesson ${rec ? 'click' : ''}" ${rec ? `data-open="${rec[0]}"` : ''}><b>${fa(i)}</b><span>${esc(g.name)}<small>${esc(g.category)} · ${rec ? d.short(rec[0]) : 'بعد از انتخاب روزها'}</small></span><em class="badge ${lab[0]}">${lab[1]}</em></div>`;
    }
    el.innerHTML = `<h1>دروس عمومی</h1>
      <div class="stats">
        <div class="card stat"><b>${fa(done)}</b><span>تکمیل‌شده از ۴۰</span></div>
        <div class="card stat"><b>${fa(40 - done)}</b><span>باقی‌مانده</span></div>
        <div class="card stat"><b class="sm">${cur ? esc(general(cur).name) : '—'}</b><span>درس فعلی</span></div>
        <div class="card stat"><b>${plan.stats.generalEnd != null ? d.short(plan.stats.generalEnd) : '—'}</b><span>تاریخ تخمینی پایان</span></div>
      </div>
      <div class="card"><div class="prog"><div class="prog-top"><span>درصد پیشرفت</span><span>${fa(Math.floor(done / 40 * 100))}٪</span></div><div class="track"><i style="width:${done / 40 * 100}%"></i></div></div>
      <p class="muted">روزهای آمادگی امتحانات مدرسه جزو این ۴۰ درس نیستند.</p></div>
      <div class="card">${rows}</div>`;
  }
  function incompletePage(el) {
    const open = NF.tasks.open(), res = NF.tasks.resolved();
    el.innerHTML = `<h1>رفع نقص‌ها</h1>
      <p class="muted">${open.length ? `${fa(open.length)} مورد باز است. برنامه‌ی روزهای بعد به خاطر این‌ها عقب نمی‌افتد.` : 'هیچ مورد بازی نداری.'}</p>
      ${open.map(r => `<div class="card task partial"><div><small>تاریخ اصلی: ${d.long(r.date)} · ${esc(NF.tasks.subject(recTask(r)))}</small><h4>${esc(NF.tasks.title(recTask(r)))}</h4>${r.note ? `<p class="note">${esc(r.note)}</p>` : ''}</div><div class="actions"><button class="btn good" data-resolve="${r.id}">رفع نقص انجام شد</button></div></div>`).join('')}
      ${res.length ? `<h3>رفع‌شده‌ها (${fa(res.length)})</h3>${res.map(r => `<div class="card task done"><div><small>تاریخ اصلی: ${d.long(r.date)} · رفع‌شده در ${d.long(r.resolvedAt)}</small><h4>${esc(NF.tasks.title(recTask(r)))}</h4></div></div>`).join('')}` : ''}`;
  }

  function refresh() {
    const open = $('#modal').dataset.day; render(); if (open) openDay(+open);
  }
  function findTask(id, date) { return (plan.days.get(date) || { tasks: [] }).tasks.find(t => t.id === id); }
  function onClick(e) {
    if (!e.target.closest('#bell, #bell-menu')) $('#bell-menu').hidden = true;
    if (!e.target.closest('#more-btn')) $('#more-menu').hidden = true;
    if (e.target.id === 'modal' || e.target.closest('[data-close]')) return closeModal();
    const b = e.target.closest('[data-done],[data-partial],[data-resolve],[data-open]');
    if (!b) return;
    if (b.dataset.open) return openDay(+b.dataset.open);
    if (b.dataset.resolve) {
      if (NF.tasks.resolve(b.dataset.resolve)) { toast('نقص رفع شد. دمت گرم نسیم.', 'good'); celebrate(); refresh(); }
      return;
    }
    const date = +b.dataset.date, t = findTask(b.dataset.done || b.dataset.partial, date);
    if (!t) return;
    if (b.dataset.done) {
      if (NF.tasks.complete(t, date)) { toast('آفرین نسیم! یک قدم دیگه به هدفت نزدیک شدی.', 'good'); celebrate(); refresh(); }
    } else {
      const note = prompt('چه بخشی باقی موند؟ (اختیاری)', '');
      if (note === null) return;
      if (NF.tasks.partial(t, date, note.trim())) { toast('ثبت شد و رفت توی رفع نقص‌ها. برنامه‌ی فردا سر جاشه.'); refresh(); }
    }
  }
  function init() {
    replan();
    document.addEventListener('click', onClick);
    $('#bell').onclick = () => { $('#bell-menu').hidden = !$('#bell-menu').hidden; };
    window.addEventListener('hashchange', () => { closeModal(); render(); window.scrollTo(0, 0); });
    window.addEventListener('storage', () => { NF.store.load(); replan(); render(); });
    let last = d.today();
    const tick = () => { if (d.today() !== last) { last = d.today(); replan(); render(); NF.notify.daily(); } };
    setInterval(tick, 60000); document.addEventListener('visibilitychange', tick);
    render(); NF.notebook.onOpen();
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').then(() => NF.notify.daily()).catch(() => {});
    else NF.notify.daily();
  }
  document.addEventListener('DOMContentLoaded', init);
  return { get plan() { return plan; }, replan, render, toast, ring, esc, openDay, moduleName, moduleGroup, general };
})();
