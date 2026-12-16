/* وضعیت کارها و رفع نقص‌ها. وضعیت پودمان‌ها بر اساس «نیمه» ذخیره می‌شود تا تغییر برنامه باعث تکرار نشود. */
window.NF = window.NF || {};
NF.tasks = (() => {
  const S = () => NF.store.data;
  function status(t) {
    if (t.type === 'module') {
      const u = t.units.map(k => S().units[k] && S().units[k].s);
      if (u.every(x => x === 'done')) return 'done';
      return u.includes('partial') ? 'partial' : 'none';
    }
    return S().tasks[t.id] ? S().tasks[t.id].s : 'none';
  }
  function set(t, s) {
    const at = NF.date.today(), put = (map, k) => { if (s === 'none') delete map[k]; else map[k] = { s, at }; };
    if (t.type === 'module') t.units.forEach(k => put(S().units, k)); else put(S().tasks, t.id);
  }
  function guard(date) {
    if (NF.store.previewDate != null) { NF.app.toast('در حالت پیش‌نمایش تاریخ، چیزی ثبت نمی‌شود.', 'bad'); return false; }
    if (date > NF.date.today()) { NF.app.toast('این روز هنوز نرسیده.', 'bad'); return false; }
    return true;
  }
  function complete(t, date) {
    if (!guard(date) || status(t) !== 'none') return false;
    set(t, 'done'); return NF.store.save();
  }
  function partial(t, date, note) {
    if (!guard(date) || status(t) !== 'none') return false;
    set(t, 'partial');
    S().incomplete.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      taskId: t.id, type: t.type, num: t.num || null, part: t.part || 0, units: t.units || null,
      date, note: note || '', created: NF.date.today(), resolvedAt: null
    });
    return NF.store.save();
  }
  function resolve(id) {
    if (NF.store.previewDate != null) return guard(0);
    const r = S().incomplete.find(x => x.id === id && x.resolvedAt == null);
    if (!r) return false;
    r.resolvedAt = NF.date.today();
    set({ type: r.type, id: r.taskId, units: r.units }, 'done');
    return NF.store.save();
  }
  /* اصلاح دستی توسط مدیر */
  function force(t, date, s) {
    if (NF.store.previewDate != null) return guard(0);
    const overlaps = r => t.type === 'module' ? (r.units || []).some(u => t.units.includes(u)) : r.taskId === t.id;
    const open = S().incomplete.filter(r => r.resolvedAt == null && overlaps(r));
    if (s === 'partial') { if (status(t) === 'partial') return true; set(t, 'none'); return partial(t, date, 'ثبت دستی توسط امیر'); }
    if (s === 'done') { open.forEach(r => r.resolvedAt = NF.date.today()); set(t, 'done'); }
    if (s === 'none') { S().incomplete = S().incomplete.filter(r => !open.includes(r)); set(t, 'none'); }
    return NF.store.save();
  }
  const open = () => S().incomplete.filter(r => r.resolvedAt == null).sort((a, b) => a.date - b.date);
  const resolved = () => S().incomplete.filter(r => r.resolvedAt != null).sort((a, b) => b.resolvedAt - a.resolvedAt);
  function title(t) {
    const fa = NF.date.fa;
    switch (t.type) {
      case 'module': return NF.app.moduleName(t.num) + (t.part ? ` (نیمه‌ی ${t.part === 1 ? 'اول' : 'دوم'})` : '');
      case 'general': return NF.app.general(t.num).name;
      case 'weekly': return 'آزمون هفتگی';
      case 'school': return 'توقف برنامه کنکور - مطالعه امتحانات مدرسه';
      case 'review': return NF.settings.stageTitles[t.stage];
    }
    return '';
  }
  function subject(t) {
    switch (t.type) {
      case 'module': return (t.part ? 'نیم‌پودمان' : 'پودمان کامل') + ' · ' + NF.app.moduleGroup(t.num).title;
      case 'general': return 'درس عمومی · ' + NF.app.general(t.num).category;
      case 'weekly': return 'از مطالب همین هفته';
      case 'school': return 'آمادگی، سلامت، علوم اجتماعی';
      case 'review': return 'دوره‌ی جمع‌بندی';
    }
    return '';
  }
  return { status, complete, partial, resolve, force, open, resolved, title, subject };
})();
