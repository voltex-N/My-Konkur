/* ۴۰ درس عمومی با نام موقت. دسته‌بندی پیش‌فرض ۸تایی است و از پنل امیر عوض می‌شود. */
window.NF = window.NF || {}; NF.data = NF.data || {};
NF.data.generalCategories = ['دینی ۳', 'عربی ۳', 'فارسی ۳', 'زبان ۲', 'زبان ۱'];
NF.data.generals = Array.from({ length: 40 }, (_, i) => ({
  category: NF.data.generalCategories[Math.floor(i / 8)],
  name: `درس عمومی ${String(i + 1).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d])}`
}));
