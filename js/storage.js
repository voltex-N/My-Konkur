/* لایه‌ی ذخیره‌سازی. تنها جایی که با LocalStorage کار می‌کند؛ برای Firebase/Supabase فقط adapter را عوض کنید. */
window.NF = window.NF || {};
NF.store = (() => {
  const KEY = 'nasims-future:data', SAFE = 'nasims-future:safety', VERSION = 2;
  const adapter = {
    get: k => localStorage.getItem(k),
    set: (k, v) => localStorage.setItem(k, v)
  };
  const fresh = () => ({
    version: VERSION, config: NF.settings.defaults(), school: { days: [], confirmed: false },
    units: {}, tasks: {}, incomplete: [], notes: { notes: [], reminders: [] }, modules: null, generals: null, messages: null, tips: null,
    review: null, pin: '1234', notif: { browser: false, lastDay: null }
  });
  // مهاجرت نسخه‌ها: برای نسخه‌ی n تابع n→n+1 را اینجا اضافه کنید
  const migrations = {
    // v2: الگوی پیش‌فرض هفته یک‌روزدرمیان شد. الگویی که امیر خودش عوض کرده باشد دست نمی‌خورد.
    1: d => {
      if (d.config && String(d.config.weekdays) === 'half,half,half,exam,full,full,full')
        d.config.weekdays = NF.settings.defaults().weekdays;
      return d;
    }
  };
  function migrate(d) {
    let v = d.version || 1;
    while (v < VERSION) { d = migrations[v](d); v++; }
    const out = Object.assign(fresh(), d, { version: VERSION });
    out.config = Object.assign(NF.settings.defaults(), d.config);
    out.notif = Object.assign(fresh().notif, d.notif);
    return out;
  }
  function validate(d) {
    const errs = [], obj = x => x && typeof x === 'object' && !Array.isArray(x);
    if (!obj(d)) return ['فایل یک شیء JSON نیست.'];
    if (!Number.isInteger(d.version) || d.version < 1) errs.push('شماره‌ی نسخه نامعتبر است.');
    else if (d.version > VERSION) errs.push('این پشتیبان با نسخه‌ی جدیدتری از برنامه ساخته شده.');
    if (!obj(d.config)) errs.push('بخش تنظیمات وجود ندارد.');
    else {
      for (const k of ['start', 'examStart', 'examEnd', 'konkur'])
        if (NF.date.parse(d.config[k]) == null) errs.push('تاریخ نامعتبر در تنظیمات: ' + k);
      if (!Array.isArray(d.config.weekdays) || d.config.weekdays.length !== 7 || d.config.weekdays.some(x => !['full','half','exam'].includes(x))) errs.push('الگوی هفتگی نامعتبر است.');
    }
    if (!obj(d.units)) errs.push('پیشرفت پودمان‌ها نامعتبر است.');
    if (!obj(d.tasks)) errs.push('وضعیت کارها نامعتبر است.');
    if (!Array.isArray(d.incomplete) || d.incomplete.some(x => !obj(x) || !x.id || !x.taskId || !Number.isInteger(x.date))) errs.push('فهرست رفع نقص‌ها نامعتبر است.');
    if (!obj(d.school) || !Array.isArray(d.school.days)) errs.push('روزهای امتحان مدرسه نامعتبر است.');
    if (d.notes != null) {
      const ok = a => Array.isArray(a) && a.every(x => obj(x) && typeof x.id === 'string' && typeof x.text === 'string');
      if (!obj(d.notes) || !ok(d.notes.notes) || !ok(d.notes.reminders)) errs.push('دفتر یادداشت نامعتبر است.');
    }
    if (d.modules != null && (!Array.isArray(d.modules) || d.modules.length !== 85)) errs.push('فهرست پودمان‌ها باید ۸۵ مورد باشد.');
    if (d.generals != null && (!Array.isArray(d.generals) || d.generals.length !== 40)) errs.push('فهرست دروس عمومی باید ۴۰ مورد باشد.');
    for (const k of ['messages', 'tips'])
      if (d[k] != null && (!Array.isArray(d[k]) || !d[k].length || d[k].some(x => typeof x !== 'string'))) errs.push('فهرست ' + k + ' نامعتبر است.');
    return errs;
  }
  let data, problem = null;
  function load() {
    let raw = null;
    try { raw = adapter.get(KEY); } catch { problem = 'مرورگر اجازه‌ی ذخیره‌سازی نمی‌دهد؛ پیشرفت ذخیره نخواهد شد.'; }
    if (!raw) { data = fresh(); return; }
    try {
      const d = JSON.parse(raw), e = validate(d);
      if (e.length) throw new Error(e.join(' '));
      data = migrate(d);
    } catch (err) {
      // هرگز داده‌ی خراب را بی‌صدا پاک نکن
      try { adapter.set(KEY + ':corrupt:' + Date.now(), raw); } catch {}
      problem = 'داده‌ی ذخیره‌شده خوانده نشد. یک نسخه از آن دست‌نخورده نگه داشته شد. اگر فایل پشتیبان داری، از پنل امیر بازیابی کن.';
      data = fresh();
    }
  }
  function save() {
    try { adapter.set(KEY, JSON.stringify(data)); return true; }
    catch { NF.app && NF.app.toast('ذخیره نشد! فضای مرورگر پر است یا دسترسی بسته است.', 'bad'); return false; }
  }
  function replace(next) {
    try { adapter.set(SAFE, JSON.stringify(data)); } catch {}
    data = migrate(next); return save();
  }
  load();
  let preview = null;
  try { const p = sessionStorage.getItem('nf-preview'); if (p) preview = +p; } catch {}
  return {
    get data() { return data; }, get problem() { return problem; },
    save, load, validate, fresh, replace,
    safety: () => { try { return JSON.parse(adapter.get(SAFE)); } catch { return null; } },
    get previewDate() { return preview; },
    setPreview(n) { preview = n; try { n == null ? sessionStorage.removeItem('nf-preview') : sessionStorage.setItem('nf-preview', n); } catch {} }
  };
})();
