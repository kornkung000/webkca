/* =========================================================================
   KCA Audit Office — Site Data Loader
   อ่านข้อมูลที่แก้ไขจาก KCA Admin (data/site.json) แล้วอัปเดตหน้าเว็บอัตโนมัติ
   หากโหลดไม่ได้ หน้าเว็บจะแสดงข้อมูลมาตรฐานจาก HTML ตามปกติ
   ========================================================================= */
(function () {
  'use strict';

  var DATA_URL = 'data/site.json';

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function miniMarkdown(text) {
    var html = escapeHtml(text);
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, label, url) {
      var raw = url.replace(/&amp;/g, '&');
      if (!/^(#|https:\/\/|tel:|mailto:)/i.test(raw)) return label;
      var external = /^https:/i.test(raw);
      return '<a href="' + url + '"' + (external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + label + '</a>';
    });
    return html.replace(/\n/g, '<br>');
  }

  function isActiveWindow(startAt, endAt, now) {
    if (startAt && Date.parse(startAt) > now) return false;
    if (endAt && Date.parse(endAt) <= now) return false;
    return true;
  }

  function setTextAll(selector, value) {
    if (!value) return;
    Array.prototype.forEach.call(document.querySelectorAll(selector), function (el) {
      el.textContent = value;
    });
  }

  function setLinkAll(selector, href, label) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), function (el) {
      if (href) {
        el.setAttribute('href', href);
        el.hidden = false;
      } else {
        el.hidden = true;
      }
      if (label != null) el.textContent = label;
    });
  }

  /* ---------- SEO ---------- */
  function applySeo(seo) {
    if (!seo) return;
    if (seo.title) document.title = seo.title;
    if (seo.description) {
      var desc = document.querySelector('meta[name="description"]');
      if (desc) desc.setAttribute('content', seo.description);
    }
    if (seo.keywords) {
      var kw = document.querySelector('meta[name="keywords"]');
      if (kw) kw.setAttribute('content', seo.keywords);
    }
  }

  /* ---------- Announcement Bar ---------- */
  function applyAnnouncement(a) {
    var old = document.getElementById('kca-announce');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    if (!a || !a.enabled || !a.text) return;
    if (!isActiveWindow(a.startAt, a.endAt, Date.now())) return;

    var dismissKey = 'kca-announce-dismissed:' + a.text;
    try { if (sessionStorage.getItem(dismissKey)) return; } catch (e) { /* ignore */ }

    var tone = /^(info|promo|warning)$/.test(a.tone) ? a.tone : 'info';
    var bar = document.createElement('div');
    bar.id = 'kca-announce';
    bar.className = 'kca-announce-bar kca-announce-bar--' + tone;
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'ประกาศสำคัญจาก KCA');

    var linkHtml = '';
    if (a.linkUrl && /^(#|https:\/\/|tel:|mailto:)/i.test(a.linkUrl)) {
      var external = /^https:/i.test(a.linkUrl);
      linkHtml = ' <a class="kca-announce-link" href="' + escapeHtml(a.linkUrl) + '"' +
        (external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
        escapeHtml(a.linkLabel || 'ดูรายละเอียด') + '</a>';
    }

    bar.innerHTML = '<div class="container kca-announce-inner"><p class="kca-announce-text">' +
      escapeHtml(a.text) + linkHtml +
      '</p><button type="button" class="kca-announce-close" aria-label="ปิดประกาศ">&times;</button></div>';

    bar.querySelector('.kca-announce-close').addEventListener('click', function () {
      try { sessionStorage.setItem(dismissKey, '1'); } catch (e) { /* ignore */ }
      if (bar.parentNode) bar.parentNode.removeChild(bar);
    });

    var header = document.getElementById('kca-header');
    document.body.insertBefore(bar, header || document.body.firstChild);
  }

  /* ---------- Contact Channels ---------- */
  function applyContact(c) {
    if (!c) return;
    var p1Tel = 'tel:' + String(c.officePhoneTel || c.officePhone || '025592953').replace(/[^\d+]/g, '');
    var p2Tel = 'tel:' + String(c.officePhone2Tel || c.officePhone2 || '025592994').replace(/[^\d+]/g, '');

    if (c.officePhone) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-kca="officePhone"]'), function (el) {
        if (el.tagName === 'A') el.setAttribute('href', p1Tel);
        var span = el.querySelector('span');
        if (span) span.textContent = 'สำนักงาน ' + c.officePhone;
        else el.textContent = c.officePhone;
      });
    }
    if (c.officePhone2) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-kca="officePhone2"]'), function (el) {
        if (el.tagName === 'A') el.setAttribute('href', p2Tel);
        el.textContent = c.officePhone2;
      });
    }
    if (c.address) {
      setTextAll('[data-kca="address"]', c.address);
      var mapsUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.address);
      Array.prototype.forEach.call(document.querySelectorAll('[data-kca="maps"]'), function (a) {
        a.setAttribute('href', mapsUrl);
      });
      var mapFrame = document.getElementById('kca-map-iframe');
      if (mapFrame && mapFrame.getAttribute('data-default-addr') !== c.address) {
        mapFrame.setAttribute('src', 'https://maps.google.com/maps?q=' + encodeURIComponent(c.address) + '&t=&z=16&ie=UTF8&iwloc=&output=embed');
        mapFrame.setAttribute('data-default-addr', c.address);
      }
    }
    if (c.hours) setTextAll('[data-kca="hours"]', c.hours);

    // Optional mobile
    var mobTel = c.mobile ? 'tel:' + String(c.mobile).replace(/[^\d+]/g, '') : '';
    setLinkAll('[data-kca="mobileLink"]', mobTel, c.mobile ? ('มือถือประสานงาน: ' + c.mobile) : '');
    setLinkAll('[data-kca="floatMobile"]', mobTel, null);
    Array.prototype.forEach.call(document.querySelectorAll('[data-kca-text="mobile"]'), function (el) {
      if (c.mobile) el.textContent = c.mobile;
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-kca-row="mobile"]'), function (el) {
      el.hidden = !c.mobile;
    });

    // Optional Email
    var mailHref = c.email ? 'mailto:' + c.email : '';
    setLinkAll('[data-kca="emailLink"]', mailHref, c.email || '');
    setLinkAll('[data-kca="floatEmail"]', mailHref, null);
    Array.prototype.forEach.call(document.querySelectorAll('[data-kca-row="email"]'), function (el) {
      el.hidden = !c.email;
    });

    // Optional LINE OA
    var lineHref = c.lineUrl && /^https:\/\//i.test(c.lineUrl) ? c.lineUrl : '';
    var lineLabel = c.lineId ? ('LINE OA: ' + c.lineId + ' ↗') : 'LINE Official ↗';
    setLinkAll('[data-kca="lineLink"]', lineHref, lineHref ? lineLabel : '');
    setLinkAll('[data-kca="estLineBtn"]', lineHref, c.lineId ? ('ติดต่อผ่าน LINE ' + c.lineId) : 'ติดต่อผ่าน LINE Official');
    setLinkAll('[data-kca="floatLine"]', lineHref, null);
    Array.prototype.forEach.call(document.querySelectorAll('[data-kca-text="line"]'), function (el) {
      el.textContent = c.lineId ? ('LINE ' + c.lineId) : 'LINE Official';
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-kca-row="line"]'), function (el) {
      el.hidden = !lineHref;
    });

    // Optional Facebook / Messenger
    var fbHref = c.facebookUrl && /^https:\/\//i.test(c.facebookUrl) ? c.facebookUrl : '';
    var msgHref = c.messengerUrl && /^https:\/\//i.test(c.messengerUrl) ? c.messengerUrl : '';
    setLinkAll('[data-kca="fbLink"]', fbHref, 'Facebook Page ของ KCA ↗');
    setLinkAll('[data-kca="floatMessenger"]', msgHref, null);

    var digitalBox = document.querySelector('[data-kca-row="digital"]');
    if (digitalBox) digitalBox.hidden = !(c.email || lineHref || fbHref);

    var calSocial = document.getElementById('kca-calendar-social');
    if (calSocial) calSocial.hidden = !(fbHref || lineHref);
  }

  /* ---------- About Highlights ---------- */
  function applyHighlights(items) {
    var grid = document.getElementById('kca-highlights');
    if (!grid || !Array.isArray(items) || !items.length) return;
    grid.innerHTML = items.map(function (item) {
      return '<div class="highlight-cell">' +
        '<div class="highlight-val">' + escapeHtml(item.value || '') +
        (item.accent ? '<span> ' + escapeHtml(item.accent) + '</span>' : '') + '</div>' +
        '<div class="highlight-title">' + escapeHtml(item.title || '') + '</div>' +
        '<p class="highlight-sub">' + escapeHtml(item.sub || '') + '</p>' +
        '</div>';
    }).join('');
  }

  /* ---------- Audit Articles ---------- */
  function applyArticles(items) {
    var listEl = document.getElementById('kca-articles-list');
    if (!listEl || !Array.isArray(items)) return;
    var now = Date.now();
    var visible = items.filter(function (it) {
      return it && it.title && !it.hidden && isActiveWindow(it.startAt, it.endAt, now);
    });
    window.KCA_ARTICLES = visible;

    if (!visible.length) {
      listEl.innerHTML = '<div class="article-card"><p>ขณะนี้อยู่ระหว่างอัปเดตบทความวิชาชีพชุดใหม่</p></div>';
      return;
    }

    listEl.innerHTML = visible.map(function (art, idx) {
      return '<article class="article-card reveal is-visible">' +
        '<div class="article-tag-row">' +
          '<span class="article-tag">' + escapeHtml(art.tag || 'AUDIT INSIGHTS') + '</span>' +
          (art.readTime ? '<span class="article-read-time">' + escapeHtml(art.readTime) + '</span>' : '') +
        '</div>' +
        '<h3>' + escapeHtml(art.title) + '</h3>' +
        '<p>' + escapeHtml(art.summary || '') + '</p>' +
        '<button type="button" class="article-open-btn" data-article-idx="' + idx + '">อ่านบทความฉบับเต็ม →</button>' +
      '</article>';
    }).join('');
  }

  /* ---------- FAQ Accordion ---------- */
  function applyFaq(faq) {
    var listEl = document.getElementById('kca-faq-list');
    if (!listEl || !Array.isArray(faq) || !faq.length) return;
    listEl.innerHTML = faq.filter(function (f) { return f && f.q; }).map(function (f, i) {
      var open = i === 0;
      var id = 'kca-faq-panel-' + (i + 1);
      return '<div class="faq-item' + (open ? ' is-open' : '') + '">' +
        '<button type="button" class="faq-trigger" aria-expanded="' + open + '" aria-controls="' + id + '">' +
          '<span>' + escapeHtml(f.q) + '</span>' +
          '<span class="faq-plus" aria-hidden="true"></span>' +
        '</button>' +
        '<div id="' + id + '" class="faq-panel"><div class="faq-panel-inner"><p>' + miniMarkdown(f.a || '') + '</p></div></div>' +
      '</div>';
    }).join('');
  }

  /* ---------- Checklist ---------- */
  function applyChecklist(items) {
    var listEl = document.getElementById('checklist-items-list');
    if (!listEl || !Array.isArray(items) || !items.length) return;
    listEl.innerHTML = items.map(function (text) {
      return '<label class="checklist-row"><input type="checkbox" class="audit-chk"><span>' + escapeHtml(text) + '</span></label>';
    }).join('');
  }

  function apply(data) {
    if (!data || typeof data !== 'object') return;
    window.KCA_SITE = data;
    if (data.pricing) window.KCA_PRICING = data.pricing;

    var steps = [
      function () { applySeo(data.seo); },
      function () { applyAnnouncement(data.announcement); },
      function () { applyContact(data.contact); },
      function () { applyHighlights(data.highlights); },
      function () { applyArticles(data.articles); },
      function () { applyFaq(data.faq); },
      function () { applyChecklist(data.checklist); }
    ];
    steps.forEach(function (fn) {
      try { fn(); } catch (err) { if (window.console) console.warn('[kca-site-data]', err); }
    });

    var evt;
    try { evt = new CustomEvent('kca:site-data', { detail: data }); }
    catch (e) { evt = document.createEvent('CustomEvent'); evt.initCustomEvent('kca:site-data', false, false, data); }
    document.dispatchEvent(evt);
  }

  window.KCA_APPLY_SITE_DATA = apply;

  if (!window.fetch) return;
  fetch(DATA_URL + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(apply)
    .catch(function () { /* Fallback to static HTML content */ });
})();
