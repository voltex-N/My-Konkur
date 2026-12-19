/* دفتر یادداشت: «نکات» (فرمول و نکته‌ی درسی) و «یادآوری» (هنگام ورود به سایت نمایش داده می‌شود) */
window.NF = window.NF || {};
NF.notebook = (() => {
  const esc = s => NF.app.esc(s), fa = s => NF.date.fa(s);
  let tab = 'notes', filter = '', subject = '', editing = null;
  const N = () => { const S = NF.store.data; if (!S.notes) S.notes = { notes: [], reminders: [] }; return S.notes; };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const reminders = () => N().reminders.filter(r => r.active !== false);
  const save = () => NF.store.save();
  const MAX = 5000;

  function notesView(el) {
    const all = N().notes, subjects = [...new Set(all.map(n => n.subject).filter(Boolean))];
    const q = filter.trim();
    const list = all.filter(n => (!subject || n.subject === subject) && (!q || (n.title + ' ' + n.text + ' ' + n.subject).includes(q)));
    const e = editing && all.find(n => n.id === editing);
    return `<div class="card form"><h3>${e ? 'ویرایش نکته' : 'نکته‌ی جدید'}</h3>
      <label>درس یا موضوع (اختیاری)<input id="n-subject" list="subjects" maxlength="60" value="${esc(e ? e.subject : '')}" placeholder="مثلاً فیزیک"></label>
      <datalist id="subjects">${subjects.map(s => `<option value="${esc(s)}">`).join('')}</datalist>
      <label>عنوان (اختیاری)<input id="n-title" maxlength="100" value="${esc(e ? e.title : '')}" placeholder="مثلاً فرمول سرعت متوسط"></label>
      <label>متن نکته یا فرمول<textarea id="n-text" rows="6" dir="auto" maxlength="${MAX}" class="mono" placeholder="هر خط یک سطر. فرمول‌ها همان‌طور که می‌نویسی نمایش داده می‌شوند.">${esc(e ? e.text : '')}</textarea></label>
      <div class="inline-actions"><button class="btn primary" id="n-save">${e ? 'ذخیره‌ی تغییرات' : 'افزودن نکته'}</button>${e ? '<button class="btn" id="n-cancel">انصراف</button>' : ''}</div></div>
      <div class="card"><div class="pair"><input id="n-search" placeholder="جستجو در نکته‌ها" value="${esc(filter)}">
        <select id="n-filter"><option value="">همه‌ی درس‌ها</option>${subjects.map(s => `<option ${s === subject ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div></div>
      ${list.length ? list.map(n => `<div class="card note-card"><small>${esc(n.subject || 'بدون موضوع')} · ${NF.date.long(n.created)}</small>
          ${n.title ? `<h4>${esc(n.title)}</h4>` : ''}<pre dir="auto">${esc(n.text)}</pre>
          <div class="inline-actions"><button class="btn" data-edit="${n.id}">ویرایش</button><button class="btn warn" data-del="${n.id}">حذف</button></div></div>`).join('')
        : `<p class="muted center">${all.length ? 'نکته‌ای با این جستجو پیدا نشد.' : 'هنوز نکته‌ای ننوشتی. اولین فرمول یا نکته‌ی درسی‌ات رو بالا بنویس.'}</p>`}`;
  }
  function remindersView() {
    const list = N().reminders, e = editing && list.find(r => r.id === editing);
    return `<div class="card form"><h3>${e ? 'ویرایش یادآوری' : 'یادآوری جدید'}</h3>
      <p class="muted">هر وقت وارد سایت بشی، یادآوری‌های فعال بهت نشون داده می‌شن. تا وقتی حذف یا غیرفعالشون نکنی می‌مونن.</p>
      <label>متن یادآوری<textarea id="r-text" rows="3" dir="auto" maxlength="500" placeholder="مثلاً: فرمول‌های مثلثات رو دوباره مرور کن">${esc(e ? e.text : '')}</textarea></label>
      <div class="inline-actions"><button class="btn primary" id="r-save">${e ? 'ذخیره‌ی تغییرات' : 'افزودن یادآوری'}</button>${e ? '<button class="btn" id="r-cancel">انصراف</button>' : ''}</div></div>
      ${list.length ? list.map(r => `<div class="card note-card ${r.active === false ? 'off' : ''}"><small>${r.active === false ? 'غیرفعال' : '📌 فعال'} · ${NF.date.long(r.created)}</small>
          <p dir="auto" class="pre">${esc(r.text)}</p>
          <div class="inline-actions"><button class="btn" data-toggle="${r.id}">${r.active === false ? 'فعال کردن' : 'غیرفعال کردن'}</button><button class="btn" data-edit="${r.id}">ویرایش</button><button class="btn warn" data-del="${r.id}">حذف</button></div></div>`).join('')
        : '<p class="muted center">یادآوری‌ای نداری.</p>'}`;
  }
  function render(el) {
    const nN = N().notes.length, nR = reminders().length;
    el.innerHTML = `<h1>دفتر یادداشت</h1><div class="tabs"><button class="btn ${tab === 'notes' ? 'primary' : ''}" data-tab="notes">📝 نکات (${fa(nN)})</button>
      <button class="btn ${tab === 'reminders' ? 'primary' : ''}" data-tab="reminders">📌 یادآوری (${fa(nR)} فعال)</button></div>
      <div id="nb">${tab === 'notes' ? notesView(el) : remindersView()}</div>`;
    const on = (sel, fn) => el.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
    on('[data-tab]', b => { tab = b.dataset.tab; editing = null; render(el); });
    const kind = tab === 'notes' ? 'notes' : 'reminders';
    on('[data-edit]', b => { editing = b.dataset.edit; render(el); el.querySelector(tab === 'notes' ? '#n-text' : '#r-text').focus(); });
    on('[data-del]', b => { if (confirm('حذف شود؟')) { N()[kind] = N()[kind].filter(x => x.id !== b.dataset.del); if (editing === b.dataset.del) editing = null; save(); render(el); } });
    on('[data-toggle]', b => { const r = N().reminders.find(x => x.id === b.dataset.toggle); r.active = r.active === false; save(); render(el); });
    const cancel = el.querySelector('#n-cancel,#r-cancel'); if (cancel) cancel.onclick = () => { editing = null; render(el); };
    const ns = el.querySelector('#n-save');
    if (ns) {
      ns.onclick = () => {
        const text = el.querySelector('#n-text').value.trim();
        if (!text) return NF.app.toast('متن نکته خالیه.', 'bad');
        const f = { subject: el.querySelector('#n-subject').value.trim(), title: el.querySelector('#n-title').value.trim(), text };
        if (editing) Object.assign(N().notes.find(x => x.id === editing), f);
        else N().notes.unshift({ id: uid(), created: NF.date.realToday(), ...f });
        editing = null; if (save()) NF.app.toast('ذخیره شد.', 'good'); render(el);
      };
      el.querySelector('#n-search').oninput = e => { filter = e.target.value; const pos = e.target.selectionStart; render(el); const s = el.querySelector('#n-search'); s.focus(); s.setSelectionRange(pos, pos); };
      el.querySelector('#n-filter').onchange = e => { subject = e.target.value; render(el); };
    }
    const rs = el.querySelector('#r-save');
    if (rs) rs.onclick = () => {
      const text = el.querySelector('#r-text').value.trim();
      if (!text) return NF.app.toast('متن یادآوری خالیه.', 'bad');
      if (editing) N().reminders.find(x => x.id === editing).text = text;
      else N().reminders.unshift({ id: uid(), created: NF.date.realToday(), text, active: true });
      editing = null; if (save()) NF.app.toast('ذخیره شد.', 'good'); render(el);
    };
  }
  /* هنگام ورود به سایت (یک بار در هر نشست): پنجره‌ی داخل سایت + اعلان مرورگر در صورت اجازه */
  function onOpen() {
    const list = reminders(); if (!list.length) return;
    try { if (sessionStorage.getItem('nf-rem-shown')) return; sessionStorage.setItem('nf-rem-shown', '1'); } catch {}
    const m = document.getElementById('modal');
    if (!m.hidden) return;
    m.innerHTML = `<div class="sheet card"><div class="sheet-head"><h3>📌 یادآوری‌های نسیم</h3></div>
      <ul class="list">${list.map(r => `<li class="row orange"><span dir="auto" class="pre">${esc(r.text)}</span></li>`).join('')}</ul>
      <div class="inline-actions"><button class="btn primary" data-close>باشه</button><a class="btn" href="#notebook" data-close>مدیریت یادآوری‌ها</a></div></div>`;
    m.hidden = false;
    const n = NF.store.data.notif;
    if (n.browser && NF.store.previewDate == null) NF.notify.show('یادآوری‌های نسیم', list.map(r => '• ' + r.text).join('\n'));
  }
  return { render, onOpen, reminders };
})();
