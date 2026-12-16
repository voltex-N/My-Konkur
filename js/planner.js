/* موتور برنامه‌ریزی: تابع خالص. ورودی: تنظیمات + روزهای امتحان مدرسه. خروجی: برنامه‌ی روزبه‌روز + گزارش. */
window.NF = window.NF || {};
NF.planner = (() => {
  const D = () => NF.date;
  const MODULES = 85, GENERALS = 40;

  function build(cfg, schoolDays = []) {
    const d = D();
    const start = d.parse(cfg.start), exA = d.parse(cfg.examStart), exB = d.parse(cfg.examEnd);
    const konkur = d.parse(cfg.konkur), review = d.addMonths(konkur, -3);
    const adj = Object.assign({ extraFull: 0, dropExams: 0, extraGeneral: 0 }, cfg.adjustment || {});
    const days = new Map(), school = new Set(schoolDays);
    const inExam = n => n >= exA && n <= exB;

    // --- دروس عمومی دوره‌ی امتحانات
    const examFree = [];
    for (let n = exA; n <= exB; n++) if (!school.has(n)) examFree.push(n);
    // پیش از انتخاب کامل ۵ روز، ظرفیت همان «طول بازه منهای ۵» است
    const capacity = Math.max(0, (exB - exA + 1) - cfg.schoolDayCount);
    const target = cfg.generalInExam;
    let inPeriod = Math.min(target, capacity);
    const shortage = target - inPeriod;
    let doubles = 0;
    if (cfg.shortageMode === 'double') { doubles = Math.min(shortage, capacity); inPeriod += doubles; }
    const chosen = school.size === cfg.schoolDayCount;
    let g = 1;
    for (let n = exA; n <= exB; n++) {
      if (n < start || n >= review) continue;
      if (school.has(n)) { days.set(n, { phase: 'school', tasks: [{ type: 'school', id: 's:' + n }] }); continue; }
      if (!chosen) { days.set(n, { phase: 'pending', tasks: [] }); continue; }
      days.set(n, { phase: 'exam-general', tasks: [] });
    }
    if (chosen) {
      const slots = examFree.filter(n => days.has(n));
      const per = slots.map(() => 1);
      for (let i = 0; i < doubles; i++) per[slots.length - 1 - i]++;
      slots.forEach((n, i) => {
        for (let k = 0; k < per[i] && g <= inPeriod; k++, g++)
          days.get(n).tasks.push({ type: 'general', id: 'g:' + g, num: g });
      });
    }
    g = inPeriod + 1;

    // --- پودمان‌ها
    let next = 1, pending = null, fulls = 0, halves = 0, exams = 0, studyDays = 0, moduleEnd = null;
    let extraFull = adj.extraFull, week = [], lastExamCovered = true;
    const examDates = [];
    let n = start;
    for (; n < review && !moduleEnd; n++) {
      if (inExam(n)) continue;
      let kind = cfg.weekdays[d.weekday(n)];
      if (kind === 'exam') examDates.push(n);
      days.set(n, { phase: 'module', kind, tasks: [] });
    }
    // روزهای آزمونی که طبق تأیید امیر به روز مطالعه تبدیل می‌شوند (از آخر)
    const simulate = dropped => {
      let nx = 1, pe = null, ef = extraFull, end = null, out = [];
      for (let x = start; x < review; x++) {
        if (inExam(x)) continue;
        let kind = cfg.weekdays[d.weekday(x)];
        if (kind === 'exam' && dropped.has(x)) kind = 'full';
        if (kind === 'half' && ef > 0 && !pe && nx <= MODULES) { kind = 'full'; ef--; }
        const t = [];
        if (kind === 'exam') t.push({ type: 'weekly', id: 'x:' + x });
        else if (kind === 'full') {
          if (nx <= MODULES) { t.push({ type: 'module', id: `m:${nx}`, num: nx, part: 0, units: [nx + '.1', nx + '.2'] }); nx++; }
          else if (pe) { t.push({ type: 'module', id: `m:${pe}:2`, num: pe, part: 2, units: [pe + '.2'] }); pe = null; }
        } else if (kind === 'half') {
          if (pe) { t.push({ type: 'module', id: `m:${pe}:2`, num: pe, part: 2, units: [pe + '.2'] }); pe = null; }
          else if (nx <= MODULES) { t.push({ type: 'module', id: `m:${nx}:1`, num: nx, part: 1, units: [nx + '.1'] }); pe = nx++; }
        }
        out.push([x, kind, t]);
        if (nx > MODULES && !pe) { end = x; break; }
      }
      return { out, end };
    };
    let sim = simulate(new Set());
    let dropped = new Set();
    if (adj.dropExams > 0) {
      dropped = new Set(examDates.slice(-adj.dropExams));
      sim = simulate(dropped);
    }
    for (const [k, v] of days) if (v.phase === 'module') days.delete(k);
    for (const [x, kind, tasks] of sim.out) {
      days.set(x, { phase: 'module', kind, tasks });
      if (kind === 'exam') exams++;
      tasks.forEach(t => { if (t.type === 'module') { studyDays++; t.part ? halves++ : fulls++; } });
      if (t_last(tasks)) next = t_last(tasks).num;
    }
    moduleEnd = sim.end;
    const scheduledUnits = fulls * 2 + halves;

    // --- دروس عمومی باقی‌مانده، بعد از پایان پودمان‌ها
    let generalEnd = null, extraG = adj.extraGeneral;
    const remaining = GENERALS - inPeriod;
    if (moduleEnd != null) {
      for (let x = moduleEnd + 1; x < review && g <= GENERALS; x++) {
        if (inExam(x)) continue;
        const day = { phase: 'general', tasks: [] };
        let c = 1; if (extraG > 0) { c = 2; extraG--; }
        for (; c > 0 && g <= GENERALS; c--, g++) day.tasks.push({ type: 'general', id: 'g:' + g, num: g });
        days.set(x, day);
        if (g > GENERALS) generalEnd = x;
      }
    }
    const unscheduledGenerals = GENERALS - (g - 1);
    for (let x = start; x < review; x++) if (!days.has(x)) days.set(x, { phase: 'buffer', tasks: [] });
    for (let x = review; x < konkur; x++) {
      const stage = x < d.addMonths(review, 1) ? 0 : x < d.addMonths(review, 2) ? 1 : 2;
      days.set(x, { phase: 'review', stage, tasks: [{ type: 'review', id: 'r:' + x, stage }] });
    }
    days.set(konkur, { phase: 'konkur', tasks: [] });

    const contentEnd = generalEnd;
    const errors = [], notes = [];
    if (start >= review) errors.push('تاریخ شروع برنامه بعد از شروع دوره‌ی جمع‌بندی است.');
    if (moduleEnd == null) errors.push(`همه‌ی ۸۵ پودمان پیش از ${d.long(review)} جا نمی‌شوند (${d.fa(scheduledUnits / 2)} پودمان جا شده).`);
    if (unscheduledGenerals > 0) errors.push(`${d.fa(unscheduledGenerals)} درس عمومی پیش از ${d.long(review)} جا نمی‌شود.`);
    if (shortage > 0) notes.push(`بازه‌ی امتحانات ${d.fa(exB - exA + 1)} روز است؛ با کسر ${d.fa(cfg.schoolDayCount)} روز مدرسه فقط ${d.fa(capacity)} روز برای هدف ${d.fa(target)} درس عمومی می‌ماند. ` +
      (cfg.shortageMode === 'double' ? `راه‌حل فعال: ${d.fa(doubles)} روز آخرِ بازه دو درس عمومی دارد.` : `راه‌حل فعال: ${d.fa(shortage)} درس به بعد از پودمان‌ها منتقل شده.`));
    if (contentEnd != null && review - contentEnd - 1 < 7) notes.push(`حاشیه‌ی امن تا شروع جمع‌بندی فقط ${d.fa(review - contentEnd - 1)} روز است.`);

    return {
      start, konkur, review, examStart: exA, examEnd: exB, days, chosen, errors, notes,
      feasible: errors.length === 0,
      stats: { studyDays, fulls, halves, exams, modulesScheduled: scheduledUnits / 2, moduleEnd, inPeriod, remaining,
        generalEnd, unscheduledGenerals, buffer: contentEnd != null ? review - contentEnd - 1 : null,
        daysBeforeReview: review - start, examSpan: exB - exA + 1, capacity, doubles }
    };
  }
  function t_last(ts) { return ts.length && ts[ts.length - 1].num ? ts[ts.length - 1] : null; }

  /* اگر برنامه جا نشود، کمترین اصلاح ممکن از هر نوع را پیدا می‌کند (فقط پیشنهاد؛ اعمال با تأیید مدیر) */
  function proposals(cfg, schoolDays) {
    const base = Object.assign({}, cfg, { adjustment: null });
    if (build(base, schoolDays).feasible) return [];
    const out = [], kinds = [
      ['extraFull', 120, k => `تبدیل ${NF.date.fa(k)} روز «نیم‌پودمان» به «پودمان کامل»`],
      ['dropExams', 40, k => `تبدیل ${NF.date.fa(k)} آزمون هفتگی آخر به روز مطالعه`],
      ['extraGeneral', 40, k => `خواندن دو درس عمومی در ${NF.date.fa(k)} روز`],
    ];
    for (const [key, max, label] of kinds)
      for (let k = 1; k <= max; k++) {
        const a = { [key]: k }, p = build(Object.assign({}, base, { adjustment: a }), schoolDays);
        if (p.feasible) { out.push({ adjustment: a, label: label(k), plan: p }); break; }
      }
    return out;
  }
  return { build, proposals, MODULES, GENERALS };
})();
