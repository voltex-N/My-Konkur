/* اعلان‌های داخل سایت + اعلان مرورگر (فقط وقتی برنامه باز می‌شود/باز است). */
window.NF = window.NF || {};
NF.notify = (() => {
  function items() {
    const d = NF.date, fa = d.fa, P = NF.app.plan, t = d.today(), out = [];
    const day = P.days.get(t), todo = day ? day.tasks.filter(x => NF.tasks.status(x) === 'none') : [];
    if (day && day.phase === 'pending') out.push({ icon: '📝', text: 'پنج روز امتحانات مدرسه‌ات رو هنوز انتخاب نکردی.', href: '#exams' });
    if (todo.length) out.push({ icon: '📚', text: `نسیم، برنامه‌ی امروزت ${fa(todo.length)} کار انجام‌نشده داره.`, href: '#dashboard' });
    const open = NF.tasks.open().length;
    if (open) out.push({ icon: '🔴', text: `نسیم، هنوز چند بخش از برنامه قبلیت باقی مونده. (${fa(open)} مورد)`, href: '#incomplete' });
    for (let n = t; n <= t + 2; n++) {
      const x = P.days.get(n);
      if (x && x.tasks.some(k => k.type === 'weekly' && NF.tasks.status(k) === 'none')) {
        out.push({ icon: '🟣', text: n === t ? 'امروز روز آزمون هفتگیه.' : n === t + 1 ? 'فردا آزمون هفتگی داری.' : 'پس‌فردا آزمون هفتگی داری.', href: '#calendar' }); break;
      }
    }
    NF.notebook.reminders().forEach(r => out.push({ icon: '📌', kind: 'reminder', text: r.text, href: '#notebook' }));
    const left = P.konkur - t;
    if (left > 0) out.push({ icon: '⏳', text: `${fa(left)} روز تا کنکور (${d.long(P.konkur)}).`, href: '#calendar' });
    else if (left === 0) out.push({ icon: '🌟', text: 'امروز روز کنکوره. آروم باش نسیم، تو آماده‌ای.', href: '#dashboard' });
    return out;
  }
  async function show(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    const opts = { body, icon: 'assets/icons/icon-192.png', dir: 'rtl', lang: 'fa', tag: 'nasims-future' };
    try {
      const reg = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration();
      if (reg) await reg.showNotification(title, opts); else new Notification(title, opts);
      return true;
    } catch { return false; }
  }
  async function enable() {
    if (!('Notification' in window)) return 'unsupported';
    const p = await Notification.requestPermission();
    NF.store.data.notif.browser = p === 'granted'; NF.store.data.notif.lastDay = null; NF.store.save();
    if (p === 'granted') daily();
    return p;
  }
  async function daily() {
    const n = NF.store.data.notif, t = NF.date.today();
    if (!n.browser || n.lastDay === t || NF.store.previewDate != null) return;
    const list = items().filter(x => x.kind !== 'reminder');
    if (list.length && await show('مسیر آینده نسیم', list.map(x => x.text).join('\n'))) { n.lastDay = t; NF.store.save(); }
  }
  return { items, enable, daily, show };
})();
