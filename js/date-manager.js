/* تبدیل تاریخ جلالی ↔ میلادی (الگوریتم jalaali) و ابزارهای تاریخ. بدون وابستگی. */
window.NF = window.NF || {};
NF.date = (() => {
  const div = (a, b) => Math.trunc(a / b), mod = (a, b) => a - Math.trunc(a / b) * b;
  function jalCal(jy) {
    const br = [-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
    let gy = jy + 621, leapJ = -14, jp = br[0], jm, jump = 0, n;
    for (let i = 1; i < br.length; i++) {
      jm = br[i]; jump = jm - jp;
      if (jy < jm) break;
      leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4); jp = jm;
    }
    n = jy - jp;
    leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ++;
    const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    let leap = mod(mod(n + 1, 33) - 1, 4); if (leap === -1) leap = 4;
    return { leap, gy, march: 20 + leapJ - leapG };
  }
  // شماره‌ی روز = تعداد روز از 1970-01-01 (UTC) تا بدون مشکل ساعت تابستانی
  function toNum(jy, jm, jd) {
    const r = jalCal(jy);
    return Date.UTC(r.gy, 2, r.march) / 864e5 + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  }
  function fromNum(n) {
    let jy = new Date(n * 864e5).getUTCFullYear() - 621;
    if (n < toNum(jy, 1, 1)) jy--;
    let k = n - toNum(jy, 1, 1);
    if (k < 186) return { y: jy, m: 1 + div(k, 31), d: mod(k, 31) + 1 };
    k -= 186;
    return { y: jy, m: 7 + div(k, 30), d: mod(k, 30) + 1 };
  }
  const monthLength = (y, m) => m <= 6 ? 31 : m <= 11 ? 30 : (jalCal(y).leap === 0 ? 30 : 29);
  const MONTHS = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  const WEEKDAYS = ['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه']; // ترتیب getUTCDay
  const fa = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const en = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const pad = x => String(x).padStart(2, '0');
  function parse(str) {
    const t = /^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})$/.exec(en(str || '').trim());
    if (!t) return null;
    const [y, m, d] = t.slice(1).map(Number);
    if (y < 1300 || y > 1500 || m < 1 || m > 12 || d < 1 || d > monthLength(y, m)) return null;
    return toNum(y, m, d);
  }
  const iso = n => { const j = fromNum(n); return `${j.y}/${pad(j.m)}/${pad(j.d)}`; };
  const short = n => { const j = fromNum(n); return fa(j.d) + ' ' + MONTHS[j.m - 1]; };
  const long = n => { const j = fromNum(n); return `${fa(j.d)} ${MONTHS[j.m - 1]} ${fa(j.y)}`; };
  const weekday = n => mod(n + 4, 7);
  function addMonths(n, k) {
    let { y, m, d } = fromNum(n);
    m += k; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; }
    return toNum(y, m, Math.min(d, monthLength(y, m)));
  }
  function realToday() {
    try {
      const p = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date());
      const g = t => +p.find(x => x.type === t).value;
      return Date.UTC(g('year'), g('month') - 1, g('day')) / 864e5;
    } catch { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; }
  }
  const today = () => (NF.store && NF.store.previewDate != null) ? NF.store.previewDate : realToday();
  return { toNum, fromNum, monthLength, MONTHS, WEEKDAYS, fa, en, parse, iso, short, long, weekday, addMonths, today, realToday };
})();
