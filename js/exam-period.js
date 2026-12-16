/* صفحه‌ی انتخاب پنج روز امتحانات مدرسه */
window.NF = window.NF || {};
NF.examPeriod = (() => {
  let sel = null;
  function render(el) {
    const d = NF.date, S = NF.store.data, p = NF.app.plan, need = S.config.schoolDayCount, fa = d.fa;
    if (S.school.confirmed) {
      el.innerHTML = `<div class="card"><h2>برنامه امتحانات دی‌ماه</h2><p>روزهای انتخاب‌شده تأیید شده‌اند:</p>
        <ul class="list">${S.school.days.map(n => `<li class="row orange">${d.WEEKDAYS[d.weekday(n)]} ${d.long(n)}</li>`).join('')}</ul>
        <p class="muted">برای تغییر بعد از تأیید، از «تنظیمات امیر ← تاریخ‌ها و برنامه» قفل انتخاب را باز کنید.</p>
        <a class="btn" href="#dashboard">برگشت به داشبورد</a></div>`;
      return;
    }
    if (!sel) sel = new Set(S.school.days.filter(n => n >= p.examStart && n <= p.examEnd));
    const first = p.examStart - (d.weekday(p.examStart) + 1) % 7, last = p.examEnd + (5 - d.weekday(p.examEnd) + 7) % 7;
    let cells = '';
    for (let n = first; n <= last; n++) {
      const ok = n >= p.examStart && n <= p.examEnd, j = d.fromNum(n);
      cells += `<button type="button" class="pick ${sel.has(n) ? 'on' : ''}" data-day="${n}" ${ok ? '' : 'disabled'} aria-pressed="${sel.has(n)}"><b>${fa(j.d)}</b><small>${d.MONTHS[j.m - 1]}</small></button>`;
    }
    el.innerHTML = `<div class="card exam-setup"><h2>برنامه امتحانات دی‌ماه</h2>
      <p>نسیم، پنج روزی که برای آمادگی امتحانات مدرسه نیاز داری انتخاب کن. بقیه روزها به مطالعه دروس عمومی کنکور اختصاص پیدا می‌کنن.</p>
      <p class="muted">بازه: ${d.long(p.examStart)} تا ${d.long(p.examEnd)}</p>
      <div class="week-head">${['ش','ی','د','س','چ','پ','ج'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="pick-grid">${cells}</div>
      <p class="count ${sel.size === need ? 'ok' : ''}" id="pick-count">${fa(sel.size)} از ${fa(need)} روز انتخاب شده</p>
      <button class="btn primary wide" id="confirm-exams" ${sel.size === need ? '' : 'disabled'}>تأیید برنامه امتحانات</button></div>`;
    el.querySelectorAll('[data-day]').forEach(b => b.onclick = () => {
      const n = +b.dataset.day;
      if (sel.has(n)) sel.delete(n);
      else if (sel.size >= need) return NF.app.toast(`فقط ${fa(need)} روز می‌شه انتخاب کرد. اول یکی رو بردار.`, 'bad');
      else sel.add(n);
      render(el);
    });
    el.querySelector('#confirm-exams').onclick = () => {
      if (sel.size !== need || [...sel].some(n => n < p.examStart || n > p.examEnd)) return;
      if (NF.store.previewDate != null) return NF.app.toast('در حالت پیش‌نمایش تاریخ، چیزی ثبت نمی‌شود.', 'bad');
      S.school = { days: [...sel].sort((a, b) => a - b), confirmed: true };
      NF.store.save(); sel = null; NF.app.replan();
      NF.app.toast('برنامه‌ی دی‌ماهت آماده شد.', 'good'); location.hash = '#dashboard';
    };
  }
  return { render, reset: () => { sel = null; } };
})();
