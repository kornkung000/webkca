/* =========================================================================
   KCA Admin Dashboard — GitHub Contents API Controller
   ทำงานแยกจากหน้าเว็บหลักทั้งหมด: จัดการเฉพาะ data/site.json บน kornkung000/webkca
   ========================================================================= */
(function () {
  'use strict';

  var API = 'https://api.github.com';
  var FILES = {
    site: { path: 'data/site.json', label: 'ข้อมูลเว็บไซต์ KCA', file: 'data/site.json' }
  };
  var STORE = { token: 'kca-admin-token', cfg: 'kca-admin-config', draft: 'kca-admin-draft' };
  var TONES = [['info', 'น้ำเงิน (มาตรฐาน)'], ['promo', 'ทอง (โปรโมชัน / สำคัญ)'], ['warning', 'แดง (ด่วน / แจ้งเตือน)']];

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
    mode: null,            // 'github' | 'demo'
    token: '',
    owner: '',
    repo: '',
    branch: 'main',
    user: null,
    files: { site: null }, // { data, sha, base }
    view: 'overview',
    portfolioIndex: 0,
    reviewIndex: 0,
    articleIndex: 0,
    lastCommitSha: null,
    deployTimer: null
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
     UTF-8 base64
     --------------------------------------------------------------------- */
  function b64encode(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }
  function b64decode(b64) {
    var bin = atob(String(b64 || '').replace(/\s/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  /* ---------------------------------------------------------------------
     GitHub API
     --------------------------------------------------------------------- */
  function gh(path, opts) {
    opts = opts || {};
    var headers = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      Authorization: 'Bearer ' + S.token
    };
    if (opts.body) headers['Content-Type'] = 'application/json';
    return fetch(API + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store'
    }).then(function (res) {
      return res.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) { /* ignore */ }
        if (!res.ok) {
          var err = new Error((j && j.message) || ('HTTP ' + res.status));
          err.status = res.status;
          throw err;
        }
        return j;
      });
    });
  }
  function repoPath() { return '/repos/' + encodeURIComponent(S.owner) + '/' + encodeURIComponent(S.repo); }
  function contentsPath(p) { return repoPath() + '/contents/' + p.split('/').map(encodeURIComponent).join('/'); }

  function friendlyError(err) {
    if (!err) return 'เกิดข้อผิดพลาด';
    if (err.status === 401) return 'Token ไม่ถูกต้องหรือหมดอายุแล้ว';
    if (err.status === 403) return 'Token ไม่มีสิทธิ์ทำรายการนี้ (ตรวจสอบสิทธิ์ Contents: Read and write)';
    if (err.status === 404) return 'ไม่พบ repository/ไฟล์ หรือ token ไม่มีสิทธิ์เข้าถึง kornkung000/webkca';
    if (err.status === 409 || err.status === 422) return 'ไฟล์ถูกแก้ไขจากที่อื่นหลังจากที่คุณเปิด — กด "โหลดข้อมูลล่าสุด" แล้วลองอีกครั้ง';
    if (err.name === 'TypeError') return 'เชื่อมต่อเครือข่ายไม่ได้ กรุณาลองใหม่อีกครั้ง';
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

  function setFile(key, data, sha) {
    var norm = normalizeSite(data);
    S.files[key] = { data: norm, sha: sha || null, base: JSON.stringify(norm) };
  }
  function isDirty(key) { var f = S.files[key]; return !!f && JSON.stringify(f.data) !== f.base; }
  function dirtyKeys() { return Object.keys(FILES).filter(isDirty); }

  /* ---------------------------------------------------------------------
     Loading files
     --------------------------------------------------------------------- */
  function fetchFile(key, ref) {
    var path = FILES[key].path;
    if (S.mode === 'demo') {
      return fetch('../' + path + '?t=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { return { data: JSON.parse(t), sha: null }; });
    }
    return gh(contentsPath(path) + '?ref=' + encodeURIComponent(ref || S.branch)).then(function (j) {
      return { data: JSON.parse(b64decode(j.content)), sha: j.sha };
    });
  }

  function loadAll() {
    $('view').replaceChildren(h('div', { class: 'loading' }, h('span', { class: 'spinner' }), 'กำลังโหลดข้อมูลเว็บไซต์ KCA…'));
    return fetchFile('site').catch(function (err) {
      if (err.status === 404 || (S.mode === 'demo' && /404/.test(err.message))) return { data: {}, sha: null, missing: true };
      throw err;
    }).then(function (r) {
      setFile('site', r.data, r.sha);
      updateDirtyUI();
      offerDraftRestore();
      render();
    });
  }

  /* ---------------------------------------------------------------------
     Draft autosave (localStorage)
     --------------------------------------------------------------------- */
  var draftTimer = null;
  function draftId() { return S.mode + ':' + S.owner + '/' + S.repo + '@' + S.branch; }
  function scheduleDraftSave() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraft, 400);
  }
  function saveDraft() {
    try {
      var keys = dirtyKeys();
      if (!keys.length) { localStorage.removeItem(STORE.draft); return; }
      var d = { id: draftId(), savedAt: new Date().toISOString(), files: {} };
      keys.forEach(function (k) { d.files[k] = { data: S.files[k].data, sha: S.files[k].sha }; });
      localStorage.setItem(STORE.draft, JSON.stringify(d));
    } catch (e) { /* ignore */ }
  }
  function readDraft() {
    try {
      var d = JSON.parse(localStorage.getItem(STORE.draft) || 'null');
      return d && d.id === draftId() ? d : null;
    } catch (e) { return null; }
  }
  function clearDraft() { try { localStorage.removeItem(STORE.draft); } catch (e) { /* ignore */ } }

  function offerDraftRestore() {
    var d = readDraft();
    var area = $('notice-area');
    area.replaceChildren();
    if (!d || !d.files || !d.files.site) return;
    if (JSON.stringify(normalizeSite(clone(d.files.site.data))) === S.files.site.base) { clearDraft(); return; }
    var outdated = d.files.site.sha && S.files.site.sha && d.files.site.sha !== S.files.site.sha;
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
    chip.textContent = 'ยังไม่ได้เผยแพร่ · data/site.json';
    $('publish-btn').disabled = !keys.length;
    $('discard-btn').disabled = !keys.length;
    $('publish-btn').textContent = S.mode === 'demo' ? 'ดาวน์โหลด site.json' : 'บันทึกและเผยแพร่';
  }

  window.addEventListener('beforeunload', function (e) {
    if (dirtyKeys().length) { e.preventDefault(); e.returnValue = ''; }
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
    overview: { title: 'ภาพรวมเว็บไซต์ KCA', sub: 'สรุปสถานะข้อมูล กำหนดการประกาศ และสถานะเผยแพร่บน GitHub Pages', render: renderOverview },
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
    history: { title: 'ประวัติการแก้ไข data/site.json', sub: 'ดูประวัติ Commit และย้อนกลับเป็นฉบับร่างได้', render: renderHistory }
  };

  function render() {
    var v = VIEWS[S.view] ? S.view : 'overview';
    S.view = v;
    $('view-title').textContent = VIEWS[v].title;
    $('view-sub').textContent = VIEWS[v].sub;
    Array.prototype.forEach.call(document.querySelectorAll('#sidebar-nav button'), function (b) {
      var active = b.getAttribute('data-view') === v;
      b.classList.toggle('is-active', active);
      if (active) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    var view = $('view');
    view.replaceChildren();
    if (!S.files.site) return;
    VIEWS[v].render(view);
  }

  function go(v) {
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
          h('button', { type: 'button', class: 'btn btn--ghost btn--xs', text: 'แก้ไข', onclick: e.go })
        );
      }))
      : h('div', { class: 'empty', text: 'ยังไม่มีรายการที่ตั้งเวลาไว้ล่วงหน้า' });

    var deployBody = h('div', { class: 'stack', id: 'deploy-info' });
    if (S.mode === 'demo') {
      deployBody.appendChild(h('p', { class: 'alert alert--info', text: 'โหมดทดลอง: สามารถแก้ไขและดูตัวอย่างได้ทุกเมนู และกด "ดาวน์โหลด site.json" เพื่อนำไปวางทับใน repository ได้' }));
    } else {
      deployBody.appendChild(h('div', { class: 'loading' }, h('span', { class: 'spinner' }), 'กำลังตรวจสอบสถานะ…'));
      loadDeployInfo(deployBody);
    }

    root.appendChild(h('div', { class: 'overview-grid' },
      card('กำหนดการที่ตั้งเวลาไว้', 'รายการที่เปิด/ปิดอัตโนมัติตามวันและเวลา', upcoming),
      card('สถานะการเผยแพร่ (kornkung000/webkca)', null, deployBody)
    ));

    root.appendChild(card('ทางลัดจัดการข้อมูล', null, h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn btn--primary btn--sm', text: '+ เพิ่มผลงาน', onclick: function () { addPortfolio(); go('portfolio'); } }),
      h('button', { type: 'button', class: 'btn btn--primary btn--sm', text: '+ เพิ่มรีวิวลูกค้า', onclick: function () { addReview(); go('reviews'); } }),
      h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: '+ เพิ่มบทความใหม่', onclick: function () { addArticle(); go('articles'); } }),
      h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: 'ตั้งค่า SEO Google Search', onclick: function () { go('seo'); } }),
      h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: 'ปรับราคาค่าสอบบัญชี', onclick: function () { go('pricing'); } })
    )));
  }

  function kpi(label, value, sub) {
    return h('div', { class: 'kpi' }, h('small', { text: label }), h('strong', { text: String(value) }), h('span', { text: sub }));
  }

  function loadDeployInfo(box) {
    var commitReq = gh(repoPath() + '/commits?path=' + encodeURIComponent(FILES.site.path) + '&sha=' + encodeURIComponent(S.branch) + '&per_page=1')
      .then(function (list) { return list && list[0]; })
      .catch(function () { return null; });
    var buildReq = gh(repoPath() + '/pages/builds/latest').catch(function () { return null; });

    Promise.all([commitReq, buildReq]).then(function (r) {
      box.replaceChildren();
      var c = r[0];
      box.appendChild(h('ul', { class: 'list' }, h('li', null, h('div', { class: 'grow' },
        h('div', { class: 'title', text: 'ข้อมูลเว็บไซต์ · data/site.json' }),
        h('div', { class: 'meta', text: c ? 'แก้ล่าสุด ' + fmtDate(c.commit.author.date) + ' โดย ' + (c.commit.author.name || '-') : 'ยังไม่พบประวัติไฟล์' })
      ))));
      var b = r[1];
      if (b) {
        var map = { built: ['chip--ok', 'เว็บอัปเดตแล้ว'], building: ['chip--busy', 'กำลังอัปเดตเว็บ'], queued: ['chip--busy', 'รอคิวอัปเดต'], errored: ['chip--err', 'อัปเดตล้มเหลว'] };
        var m = map[b.status] || ['', b.status];
        box.appendChild(h('div', { class: 'row' }, h('span', { class: 'chip ' + m[0], text: m[1] }), h('span', { class: 'muted small', text: 'GitHub Pages · ' + fmtDate(b.updated_at || b.created_at) })));
      } else {
        box.appendChild(h('p', { class: 'muted small', text: 'ดูสถานะ GitHub Pages ไม่ได้ (เพิ่มสิทธิ์ Pages: Read-only ใน Token หากต้องการ)' }));
      }
    });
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

    root.appendChild(card('ตั้งค่าข้อมูล SEO บนหน้าเว็บ', 'เมื่ออัปเดต Title / Description ผ่านที่นี่ ข้อมูลหน้าเว็บจะถูกอัปเดตทันที (แนะนำให้แก้ใน index.html ด้วยหากต้องการให้ Googlebot อ่านแบบ Static โดยตรง)', h('div', { class: 'stack' },
      textField('SEO Title (หัวข้อที่ขึ้นบนแท็บและผลการค้นหา Google)', seo, 'title', { max: 110, counter: true, minRec: 45, maxRec: 65, rec: '50–65 ตัวอักษร', after: refreshSerp }),
      textField('Meta Description (คำอธิบายใต้หัวข้อบน Google)', seo, 'description', { multiline: true, rows: 3, max: 260, counter: true, minRec: 120, maxRec: 170, rec: '120–170 ตัวอักษร', after: refreshSerp }),
      textField('Target Keywords (คั่นด้วยเครื่องหมายจุลภาค ,)', seo, 'keywords', { multiline: true, rows: 2, max: 500 })
    )));

    root.appendChild(card('ตัวอย่างการแสดงผลบน Google Search (SERP Preview)', null, h('div', { class: 'serp-preview' },
      h('div', { class: 'serp-url', text: 'https://kornkung000.github.io/webkca/' }),
      serpTitle,
      serpDesc
    )));

    root.appendChild(card('ชุดคำค้นหาหลักที่แนะนำให้ใช้บนหน้าเว็บเพื่อติดอันดับ Google', 'คีย์เวิร์ดที่ผู้ประกอบการมักพิมพ์ค้นหาผู้สอบบัญชีรับอนุญาตในไทย (ครอบคลุมทั้งภาษาไทยและอังกฤษ)', h('div', { class: 'kw-list' },
      RECOMMENDED_KEYWORDS.map(function (kw) { return h('span', { class: 'kw-pill', text: kw }); })
    )));
  }

  /* ----- 10. History ----- */
  function renderHistory(root) {
    if (S.mode !== 'github') {
      root.appendChild(card(null, null, h('div', { class: 'empty', text: 'ต้องเข้าสู่ระบบด้วย GitHub token เพื่อดูประวัติ Commit จาก GitHub' })));
      return;
    }
    var listBox = h('div', { class: 'loading' }, h('span', { class: 'spinner' }), 'กำลังโหลดประวัติ…');
    root.appendChild(card('ประวัติการแก้ไข data/site.json', 'กด "ใช้เวอร์ชันนี้" เพื่อโหลดกลับมาตรวจสอบก่อนกดเผยแพร่', listBox));

    gh(repoPath() + '/commits?path=' + encodeURIComponent(FILES.site.path) + '&sha=' + encodeURIComponent(S.branch) + '&per_page=25')
      .then(function (commits) {
        if (S.view !== 'history') return;
        var ul = h('ul', { class: 'list' });
        (commits || []).forEach(function (c, idx) {
          ul.appendChild(h('li', null,
            c.author && c.author.avatar_url ? h('img', { src: c.author.avatar_url + '&s=56', alt: '', width: 28, height: 28, class: 'avatar' }) : null,
            h('div', { class: 'grow' },
              h('div', { class: 'title', text: (c.commit.message || '').split('\n')[0] }),
              h('div', { class: 'meta' }, fmtDate(c.commit.author.date) + ' · ' + (c.commit.author.name || '-') + ' · ',
                h('a', { href: c.html_url, target: '_blank', rel: 'noopener noreferrer', text: c.sha.slice(0, 7) }))
            ),
            idx === 0 ? h('span', { class: 'badge badge--live', text: 'ปัจจุบัน' }) :
              h('button', { type: 'button', class: 'btn btn--ghost btn--xs', text: 'ใช้เวอร์ชันนี้', onclick: function (e) {
                var btn = e.currentTarget;
                btn.disabled = true;
                fetchFile('site', c.sha).then(function (r) {
                  S.files.site.data = normalizeSite(r.data);
                  changed();
                  toast('โหลดเวอร์ชัน ' + c.sha.slice(0, 7) + ' แล้ว — ตรวจสอบแล้วกด "บันทึกและเผยแพร่"');
                }).catch(function (err) { toast(friendlyError(err), true); btn.disabled = false; });
              } })
          ));
        });
        listBox.className = '';
        listBox.replaceChildren(commits && commits.length ? ul : h('div', { class: 'empty', text: 'ยังไม่มีประวัติ' }));
      })
      .catch(function (err) {
        listBox.className = '';
        listBox.replaceChildren(h('p', { class: 'alert alert--error', text: friendlyError(err) }));
      });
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

  function serializeSite() {
    var data = clone(S.files.site.data);
    data.updatedAt = new Date().toISOString();
    return JSON.stringify(data, null, 2) + '\n';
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
    if (S.mode === 'demo') {
      var blob = new Blob([serializeSite()], { type: 'application/json' });
      var a = h('a', { href: URL.createObjectURL(blob), download: 'site.json' });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      toast('ดาวน์โหลด site.json แล้ว สามารถนำไปวางในโฟลเดอร์ data/ ของ webkca ได้ทันที');
      return;
    }
    var list = $('publish-files');
    list.replaceChildren(h('li', null, FILES.site.label + ' — ', h('code', { text: FILES.site.path })));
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
    var body = { message: msg, content: b64encode(serializeSite()), branch: S.branch };
    if (f.sha) body.sha = f.sha;

    gh(contentsPath(FILES.site.path), { method: 'PUT', body: body }).then(function (res) {
      f.sha = res.content.sha;
      f.base = JSON.stringify(f.data);
      S.lastCommitSha = res.commit && res.commit.sha;
      clearDraft();
      updateDirtyUI();
      $('publish-dialog').close();
      toast('เผยแพร่แล้ว เว็บไซต์ KCA จะอัปเดตภายใน 1–2 นาที');
      watchDeploy();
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

  function setDeployChip(cls, text) {
    var chip = $('deploy-chip');
    chip.hidden = !text;
    chip.className = 'chip ' + (cls || '');
    chip.replaceChildren();
    if (cls === 'chip--busy') chip.appendChild(h('span', { class: 'spinner' }));
    chip.appendChild(document.createTextNode(text || ''));
  }

  function watchDeploy() {
    clearInterval(S.deployTimer);
    var started = Date.now();
    var target = S.lastCommitSha;
    setDeployChip('chip--busy', 'กำลังอัปเดตเว็บ…');
    function tick() {
      if (Date.now() - started > 5 * 60 * 1000) {
        clearInterval(S.deployTimer);
        setDeployChip('', 'บันทึกแล้ว · ตรวจสอบหน้าเว็บอีกครั้ง');
        return;
      }
      gh(repoPath() + '/pages/builds/latest').then(function (b) {
        if (!b) return;
        var ours = !target || b.commit === target;
        if (ours && b.status === 'built') {
          clearInterval(S.deployTimer);
          setDeployChip('chip--ok', 'เว็บอัปเดตแล้ว ✓');
          setTimeout(function () { setDeployChip('', ''); }, 15000);
        } else if (ours && b.status === 'errored') {
          clearInterval(S.deployTimer);
          setDeployChip('chip--err', 'อัปเดตเว็บล้มเหลว');
        }
      }).catch(function () {
        clearInterval(S.deployTimer);
        setDeployChip('chip--ok', 'บันทึกแล้ว · เว็บจะอัปเดตใน 1–2 นาที');
        setTimeout(function () { setDeployChip('', ''); }, 20000);
      });
    }
    S.deployTimer = setInterval(tick, 8000);
    setTimeout(tick, 3000);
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
    if (dirtyKeys().length && !confirm('มีการแก้ไขที่ยังไม่ได้เผยแพร่ ต้องการโหลดข้อมูลล่าสุดทับหรือไม่?')) return;
    saveDraft();
    loadAll().catch(function (err) { toast(friendlyError(err), true); });
  }

  /* ---------------------------------------------------------------------
     Auth & Boot
     --------------------------------------------------------------------- */
  function readConfig() {
    try { return JSON.parse(localStorage.getItem(STORE.cfg) || 'null') || {}; } catch (e) { return {}; }
  }
  function readToken() {
    try { return sessionStorage.getItem(STORE.token) || localStorage.getItem(STORE.token) || ''; } catch (e) { return ''; }
  }
  function storeToken(token, remember) {
    try {
      sessionStorage.removeItem(STORE.token);
      localStorage.removeItem(STORE.token);
      (remember ? localStorage : sessionStorage).setItem(STORE.token, token);
    } catch (e) { /* ignore */ }
  }
  function clearToken() {
    try { sessionStorage.removeItem(STORE.token); localStorage.removeItem(STORE.token); } catch (e) { /* ignore */ }
  }
  function parseRepo(v) {
    var m = String(v || '').trim().replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '').match(/^([\w.-]+)\/([\w.-]+)$/);
    return m ? { owner: m[1], repo: m[2] } : null;
  }

  function showLogin(errMsg) {
    $('app').hidden = true;
    $('login-screen').hidden = false;
    var cfg = readConfig();
    if (cfg.owner && cfg.repo) $('login-repo').value = cfg.owner + '/' + cfg.repo;
    if (cfg.branch) $('login-branch').value = cfg.branch;
    var e = $('login-error');
    e.hidden = !errMsg;
    e.textContent = errMsg || '';
    setTimeout(function () { $('login-token').focus(); }, 30);
  }

  function enterApp() {
    $('login-screen').hidden = true;
    $('app').hidden = false;
    $('repo-label').textContent = S.mode === 'demo' ? 'โหมดทดลอง (ไม่บันทึกขึ้นเว็บ)' : S.owner + '/' + S.repo + ' · ' + S.branch;
    var ub = $('user-box');
    ub.replaceChildren();
    if (S.user) {
      ub.appendChild(h('img', { src: S.user.avatar_url, alt: '' }));
      ub.appendChild(h('div', null, h('strong', { text: S.user.name || S.user.login }), h('small', { text: '@' + S.user.login })));
    } else if (S.mode === 'demo') {
      ub.appendChild(h('div', null, h('strong', { text: 'ผู้ทดลองใช้' }), h('small', { text: 'ยังไม่ได้เชื่อมต่อ GitHub' })));
    }
    $('logout-btn').textContent = S.mode === 'demo' ? 'กลับไปหน้าเข้าสู่ระบบ' : 'ออกจากระบบ';
    $('reload-btn').hidden = S.mode !== 'github';
    var hv = location.hash.replace('#', '');
    S.view = VIEWS[hv] ? hv : 'overview';
    updateDirtyUI();
    return loadAll();
  }

  function connect(token, repoStr, branch) {
    var r = parseRepo(repoStr);
    if (!r) return Promise.reject(new Error('รูปแบบ repository ไม่ถูกต้อง (ต้องเป็น owner/repo)'));
    S.mode = 'github';
    S.token = token;
    S.owner = r.owner;
    S.repo = r.repo;
    S.branch = (branch || 'main').trim() || 'main';
    return gh(repoPath()).then(function (repo) {
      if (repo && repo.permissions && repo.permissions.push === false) {
        throw new Error('บัญชีนี้ไม่มีสิทธิ์แก้ไข repository นี้');
      }
      return gh('/user').then(function (u) { S.user = u; }).catch(function () { S.user = null; });
    });
  }

  function onLoginSubmit(e) {
    e.preventDefault();
    var token = $('login-token').value.trim();
    var repoStr = $('login-repo').value;
    var branch = $('login-branch').value;
    if (!token) { showLogin('กรุณาใส่ GitHub token'); return; }
    var btn = $('login-submit');
    btn.disabled = true;
    btn.textContent = 'กำลังตรวจสอบ…';
    connect(token, repoStr, branch).then(function () {
      storeToken(token, $('login-remember').checked);
      try { localStorage.setItem(STORE.cfg, JSON.stringify({ owner: S.owner, repo: S.repo, branch: S.branch })); } catch (err) { /* ignore */ }
      $('login-token').value = '';
      return enterApp();
    }).catch(function (err) {
      S.token = '';
      S.mode = null;
      showLogin(friendlyError(err));
    }).then(function () {
      btn.disabled = false;
      btn.textContent = 'เข้าสู่ระบบ';
    });
  }

  function startDemo() {
    S.mode = 'demo';
    S.token = '';
    S.user = null;
    S.owner = 'local';
    S.repo = 'webkca-demo';
    S.branch = 'demo';
    enterApp().catch(function () {
      toast('โหลด site.json ไม่ได้ — เริ่มจากข้อมูลตั้งต้น', true);
      setFile('site', {}, null);
      render();
    });
  }

  function logout() {
    if (dirtyKeys().length && !confirm('มีการแก้ไขที่ยังไม่ได้เผยแพร่ ต้องการออกจากระบบหรือไม่?')) return;
    saveDraft();
    clearInterval(S.deployTimer);
    clearToken();
    S.token = '';
    S.mode = null;
    S.user = null;
    S.files = { site: null };
    $('notice-area').replaceChildren();
    setDeployChip('', '');
    showLogin();
  }

  function boot() {
    $('login-form').addEventListener('submit', onLoginSubmit);
    $('login-demo').addEventListener('click', startDemo);
    $('logout-btn').addEventListener('click', logout);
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
      if (VIEWS[v] && v !== S.view && S.mode) { S.view = v; render(); }
    });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && S.mode) {
        e.preventDefault();
        if (dirtyKeys().length) onPublishClick();
      }
    });

    var token = readToken();
    var cfg = readConfig();
    if (token && cfg.owner && cfg.repo) {
      $('view').replaceChildren();
      connect(token, cfg.owner + '/' + cfg.repo, cfg.branch).then(enterApp).catch(function (err) {
        clearToken();
        S.mode = null;
        showLogin(friendlyError(err));
      });
    } else {
      showLogin();
    }
  }

  boot();
})();
