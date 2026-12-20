/* =========================================================================
   KCA Admin Dashboard — Self-Hosted Server API Controller
   ทำงานแยกจากหน้าเว็บหลักทั้งหมด: จัดการเฉพาะข้อมูลเว็บไซต์ผ่าน backend/server.mjs
   ========================================================================= */
(function () {
  'use strict';

  var FILES = {
    site: { label: 'ข้อมูลเว็บไซต์ KCA' }
  };
  var PAGE_TITLE = document.title;
  var DRAFT_KEY = 'kca-admin-draft';
  var TONES = [['info', 'น้ำเงิน (มาตรฐาน)'], ['promo', 'ทอง (โปรโมชัน / สำคัญ)'], ['warning', 'แดง (ด่วน / แจ้งเตือน)']];

  var ROLES = [
    ['owner', 'เจ้าของ', 'ทำได้ทุกอย่าง รวมถึงเพิ่มหรือลบพนักงาน'],
    ['editor', 'ผู้แก้ไข', 'แก้ไขข้อมูลเว็บไซต์ KCA และดูประวัติการแก้ไขได้ แต่จัดการพนักงานไม่ได้'],
    ['viewer', 'ดูอย่างเดียว', 'ดูภาพรวมและตั้งค่าความปลอดภัยของตนเองเท่านั้น แก้ไขข้อมูลเว็บไซต์ไม่ได้']
  ];
  var OWN_SAVE_VIEWS = ['users', 'security'];
  var VIEWER_VIEWS = ['overview', 'security'];

  var DEFAULT_SEO = {
    title: 'สำนักงาน สอบบัญชี KCA | รับตรวจสอบบัญชีโดยผู้สอบบัญชีรับอนุญาต (CPA) กรุงเทพฯ',
    description: 'บริษัท เค.ซี.เอ.ที่ปรึกษาบัญชีและการจัดการ จำกัด (สำนักงาน สอบบัญชี KCA) จดทะเบียนตั้งแต่ พ.ศ. 2539 บริการตรวจสอบงบการเงินโดย CPA ตามมาตรฐาน TSA / TFRS การตรวจสอบพิเศษ ที่ปรึกษาภาษี และควบคุมภายใน ย่านทาวน์อินทาวน์ วังทองหลาง กรุงเทพฯ',
    keywords: 'สำนักงานสอบบัญชี KCA, สำนักงานสอบบัญชี, รับตรวจสอบบัญชี, ผู้สอบบัญชีรับอนุญาต, CPA กรุงเทพ, ค่าสอบบัญชีบริษัท, ตรวจสอบงบการเงินประจำปี, สอบบัญชี BOI, Due Diligence, วางระบบควบคุมภายใน'
  };

  var DEFAULT_CONTACT = {
    officePhone: '02-559-2953–4',
    officePhoneTel: '025592953',
    officePhone2: '02-559-2994',
    officePhone2Tel: '025592994',
    mobile: '',
    email: '',
    lineId: '',
    lineUrl: '',
    facebookUrl: '',
    messengerUrl: '',
    address: '1213/216 หมู่บ้านทาวน์อินทาวน์ ซอย 8/2 (ซอยลาดพร้าว 94 ถนนศรีวรา) แขวงพลับพลา เขตวังทองหลาง กรุงเทพมหานคร 10310',
    hours: 'วันจันทร์ – ศุกร์ เวลา 08:30 – 17:30 น. (นัดหมายล่วงหน้าได้)'
  };

  var DEFAULT_HIGHLIGHTS = [
    { value: '30', accent: '+ ปี', title: 'ความต่อเนื่องตั้งแต่ พ.ศ. 2539', sub: 'สั่งสมประสบการณ์งานสอบบัญชีและที่ปรึกษาองค์กรหลากหลายอุตสาหกรรม' },
    { value: 'TSA', accent: '/ ISA', title: 'มาตรฐานการสอบบัญชีสากล', sub: 'วางแผนและรวบรวมหลักฐานการสอบบัญชีอย่างเป็นระบบ' },
    { value: 'TSQM', accent: '1', title: 'ระบบบริหารคุณภาพงานสอบบัญชี', sub: 'ควบคุมคุณภาพกระดาษทำการและการสอบทานรายงานผู้สอบบัญชี' },
    { value: 'DBD', accent: 'e-Filing', title: 'พร้อมนำส่งงบการเงินอิเล็กทรอนิกส์', sub: 'ประสานงานกับผู้ทำบัญชีเพื่อส่งมอบงบการเงินประจำปีตรงตามกำหนดเวลา' }
  ];

  var DEFAULT_PRICING = {
    tiers: [
      { labelTh: 'งบเปล่า / ไม่มีรายได้', labelEn: 'Dormant / Zero Revenue', min: 6500, max: 9500, tier: 'Dormant Audit' },
      { labelTh: 'ไม่เกิน 5 ล้านบาท', labelEn: 'Up to 5M THB', min: 10000, max: 15000, tier: 'Standard SME Audit' },
      { labelTh: '5 – 20 ล้านบาท', labelEn: '5 – 20M THB', min: 16000, max: 24000, tier: 'Growth Corporate Audit' },
      { labelTh: '20 – 50 ล้านบาท', labelEn: '20 – 50M THB', min: 25000, max: 38000, tier: 'Comprehensive Audit' },
      { labelTh: '50 – 100 ล้านบาท', labelEn: '50 – 100M THB', min: 40000, max: 60000, tier: 'Enterprise Audit' },
      { labelTh: 'มากกว่า 100 ล้านบาท', labelEn: 'Over 100M THB', min: 65000, max: 95000, tier: 'Tailored Engagement' }
    ],
    lpMultiplier: 0.85,
    npoExtra: { min: 2000, max: 4000 },
    addons: {
      inventory: { min: 3000, max: 6000 },
      boi: { min: 5000, max: 10000 },
      english: { min: 3000, max: 5000 },
      multibranch: { min: 4000, max: 8000 }
    }
  };

  var RECOMMENDED_KEYWORDS = [
    'สำนักงานสอบบัญชี KCA',
    'บริษัท เค.ซี.เอ.ที่ปรึกษาบัญชีและการจัดการ จำกัด',
    'รับตรวจสอบบัญชี',
    'สำนักงานสอบบัญชี กรุงเทพ',
    'ผู้สอบบัญชีรับอนุญาต CPA',
    'ค่าสอบบัญชีประจำปี',
    'ตรวจสอบงบการเงิน บจก. / หจก.',
    'ตรวจรับรองบัญชี BOI',
    'Due Diligence ตรวจสอบกิจการ',
    'สำนักงานสอบบัญชี วังทองหลาง ทาวน์อินทาวน์',
    'วางระบบควบคุมภายใน COSO',
    'CPA audit firm Thailand'
  ];

  var PORT_CATEGORIES = [
    ['audit', 'ตรวจสอบบัญชี (CPA)'],
    ['special', 'ตรวจสอบพิเศษ / BOI'],
    ['advisory', 'ควบคุมภายใน & ภาษี']
  ];
  var RATINGS = [
    ['5', '5 ดาว (★★★★★)'],
    ['4', '4 ดาว (★★★★☆)'],
    ['3', '3 ดาว (★★★☆☆)'],
    ['2', '2 ดาว (★★☆☆☆)'],
    ['1', '1 ดาว (★☆☆☆☆)']
  ];
  var DEFAULT_PORTFOLIO = [];
  var DEFAULT_REVIEWS = {
    googleReviewUrl: '',
    note: 'เพื่อคุ้มครองข้อมูลส่วนบุคคลและจรรยาบรรณวิชาชีพ จึงแสดงเฉพาะตำแหน่งและประเภทกิจการของผู้รับบริการ (สามารถเพิ่มและยืนยันรีวิวจริงได้ผ่าน KCA Admin)',
    items: []
  };

  /* ---------------------------------------------------------------------
     State
     --------------------------------------------------------------------- */
  var S = {
    user: null,
    role: null,
    siteUrl: '',
    files: { site: null }, // { data, rev, base, saved }
    newAccess: null,       // รหัสผ่านชั่วคราวที่เพิ่งออก แสดงครั้งเดียว
    view: 'overview',
    portfolioIndex: 0,
    reviewIndex: 0,
    articleIndex: 0
  };

  /* ---------------------------------------------------------------------
     DOM helpers
     --------------------------------------------------------------------- */
  function $(id) { return document.getElementById(id); }

  function append(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { append(el, x); }); return; }
    el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }

  function h(tag, props) {
    var el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v == null || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected') el[k] = v;
        else el.setAttribute(k, v === true ? '' : v);
      });
    }
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }

  var toastTimer = null;
  function toast(msg, isError) {
    var t = $('toast');
    t.textContent = msg;
    t.className = 'toast is-visible' + (isError ? ' toast--error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, isError ? 6000 : 3500);
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function publicOrigin() { return S.siteUrl || location.origin; }
  function isLocalSite() {
    var host = location.hostname;
    try { host = new URL(publicOrigin()).hostname; } catch (e) { /* keep location.hostname */ }
    return /^(localhost|127\.0\.0\.1)$/.test(host);
  }
  function localWarning(text) {
    return isLocalSite() ? h('p', { class: 'alert alert--warn', text: text }) : null;
  }
  function copyText(text, done) {
    var fail = function () { toast('คัดลอกอัตโนมัติไม่ได้ เลือกข้อความแล้วคัดลอกเอง', true); };
    if (!navigator.clipboard) return fail();
    navigator.clipboard.writeText(text).then(function () { toast(done); }, fail);
  }

  /* ---------------------------------------------------------------------
     Date helpers
     --------------------------------------------------------------------- */
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function toLocalInput(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fromLocalInput(v) {
    if (!v) return '';
    var d = new Date(v);
    return isNaN(d) ? '' : d.toISOString();
  }
  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d)) return '—';
    return d.toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' น.';
  }
  function endOfDay(d) { var x = new Date(d); x.setHours(23, 59, 0, 0); return x; }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function endOfMonth() { var n = new Date(); return endOfDay(new Date(n.getFullYear(), n.getMonth() + 1, 0)); }

  function scheduleStatus(item, now) {
    now = now || Date.now();
    if (item.hidden) return { k: 'hidden', l: 'ซ่อนอยู่' };
    if (item.startAt && Date.parse(item.startAt) > now) return { k: 'scheduled', l: 'ตั้งเวลาไว้' };
    if (item.endAt && Date.parse(item.endAt) <= now) return { k: 'expired', l: 'หมดเวลาแสดง' };
    return { k: 'live', l: 'กำลังแสดง' };
  }
  function scheduleText(item) {
    var a = item.startAt ? 'เริ่ม ' + fmtDate(item.startAt) : 'เริ่มทันที';
    var b = item.endAt ? 'ถึง ' + fmtDate(item.endAt) : 'ไม่มีวันหมดอายุ';
    return a + ' · ' + b;
  }
  function scheduleError(obj) {
    if (obj.startAt && obj.endAt && Date.parse(obj.endAt) <= Date.parse(obj.startAt)) return 'เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม';
    return null;
  }

  /* ---------------------------------------------------------------------
     Server API
     --------------------------------------------------------------------- */
  var API_TIMEOUT_MS = { read: 20000, write: 60000 };

  function api(path, opts) {
    opts = opts || {};
    var hasBody = opts.method && opts.method !== 'GET';
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, hasBody ? API_TIMEOUT_MS.write : API_TIMEOUT_MS.read) : 0;
    return fetch('api/' + path, {
      method: opts.method || 'GET',
      headers: hasBody ? { 'Content-Type': 'application/json' } : {},
      body: hasBody ? JSON.stringify(opts.body || {}) : undefined,
      cache: 'no-store',
      credentials: 'same-origin',
      signal: ctrl ? ctrl.signal : undefined
    }).finally(function () { clearTimeout(timer); }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (j) {
        if (res.ok) return j;
        var err = new Error((j && j.error) || ('HTTP ' + res.status));
        err.status = res.status;
        err.needCode = !!(j && j.needCode);
        if (res.status === 401 && S.user) sessionExpired();
        throw err;
      });
    });
  }

  function friendlyError(err) {
    if (!err) return 'เกิดข้อผิดพลาด';
    if (err.status === 409) return 'มีคนบันทึกข้อมูลนี้ไปก่อนแล้ว กด "โหลดข้อมูลล่าสุด" แล้วแก้ไขอีกครั้ง (งานที่แก้ไว้จะยังกู้คืนได้)';
    if (err.name === 'TypeError') return 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง';
    if (err.name === 'AbortError') return 'เซิร์ฟเวอร์ตอบช้าเกินไป ลองใหม่อีกครั้ง';
    return err.message || 'เกิดข้อผิดพลาด';
  }

  /* ---------------------------------------------------------------------
     Data normalisation
     --------------------------------------------------------------------- */
  function normalizeSite(d) {
    d = (d && typeof d === 'object') ? d : {};
    d.version = d.version || 1;
    d.seo = Object.assign({}, DEFAULT_SEO, d.seo || {});
    var a = d.announcement = Object.assign({ enabled: false, text: '', linkLabel: '', linkUrl: '', tone: 'info', startAt: '', endAt: '' }, d.announcement || {});
    a.enabled = !!a.enabled;
    d.contact = Object.assign({}, DEFAULT_CONTACT, d.contact || {});
    d.highlights = (Array.isArray(d.highlights) && d.highlights.length) ? d.highlights : clone(DEFAULT_HIGHLIGHTS);

    var p = d.pricing = d.pricing || {};
    var rows = Array.isArray(p.tiers) ? p.tiers : [];
    p.tiers = DEFAULT_PRICING.tiers.map(function (def, i) { return Object.assign({}, def, rows[i] || {}); });
    p.lpMultiplier = p.lpMultiplier != null ? p.lpMultiplier : DEFAULT_PRICING.lpMultiplier;
    p.npoExtra = Object.assign({}, DEFAULT_PRICING.npoExtra, p.npoExtra || {});
    p.addons = p.addons || {};
    ['inventory', 'boi', 'english', 'multibranch'].forEach(function (k) {
      p.addons[k] = Object.assign({}, DEFAULT_PRICING.addons[k], p.addons[k] || {});
    });

    d.articles = Array.isArray(d.articles) ? d.articles.map(function (art) {
      art = art || {};
      if (!Array.isArray(art.paragraphs)) art.paragraphs = [];
      return Object.assign({ id: '', tag: 'AUDIT INSIGHTS', readTime: 'อ่าน 3 นาที', title: '', summary: '', paragraphs: [], hidden: false, startAt: '', endAt: '' }, art);
    }) : [];
    d.portfolio = Array.isArray(d.portfolio) ? d.portfolio.map(function (it) {
      it = it || {};
      return Object.assign({ id: '', category: 'audit', categoryLabel: 'ตรวจสอบบัญชี (CPA)', industry: '', scale: '', year: '', title: '', scope: '', outcome: '', hidden: false }, it);
    }) : clone(DEFAULT_PORTFOLIO);
    var rv = d.reviews = (d.reviews && typeof d.reviews === 'object') ? d.reviews : clone(DEFAULT_REVIEWS);
    rv.googleReviewUrl = rv.googleReviewUrl || '';
    rv.note = rv.note != null ? rv.note : DEFAULT_REVIEWS.note;
    rv.items = Array.isArray(rv.items) ? rv.items.map(function (it) {
      it = it || {};
      return Object.assign({ id: '', rating: 5, quote: '', author: '', company: '', service: '', dateLabel: '', verified: false, hidden: false }, it);
    }) : [];
    d.faq = Array.isArray(d.faq) ? d.faq : [];
    d.checklist = Array.isArray(d.checklist) ? d.checklist.map(function (x) { return String(x || ''); }) : [];
    return d;
  }

  function setFile(key, r) {
    var norm = normalizeSite(r.data);
    S.files[key] = { data: norm, rev: r.rev, base: JSON.stringify(norm), saved: r.saved || null };
  }
  function isDirty(key) { var f = S.files[key]; return !!f && JSON.stringify(f.data) !== f.base; }
  function dirtyKeys() { return Object.keys(FILES).filter(isDirty); }

  /* ---------------------------------------------------------------------
     Loading files
     --------------------------------------------------------------------- */
  function loadAll() {
    $('view').replaceChildren(h('div', { class: 'loading' }, h('span', { class: 'spinner' }), 'กำลังโหลดข้อมูลเว็บไซต์ KCA…'));
    return api('data/site').then(function (r) {
      setFile('site', r);
      updateDirtyUI();
      offerDraftRestore();
      render();
    });
  }

  /* ---------------------------------------------------------------------
     Draft autosave (localStorage)
     --------------------------------------------------------------------- */
  var draftTimer = null;
  function scheduleDraftSave() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraft, 400);
  }
  function saveDraft() {
    try {
      var keys = dirtyKeys();
      if (!keys.length || !S.user) { localStorage.removeItem(DRAFT_KEY); return; }
      var d = { user: S.user, savedAt: new Date().toISOString(), files: {} };
      keys.forEach(function (k) { d.files[k] = { data: S.files[k].data, rev: S.files[k].rev }; });
      localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch (e) { /* ignore */ }
  }
  function readDraft() {
    try {
      var d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      return d && d.user === S.user ? d : null;
    } catch (e) { return null; }
  }
  function clearDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ } }

  function offerDraftRestore() {
    var d = readDraft();
    var area = $('notice-area');
    area.replaceChildren();
    if (!d || !d.files || !d.files.site) return;
    if (JSON.stringify(normalizeSite(clone(d.files.site.data))) === S.files.site.base) { clearDraft(); return; }
    var outdated = d.files.site.rev && S.files.site.rev && d.files.site.rev !== S.files.site.rev;
    var box = h('div', { class: 'alert alert--warn notice' },
      h('p', null, 'พบงานที่แก้ไว้แต่ยังไม่ได้เผยแพร่ (บันทึกเมื่อ ' + fmtDate(d.savedAt) + ')' +
        (outdated ? ' — ระหว่างนั้นไฟล์บนเว็บมีการเปลี่ยนแปลง ควรตรวจสอบก่อนเผยแพร่' : '')),
      h('button', {
        type: 'button', class: 'btn btn--primary btn--sm', text: 'กู้คืนงานที่แก้ไว้',
        onclick: function () {
          S.files.site.data = normalizeSite(clone(d.files.site.data));
          area.replaceChildren();
          changed();
          render();
          toast('กู้คืนงานที่แก้ไว้แล้ว');
        }
      }),
      h('button', {
        type: 'button', class: 'btn btn--ghost btn--sm', text: 'ทิ้ง',
        onclick: function () { clearDraft(); area.replaceChildren(); }
      })
    );
    area.appendChild(box);
  }

  /* ---------------------------------------------------------------------
     Change tracking
     --------------------------------------------------------------------- */
  function changed(after) {
    if (typeof after === 'function') after();
    updateDirtyUI();
    scheduleDraftSave();
  }

  function updateDirtyUI() {
    var keys = dirtyKeys();
    var chip = $('dirty-chip');
    chip.hidden = !keys.length;
    chip.textContent = 'ยังไม่ได้เผยแพร่ · ' + FILES.site.label;
    $('publish-btn').disabled = !keys.length;
    $('discard-btn').disabled = !keys.length;
  }

  window.addEventListener('beforeunload', function (e) {
    if (dirtyKeys().length || S.newAccess) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ---------------------------------------------------------------------
     Form builders
     --------------------------------------------------------------------- */
  function fieldWrap(label, control, hint, err, countEl) {
    return h('label', { class: 'field' },
      label ? h('span', { class: 'field-label' }, h('span', { text: label }), countEl || null) : null,
      control,
      hint ? h('span', { class: 'field-hint', text: hint }) : null,
      err ? h('span', { class: 'field-error', text: err }) : null
    );
  }

  function textField(label, obj, key, o) {
    o = o || {};
    var val = obj[key] == null ? '' : obj[key];
    if (o.list) val = (Array.isArray(val) ? val : []).join('\n\n');
    var input = h(o.multiline ? 'textarea' : 'input', {
      type: o.multiline ? null : (o.number ? 'number' : (o.type || 'text')),
      value: String(val),
      placeholder: o.placeholder || null,
      maxlength: o.max || null,
      rows: o.rows || null,
      min: o.number ? (o.min != null ? o.min : 0) : null,
      step: o.number ? (o.step || 'any') : null,
      spellcheck: o.type === 'url' || o.type === 'email' ? 'false' : null,
      'aria-label': label ? null : (o.aria || null)
    });
    var countEl = o.counter ? h('span', { class: 'count-pill' }) : null;
    function refreshCount() {
      if (!o.counter || !countEl) return;
      var len = input.value.length;
      countEl.textContent = len + ' ตัวอักษร' + (o.rec ? ' (แนะนำ ' + o.rec + ')' : '');
      var good = !o.minRec || (len >= o.minRec && len <= o.maxRec);
      countEl.className = 'count-pill ' + (good ? 'count-pill--ok' : 'count-pill--warn');
    }
    refreshCount();

    input.addEventListener('input', function () {
      var v = input.value;
      if (o.number) v = v === '' ? '' : Number(v);
      else if (o.list) v = v.split(/\n{2,}|\n/).map(function (s) { return s.trim(); }).filter(Boolean);
      obj[key] = v;
      refreshCount();
      changed(o.after);
    });
    return fieldWrap(label, input, o.hint, o.err, countEl);
  }

  function selectField(label, obj, key, options, o) {
    o = o || {};
    var current = obj[key] == null ? '' : String(obj[key]);
    var known = options.some(function (op) { return op[0] === current; });
    var sel = h('select', null,
      (!known && current) ? h('option', { value: current, text: current }) : null,
      options.map(function (op) { return h('option', { value: op[0], text: op[1], selected: op[0] === current }); })
    );
    if (!known && current) sel.value = current;
    sel.addEventListener('change', function () {
      obj[key] = o.number ? Number(sel.value) : sel.value;
      changed(o.after);
    });
    return fieldWrap(label, sel, o.hint);
  }

  function dateField(label, obj, key, o) {
    o = o || {};
    var input = h('input', { type: 'datetime-local', value: toLocalInput(obj[key]) });
    input.addEventListener('change', function () {
      obj[key] = fromLocalInput(input.value);
      changed(o.after);
    });
    return fieldWrap(label, input, o.hint, o.err);
  }

  function switchField(label, checked, onChange) {
    var input = h('input', { type: 'checkbox', checked: !!checked });
    input.addEventListener('change', function () { onChange(input.checked); });
    return h('label', { class: 'switch' }, input, h('span', { class: 'switch-track', 'aria-hidden': 'true' }), h('span', { text: label }));
  }

  function segmented(options, current, onPick) {
    var wrap = h('div', { class: 'segmented', role: 'group' });
    options.forEach(function (op) {
      wrap.appendChild(h('button', {
        type: 'button', text: op[1], class: op[0] === current ? 'is-active' : null,
        'aria-pressed': op[0] === current ? 'true' : 'false',
        onclick: function () { onPick(op[0]); }
      }));
    });
    return wrap;
  }

  function card(title, sub, body, actions) {
    return h('section', { class: 'card' },
      (title || actions) ? h('div', { class: 'card-head' },
        h('div', null, title ? h('h2', { text: title }) : null, sub ? h('p', { class: 'muted', text: sub }) : null),
        actions ? h('div', { class: 'row' }, actions) : null
      ) : null,
      body
    );
  }

  function moveItem(arr, i, dir) {
    var j = i + dir;
    if (j < 0 || j >= arr.length) return false;
    var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    return true;
  }

  function rowTools(arr, i, rerender, opts) {
    opts = opts || {};
    return h('div', { class: 'rep-tools' },
      h('button', { type: 'button', class: 'icon-btn', title: 'เลื่อนขึ้น', 'aria-label': 'เลื่อนขึ้น', text: '↑', disabled: i === 0,
        onclick: function () { if (moveItem(arr, i, -1)) changed(rerender); } }),
      h('button', { type: 'button', class: 'icon-btn', title: 'เลื่อนลง', 'aria-label': 'เลื่อนลง', text: '↓', disabled: i === arr.length - 1,
        onclick: function () { if (moveItem(arr, i, 1)) changed(rerender); } }),
      h('button', { type: 'button', class: 'icon-btn', title: 'ลบ', 'aria-label': 'ลบ', text: '✕', disabled: arr.length <= (opts.min || 0),
        onclick: function () { if (confirm('ลบรายการนี้?')) { arr.splice(i, 1); changed(rerender); } } })
    );
  }

  function scheduleQuick(obj, rerender) {
    function set(start, end) {
      if (start !== undefined) obj.startAt = start;
      if (end !== undefined) obj.endAt = end;
      changed(rerender);
    }
    function base() { return obj.startAt && Date.parse(obj.startAt) > Date.now() ? new Date(obj.startAt) : new Date(); }
    return h('div', { class: 'quick' },
      h('button', { type: 'button', class: 'btn btn--ghost btn--xs', text: 'เริ่มทันที', onclick: function () { set('', undefined); } }),
      h('button', { type: 'button', class: 'btn btn--ghost btn--xs', text: 'แสดง 7 วัน', onclick: function () { set(undefined, endOfDay(addDays(base(), 7)).toISOString()); } }),
      h('button', { type: 'button', class: 'btn btn--ghost btn--xs', text: 'แสดง 30 วัน', onclick: function () { set(undefined, endOfDay(addDays(base(), 30)).toISOString()); } }),
      h('button', { type: 'button', class: 'btn btn--ghost btn--xs', text: 'ถึงสิ้นเดือนนี้', onclick: function () { set(undefined, endOfMonth().toISOString()); } }),
      h('button', { type: 'button', class: 'btn btn--ghost btn--xs', text: 'ไม่มีวันหมดอายุ', onclick: function () { set(undefined, ''); } })
    );
  }

  /* ---------------------------------------------------------------------
     Views Map
     --------------------------------------------------------------------- */
  var VIEWS = {
    overview: { title: 'ภาพรวมเว็บไซต์ KCA', sub: 'สรุปสถานะข้อมูล กำหนดการประกาศ และสถานะข้อมูลบนเซิร์ฟเวอร์', render: renderOverview },
    announce: { title: 'แถบประกาศด้านบนเว็บ', sub: 'แจ้งข่าวด่วน กำหนดการรับงานปิดงบ หรือวันหยุดสำนักงาน พร้อมตั้งเวลาเปิด–ปิดอัตโนมัติ', render: renderAnnounce },
    contact: { title: 'ข้อมูลติดต่อและที่ตั้ง', sub: 'เบอร์โทรสำนักงาน อีเมล LINE ที่อยู่ และเวลาทำการของสำนักงาน สอบบัญชี KCA', render: renderContact },
    highlights: { title: 'จุดเด่นองค์กร 4 ช่อง', sub: 'กล่องตัวเลข/มาตรฐานวิชาชีพในส่วน "เกี่ยวกับ KCA"', render: renderHighlights },
    pricing: { title: 'อัตราค่าธรรมเนียมสอบบัญชี', sub: 'ช่วงราคาและปัจจัยคำนวณในเครื่องมือประเมินค่าสอบบัญชีประจำปี (บาท/ปี)', render: renderPricing },
    portfolio: { title: 'รวมผลงานและกรณีศึกษา', sub: 'เพิ่ม แก้ไข จัดหมวดหมู่ และเรียงลำดับตัวอย่างผลงานสอบบัญชี (#portfolio)', render: renderPortfolio },
    reviews: { title: 'รีวิวจากผู้ใช้บริการจริง', sub: 'จัดการความเห็นผู้รับบริการ ดาวคะแนน สถานะ Verified และลิงก์รีวิว Google Maps (#reviews)', render: renderReviews },
    articles: { title: 'บทความวิชาชีพสอบบัญชี', sub: 'เพิ่ม แก้ไข จัดลำดับ และตั้งเวลาแสดงบทความในส่วน Audit Insights', render: renderArticles },
    faq: { title: 'คำถามที่พบบ่อย (FAQ)', sub: 'แก้ไขคำถาม–คำตอบที่ลูกค้าค้นหาบ่อย รองรับ **ตัวหนา** และ [ลิงก์](#estimator)', render: renderFaq },
    checklist: { title: 'คู่มือเตรียมเอกสาร (Checklist)', sub: 'รายการเอกสารในหน้าต่าง Audit Readiness Checklist', render: renderChecklist },
    seo: { title: 'SEO & Google Search', sub: 'จัดการ Title, Description, Keywords ที่ Google ใช้ดึงไปแสดงผลการค้นหา พร้อมคำแนะนำคีย์เวิร์ด', render: renderSeo },
    history: { title: 'ประวัติการแก้ไขข้อมูลเว็บไซต์', sub: 'ดูประวัติการเผยแพร่และย้อนกลับเป็นฉบับร่างได้', render: renderHistory },
    users: { title: 'ผู้ใช้งาน', sub: 'เพิ่มพนักงานและกำหนดว่าแต่ละคนทำอะไรได้', render: renderUsers },
    security: { title: 'ความปลอดภัย', sub: 'รหัสผ่านและการยืนยันตัวตนของบัญชีที่กำลังใช้อยู่', render: renderSecurity }
  };

  function canView(v) {
    if (!Object.prototype.hasOwnProperty.call(VIEWS, v)) return false;
    if (S.role === 'viewer') return VIEWER_VIEWS.indexOf(v) >= 0;
    return v !== 'users' || S.role === 'owner';
  }

  function render() {
    var v = canView(S.view) ? S.view : 'overview';
    S.view = v;
    $('view-title').textContent = VIEWS[v].title;
    $('view-sub').textContent = VIEWS[v].sub;
    Array.prototype.forEach.call(document.querySelectorAll('#sidebar-nav button'), function (b) {
      var active = b.getAttribute('data-view') === v;
      b.hidden = !canView(b.getAttribute('data-view'));
      b.classList.toggle('is-active', active);
      if (active) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    var noPublish = S.role === 'viewer' || (OWN_SAVE_VIEWS.indexOf(v) >= 0 && !dirtyKeys().length);
    ['discard-btn', 'publish-btn'].forEach(function (id) { $(id).hidden = noPublish; });
    var view = $('view');
    view.replaceChildren();
    if (!S.files.site) return;
    VIEWS[v].render(view);
  }

  function go(v) {
    if (!canView(v)) return;
    if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
    S.view = v;
    render();
    window.scrollTo(0, 0);
  }

  /* ----- 1. Overview ----- */
  function renderOverview(root) {
    var site = S.files.site.data;
    var now = Date.now();
    var liveArts = site.articles.filter(function (a) { return scheduleStatus(a, now).k === 'live'; }).length;
    var livePort = site.portfolio.filter(function (p) { return !p.hidden; }).length;
    var visReviews = site.reviews.items.filter(function (r) { return !r.hidden; });
    var verReviews = visReviews.filter(function (r) { return !!r.verified; }).length;
    var ann = site.announcement;
    var annStatus = !ann.enabled || !ann.text ? 'ปิดอยู่' : scheduleStatus({ startAt: ann.startAt, endAt: ann.endAt }, now).l;
    var canEdit = S.role !== 'viewer';

    root.appendChild(h('div', { class: 'kpis' },
      kpi('ผลงานที่แสดงผล', livePort, 'จากทั้งหมด ' + site.portfolio.length + ' เคส'),
      kpi('รีวิวลูกค้าที่แสดงผล', visReviews.length, verReviews ? 'ยืนยันผู้ใช้บริการจริง ' + verReviews + ' รายการ' : 'จากทั้งหมด ' + site.reviews.items.length + ' รายการ'),
      kpi('บทความที่กำลังแสดง', liveArts, 'จากทั้งหมด ' + site.articles.length + ' บทความ'),
      kpi('แถบประกาศ / FAQ', annStatus, 'FAQ ' + site.faq.length + ' ข้อ')
    ));

    var events = [];
    site.articles.forEach(function (it, i) {
      if (it.hidden) return;
      if (it.startAt && Date.parse(it.startAt) > now) events.push({ t: Date.parse(it.startAt), k: 'scheduled', l: 'เริ่มแสดงบทความ', title: it.title, go: function () { S.articleIndex = i; go('articles'); } });
      if (it.endAt && Date.parse(it.endAt) > now) events.push({ t: Date.parse(it.endAt), k: 'expired', l: 'หยุดแสดงบทความ', title: it.title, go: function () { S.articleIndex = i; go('articles'); } });
    });
    if (ann.enabled && ann.text) {
      if (ann.startAt && Date.parse(ann.startAt) > now) events.push({ t: Date.parse(ann.startAt), k: 'scheduled', l: 'เปิดประกาศ', title: ann.text, go: function () { go('announce'); } });
      if (ann.endAt && Date.parse(ann.endAt) > now) events.push({ t: Date.parse(ann.endAt), k: 'expired', l: 'ปิดประกาศ', title: ann.text, go: function () { go('announce'); } });
    }
    events.sort(function (a, b) { return a.t - b.t; });

    var upcoming = events.length
      ? h('ul', { class: 'list' }, events.slice(0, 10).map(function (e) {
        return h('li', null,
          h('span', { class: 'badge badge--' + e.k, text: e.l }),
          h('div', { class: 'grow' }, h('div', { class: 'title', text: e.title || '(ไม่มีชื่อ)' }), h('div', { class: 'meta', text: fmtDate(new Date(e.t).toISOString()) })),
          canEdit ? h('button', { type: 'button', class: 'btn btn--ghost btn--xs', text: 'แก้ไข', onclick: e.go }) : null
        );
      }))
      : h('div', { class: 'empty', text: 'ยังไม่มีรายการที่ตั้งเวลาไว้ล่วงหน้า' });

    var saved = S.files.site.saved;
    var serverInfo = h('div', { class: 'stack' },
      h('ul', { class: 'list' },
        h('li', null, h('div', { class: 'grow' },
          h('div', { class: 'title', text: FILES.site.label }),
          h('div', { class: 'meta', text: saved ? 'บันทึกล่าสุด ' + fmtDate(saved.savedAt) + ' โดย ' + (saved.user || '-') + (saved.message ? ' · ' + saved.message : '') : 'ข้อมูลตั้งต้น' })
        )),
        h('li', null, h('div', { class: 'grow' },
          h('div', { class: 'title', text: 'ที่อยู่หน้าเว็บสาธารณะ' }),
          h('div', { class: 'meta' }, h('a', { href: publicOrigin() + '/', target: '_blank', rel: 'noopener noreferrer', text: publicOrigin() + '/' }))
        ))
      )
    );

    root.appendChild(h('div', { class: 'overview-grid' },
      card('กำหนดการที่ตั้งเวลาไว้', 'รายการที่เปิด/ปิดอัตโนมัติตามวันและเวลา', upcoming),
      card('สถานะข้อมูลบนเซิร์ฟเวอร์', null, serverInfo)
    ));

    if (canEdit) {
      root.appendChild(card('ทางลัดจัดการข้อมูล', null, h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn btn--primary btn--sm', text: '+ เพิ่มผลงาน', onclick: function () { addPortfolio(); go('portfolio'); } }),
        h('button', { type: 'button', class: 'btn btn--primary btn--sm', text: '+ เพิ่มรีวิวลูกค้า', onclick: function () { addReview(); go('reviews'); } }),
        h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: '+ เพิ่มบทความใหม่', onclick: function () { addArticle(); go('articles'); } }),
        h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: 'ตั้งค่า SEO Google Search', onclick: function () { go('seo'); } }),
        h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: 'ปรับราคาค่าสอบบัญชี', onclick: function () { go('pricing'); } })
      )));
    }
  }

  function kpi(label, value, sub) {
    return h('div', { class: 'kpi' }, h('small', { text: label }), h('strong', { text: String(value) }), h('span', { text: sub }));
  }

  /* ----- 2. Announcement ----- */
  function renderAnnounce(root) {
    var a = S.files.site.data.announcement;
    var rerender = function () { render(); };
    var preview = h('div');
    var statusLine = h('p', { class: 'small' });

    function refresh() {
      var st = !a.enabled ? { k: 'hidden', l: 'ปิดอยู่' } : !a.text ? { k: 'hidden', l: 'ยังไม่มีข้อความ' } : scheduleStatus({ startAt: a.startAt, endAt: a.endAt });
      statusLine.replaceChildren(h('span', { class: 'badge badge--' + st.k, text: st.l }), ' ', scheduleText(a));
      preview.replaceChildren(h('div', { class: 'announce-preview announce-preview--' + (a.tone || 'info') },
        a.text || 'ข้อความประกาศของ KCA จะแสดงตรงนี้',
        a.linkUrl ? h('u', { text: a.linkLabel || 'ดูรายละเอียด' }) : null
      ));
    }

    var body = h('div', { class: 'stack' },
      h('div', { class: 'row row--between' },
        switchField('เปิดแสดงแถบประกาศบนหน้าเว็บ', a.enabled, function (on) { a.enabled = on; changed(refresh); }),
        statusLine
      ),
      textField('ข้อความประกาศ', a, 'text', { multiline: true, rows: 2, max: 200, placeholder: 'เช่น เปิดรับจองคิวตรวจสอบบัญชีประจำปี รอบสิ้นสุด 31 ธ.ค. แล้ว', after: refresh }),
      h('div', { class: 'grid-2' },
        textField('ข้อความลิงก์ (ไม่บังคับ)', a, 'linkLabel', { max: 40, placeholder: 'ประเมินค่าธรรมเนียม →', after: refresh }),
        textField('ลิงก์ปลายทาง (ไม่บังคับ)', a, 'linkUrl', { placeholder: '#estimator หรือ https://…', hint: 'ใส่ #section ภายในเว็บ หรือ URL ที่ขึ้นต้นด้วย https://', after: refresh })
      ),
      h('div', { class: 'field' }, h('span', { class: 'field-label', text: 'โทนสีของแถบประกาศ' }),
        segmented(TONES, a.tone || 'info', function (v) { a.tone = v; changed(rerender); })),
      h('div', { class: 'schedule-box stack' },
        h('div', { class: 'grid-2' },
          dateField('เริ่มแสดง', a, 'startAt', { hint: 'เว้นว่าง = แสดงทันที', after: rerender }),
          dateField('หยุดแสดง', a, 'endAt', { hint: 'เว้นว่าง = แสดงจนกว่าจะปิด', err: scheduleError(a), after: rerender })
        ),
        scheduleQuick(a, rerender)
      )
    );
    refresh();
    root.appendChild(card('ตั้งค่าแถบประกาศ', 'ผู้เข้าชมกดปิดชั่วคราวได้ และจะแสดงผลเหนือ Header เมื่อเปิดใช้งาน', body));
    root.appendChild(card('ตัวอย่างแถบประกาศ', null, preview));
  }

  /* ----- 3. Contact ----- */
  function renderContact(root) {
    var c = S.files.site.data.contact;
    root.appendChild(card('เบอร์โทรศัพท์และเวลาทำการ (แสดงผลหลัก)', 'อัปเดตเบอร์โทรศัพท์ในหน้าแรก ฟอร์มติดต่อ เมนูมือถือ และท้ายเว็บทันที', h('div', { class: 'stack' },
      h('div', { class: 'grid-2' },
        textField('โทรศัพท์สำนักงาน (หลัก)', c, 'officePhone', { type: 'tel', placeholder: '02-559-2953–4' }),
        textField('รหัสกดโทรออก (ตัวเลขล้วน)', c, 'officePhoneTel', { placeholder: '025592953' })
      ),
      h('div', { class: 'grid-2' },
        textField('โทรศัพท์สำนักงาน (สายที่ 2)', c, 'officePhone2', { type: 'tel', placeholder: '02-559-2994' }),
        textField('รหัสกดโทรออกสายที่ 2', c, 'officePhone2Tel', { placeholder: '025592994' })
      ),
      textField('ที่อยู่สำนักงาน (ใช้สร้างแผนที่ Google Maps อัตโนมัติ)', c, 'address', { multiline: true, rows: 2 }),
      textField('เวลาทำการ', c, 'hours')
    )));

    root.appendChild(card('ช่องทางเสริมของ KCA (เว้นว่างไว้หากยังไม่ใช้ — หน้าเว็บจะซ่อนให้อัตโนมัติ)', 'เมื่อกรอกอีเมล LINE หรือ Facebook ของ KCA หน้าเว็บจะแสดงปุ่มและลิงก์เหล่านั้นให้โดยอัตโนมัติ', h('div', { class: 'stack' },
      h('div', { class: 'grid-2' },
        textField('เบอร์มือถือสายตรง KCA (ไม่บังคับ)', c, 'mobile', { type: 'tel', placeholder: '08x-xxx-xxxx' }),
        textField('อีเมลสำนักงาน KCA (ไม่บังคับ)', c, 'email', { type: 'email', placeholder: 'audit@kca...' })
      ),
      h('div', { class: 'grid-2' },
        textField('LINE ID ของ KCA (ไม่บังคับ)', c, 'lineId', { placeholder: '@kca...' }),
        textField('ลิงก์ LINE OA ของ KCA (ไม่บังคับ)', c, 'lineUrl', { type: 'url', placeholder: 'https://line.me/R/ti/p/@...' })
      ),
      h('div', { class: 'grid-2' },
        textField('ลิงก์ Facebook Page KCA (ไม่บังคับ)', c, 'facebookUrl', { type: 'url', placeholder: 'https://www.facebook.com/...' }),
        textField('ลิงก์ Messenger KCA (ไม่บังคับ)', c, 'messengerUrl', { type: 'url', placeholder: 'https://m.me/...' })
      )
    )));
  }

  /* ----- 4. Highlights ----- */
  function renderHighlights(root) {
    var list = S.files.site.data.highlights;
    var rerender = function () { render(); };
    var rows = h('div', { class: 'repeater' });
    list.forEach(function (item, i) {
      rows.appendChild(h('div', { class: 'rep-row rep-row--highlight' },
        textField('ค่าเด่น', item, 'value', { max: 16, placeholder: '30' }),
        textField('คำต่อท้าย', item, 'accent', { max: 16, placeholder: '+ ปี' }),
        h('div', { class: 'stack' },
          textField('หัวข้อจุดเด่น', item, 'title', { max: 70 }),
          textField('คำอธิบายสั้น', item, 'sub', { max: 160 })
        ),
        rowTools(list, i, rerender, { min: 1 })
      ));
    });
    var add = list.length < 6
      ? h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: '+ เพิ่มจุดเด่น', onclick: function () {
        list.push({ value: '', accent: '', title: '', sub: '' }); changed(rerender);
      } })
      : null;
    root.appendChild(card('กล่องจุดเด่นองค์กร (#about)', 'แนะนำ 4 กล่องเพื่อให้จัดเป็นตาราง 2×2 พอดี (สูงสุด 6 กล่อง)', rows, add));
  }

  /* ----- 5. Pricing ----- */
  function renderPricing(root) {
    var p = S.files.site.data.pricing;
    var rangeChecks = [];
    function numInput(obj, key, aria, step) {
      var input = h('input', { type: 'number', min: 0, step: step || 500, value: String(obj[key] == null ? '' : obj[key]), 'aria-label': aria });
      input.addEventListener('input', function () {
        obj[key] = input.value === '' ? '' : Number(input.value);
        changed(markRange);
      });
      return input;
    }
    function markRange() {
      rangeChecks.forEach(function (rc) {
        var bad = !(Number(rc.o.min) >= 0) || !(Number(rc.o.max) >= Number(rc.o.min)) || rc.o.min === '' || rc.o.max === '';
        rc.a.classList.toggle('is-invalid', bad);
        rc.b.classList.toggle('is-invalid', bad);
      });
    }
    function pair(obj, label) {
      var a = numInput(obj, 'min', label + ' ต่ำสุด');
      var b = numInput(obj, 'max', label + ' สูงสุด');
      rangeChecks.push({ o: obj, a: a, b: b });
      return [a, b];
    }

    var tbody = h('tbody');
    p.tiers.forEach(function (row, i) {
      var pr = pair(row, row.labelTh || ('ระดับ ' + (i + 1)));
      var lblTh = h('input', { type: 'text', value: row.labelTh || '', maxlength: 40, 'aria-label': 'ชื่อช่วงรายได้ (ไทย)' });
      lblTh.addEventListener('input', function () { row.labelTh = lblTh.value; changed(); });
      var tier = h('input', { type: 'text', value: row.tier || '', maxlength: 40, 'aria-label': 'ชื่อระดับบริการ' });
      tier.addEventListener('input', function () { row.tier = tier.value; changed(); });
      tbody.appendChild(h('tr', null,
        h('td', { text: 'ขั้นที่ ' + (i + 1) }),
        h('td', null, lblTh),
        h('td', null, pr[0]),
        h('td', null, pr[1]),
        h('td', null, tier)
      ));
    });

    root.appendChild(card('ตารางฐานค่าธรรมเนียมตามระดับรายได้ประจำปี (บาท/ปี)', 'ใช้คำนวณสำหรับบริษัทจำกัดก่อนบวกปัจจัยเพิ่มเติม', h('div', { class: 'table-wrap' },
      h('table', { class: 'price' },
        h('thead', null, h('tr', null, h('th', { text: 'ระดับ' }), h('th', { text: 'ช่วงรายได้ (ไทย)' }), h('th', { text: 'ต่ำสุด (บาท)' }), h('th', { text: 'สูงสุด (บาท)' }), h('th', { text: 'ชื่อแพ็กเกจ' }))),
        tbody
      )
    )));

    var addonsTbody = h('tbody');
    function addRow(label, obj) {
      var pr = pair(obj, label);
      addonsTbody.appendChild(h('tr', null, h('td', { text: label }), h('td', null, pr[0]), h('td', null, pr[1])));
    }
    addRow('มูลนิธิ / สมาคม / นิติบุคคลอาคารชุด (บวกเพิ่ม)', p.npoExtra);
    addRow('มีสินค้าคงเหลือ (สังเกตการณ์ตรวจนับ)', p.addons.inventory);
    addRow('กิจการได้รับสิทธิ BOI', p.addons.boi);
    addRow('ต้องการงบการเงินฉบับภาษาอังกฤษ', p.addons.english);
    addRow('มีหลายสาขา / ปริมาณรายการค้าจำนวนมาก', p.addons.multibranch);

    var lpInput = numInput(p, 'lpMultiplier', 'ตัวคูณสำหรับ หจก.', 0.05);
    root.appendChild(card('ปัจจัยเพิ่มเติมและตัวคูณนิติบุคคล', null, h('div', { class: 'stack' },
      h('div', { class: 'grid-2' }, fieldWrap('สัดส่วนราคาสำหรับห้างหุ้นส่วนจำกัด (หจก.) เช่น 0.85 = ลด 15%', lpInput, 'ปัดเศษเป็นหลัก 500 บาทอัตโนมัติ')),
      h('div', { class: 'table-wrap' }, h('table', { class: 'price' },
        h('thead', null, h('tr', null, h('th', { text: 'เงื่อนไขเพิ่มเติม' }), h('th', { text: 'บวกต่ำสุด (บาท)' }), h('th', { text: 'บวกสูงสุด (บาท)' }))),
        addonsTbody
      ))
    )));
    markRange();
  }

  /* ----- 5B. Portfolio (Case Studies) ----- */
  function newPortfolio() {
    return {
      id: 'kca-case-' + Date.now().toString(36),
      category: 'audit',
      categoryLabel: 'ตรวจสอบบัญชี (CPA)',
      industry: '',
      scale: '',
      year: String(new Date().getFullYear() + 543),
      title: '',
      scope: '',
      outcome: '',
      hidden: false
    };
  }
  function addPortfolio() {
    S.files.site.data.portfolio.unshift(newPortfolio());
    S.portfolioIndex = 0;
    changed();
  }

  function renderPortfolio(root) {
    var items = S.files.site.data.portfolio;
    if (S.portfolioIndex >= items.length) S.portfolioIndex = Math.max(0, items.length - 1);
    var rerender = function () { render(); };

    var listBox = h('div', { class: 'item-list' });
    function drawList() {
      listBox.replaceChildren();
      if (!items.length) {
        listBox.appendChild(h('div', { class: 'empty', text: 'ยังไม่มีผลงาน' }));
        return;
      }
      items.forEach(function (it, i) {
        listBox.appendChild(h('button', {
          type: 'button', class: 'item-btn' + (i === S.portfolioIndex ? ' is-active' : ''),
          onclick: function () { S.portfolioIndex = i; render(); }
        },
          h('div', { class: 'row' },
            h('span', { class: 'badge ' + (it.hidden ? 'badge--hidden' : 'badge--live'), text: it.hidden ? 'ซ่อนอยู่' : 'แสดงอยู่' }),
            h('span', { class: 'item-btn-meta', text: '#' + (i + 1) + (it.year ? ' · ปี ' + it.year : '') })
          ),
          h('span', { class: 'item-btn-title', text: it.title || '(ยังไม่มีชื่อผลงาน)' }),
          h('span', { class: 'item-btn-meta', text: it.industry || it.categoryLabel || '' })
        ));
      });
    }
    drawList();

    var left = card('รายการผลงาน (' + items.length + ')', 'เรียงลำดับตามที่แสดงบนหน้าเว็บ', listBox,
      h('button', { type: 'button', class: 'btn btn--primary btn--sm', text: '+ เพิ่มผลงาน', onclick: function () { addPortfolio(); render(); } }));

    if (!items.length) {
      root.appendChild(h('div', { class: 'split' }, left, card(null, null, h('div', { class: 'empty', text: 'กด "+ เพิ่มผลงาน" เพื่อเพิ่มกรณีศึกษาใหม่' }))));
      return;
    }

    var it = items[S.portfolioIndex];
    var i = S.portfolioIndex;
    var preview = h('div', { class: 'preview-card' });

    function refresh() {
      drawList();
      preview.replaceChildren(
        h('div', null, h('span', { class: 'p-badge', text: it.categoryLabel || it.category }), h('span', { class: 'p-tag', text: it.industry + (it.scale ? ' · ' + it.scale : '') })),
        h('h4', { text: it.title || '(ชื่อผลงาน / กรณีศึกษา)' }),
        h('p', { text: it.scope || '' }),
        it.outcome ? h('p', { class: 'small', text: 'ผลลัพธ์: ' + it.outcome }) : null
      );
    }

    var editor = h('div', { class: 'stack' },
      switchField('แสดงผลงานนี้บนเว็บไซต์', !it.hidden, function (on) { it.hidden = !on; changed(refresh); }),
      h('div', { class: 'grid-2' },
        selectField('หมวดตัวกรองบนหน้าเว็บ', it, 'category', PORT_CATEGORIES, { after: refresh }),
        textField('ป้ายหมวดที่แสดงบนการ์ด', it, 'categoryLabel', { max: 40, placeholder: 'ตรวจสอบพิเศษ / BOI', after: refresh })
      ),
      h('div', { class: 'grid-3' },
        textField('กลุ่มอุตสาหกรรม', it, 'industry', { max: 80, placeholder: 'อุตสาหกรรมการผลิต · สิทธิ BOI', after: refresh }),
        textField('ขนาดธุรกิจ / รายได้', it, 'scale', { max: 60, placeholder: 'รายได้ 80–150 ลบ./ปี', after: refresh }),
        textField('ปี (พ.ศ.)', it, 'year', { max: 12, placeholder: '2568', after: refresh })
      ),
      textField('หัวข้อผลงาน / กรณีศึกษา', it, 'title', { max: 160, after: refresh }),
      textField('ขอบเขตงานที่ดำเนินการ', it, 'scope', { multiline: true, rows: 3, max: 450, after: refresh }),
      textField('ผลลัพธ์ที่ส่งมอบ', it, 'outcome', { multiline: true, rows: 2, max: 350, after: refresh })
    );

    var right = h('div', null,
      card('แก้ไขผลงาน #' + (i + 1), null, editor, [
        h('button', { type: 'button', class: 'icon-btn', title: 'เลื่อนขึ้น', 'aria-label': 'เลื่อนขึ้น', text: '↑', disabled: i === 0,
          onclick: function () { if (moveItem(items, i, -1)) { S.portfolioIndex = i - 1; changed(rerender); } } }),
        h('button', { type: 'button', class: 'icon-btn', title: 'เลื่อนลง', 'aria-label': 'เลื่อนลง', text: '↓', disabled: i === items.length - 1,
          onclick: function () { if (moveItem(items, i, 1)) { S.portfolioIndex = i + 1; changed(rerender); } } }),
        h('button', { type: 'button', class: 'btn btn--danger btn--sm', text: 'ลบ', onclick: function () {
          if (!confirm('ลบผลงาน "' + (it.title || '') + '" ?')) return;
          items.splice(i, 1);
          S.portfolioIndex = Math.max(0, i - 1);
          changed(rerender);
        } })
      ]),
      card('ตัวอย่างการ์ดผลงาน', null, preview)
    );

    refresh();
    root.appendChild(h('div', { class: 'split' }, h('div', { class: 'sticky-col' }, left), right));
  }

  /* ----- 5C. Client Reviews ----- */
  function newReview() {
    return {
      id: 'kca-rev-' + Date.now().toString(36),
      rating: 5,
      quote: '',
      author: '',
      company: '',
      service: 'ตรวจสอบบัญชีประจำปี (CPA)',
      dateLabel: 'รอบปีบัญชี ' + (new Date().getFullYear() + 543 - 1),
      verified: true,
      hidden: false
    };
  }
  function addReview() {
    S.files.site.data.reviews.items.unshift(newReview());
    S.reviewIndex = 0;
    changed();
  }

  function renderReviews(root) {
    var rev = S.files.site.data.reviews;
    var items = rev.items;
    if (S.reviewIndex >= items.length) S.reviewIndex = Math.max(0, items.length - 1);
    var rerender = function () { render(); };

    root.appendChild(card('ตั้งค่าภาพรวมรีวิวและลิงก์ Google Maps', 'หากใส่ลิงก์ Google Review จะแสดงปุ่ม "อ่านรีวิวบน Google Maps ↗" ในส่วนสรุปรีวิว', h('div', { class: 'stack' },
      textField('ลิงก์หน้าเขียนรีวิว / อ่านรีวิว Google Maps (https://...)', rev, 'googleReviewUrl', { type: 'url', placeholder: 'https://g.page/r/... หรือ https://maps.app.goo.gl/...' }),
      textField('ข้อความหมายเหตุกำกับส่วนรีวิว', rev, 'note', { multiline: true, rows: 2, max: 280 })
    )));

    var listBox = h('div', { class: 'item-list' });
    function drawList() {
      listBox.replaceChildren();
      if (!items.length) {
        listBox.appendChild(h('div', { class: 'empty', text: 'ยังไม่มีรีวิว' }));
        return;
      }
      items.forEach(function (it, i) {
        listBox.appendChild(h('button', {
          type: 'button', class: 'item-btn' + (i === S.reviewIndex ? ' is-active' : ''),
          onclick: function () { S.reviewIndex = i; render(); }
        },
          h('div', { class: 'row' },
            h('span', { class: 'badge ' + (it.hidden ? 'badge--hidden' : (it.verified ? 'badge--verified' : 'badge--sample')),
              text: it.hidden ? 'ซ่อนอยู่' : (it.verified ? '✓ ผู้ใช้บริการจริง' : 'ตัวอย่างรีวิว') }),
            h('span', { class: 'item-btn-meta', text: (Number(it.rating) || 5) + '★ · #' + (i + 1) })
          ),
          h('span', { class: 'item-btn-title', text: it.quote || '(ยังไม่มีข้อความรีวิว)' }),
          h('span', { class: 'item-btn-meta', text: (it.author || '-') + (it.company ? ' · ' + it.company : '') })
        ));
      });
    }
    drawList();

    var left = card('รายการรีวิว (' + items.length + ')', 'กดสลับหรือจัดลำดับได้', listBox,
      h('button', { type: 'button', class: 'btn btn--primary btn--sm', text: '+ เพิ่มรีวิว', onclick: function () { addReview(); render(); } }));

    if (!items.length) {
      root.appendChild(h('div', { class: 'split' }, left, card(null, null, h('div', { class: 'empty', text: 'กด "+ เพิ่มรีวิว" เพื่อเพิ่มรีวิวจากผู้ใช้บริการจริง' }))));
      return;
    }

    var it = items[S.reviewIndex];
    var i = S.reviewIndex;
    var preview = h('div', { class: 'preview-card' });

    function stars(n) {
      var r = Math.max(1, Math.min(5, Math.round(Number(n) || 5)));
      return '★★★★★'.slice(0, r) + '☆☆☆☆☆'.slice(0, 5 - r);
    }

    function refresh() {
      drawList();
      preview.replaceChildren(
        h('div', { class: 'row row--between' },
          h('span', { class: 'star-preview', text: stars(it.rating) }),
          h('span', { class: 'badge ' + (it.verified ? 'badge--verified' : 'badge--sample'), text: it.verified ? '✓ ผู้ใช้บริการจริง' : 'ตัวอย่างรีวิว (แก้ไขได้ใน Admin)' })
        ),
        h('p', { text: '“' + (it.quote || '') + '”' }),
        h('p', { class: 'small', text: (it.author || '') + (it.company ? ' — ' + it.company : '') + (it.dateLabel ? ' · ' + it.dateLabel : '') })
      );
    }

    var editor = h('div', { class: 'stack' },
      h('div', { class: 'grid-2' },
        switchField('แสดงรีวิวนี้บนเว็บไซต์', !it.hidden, function (on) { it.hidden = !on; changed(refresh); }),
        switchField('ยืนยันว่าเป็นรีวิวจากผู้ใช้บริการจริง (Verified)', !!it.verified, function (on) { it.verified = on; changed(refresh); })
      ),
      h('div', { class: 'grid-2' },
        selectField('คะแนนความพึงพอใจ', it, 'rating', RATINGS, { number: true, after: refresh }),
        textField('ปี / ช่วงเวลา', it, 'dateLabel', { max: 40, placeholder: 'รอบปีบัญชี 2568', after: refresh })
      ),
      textField('ข้อความรีวิวจากลูกค้า', it, 'quote', { multiline: true, rows: 3, max: 500, after: refresh }),
      h('div', { class: 'grid-2' },
        textField('ตำแหน่ง / ชื่อผู้รีวิว', it, 'author', { max: 80, placeholder: 'ผู้จัดการฝ่ายการเงิน / คุณ...', after: refresh }),
        textField('ประเภทกิจการ / ชื่อบริษัท', it, 'company', { max: 120, placeholder: 'บริษัทผู้ผลิตชิ้นส่วนอุตสาหกรรม...', after: refresh })
      ),
      textField('บริการที่รับบริการ', it, 'service', { max: 80, placeholder: 'ตรวจสอบบัญชีประจำปี (CPA)', after: refresh })
    );

    var right = h('div', null,
      card('แก้ไขรีวิว #' + (i + 1), null, editor, [
        h('button', { type: 'button', class: 'icon-btn', title: 'เลื่อนขึ้น', 'aria-label': 'เลื่อนขึ้น', text: '↑', disabled: i === 0,
          onclick: function () { if (moveItem(items, i, -1)) { S.reviewIndex = i - 1; changed(rerender); } } }),
        h('button', { type: 'button', class: 'icon-btn', title: 'เลื่อนลง', 'aria-label': 'เลื่อนลง', text: '↓', disabled: i === items.length - 1,
          onclick: function () { if (moveItem(items, i, 1)) { S.reviewIndex = i + 1; changed(rerender); } } }),
        h('button', { type: 'button', class: 'btn btn--danger btn--sm', text: 'ลบ', onclick: function () {
          if (!confirm('ลบรีวิว #' + (i + 1) + ' ?')) return;
          items.splice(i, 1);
          S.reviewIndex = Math.max(0, i - 1);
          changed(rerender);
        } })
      ]),
      card('ตัวอย่างการ์ดรีวิว', null, preview)
    );

    refresh();
    root.appendChild(h('div', { class: 'split' }, h('div', { class: 'sticky-col' }, left), right));
  }

  /* ----- 6. Articles ----- */
  function newArticle() {
    return {
      id: 'kca-art-' + Date.now().toString(36),
      tag: 'AUDIT INSIGHTS',
      readTime: 'อ่าน 3 นาที',
      title: '',
      summary: '',
      paragraphs: [''],
      hidden: false,
      startAt: '',
      endAt: ''
    };
  }
  function addArticle() {
    S.files.site.data.articles.unshift(newArticle());
    S.articleIndex = 0;
    changed();
  }

  function renderArticles(root) {
    var items = S.files.site.data.articles;
    if (S.articleIndex >= items.length) S.articleIndex = Math.max(0, items.length - 1);
    var rerender = function () { render(); };

    var listBox = h('div', { class: 'item-list' });
    function drawList() {
      listBox.replaceChildren();
      if (!items.length) {
        listBox.appendChild(h('div', { class: 'empty', text: 'ยังไม่มีบทความ' }));
        return;
      }
      items.forEach(function (it, i) {
        var st = scheduleStatus(it);
        listBox.appendChild(h('button', {
          type: 'button', class: 'item-btn' + (i === S.articleIndex ? ' is-active' : ''),
          onclick: function () { S.articleIndex = i; render(); }
        },
          h('div', { class: 'row' }, h('span', { class: 'badge badge--' + st.k, text: st.l }), h('span', { class: 'item-btn-meta', text: '#' + (i + 1) })),
          h('span', { class: 'item-btn-title', text: it.title || '(ยังไม่มีชื่อบทความ)' }),
          h('span', { class: 'item-btn-meta', text: it.tag + ' · ' + scheduleText(it) })
        ));
      });
    }
    drawList();

    var left = card('รายการบทความ (' + items.length + ')', 'เรียงลำดับเดียวกับบนหน้าเว็บ', listBox,
      h('button', { type: 'button', class: 'btn btn--primary btn--sm', text: '+ เพิ่มบทความ', onclick: function () { addArticle(); render(); } }));

    if (!items.length) {
      root.appendChild(h('div', { class: 'split' }, left, card(null, null, h('div', { class: 'empty', text: 'กด "+ เพิ่มบทความ" เพื่อเขียนบทความใหม่' }))));
      return;
    }

    var it = items[S.articleIndex];
    var i = S.articleIndex;
    var preview = h('div', { class: 'preview-card' });
    var statusLine = h('p', { class: 'small' });

    function refresh() {
      drawList();
      var st = scheduleStatus(it);
      statusLine.replaceChildren(h('span', { class: 'badge badge--' + st.k, text: st.l }), ' ', scheduleText(it));
      preview.replaceChildren(
        h('div', null, h('span', { class: 'p-badge', text: it.tag || 'AUDIT INSIGHTS' }), h('span', { class: 'p-tag', text: it.readTime || '' })),
        h('h4', { text: it.title || '(ชื่อบทความ)' }),
        h('p', { text: it.summary || '' })
      );
    }

    var schedErr = scheduleError(it);
    var editor = h('div', { class: 'stack' },
      h('div', { class: 'schedule-box stack' },
        h('div', { class: 'row row--between' },
          switchField('แสดงบนเว็บไซต์', !it.hidden, function (on) { it.hidden = !on; changed(refresh); }),
          statusLine
        ),
        h('div', { class: 'grid-2' },
          dateField('เริ่มแสดง', it, 'startAt', { hint: 'เว้นว่าง = แสดงทันที', after: rerender }),
          dateField('หยุดแสดง', it, 'endAt', { hint: 'เว้นว่าง = ไม่มีวันหมดอายุ', err: schedErr, after: rerender })
        ),
        scheduleQuick(it, rerender)
      ),
      h('div', { class: 'grid-2' },
        textField('หมวดหมู่ (Tag ภาษาอังกฤษ)', it, 'tag', { max: 40, placeholder: 'AUDIT GOVERNANCE', after: refresh }),
        textField('เวลาอ่าน', it, 'readTime', { max: 30, placeholder: 'อ่าน 3 นาที', after: refresh })
      ),
      textField('หัวข้อบทความ', it, 'title', { max: 180, after: refresh }),
      textField('บทสรุปย่อบนการ์ด', it, 'summary', { multiline: true, rows: 3, max: 400, after: refresh }),
      textField('เนื้อหาฉบับเต็มในหน้าต่าง Modal (ขึ้นย่อหน้าใหม่ด้วย Enter)', it, 'paragraphs', { multiline: true, rows: 7, list: true })
    );

    var right = h('div', null,
      card('แก้ไขบทความ #' + (i + 1), null, editor, [
        h('button', { type: 'button', class: 'icon-btn', title: 'เลื่อนขึ้น', 'aria-label': 'เลื่อนขึ้น', text: '↑', disabled: i === 0,
          onclick: function () { if (moveItem(items, i, -1)) { S.articleIndex = i - 1; changed(rerender); } } }),
        h('button', { type: 'button', class: 'icon-btn', title: 'เลื่อนลง', 'aria-label': 'เลื่อนลง', text: '↓', disabled: i === items.length - 1,
          onclick: function () { if (moveItem(items, i, 1)) { S.articleIndex = i + 1; changed(rerender); } } }),
        h('button', { type: 'button', class: 'btn btn--danger btn--sm', text: 'ลบ', onclick: function () {
          if (!confirm('ลบบทความ "' + (it.title || '') + '" ?')) return;
          items.splice(i, 1);
          S.articleIndex = Math.max(0, i - 1);
          changed(rerender);
        } })
      ]),
      card('ตัวอย่างการ์ดบทความ', null, preview)
    );

    refresh();
    root.appendChild(h('div', { class: 'split' }, h('div', { class: 'sticky-col' }, left), right));
  }

  /* ----- 7. FAQ ----- */
  function renderFaq(root) {
    var faq = S.files.site.data.faq;
    var rerender = function () { render(); };
    var rows = h('div', { class: 'repeater' });
    if (!faq.length) rows.appendChild(h('div', { class: 'empty', text: 'ยังไม่มีคำถาม — กด "+ เพิ่มคำถาม" เพื่อสร้างใหม่' }));
    faq.forEach(function (f, i) {
      rows.appendChild(h('div', { class: 'rep-row rep-row--faq' },
        h('div', { class: 'stack' },
          textField('คำถามข้อ ' + (i + 1), f, 'q', { max: 180 }),
          textField('คำตอบ', f, 'a', { multiline: true, rows: 3, max: 900 })
        ),
        rowTools(faq, i, rerender)
      ));
    });
    root.appendChild(card('คำถามที่พบบ่อย (#faq)', 'รองรับ **ตัวหนา** และลิงก์ เช่น [ประเมินราคา](#estimator)', rows,
      h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: '+ เพิ่มคำถาม', onclick: function () {
        faq.push({ q: '', a: '' }); changed(rerender);
      } })));
  }

  /* ----- 8. Checklist ----- */
  function renderChecklist(root) {
    var list = S.files.site.data.checklist;
    var rerender = function () { render(); };
    var rows = h('div', { class: 'repeater' });
    list.forEach(function (txt, i) {
      var wrapObj = { text: txt };
      var inp = h('input', { type: 'text', value: wrapObj.text, maxlength: 220, 'aria-label': 'รายการที่ ' + (i + 1) });
      inp.addEventListener('input', function () { list[i] = inp.value; changed(); });
      rows.appendChild(h('div', { class: 'rep-row rep-row--check' }, inp, rowTools(list, i, rerender, { min: 1 })));
    });
    root.appendChild(card('รายการใน Audit Readiness Checklist Modal', 'ช่วยลูกค้าเตรียมเอกสารก่อนวันเข้าตรวจสอบบัญชี', rows,
      h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: '+ เพิ่มรายการ', onclick: function () {
        list.push((list.length + 1) + '. '); changed(rerender);
      } })));
  }

  /* ----- 9. SEO & Google Search ----- */
  function renderSeo(root) {
    var seo = S.files.site.data.seo;
    var serpTitle = h('div', { class: 'serp-title' });
    var serpDesc = h('div', { class: 'serp-desc' });

    function refreshSerp() {
      serpTitle.textContent = seo.title || DEFAULT_SEO.title;
      serpDesc.textContent = seo.description || DEFAULT_SEO.description;
    }
    refreshSerp();

    root.appendChild(card('ตั้งค่าข้อมูล SEO บนหน้าเว็บ', 'เมื่ออัปเดต Title / Description ผ่านที่นี่ ข้อมูลหน้าเว็บจะถูกอัปเดตทันที (แนะนำให้แก้ใน frontend/index.html ด้วยหากต้องการให้ Googlebot อ่านแบบ Static โดยตรง)', h('div', { class: 'stack' },
      textField('SEO Title (หัวข้อที่ขึ้นบนแท็บและผลการค้นหา Google)', seo, 'title', { max: 110, counter: true, minRec: 45, maxRec: 65, rec: '50–65 ตัวอักษร', after: refreshSerp }),
      textField('Meta Description (คำอธิบายใต้หัวข้อบน Google)', seo, 'description', { multiline: true, rows: 3, max: 260, counter: true, minRec: 120, maxRec: 170, rec: '120–170 ตัวอักษร', after: refreshSerp }),
      textField('Target Keywords (คั่นด้วยเครื่องหมายจุลภาค ,)', seo, 'keywords', { multiline: true, rows: 2, max: 500 })
    )));

    root.appendChild(card('ตัวอย่างการแสดงผลบน Google Search (SERP Preview)', null, h('div', { class: 'serp-preview' },
      h('div', { class: 'serp-url', text: S.siteUrl ? (S.siteUrl + '/') : 'https://kcaaudit.com/' }),
      serpTitle,
      serpDesc
    )));

    root.appendChild(card('ชุดคำค้นหาหลักที่แนะนำให้ใช้บนหน้าเว็บเพื่อติดอันดับ Google', 'คีย์เวิร์ดที่ผู้ประกอบการมักพิมพ์ค้นหาผู้สอบบัญชีรับอนุญาตในไทย (ครอบคลุมทั้งภาษาไทยและอังกฤษ)', h('div', { class: 'kw-list' },
      RECOMMENDED_KEYWORDS.map(function (kw) { return h('span', { class: 'kw-pill', text: kw }); })
    )));
  }

  /* ----- 10. History ----- */
  function renderHistory(root) {
    var listBox = h('div', { class: 'loading' }, h('span', { class: 'spinner' }), 'กำลังโหลดประวัติ…');
    root.appendChild(card('ประวัติการแก้ไขข้อมูลเว็บไซต์ (เก็บ 100 ครั้งล่าสุด)', 'กด "ใช้เวอร์ชันนี้" เพื่อโหลดกลับมาตรวจสอบก่อนกดเผยแพร่', listBox));

    api('history/site')
      .then(function (r) {
        if (S.view !== 'history') return;
        var items = (r && r.items) || [];
        var ul = h('ul', { class: 'list' }, items.map(function (item, idx) {
          return h('li', null,
            h('div', { class: 'grow' },
              h('div', { class: 'title', text: item.message }),
              h('div', { class: 'meta', text: fmtDate(item.savedAt) + ' · ' + (item.user || '-') })
            ),
            idx === 0 ? h('span', { class: 'badge badge--live', text: 'ปัจจุบัน' }) :
              h('button', { type: 'button', class: 'btn btn--ghost btn--xs', text: 'ใช้เวอร์ชันนี้', onclick: function (e) {
                var btn = e.currentTarget;
                btn.disabled = true;
                api('history/site/' + encodeURIComponent(item.id)).then(function (old) {
                  S.files.site.data = normalizeSite(old.data);
                  changed();
                  toast('โหลดเวอร์ชัน ' + fmtDate(item.savedAt) + ' แล้ว — ตรวจสอบแล้วกด "บันทึกและเผยแพร่"');
                }).catch(function (err) {
                  toast(friendlyError(err), true);
                  btn.disabled = false;
                });
              } })
          );
        }));
        listBox.className = '';
        listBox.replaceChildren(items.length ? ul : h('div', { class: 'empty', text: 'ยังไม่มีประวัติ' }));
      })
      .catch(function (err) {
        listBox.className = '';
        listBox.replaceChildren(h('p', { class: 'alert alert--error', text: friendlyError(err) }));
      });
  }

  /* ----- 11. Security & Staff ----- */
  function secureForm(fields, buttonText, onSubmit) {
    var inputs = {};
    var error = h('p', { class: 'alert alert--error', role: 'alert', hidden: true });
    var button = h('button', { type: 'submit', class: 'btn btn--primary', text: buttonText });
    return h('form', { class: 'stack secure-form', novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var values = {};
      Object.keys(inputs).forEach(function (k) { values[k] = inputs[k].value; });
      button.disabled = true;
      error.hidden = true;
      onSubmit(values).catch(function (err) {
        error.textContent = friendlyError(err);
        error.hidden = false;
      }).then(function () { button.disabled = false; });
    } }, fields.map(function (f) {
      inputs[f[0]] = h('input', f[2]);
      return fieldWrap(f[1], inputs[f[0]]);
    }), error, h('div', null, button));
  }

  var PASSWORD_FIELD = ['password', 'รหัสผ่านปัจจุบัน', { type: 'password', autocomplete: 'current-password' }];

  function totpSetup(buttonText, password, done) {
    var box = h('div', { class: 'stack' });
    function start(v) {
      return api('security/totp-start', { method: 'POST', body: { password: v.password } }).then(function (r) {
        box.replaceChildren(
          h('p', { text: '1. ติดตั้งแอป Google Authenticator หรือ Microsoft Authenticator ในมือถือ เปิดแอป กดเครื่องหมาย + แล้วสแกน QR นี้' }),
          h('img', { class: 'totp-qr', src: r.qr, alt: 'QR code สำหรับแอปยืนยันตัวตน', width: 220, height: 220 }),
          h('p', { class: 'muted' }, 'สแกนไม่ได้ ให้พิมพ์รหัสนี้ในแอปแทน: ', h('code', { text: r.secret.match(/.{4}/g).join(' ') })),
          h('p', { text: '2. ใส่รหัส 6 หลักที่แอปแสดง' }),
          secureForm([['code', 'รหัส 6 หลัก', { type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 7 }]], 'ยืนยันและเปิดใช้', function (c) {
            return api('security/totp-confirm', { method: 'POST', body: { code: c.code } }).then(done);
          })
        );
      });
    }
    function ask() { return secureForm([PASSWORD_FIELD], buttonText, start); }
    if (!password) append(box, ask());
    else start({ password: password }).catch(function (err) {
      box.replaceChildren(h('p', { class: 'alert alert--error', text: friendlyError(err) }), ask());
    });
    return box;
  }

  function renderSecurity(root) {
    root.appendChild(card('รหัสยืนยันจากมือถือ', 'ต่อให้มีคนรู้รหัสผ่าน ก็เข้าไม่ได้ถ้าไม่มีมือถือของคุณ', h('div', { class: 'stack' },
      h('p', null, h('span', { class: 'badge badge--live', text: 'เปิดอยู่' }), ' ต้องใส่รหัส 6 หลักทุกครั้งที่เข้าสู่ระบบ'),
      h('p', { class: 'muted', text: 'ถ้าจะเปลี่ยนมือถือ ใส่รหัสผ่านแล้วสแกน QR ใหม่ด้วยเครื่องใหม่ เครื่องเดิมจะใช้ไม่ได้เมื่อยืนยันเครื่องใหม่สำเร็จ' }),
      totpSetup('เปลี่ยนมือถือ', null, function () {
        render();
        toast('เปลี่ยนมือถือแล้ว');
      }))));
    root.appendChild(card('เปลี่ยนรหัสผ่าน', 'เครื่องอื่นที่เข้าบัญชีนี้ค้างไว้จะต้องเข้าสู่ระบบใหม่', secureForm([
      ['password', 'รหัสผ่านปัจจุบัน', { type: 'password', autocomplete: 'current-password' }],
      ['next', 'รหัสผ่านใหม่ (อย่างน้อย 10 ตัว)', { type: 'password', autocomplete: 'new-password' }],
      ['again', 'รหัสผ่านใหม่อีกครั้ง', { type: 'password', autocomplete: 'new-password' }]
    ], 'เปลี่ยนรหัสผ่าน', function (v) {
      if (v.next !== v.again) return Promise.reject(new Error('รหัสผ่านใหม่สองช่องไม่ตรงกัน'));
      return api('security/password', { method: 'POST', body: { password: v.password, next: v.next } }).then(function () {
        render();
        toast('เปลี่ยนรหัสผ่านแล้ว');
      });
    })));
  }

  var OWNER_PASSWORD = ['password', 'รหัสผ่านของคุณ (ยืนยันว่าเป็นเจ้าของ)', { type: 'password', autocomplete: 'current-password' }];

  function roleName(role) { return ROLES.filter(function (r) { return r[0] === role; })[0][1]; }
  function roleSelect(role) {
    return h('select', null, ROLES.map(function (r) { return h('option', { value: r[0], text: r[1], selected: r[0] === role }); }));
  }

  function renderUsers(root) {
    var body = h('div', { class: 'loading' }, h('span', { class: 'spinner' }), 'กำลังโหลด…');
    if (S.newAccess) root.appendChild(newAccessCard());
    root.appendChild(card('คนที่เข้าหลังบ้านได้', null, body));
    root.appendChild(card('เพิ่มพนักงาน', 'ระบบสุ่มรหัสผ่านชั่วคราวให้ พนักงานจะตั้งรหัสของตัวเองและผูกมือถือตอนเข้าครั้งแรก', addUserForm()));
    root.appendChild(card('แต่ละสิทธิ์ทำอะไรได้', null, h('ul', { class: 'role-list' }, ROLES.map(function (r) {
      return h('li', null, h('strong', { text: r[1] }), ' ' + r[2]);
    }))));
    api('users').then(function (r) {
      body.className = '';
      body.replaceChildren(h('ul', { class: 'list' }, r.users.map(userRow)));
    }).catch(function (err) {
      body.className = '';
      body.replaceChildren(h('p', { class: 'alert alert--error', text: friendlyError(err) }));
    });
  }

  function userDone(r, text) {
    if (r.tempPassword) S.newAccess = { name: r.name, password: r.tempPassword };
    render();
    window.scrollTo(0, 0);
    toast(text);
  }

  function addUserForm() {
    var role = roleSelect('editor');
    return h('div', { class: 'stack' },
      h('div', { class: 'secure-form' }, fieldWrap('สิทธิ์', role)),
      secureForm([
        ['name', 'ชื่อผู้ใช้ (a-z 0-9 . _ - ยาว 3-30 ตัว)', { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: 30 }],
        OWNER_PASSWORD
      ], 'เพิ่มพนักงาน', function (v) {
        return api('users', { method: 'POST', body: { name: v.name, role: role.value, password: v.password } })
          .then(function (r) { userDone(r, 'เพิ่ม "' + r.name + '" แล้ว'); });
      }));
  }

  function newAccessCard() {
    var a = S.newAccess;
    var address = location.origin + location.pathname;
    return h('section', { class: 'card access-card' },
      h('h2', { text: 'ส่งข้อมูลนี้ให้ ' + a.name }),
      h('p', { text: 'ส่งสองส่วนนี้คนละช่องทาง เช่น ที่อยู่ส่งทางแชต รหัสผ่านบอกทางโทรศัพท์ เมื่อปิดกล่องนี้แล้วจะดูรหัสผ่านซ้ำไม่ได้' }),
      localWarning('ตอนนี้เปิดหลังบ้านจากในเครื่องนี้ พนักงานจะเปิดที่อยู่ด้านล่างจากที่อื่นไม่ได้'),
      h('dl', null,
        h('dt', { text: '1. ที่อยู่หลังบ้านและชื่อผู้ใช้' }), h('dd', null, h('code', { text: address }), h('br'), h('code', { text: a.name })),
        h('dt', { text: '2. รหัสผ่านชั่วคราว' }), h('dd', null, h('code', { id: 'temp-password', text: a.password }))),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: 'คัดลอกที่อยู่และชื่อผู้ใช้', onclick: function () { copyText(address + '\nชื่อผู้ใช้: ' + a.name, 'คัดลอกแล้ว'); } }),
        h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: 'คัดลอกรหัสผ่านชั่วคราว', onclick: function () { copyText(a.password, 'คัดลอกแล้ว'); } }),
        h('button', { type: 'button', class: 'btn btn--primary btn--sm', text: 'ส่งแล้ว ปิดกล่องนี้', onclick: function () { S.newAccess = null; render(); } })));
  }

  function userRow(user) {
    var me = user.name === S.user;
    var path = 'users/' + encodeURIComponent(user.name);
    var panel = h('div', { class: 'user-panel' });
    function close() { panel.replaceChildren(); }
    function open(text, extra, button, run) {
      close();
      append(panel, [h('p', { text: text }), extra, secureForm([OWNER_PASSWORD], button, run),
        h('button', { type: 'button', class: 'btn btn--ghost btn--xs', text: 'ยกเลิก', onclick: close })]);
      panel.querySelector('input').focus();
    }
    function changeRole() {
      var role = roleSelect(user.role);
      open('เปลี่ยนสิทธิ์ของ ' + user.name, h('div', { class: 'secure-form' }, fieldWrap('สิทธิ์ใหม่', role)), 'ยืนยันเปลี่ยนสิทธิ์', function (v) {
        return api(path + '/role', { method: 'POST', body: { role: role.value, password: v.password } }).then(function (r) { userDone(r, 'เปลี่ยนสิทธิ์แล้ว มีผลทันที'); });
      });
    }
    function reset() {
      open('ออกรหัสผ่านชั่วคราวใหม่ให้ ' + user.name + ' และยกเลิกมือถือเครื่องเดิม ก่อนทำควรคุยกับเจ้าตัวว่าเป็นคนขอจริง', null, 'ออกรหัสใหม่', function (v) {
        return api(path + '/reset', { method: 'POST', body: { password: v.password } }).then(function (r) { userDone(r, 'ออกรหัสใหม่แล้ว'); });
      });
    }
    function remove() {
      open('ลบ ' + user.name + ' คนนี้จะหลุดจากระบบทันทีและเข้าไม่ได้อีก', null, 'ยืนยันลบบัญชี', function (v) {
        return api(path, { method: 'DELETE', body: { password: v.password } }).then(function (r) { userDone(r, 'ลบ "' + user.name + '" แล้ว'); });
      });
    }
    return h('li', { class: 'user-row' },
      h('div', { class: 'grow' },
        h('div', { class: 'title', text: user.name + (me ? ' (คุณ)' : '') }),
        h('div', { class: 'meta', text: roleName(user.role) + ' · ' + (user.totp && !user.mustChange ? 'ตั้งค่าครบแล้ว' : 'รอเข้าครั้งแรกเพื่อตั้งรหัสและผูกมือถือ') })),
      me ? null : h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn btn--ghost btn--xs', text: 'เปลี่ยนสิทธิ์', onclick: changeRole }),
        h('button', { type: 'button', class: 'btn btn--ghost btn--xs', text: 'ลืมรหัส / มือถือหาย', onclick: reset }),
        h('button', { type: 'button', class: 'btn btn--danger btn--xs', text: 'ลบ', onclick: remove })),
      panel);
  }

  /* ---------------------------------------------------------------------
     Validation & Publish
     --------------------------------------------------------------------- */
  function isHttps(u) { return !u || /^https:\/\/\S+$/i.test(u); }
  function validate() {
    var errs = [];
    var d = S.files.site.data;
    var a = d.announcement;
    if (a.enabled && !String(a.text || '').trim()) errs.push({ view: 'announce', msg: 'แถบประกาศเปิดอยู่แต่ยังไม่มีข้อความ' });
    if (scheduleError(a)) errs.push({ view: 'announce', msg: 'แถบประกาศ: ' + scheduleError(a) });
    if (a.linkUrl && !/^(#\S*|https:\/\/\S+|tel:\S+|mailto:\S+)$/i.test(a.linkUrl)) errs.push({ view: 'announce', msg: 'ลิงก์ในแถบประกาศต้องขึ้นต้นด้วย # หรือ https://' });

    var c = d.contact;
    if (!String(c.officePhone || '').trim()) errs.push({ view: 'contact', msg: 'กรุณาระบุเบอร์โทรศัพท์สำนักงานหลัก' });
    if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) errs.push({ view: 'contact', msg: 'รูปแบบอีเมลไม่ถูกต้อง' });
    ['lineUrl', 'facebookUrl', 'messengerUrl'].forEach(function (k) {
      if (!isHttps(c[k])) errs.push({ view: 'contact', msg: 'ลิงก์ ' + k + ' ต้องขึ้นต้นด้วย https://' });
    });

    d.highlights.forEach(function (hl, i) {
      if (!String(hl.value || '').trim() || !String(hl.title || '').trim()) errs.push({ view: 'highlights', msg: 'จุดเด่นข้อ ' + (i + 1) + ' ยังกรอกไม่ครบ' });
    });

    var p = d.pricing;
    var ranges = p.tiers.concat([p.npoExtra], ['inventory', 'boi', 'english', 'multibranch'].map(function (k) { return p.addons[k]; }));
    if (ranges.some(function (r) { return r.min === '' || r.max === '' || !(Number(r.min) >= 0) || !(Number(r.max) >= Number(r.min)); })) {
      errs.push({ view: 'pricing', msg: 'ราคา: ต้องเป็นตัวเลข และราคาสูงสุดต้องไม่น้อยกว่าราคาต่ำสุด' });
    }

    d.articles.forEach(function (art, i) {
      if (!String(art.title || '').trim()) errs.push({ view: 'articles', idx: i, msg: 'บทความ #' + (i + 1) + ' ยังไม่มีหัวข้อ' });
      if (scheduleError(art)) errs.push({ view: 'articles', idx: i, msg: 'บทความ #' + (i + 1) + ': ' + scheduleError(art) });
    });

    d.portfolio.forEach(function (pt, i) {
      if (!String(pt.title || '').trim()) errs.push({ view: 'portfolio', idx: i, msg: 'ผลงาน #' + (i + 1) + ' ยังไม่มีหัวข้อ' });
    });

    if (!isHttps(d.reviews.googleReviewUrl)) errs.push({ view: 'reviews', msg: 'ลิงก์รีวิว Google Maps ต้องขึ้นต้นด้วย https://' });
    d.reviews.items.forEach(function (rv, i) {
      if (!String(rv.quote || '').trim()) errs.push({ view: 'reviews', idx: i, msg: 'รีวิว #' + (i + 1) + ' ยังไม่มีข้อความ' });
      var rt = Number(rv.rating);
      if (!(rt >= 1 && rt <= 5)) errs.push({ view: 'reviews', idx: i, msg: 'รีวิว #' + (i + 1) + ' คะแนนต้องอยู่ระหว่าง 1–5' });
    });

    d.faq.forEach(function (f, i) {
      if (!String(f.q || '').trim() || !String(f.a || '').trim()) errs.push({ view: 'faq', msg: 'คำถาม FAQ ข้อ ' + (i + 1) + ' ยังกรอกไม่ครบ' });
    });

    if (d.checklist.some(function (x) { return !String(x || '').trim(); })) {
      errs.push({ view: 'checklist', msg: 'มีรายการใน Checklist ที่ยังเป็นช่องว่าง' });
    }

    if (!String(d.seo.title || '').trim() || !String(d.seo.description || '').trim()) {
      errs.push({ view: 'seo', msg: 'กรุณากรอก SEO Title และ Description' });
    }

    return errs;
  }

  function onPublishClick() {
    if (!dirtyKeys().length) return;
    var errs = validate();
    if (errs.length) {
      toast(errs[0].msg + (errs.length > 1 ? ' (และอีก ' + (errs.length - 1) + ' จุด)' : ''), true);
      if (errs[0].idx != null) {
        if (errs[0].view === 'articles') S.articleIndex = errs[0].idx;
        else if (errs[0].view === 'portfolio') S.portfolioIndex = errs[0].idx;
        else if (errs[0].view === 'reviews') S.reviewIndex = errs[0].idx;
      }
      go(errs[0].view);
      return;
    }
    var list = $('publish-files');
    list.replaceChildren(h('li', { text: FILES.site.label }));
    $('publish-message').value = 'อัปเดตข้อมูลเว็บไซต์ KCA ผ่านหน้า Admin';
    $('publish-error').hidden = true;
    $('publish-confirm').disabled = false;
    $('publish-dialog').showModal();
  }

  function doPublish() {
    var msg = $('publish-message').value.trim() || 'อัปเดตข้อมูลเว็บไซต์ KCA ผ่านหน้า Admin';
    var btn = $('publish-confirm');
    btn.disabled = true;
    btn.textContent = 'กำลังเผยแพร่…';
    $('publish-error').hidden = true;

    var f = S.files.site;
    api('data/site', { method: 'PUT', body: { data: f.data, rev: f.rev, message: msg } }).then(function (r) {
      f.rev = r.rev;
      f.data.updatedAt = r.updatedAt;
      f.base = JSON.stringify(f.data);
      f.saved = { savedAt: r.updatedAt, user: S.user, message: msg };
      clearDraft();
      updateDirtyUI();
      $('publish-dialog').close();
      toast('เผยแพร่แล้ว หน้าเว็บ KCA เป็นข้อมูลล่าสุดแล้ว');
      render();
    }).catch(function (err) {
      updateDirtyUI();
      var e = $('publish-error');
      e.textContent = friendlyError(err);
      e.hidden = false;
    }).then(function () {
      btn.disabled = false;
      btn.textContent = 'เผยแพร่เลย';
    });
  }

  function discardChanges() {
    if (!confirm('ยกเลิกการแก้ไขทั้งหมดที่ยังไม่ได้เผยแพร่?')) return;
    S.files.site.data = JSON.parse(S.files.site.base);
    clearDraft();
    updateDirtyUI();
    render();
    toast('ยกเลิกการแก้ไขแล้ว');
  }

  function reloadAll() {
    if (dirtyKeys().length && !confirm('มีการแก้ไขที่ยังไม่ได้เผยแพร่ ต้องการโหลดข้อมูลล่าสุดทับหรือไม่? (งานที่แก้ไว้จะยังกู้คืนได้)')) return;
    saveDraft();
    loadAll().catch(function (err) { toast(friendlyError(err), true); });
  }

  /* ---------------------------------------------------------------------
     Auth & Boot
     --------------------------------------------------------------------- */
  function showLogin(errMsg) {
    $('app').hidden = true;
    $('setup-screen').hidden = true;
    $('login-screen').hidden = false;
    var e = $('login-error');
    e.hidden = !errMsg;
    e.textContent = errMsg || '';
    if (!$('login-code-field').hidden) { setTimeout(function () { $('login-code').focus(); }, 30); return; }
    setTimeout(function () { $($('login-username').value ? 'login-password' : 'login-username').focus(); }, 30);
  }

  function showSetup(session, password) {
    $('login-screen').hidden = true;
    $('app').hidden = true;
    $('setup-screen').hidden = false;
    var next = function (known) {
      return api('session').then(function (r) { return r.user ? enterApp(r, known) : leaveApp(); });
    };
    if (!session.mustChange) {
      $('setup-title').textContent = 'ผูกบัญชีกับมือถือของคุณ';
      $('setup-text').textContent = 'ทุกคนที่เข้าหลังบ้านต้องใช้รหัส 6 หลักจากมือถือ คนที่รู้แค่รหัสผ่านจะเข้าไม่ได้';
      $('setup-body').replaceChildren(totpSetup('เริ่มตั้งค่า', password, function () {
        return next().then(function () { toast('ตั้งค่าเสร็จแล้ว ครั้งต่อไปใช้รหัสผ่านคู่กับรหัส 6 หลัก'); });
      }));
      return;
    }
    $('setup-title').textContent = 'ตั้งรหัสผ่านของคุณเอง';
    $('setup-text').textContent = 'รหัสที่ได้รับมาเป็นรหัสชั่วคราว ตั้งใหม่ให้มีแต่คุณที่รู้';
    $('setup-body').replaceChildren(secureForm((password ? [] : [PASSWORD_FIELD]).concat([
      ['next', 'รหัสผ่านใหม่ (อย่างน้อย 10 ตัว)', { type: 'password', autocomplete: 'new-password' }],
      ['again', 'รหัสผ่านใหม่อีกครั้ง', { type: 'password', autocomplete: 'new-password' }]
    ]), 'ตั้งรหัสผ่าน', function (v) {
      if (v.next !== v.again) return Promise.reject(new Error('รหัสผ่านใหม่สองช่องไม่ตรงกัน'));
      return api('security/password', { method: 'POST', body: { password: password || v.password, next: v.next } })
        .then(function () { return next(v.next); });
    }));
    $('setup-body').querySelector('input').focus();
  }

  function enterApp(session, password) {
    S.user = session.user;
    S.role = session.role;
    S.siteUrl = session.siteUrl || '';
    $('open-site').setAttribute('href', S.siteUrl ? (S.siteUrl + '/') : '/');
    if (session.needsSetup) return showSetup(session, password);
    $('login-screen').hidden = true;
    $('setup-screen').hidden = true;
    $('setup-body').replaceChildren();
    $('app').hidden = false;
    $('user-box').replaceChildren(h('div', null, h('small', { text: 'เข้าสู่ระบบเป็น' }), h('strong', { text: S.user }), h('small', { text: 'สิทธิ์: ' + roleName(S.role) })));
    var hv = location.hash.replace('#', '');
    S.view = canView(hv) ? hv : 'overview';
    updateDirtyUI();
    return loadAll().catch(function (err) {
      if (!S.user) return;
      $('view').replaceChildren(h('p', { class: 'alert alert--error', text: 'โหลดข้อมูลไม่สำเร็จ: ' + friendlyError(err) }));
    });
  }

  function leaveApp(msg) {
    clearTimeout(draftTimer);
    saveDraft();
    S.user = null;
    S.role = null;
    S.siteUrl = '';
    S.files = { site: null };
    S.newAccess = null;
    $('login-code-field').hidden = true;
    $('setup-body').replaceChildren();
    document.title = PAGE_TITLE;
    $('view').replaceChildren();
    $('notice-area').replaceChildren();
    if ($('publish-dialog').open) $('publish-dialog').close();
    showLogin(msg);
  }
  function sessionExpired() { leaveApp('หมดเวลาการเข้าสู่ระบบ กรุณาเข้าใหม่ (งานที่แก้ไว้ยังกู้คืนได้)'); }

  function onLoginSubmit(e) {
    e.preventDefault();
    var username = $('login-username').value.trim();
    var password = $('login-password').value;
    if (!username || !password) { showLogin('กรุณาใส่ชื่อผู้ใช้และรหัสผ่าน'); return; }
    var btn = $('login-submit');
    btn.disabled = true;
    btn.textContent = 'กำลังตรวจสอบ…';
    var codeField = $('login-code-field');
    var firstAsk = codeField.hidden;
    api('login', { method: 'POST', body: { username: username, password: password, code: $('login-code').value } }).then(function (r) {
      codeField.hidden = true;
      $('login-password').value = '';
      return enterApp(r, password);
    }).catch(function (err) {
      codeField.hidden = !err.needCode;
      if (!err.needCode) $('login-password').value = '';
      showLogin(err.needCode && firstAsk ? '' : friendlyError(err));
    }).then(function () {
      $('login-code').value = '';
      btn.disabled = false;
      btn.textContent = 'เข้าสู่ระบบ';
    });
  }

  function logout() {
    if (dirtyKeys().length && !confirm('มีการแก้ไขที่ยังไม่ได้เผยแพร่ ต้องการออกหรือไม่? (งานที่แก้ไว้จะถูกเก็บเป็นฉบับร่างในเครื่องนี้)')) return;
    api('logout', { method: 'POST' }).then(function () { leaveApp(); }).catch(function (err) {
      if (S.user) toast('ออกจากระบบไม่สำเร็จ: ' + friendlyError(err), true);
    });
  }

  function boot() {
    $('login-form').addEventListener('submit', onLoginSubmit);
    $('logout-btn').addEventListener('click', logout);
    $('setup-logout').addEventListener('click', logout);
    $('publish-btn').addEventListener('click', onPublishClick);
    $('discard-btn').addEventListener('click', discardChanges);
    $('reload-btn').addEventListener('click', reloadAll);
    $('publish-cancel').addEventListener('click', function () { $('publish-dialog').close(); });
    $('publish-form').addEventListener('submit', function (e) { e.preventDefault(); doPublish(); });
    $('sidebar-nav').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-view]');
      if (b) go(b.getAttribute('data-view'));
    });
    window.addEventListener('hashchange', function () {
      var v = location.hash.replace('#', '');
      if (S.user && canView(v) && v !== S.view) { S.view = v; render(); }
    });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && S.user && S.role !== 'viewer') {
        e.preventDefault();
        if (dirtyKeys().length) onPublishClick();
      }
    });

    api('session').then(function (r) {
      return r.user ? enterApp(r) : showLogin();
    }).catch(function (err) { showLogin(friendlyError(err)); });
  }

  boot();
})();
