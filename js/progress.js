/* آمار: همه از داده‌ی ذخیره‌شده محاسبه می‌شود. */
window.NF = window.NF || {};
NF.progress = (() => {
  function compute() {
    const S = NF.store.data, P = NF.app.plan;
    const groups = NF.data.moduleGroups.map(g => ({ ...g, done: 0 }));
    let modules = 0, units = 0;
    for (let i = 1; i <= 85; i++) {
      const u = [1, 2].filter(k => S.units[`${i}.${k}`] && S.units[`${i}.${k}`].s === 'done').length;
      units += u;
      if (u === 2) { modules++; groups[i <= 40 ? 0 : i <= 65 ? 1 : 2].done++; }
    }
    let generals = 0;
    for (let i = 1; i <= 40; i++) if (S.tasks['g:' + i] && S.tasks['g:' + i].s === 'done') generals++;
    let studyDays = 0, weeklyDone = 0, weeklyTotal = 0;
    for (const [, day] of P.days) {
      const study = day.tasks.filter(t => t.type === 'module' || t.type === 'general');
      if (study.length && study.every(t => NF.tasks.status(t) === 'done')) studyDays++;
      for (const t of day.tasks) if (t.type === 'weekly') { weeklyTotal++; if (NF.tasks.status(t) === 'done') weeklyDone++; }
    }
    return { modules, units, generals, groups, studyDays, weeklyDone, weeklyTotal,
      open: NF.tasks.open().length, resolved: NF.tasks.resolved().length,
      percent: (units / 2 + generals) / 125 * 100 };
  }
  function render(el) {
    const s = compute(), fa = NF.date.fa;
    const stat = (v, l) => `<div class="card stat"><b>${fa(v)}</b><span>${l}</span></div>`;
    const bar = (l, a, b) => `<div class="prog"><div class="prog-top"><span>${l}</span><span>${fa(a)} از ${fa(b)} · ${fa(Math.floor(a / b * 100))}٪</span></div><div class="track"><i style="width:${a / b * 100}%"></i></div></div>`;
    el.innerHTML = `<h1>آمار و پیشرفت</h1>
      <div class="card ring-card">${NF.app.ring(s.percent)}<div><h3>پیشرفت کلی</h3><p class="muted">از مجموع ۱۲۵ واحد (۸۵ پودمان + ۴۰ درس عمومی). هر نیم‌پودمان انجام‌شده نصف واحد حساب می‌شود.</p></div></div>
      <div class="stats">
        ${stat(85, 'کل پودمان‌ها')}${stat(s.modules, 'پودمان تکمیل‌شده')}${stat(85 - s.modules, 'پودمان باقی‌مانده')}
        ${stat(40, 'کل دروس عمومی')}${stat(s.generals, 'درس عمومی تکمیل‌شده')}${stat(40 - s.generals, 'درس عمومی باقی‌مانده')}
        ${stat(s.studyDays, 'روز مطالعه‌ی کامل‌شده')}${stat(s.weeklyDone, `آزمون هفتگی داده‌شده (از ${fa(s.weeklyTotal)})`)}
        ${stat(s.open, 'رفع نقص باز')}${stat(s.resolved, 'نقص رفع‌شده')}
      </div>
      <div class="card"><h3>به تفکیک بخش</h3>
        ${s.groups.map(g => bar(g.title, g.done, g.count)).join('')}${bar('دروس عمومی', s.generals, 40)}
      </div>`;
  }
  return { compute, render };
})();
