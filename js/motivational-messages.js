/* انتخاب قطعی روزانه: روز n → خانه‌ی n mod طول فهرست. روزهای پشت‌سرهم همیشه متفاوت‌اند. */
window.NF = window.NF || {};
NF.daily = (() => {
  const clean = a => [...new Set(a.map(s => s.trim()).filter(Boolean))];
  function pick(list, n) { const a = clean(list); return a.length ? a[((n % a.length) + a.length) % a.length] : ''; }
  return { pick, clean };
})();
NF.messages = {
  list: () => NF.store.data.messages || NF.data.messages,
  forDay: n => NF.daily.pick(NF.messages.list(), n),
  render(el) {
    const d = NF.date, t = d.today();
    let past = '';
    for (let k = 1; k <= 7; k++) past += `<div class="card msg"><small>${d.long(t - k)}</small><p>${NF.app.esc(this.forDay(t - k))}</p></div>`;
    el.innerHTML = `<h1>پیام‌های روزانه</h1>
      <div class="card msg hero"><small>پیام امروز از امیر · ${d.long(t)}</small><p>${NF.app.esc(this.forDay(t))}</p></div>
      <div class="card msg"><small>نکته امروز برای مطالعه بهتر</small><p>${NF.app.esc(NF.tips.forDay(t))}</p></div>
      <h3>روزهای قبل</h3>${past}`;
  }
};
