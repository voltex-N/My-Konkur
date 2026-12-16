/* ۸۵ پودمان با نام موقت. نام‌ها از پنل امیر قابل ویرایش‌اند (یا همین فایل را عوض کنید). */
window.NF = window.NF || {}; NF.data = NF.data || {};
NF.data.moduleGroups = [
  { key: 'spec', title: 'تخصصی', count: 40, name: 'پودمان تخصصی' },
  { key: 'sci', title: 'ریاضی، فیزیک و شیمی', count: 25, name: 'پودمان ریاضی، فیزیک و شیمی' },
  { key: 'gen', title: 'شایستگی غیرفنی', count: 20, name: 'پودمان غیرفنی' },
];
NF.data.modules = NF.data.moduleGroups.flatMap(g =>
  Array.from({ length: g.count }, (_, i) => ({ group: g.key, name: `${g.name} ${String(i + 1).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d])}` })));
