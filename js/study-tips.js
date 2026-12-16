/* نکته‌ی روز. گام ۱۳ باعث می‌شود موضوع‌ها روزبه‌روز بچرخند. */
window.NF = window.NF || {};
NF.tips = {
  list: () => NF.store.data.tips || NF.data.tips,
  forDay(n) {
    const a = NF.daily.clean(this.list()), L = a.length;
    if (!L) return '';
    const gcd = (x, y) => y ? gcd(y, x % y) : x;
    let step = 13; while (L > 1 && gcd(step, L) !== 1) step++;
    return a[(((n * step) % L) + L) % L];
  }
};
