/* تقویم ماهانه‌ی جلالی + پنل جزئیات روز */
window.NF = window.NF || {};
NF.calendar = (() => {
  let view = null;
  function classify(n) {
    const P = NF.app.plan, day = P.days.get(n), t = NF.date.today();
    if (!day) return { c: '' };
    if (day.phase === 'konkur') return { c: 'konkur', label: 'کنکور' };
    const open = NF.tasks.open().some(r => r.date === n);
    const st = day.tasks.map(NF.tasks.status);
    const label = { module: day.kind === 'exam' ? 'آزمون' : day.tasks[0] && day.tasks[0].part ? 'نیم' : 'کامل', general: 'عمومی', 'exam-general': 'عمومی', school: 'مدرسه', review: 'جمع‌بندی', pending: 'انتخاب', buffer: 'آزاد' }[day.phase];
    let c = '';
    if (st.length && st.every(s => s === 'done')) c = 'green';
    else if (open) c = n < t ? 'red' : 'yellow';
    else if (st.includes('partial') || st.includes('done')) c = 'yellow';
    else if (day.phase === 'school') c = 'orange';
    else if (day.kind === 'exam') c = 'purple';
    else if (st.length && n >= t) c = 'blue';
    else if (st.length) c = 'missed';
    return { c, label, open };
  }
  function render(el) {
    const d = NF.date, fa = d.fa, P = NF.app.plan, t = d.today();
    const lo = d.fromNum(P.start), hi = d.fromNum(P.konkur), idx = x => x.y * 12 + x.m - 1;
    if (view == null) view = Math.min(Math.max(idx(d.fromNum(t)), idx(lo)), idx(hi));
    view = Math.min(Math.max(view, idx(lo)), idx(hi));
    const y = Math.floor(view / 12), m = view % 12 + 1, first = d.toNum(y, m, 1), len = d.monthLength(y, m);
    let cells = '<span></span>'.repeat((d.weekday(first) + 1) % 7);
    for (let n = first; n < first + len; n++) {
      const inRange = n >= P.start && n <= P.konkur, k = inRange ? classify(n) : { c: 'out' };
      cells += `<button class="day ${k.c} ${n === t ? 'today' : ''}" data-day="${n}" ${inRange ? '' : 'disabled'}><b>${fa(n - first + 1)}</b><small>${k.label || ''}</small>${k.open ? '<i class="dot"></i>' : ''}</button>`;
    }
    const left = P.konkur - t;
    el.innerHTML = `<h1>تقویم</h1>
      <div class="card cal">
        <div class="cal-nav">
          <button class="btn" id="cal-prev" ${view <= idx(lo) ? 'disabled' : ''}>→ ماه قبل</button>
          <h2 id="cal-title">${d.MONTHS[m - 1]} ${fa(y)}</h2>
          <button class="btn" id="cal-next" ${view >= idx(hi) ? 'disabled' : ''}>ماه بعد ←</button>
        </div>
        <div class="week-head">${['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'].map(x => `<span>${x}</span>`).join('')}</div>
        <div class="cal-grid">${cells}</div>
        <div class="legend">
          <span><i class="green"></i>انجام‌شده</span><span><i class="yellow"></i>ناقص</span><span><i class="red"></i>رفع نقص باز</span>
          <span><i class="purple"></i>آزمون هفتگی</span><span><i class="orange"></i>امتحان مدرسه</span><span><i class="blue"></i>برنامه‌ی پیش رو</span>
          <span><i class="missed"></i>ثبت‌نشده</span>
        </div>
      </div>
      <p class="muted center">${left > 0 ? `${fa(left)} روز تا کنکور · ${d.long(P.konkur)}` : left === 0 ? 'امروز روز کنکور است' : 'کنکور برگزار شده'}</p>`;
    el.querySelector('#cal-prev').onclick = () => { view--; render(el); };
    el.querySelector('#cal-next').onclick = () => { view++; render(el); };
    el.querySelectorAll('.day[data-day]').forEach(b => b.onclick = () => NF.app.openDay(+b.dataset.day));
  }
  return { render, classify };
})();
