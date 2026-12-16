/* =========================================================================
   KCA Audit Office — Main Interactive Application JS
   ========================================================================= */
(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var currentLang = 'th';

  /* ----------------------------------------------------------------------
     1. Header Scroll, Mobile Drawer & Scroll Spy
     ---------------------------------------------------------------------- */
  var header = document.getElementById('kca-header');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.kca-nav-link'));
  var mobileOpenBtn = document.getElementById('mobile-menu-open');
  var mobileCloseBtn = document.getElementById('mobile-menu-close');
  var mobileDrawer = document.getElementById('mobile-drawer');
  var mobileDrawerLinks = Array.prototype.slice.call(document.querySelectorAll('.mobile-nav-link, .mobile-cta-link'));

  window.addEventListener('scroll', function () {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
  }, { passive: true });

  function setMobileDrawer(open) {
    if (!mobileDrawer) return;
    if (!open && mobileDrawer.contains(document.activeElement)) {
      if (mobileOpenBtn) mobileOpenBtn.focus();
      else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }
    mobileDrawer.classList.toggle('is-open', open);
    mobileDrawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (mobileOpenBtn) mobileOpenBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('drawer-open', open);
    if (open && mobileCloseBtn) {
      setTimeout(function () { mobileCloseBtn.focus(); }, 60);
    }
  }

  if (mobileOpenBtn) mobileOpenBtn.addEventListener('click', function () { setMobileDrawer(true); });
  if (mobileCloseBtn) mobileCloseBtn.addEventListener('click', function () { setMobileDrawer(false); });
  mobileDrawerLinks.forEach(function (link) {
    link.addEventListener('click', function () { setMobileDrawer(false); });
  });

  var spyIds = ['home', 'about', 'services', 'quality', 'portfolio', 'reviews', 'faq', 'contact'];
  if ('IntersectionObserver' in window) {
    var spyObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var id = entry.target.id === 'reviews' ? 'portfolio' : entry.target.id;
          navLinks.forEach(function (link) {
            link.classList.toggle('is-active', link.getAttribute('data-nav') === id);
          });
        }
      });
    }, { rootMargin: '-38% 0px -48% 0px', threshold: 0.01 });

    spyIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) spyObserver.observe(el);
    });
  }

  /* ----------------------------------------------------------------------
     2. Scroll Reveal Animations
     ---------------------------------------------------------------------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    var revealObs = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

    revealEls.forEach(function (el) { revealObs.observe(el); });
    setTimeout(function () {
      revealEls.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight * 1.15) {
          el.classList.add('is-visible');
        }
      });
    }, 1200);
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ----------------------------------------------------------------------
     3. Hero 2-Slide Slider
     ---------------------------------------------------------------------- */
  var slides = Array.prototype.slice.call(document.querySelectorAll('.hero-slide'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('.hero-dot'));
  var heroPrev = document.getElementById('hero-prev');
  var heroNext = document.getElementById('hero-next');
  var heroBox = document.getElementById('hero-slider-box');
  var activeSlide = 0;
  var slideTimer = null;

  function showSlide(index) {
    if (!slides.length) return;
    activeSlide = (index + slides.length) % slides.length;
    slides.forEach(function (s, idx) { s.classList.toggle('is-active', idx === activeSlide); });
    dots.forEach(function (d, idx) { d.classList.toggle('is-active', idx === activeSlide); });
  }

  if (heroPrev) heroPrev.addEventListener('click', function () { showSlide(activeSlide - 1); });
  if (heroNext) heroNext.addEventListener('click', function () { showSlide(activeSlide + 1); });
  dots.forEach(function (dot) {
    dot.addEventListener('click', function () {
      showSlide(parseInt(dot.getAttribute('data-slide-to'), 10) || 0);
    });
  });

  function startAutoSlide() {
    if (prefersReducedMotion || slideTimer) return;
    slideTimer = setInterval(function () { showSlide(activeSlide + 1); }, 7000);
  }

  function stopAutoSlide() {
    if (slideTimer) {
      clearInterval(slideTimer);
      slideTimer = null;
    }
  }

  if (heroBox) {
    heroBox.addEventListener('mouseenter', stopAutoSlide);
    heroBox.addEventListener('mouseleave', startAutoSlide);
  }
  startAutoSlide();

  /* ----------------------------------------------------------------------
     4. Interactive Tabbed Services & Jump Links
     ---------------------------------------------------------------------- */
  var SERVICE_TABS = {
    audit: {
      std: 'THAI STANDARDS ON AUDITING (TSA / ISA)',
      th: {
        title: 'บริการตรวจสอบบัญชีและรับรองงบการเงิน (Statutory Audit)',
        desc: 'บริการตรวจสอบบัญชีภายนอกโดยผู้สอบบัญชีรับอนุญาต (CPA) เพื่อแสดงความเห็นต่องบการเงินประจำปีตามมาตรฐานการสอบบัญชี (TSA) ภายใต้ พ.ร.บ.การบัญชี พ.ศ. 2543 และข้อกำหนดจรรยาบรรณแห่งวิชาชีพ',
        scopeTitle: 'ขอบเขตการปฏิบัติงานสอบบัญชี',
        scope: [
          'วางแผนการตรวจสอบและประเมินความเสี่ยงของการแสดงข้อมูลที่ขัดต่อข้อเท็จจริงอันเป็นสาระสำคัญ',
          'ตรวจสอบรายการบัญชีหลัก เอกสารหลักฐาน และขอคำยืนยันยอดธนาคาร ลูกหนี้ และเจ้าหนี้',
          'สังเกตการณ์การตรวจนับสินค้าคงเหลือและสินทรัพย์ถาวร ณ วันสิ้นรอบระยะเวลาบัญชี',
          'สอบทานความครบถ้วนของการเปิดเผยข้อมูลในหมายเหตุประกอบงบการเงินตาม TFRS for NPAEs'
        ],
        deliverTitle: 'เอกสารส่งมอบและผลลัพธ์สำคัญ',
        deliver: [
          'รายงานของผู้สอบบัญชีรับอนุญาต (Independent Auditor’s Report)',
          'งบแสดงฐานะการเงิน งบกำไรขาดทุน และหมายเหตุประกอบงบการเงินที่ผ่านการตรวจสอบ',
          'จดหมายข้อเสนอแนะผู้บริหาร (Management Letter) เพื่อยกระดับระบบควบคุมภายใน',
          'รองรับการนำส่งงบการเงินประจำปีผ่านระบบ DBD e-Filing และกรมสรรพากร'
        ],
        cta: 'ขอใบเสนอราคาบริการตรวจสอบบัญชี →',
        subject: 'บริการตรวจสอบบัญชี'
      },
      en: {
        title: 'Statutory Financial Statement Audit (CPA)',
        desc: 'Independent external audit performed by Certified Public Accountants (CPAs) in accordance with Thai Standards on Auditing (TSA), aligned with International Standards on Auditing (ISA) and the TFAC Code of Ethics.',
        scopeTitle: 'Scope of Audit Engagement',
        scope: [
          'Risk assessment and materiality planning tailored to client business cycles',
          'Substantive testing, bank & third-party confirmations, and analytical reviews',
          'Physical inventory count observation and fixed-asset verification',
          'Review of financial statement disclosures under TFRS for NPAEs'
        ],
        deliverTitle: 'Key Deliverables',
        deliver: [
          'Signed Independent Auditor’s Report (CPA)',
          'Audited statutory financial statements and accompanying notes',
          'Management Letter highlighting internal control recommendations',
          'Readiness support for annual DBD e-Filing and Revenue Department submission'
        ],
        cta: 'Request Statutory Audit Proposal →',
        subject: 'บริการตรวจสอบบัญชี'
      }
    },
    special: {
      std: 'TSRS 4400 · AGREED-UPON PROCEDURES & DUE DILIGENCE',
      th: {
        title: 'บริการตรวจสอบพิเศษ (Special Audit & Due Diligence)',
        desc: 'บริการตรวจสอบเฉพาะประเด็นตามวัตถุประสงค์ทางธุรกิจ การตรวจสอบวิเคราะห์สถานะกิจการ (Due Diligence) การปฏิบัติตามวิธีการที่ตกลงร่วมกัน ตลอดจนการตรวจรับรองทำลายสินค้าตามหลักเกณฑ์กรมสรรพากร',
        scopeTitle: 'ขอบเขตงานตรวจสอบพิเศษ',
        scope: [
          'การตรวจสอบวิเคราะห์สถานะทางการเงินและภาษี (Financial & Tax Due Diligence)',
          'การตรวจสอบตามวิธีการที่ตกลงร่วมกัน (Agreed-Upon Procedures: AUP)',
          'การตรวจนับสินค้าคงเหลือ ตรวจนับทรัพย์สิน และตรวจรับรองการทำลายสินค้าเสื่อมสภาพ',
          'การตรวจสอบรายการเฉพาะทางตามเงื่อนไขผู้ถือหุ้น ธนาคาร หรือคู่ค้า'
        ],
        deliverTitle: 'เอกสารส่งมอบและประโยชน์ต่อองค์กร',
        deliver: [
          'รายงานข้อเท็จจริงที่พบจากการปฏิบัติงานตรวจสอบตามวิธีที่ตกลงร่วมกัน',
          'รายงานสรุปความเสี่ยงและประเด็นสำคัญทางการเงินสำหรับการตัดสินใจลงทุน',
          'หนังสือรับรองการตรวจนับหรือทำลายสินค้าเพื่อใช้เป็นหลักฐานทางภาษีที่ถูกต้อง',
          'ข้อเสนอแนะเชิงลึกในการจัดการความเสี่ยงเฉพาะจุด'
        ],
        cta: 'ขอรับคำปรึกษางานตรวจสอบพิเศษ →',
        subject: 'บริการตรวจสอบพิเศษ'
      },
      en: {
        title: 'Special Audit, AUP & Financial Due Diligence',
        desc: 'Targeted assurance engagements including Agreed-Upon Procedures (AUP), Financial & Tax Due Diligence for M&A or investment, and certified inventory destruction observations.',
        scopeTitle: 'Special Engagement Scope',
        scope: [
          'Financial and tax due diligence prior to investment or restructuring',
          'Agreed-Upon Procedures (AUP) for specific accounts or contractual covenants',
          'Physical inventory/fixed-asset count & tax-compliant inventory destruction certification',
          'Special-purpose reviews requested by shareholders, lenders, or regulators'
        ],
        deliverTitle: 'Key Deliverables',
        deliver: [
          'Factual Findings Report under TSRS 4400',
          'Executive Due Diligence Risk & Valuation Findings Summary',
          'Audit certification supporting Revenue Department tax write-off compliance',
          'Actionable remediation recommendations'
        ],
        cta: 'Inquire About Special Audit →',
        subject: 'บริการตรวจสอบพิเศษ'
      }
    },
    tax: {
      std: 'TFRS FOR NPAEs · REVENUE CODE ADVISORY',
      th: {
        title: 'บริการที่ปรึกษาด้านบัญชีและภาษีอากร (Accounting & Tax Advisory)',
        desc: 'ให้คำปรึกษาเชิงลึกด้านการจัดทำบัญชีให้ถูกต้องตามมาตรฐานการรายงานทางการเงินและการวางแผนภาษีอากรอย่างถูกต้องตามประมวลรัษฎากร เพื่อลดความเสี่ยงด้านเบี้ยปรับและเงินเพิ่ม',
        scopeTitle: 'ขอบเขตคำปรึกษาด้านบัญชีและภาษี',
        scope: [
          'ทบทวนการรับรู้รายได้–ค่าใช้จ่าย และความสอดคล้องตามมาตรฐาน TFRS for NPAEs',
          'วิเคราะห์ประเด็นภาษีเงินได้นิติบุคคล (ภ.ง.ด. 50/51) และรายการบวกกลับทางภาษี',
          'ตรวจสอบความครบถ้วนของภาษีมูลค่าเพิ่ม (ภ.พ. 30) และภาษีเงินได้หัก ณ ที่จ่าย',
          'วางแผนการปิดบัญชีสิ้นปีและจัดเตรียมเอกสารประกอบการตรวจสอบบัญชีให้พร้อม'
        ],
        deliverTitle: 'ผลลัพธ์ที่กิจการได้รับ',
        deliver: [
          'แนวทางปฏิบัติทางบัญชีและภาษีที่ชัดเจนสำหรับทีมงานภายในองค์กร',
          'รายงานสรุปประเด็นความเสี่ยงทางภาษีและแนวทางแก้ไขอย่างถูกต้องตามกฎหมาย',
          'ความพร้อมด้านข้อมูลก่อนเข้าสู่กระบวนการตรวจสอบงบการเงินประจำปี',
          'การลดความเสี่ยงจากประเด็นภาษีต้องห้ามและภาษีย้อนหลัง'
        ],
        cta: 'ปรึกษาด้านบัญชีและภาษีอากร →',
        subject: 'ที่ปรึกษาด้านบัญชีและภาษี'
      },
      en: {
        title: 'Accounting Standards & Tax Advisory',
        desc: 'Technical advisory on TFRS for NPAEs financial reporting compliance and corporate tax structuring under the Thai Revenue Code to minimize tax exposure.',
        scopeTitle: 'Advisory Scope',
        scope: [
          'Accounting policy review and revenue/cost recognition alignment',
          'Corporate income tax computation review (PND 50/51) and tax add-back analysis',
          'VAT (PP 30) and Withholding Tax (PND 1/3/53/54) compliance diagnostics',
          'Structured year-end closing readiness for independent statutory audit'
        ],
        deliverTitle: 'Client Outcomes',
        deliver: [
          'Clear accounting and tax treatment memos for finance teams',
          'Tax risk assessment with lawful remediation guidance',
          'Streamlined statutory audit readiness',
          'Reduced exposure to non-deductible expenses and surcharges'
        ],
        cta: 'Request Tax & Accounting Advisory →',
        subject: 'ที่ปรึกษาด้านบัญชีและภาษี'
      }
    },
    consulting: {
      std: 'COSO INTERNAL CONTROL & MANAGEMENT CONSULTING',
      th: {
        title: 'บริการที่ปรึกษาด้านการบริหารจัดการและควบคุมภายใน',
        desc: 'ให้คำปรึกษาในการวางโครงสร้างระบบงานบัญชี–การเงิน การควบคุมภายในตามแนวทาง COSO และการปรับปรุงกระบวนการบริหารจัดการเพื่อเพิ่มประสิทธิภาพการดำเนินงานอย่างต่อเนื่อง',
        scopeTitle: 'ขอบเขตที่ปรึกษาด้านการบริหารจัดการ',
        scope: [
          'ออกแบบระบบควบคุมภายในและสายงานอนุมัติเอกสารรับ–จ่ายเพื่อป้องกันการรั่วไหล',
          'ปรับปรุงกระบวนการปิดบัญชีประจำเดือนให้รวดเร็วและให้ข้อมูลผู้บริหารได้ทันเวลา',
          'วางผังบัญชี (Chart of Accounts) และขั้นตอนการจัดเก็บเอกสารประกอบการลงบัญชี',
          'ให้คำปรึกษาแก้ไขปัญหาเฉพาะหน้าด้านการบริหารเงินทุนหมุนเวียนและต้นทุน'
        ],
        deliverTitle: 'เอกสารส่งมอบและคุณค่าเชิงบริหาร',
        deliver: [
          'ผังขั้นตอนการปฏิบัติงานด้านบัญชีและการควบคุมภายใน (SOP & Flowchart)',
          'รายงานวินิจฉัยจุดอ่อนของการควบคุมภายในพร้อมแนวทางปรับปรุงที่ใช้ได้จริง',
          'โครงสร้างรายงานผู้บริหาร (Management Reporting) ที่อ่านง่ายและแม่นยำ',
          'รากฐานระบบการเงินที่พร้อมรองรับการขยายตัวของกิจการในอนาคต'
        ],
        cta: 'ปรึกษาวางระบบและควบคุมภายใน →',
        subject: 'ที่ปรึกษาด้านการบริหารจัดการ'
      },
      en: {
        title: 'Management Consulting & Internal Control Design',
        desc: 'Practical advisory on internal control architecture (COSO framework), month-end closing acceleration, and finance process optimization for sustainable business growth.',
        scopeTitle: 'Consulting Scope',
        scope: [
          'Internal control design and authorization matrices for cash, procurement, and inventory',
          'Month-end financial closing workflow optimization',
          'Chart of Accounts design and audit-trail documentation standards',
          'Working-capital and cost-structure advisory for SME leadership'
        ],
        deliverTitle: 'Key Deliverables',
        deliver: [
          'Accounting Standard Operating Procedures (SOPs) and approval matrices',
          'Internal control diagnostic report and implementation roadmap',
          'Executive financial reporting templates',
          'Scalable financial governance ready for future expansion'
        ],
        cta: 'Request Management Consulting →',
        subject: 'ที่ปรึกษาด้านการบริหารจัดการ'
      }
    }
  };

  var activeServiceTab = 'audit';
  var tabBtns = Array.prototype.slice.call(document.querySelectorAll('[data-service-tab]'));
  var tabPanel = document.getElementById('service-tab-panel');
  var contactSubject = document.getElementById('contact-subject');
  var contactMsg = document.getElementById('contact-message');
  var contactFormCard = document.getElementById('contact-form-card');
  var contactSection = document.getElementById('contact');

  function highlightFormCard() {
    if (!contactFormCard) return;
    contactFormCard.classList.remove('is-highlighted');
    void contactFormCard.offsetWidth;
    contactFormCard.classList.add('is-highlighted');
    setTimeout(function () { contactFormCard.classList.remove('is-highlighted'); }, 2200);
  }

  function renderServiceTab() {
    if (!tabPanel) return;
    var def = SERVICE_TABS[activeServiceTab] || SERVICE_TABS.audit;
    var data = def[currentLang] || def.th;

    tabPanel.innerHTML = [
      '<div class="tab-panel-head">',
      '  <div>',
      '    <span class="tab-std-badge">' + def.std + '</span>',
      '    <h3 class="tab-panel-title">' + data.title + '</h3>',
      '    <p class="tab-panel-desc">' + data.desc + '</p>',
      '  </div>',
      '  <button type="button" class="btn btn-gold" id="tab-request-btn">' + data.cta + '</button>',
      '</div>',
      '<div class="tab-columns">',
      '  <div class="tab-box">',
      '    <h4>' + data.scopeTitle + '</h4>',
      '    <ul class="tab-checklist">' + data.scope.map(function (item) {
             return '<li><span class="tab-check-mark" aria-hidden="true">✓</span><span>' + item + '</span></li>';
           }).join('') + '</ul>',
      '  </div>',
      '  <div class="tab-box">',
      '    <h4>' + data.deliverTitle + '</h4>',
      '    <ul class="tab-checklist">' + data.deliver.map(function (item) {
             return '<li><span class="tab-check-mark" aria-hidden="true">✓</span><span>' + item + '</span></li>';
           }).join('') + '</ul>',
      '  </div>',
      '</div>'
    ].join('');

    var reqBtn = document.getElementById('tab-request-btn');
    if (reqBtn) {
      reqBtn.addEventListener('click', function () {
        if (contactSubject) contactSubject.value = data.subject;
        if (contactSection) contactSection.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        setTimeout(highlightFormCard, 380);
      });
    }
  }

  function setServiceTab(key) {
    activeServiceTab = key;
    tabBtns.forEach(function (btn) {
      var active = btn.getAttribute('data-service-tab') === key;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    renderServiceTab();
  }

  tabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setServiceTab(btn.getAttribute('data-service-tab'));
    });
  });

  var jumpTriggers = Array.prototype.slice.call(document.querySelectorAll('[data-jump-service]'));
  jumpTriggers.forEach(function (trigger) {
    trigger.addEventListener('click', function (e) {
      var key = trigger.getAttribute('data-jump-service');
      if (key && SERVICE_TABS[key]) {
        e.preventDefault();
        setServiceTab(key);
        var sec = document.getElementById('services');
        if (sec) sec.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    });
  });

  renderServiceTab();

  /* ----------------------------------------------------------------------
     5. Interactive CPA Audit Fee Estimator (Reads dynamic data.pricing)
     ---------------------------------------------------------------------- */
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

  function getPricingConfig() {
    var p = window.KCA_PRICING;
    if (!p || !Array.isArray(p.tiers) || p.tiers.length < 6) return DEFAULT_PRICING;
    return p;
  }

  var auditEstState = {
    entity: 'company',
    revIdx: 2,
    addons: {
      inventory: false,
      boi: false,
      english: false,
      multibranch: false
    }
  };

  var entityBtns = Array.prototype.slice.call(document.querySelectorAll('[data-entity]'));
  var revSlider = document.getElementById('rev-slider');
  var revChips = Array.prototype.slice.call(document.querySelectorAll('[data-rev-idx]'));
  var revDisplay = document.getElementById('rev-display');
  var auditAddonBtns = Array.prototype.slice.call(document.querySelectorAll('[data-audit-addon]'));
  var auditTierBadge = document.getElementById('audit-tier-badge');
  var auditPriceOut = document.getElementById('audit-price-output');
  var auditIncludesList = document.getElementById('audit-includes-list');
  var auditSendBtn = document.getElementById('audit-send-quote');

  function formatTHB(n) {
    return '฿' + Number(n || 0).toLocaleString('en-US');
  }

  function computeAuditFee() {
    var cfg = getPricingConfig();
    var tiers = cfg.tiers || DEFAULT_PRICING.tiers;
    var base = tiers[auditEstState.revIdx] || tiers[2] || DEFAULT_PRICING.tiers[2];
    var min = Number(base.min) || 0;
    var max = Number(base.max) || 0;

    if (auditEstState.entity === 'lp') {
      var mult = Number(cfg.lpMultiplier) || 0.85;
      min = Math.round((min * mult) / 500) * 500;
      max = Math.round((max * mult) / 500) * 500;
    } else if (auditEstState.entity === 'npo') {
      var npo = cfg.npoExtra || DEFAULT_PRICING.npoExtra;
      min += Number(npo.min) || 0;
      max += Number(npo.max) || 0;
    }

    var addCfg = cfg.addons || DEFAULT_PRICING.addons;
    ['inventory', 'boi', 'english', 'multibranch'].forEach(function (k) {
      if (auditEstState.addons[k] && addCfg[k]) {
        min += Number(addCfg[k].min) || 0;
        max += Number(addCfg[k].max) || 0;
      }
    });

    return {
      min: min,
      max: max,
      tier: base.tier || 'Audit Engagement',
      revLabel: currentLang === 'en' ? (base.labelEn || base.labelTh) : base.labelTh
    };
  }

  function renderAuditEstimator() {
    var res = computeAuditFee();
    if (revDisplay) revDisplay.textContent = res.revLabel;
    if (auditTierBadge) auditTierBadge.textContent = res.tier;

    revChips.forEach(function (chip) {
      chip.classList.toggle('is-selected', parseInt(chip.getAttribute('data-rev-idx'), 10) === auditEstState.revIdx);
    });

    var unit = currentLang === 'en' ? '/ year' : '/ ปี';
    if (auditPriceOut) {
      auditPriceOut.innerHTML = formatTHB(res.min) + ' – ' + formatTHB(res.max) + ' <span class="est-price-unit">' + unit + '</span>';
    }

    if (auditIncludesList) {
      var list = currentLang === 'en'
        ? [
            'Signed Independent Auditor’s Report by CPA under TSA',
            'Statutory Financial Statements & Notes (TFRS for NPAEs)',
            'Management Letter with internal control observations'
          ]
        : [
            'รายงานของผู้สอบบัญชีรับอนุญาต (CPA) ตามมาตรฐานการสอบบัญชี (TSA)',
            'งบการเงินและหมายเหตุประกอบงบการเงินฉบับตรวจสอบรับรองแล้ว',
            'ข้อเสนอแนะระบบควบคุมภายใน (Management Letter)'
          ];

      if (auditEstState.addons.inventory) {
        list.push(currentLang === 'en'
          ? 'Year-end physical inventory count observation & valuation audit'
          : 'การเข้าสังเกตการณ์ตรวจนับสินค้าคงเหลือ ณ วันสิ้นงวดบัญชี');
      }
      if (auditEstState.addons.boi) {
        list.push(currentLang === 'en'
          ? 'BOI promoted vs. non-promoted operation audit & verification'
          : 'ตรวจสอบแยกกิจการ BOI และ Non-BOI ตามเงื่อนไขบัตรส่งเสริม');
      }
      if (auditEstState.addons.english) {
        list.push(currentLang === 'en'
          ? 'Bilingual Thai & English financial statements and audit report'
          : 'จัดทำงบการเงินและรายงานผู้สอบบัญชีฉบับภาษาอังกฤษ');
      }
      if (auditEstState.addons.multibranch) {
        list.push(currentLang === 'en'
          ? 'Multi-branch site sampling & high-volume transaction testing'
          : 'การตรวจทานหลายสาขาหรือปริมาณรายการค้าจำนวนมาก');
      }

      auditIncludesList.innerHTML = list.map(function (t) {
        return '<li><span class="est-check-dot" aria-hidden="true">✓</span><span>' + t + '</span></li>';
      }).join('');
    }
  }

  entityBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      auditEstState.entity = btn.getAttribute('data-entity');
      entityBtns.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('is-selected', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      renderAuditEstimator();
    });
  });

  if (revSlider) {
    revSlider.addEventListener('input', function () {
      auditEstState.revIdx = parseInt(revSlider.value, 10) || 0;
      renderAuditEstimator();
    });
  }

  revChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var idx = parseInt(chip.getAttribute('data-rev-idx'), 10) || 0;
      auditEstState.revIdx = idx;
      if (revSlider) revSlider.value = String(idx);
      renderAuditEstimator();
    });
  });

  auditAddonBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-audit-addon');
      auditEstState.addons[key] = !auditEstState.addons[key];
      btn.classList.toggle('is-selected', auditEstState.addons[key]);
      btn.setAttribute('aria-pressed', auditEstState.addons[key] ? 'true' : 'false');
      renderAuditEstimator();
    });
  });

  if (auditSendBtn) {
    auditSendBtn.addEventListener('click', function () {
      var cfg = getPricingConfig();
      var res = computeAuditFee();
      var entNames = {
        lp: 'ห้างหุ้นส่วนจำกัด (หจก.)',
        company: 'บริษัทจำกัด (บจก.)',
        npo: 'มูลนิธิ / สมาคม / นิติบุคคลอื่น'
      };
      var addons = [];
      if (auditEstState.addons.inventory) addons.push('มีสินค้าคงเหลือ (สังเกตการณ์ตรวจนับ)');
      if (auditEstState.addons.boi) addons.push('กิจการได้รับสิทธิ BOI');
      if (auditEstState.addons.english) addons.push('ต้องการงบการเงินฉบับภาษาอังกฤษ');
      if (auditEstState.addons.multibranch) addons.push('มีหลายสาขาหรือปริมาณรายการสูง');

      var tierObj = (cfg.tiers || DEFAULT_PRICING.tiers)[auditEstState.revIdx] || DEFAULT_PRICING.tiers[2];
      if (contactSubject) contactSubject.value = 'ขอใบเสนอราคาบริการตรวจสอบบัญชีประจำปี (CPA)';
      if (contactMsg) {
        contactMsg.value = [
          'ขอใบเสนอราคาบริการตรวจสอบบัญชี (สำนักงาน สอบบัญชี KCA) ตามรายละเอียด:',
          '- ประเภทนิติบุคคล: ' + (entNames[auditEstState.entity] || 'บริษัทจำกัด'),
          '- ระดับรายได้รวมประจำปี: ' + tierObj.labelTh,
          '- ปัจจัยเพิ่มเติม: ' + (addons.length ? addons.join(', ') : 'ไม่มี'),
          '- ช่วงค่าธรรมเนียมประมาณการ: ' + res.tier + ' (' + formatTHB(res.min) + ' – ' + formatTHB(res.max) + ' / ปี)'
        ].join('\n');
      }
      if (contactSection) contactSection.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      setTimeout(function () {
        highlightFormCard();
        var nf = document.getElementById('contact-name');
        if (nf) nf.focus({ preventScroll: true });
      }, 420);
    });
  }

  renderAuditEstimator();

  /* ----------------------------------------------------------------------
     6. Bilingual TH / EN Switcher
     ---------------------------------------------------------------------- */
  var I18N_DICT = {
    th: {
      brandSubtitle: 'สำนักงาน สอบบัญชี KCA',
      navHome: 'หน้าแรก',
      navAbout: 'เกี่ยวกับ KCA',
      navServices: 'บริการสอบบัญชี',
      navSectors: 'กลุ่มธุรกิจ',
      navQuality: 'มาตรฐานคุณภาพ',
      navPortfolio: 'ผลงาน & รีวิว',
      navFaq: 'คำถามที่พบบ่อย',
      navContact: 'ติดต่อเรา',
      navEstimator: 'ประเมินค่าสอบบัญชี',
      navCta: 'ประเมินค่าสอบบัญชี →',
      heroBadge: 'KCA AUDIT & ASSURANCE · จดทะเบียนนิติบุคคลตั้งแต่ พ.ศ. 2539',
      heroTitle1: 'สำนักงาน สอบบัญชี KCA',
      heroSub1: 'บริษัท เค.ซี.เอ.ที่ปรึกษาบัญชีและการจัดการ จำกัด ให้บริการตรวจสอบงบการเงินตามมาตรฐานการสอบบัญชี (TSA) ภายใต้กฎหมายไทยที่สอดคล้องกับมาตรฐานสากล (ISA) ด้วยความเป็นอิสระ เที่ยงธรรม และจรรยาบรรณแห่งวิชาชีพ',
      heroCtaPrimary: 'ประเมินค่าธรรมเนียมสอบบัญชี →',
      heroCtaSecondary: 'ขอบเขตบริการสอบบัญชี',
      heroTitle2: 'ความเชื่อมั่นทางการเงิน<br>ที่ตรวจสอบได้',
      heroSub2: 'ด้วยประสบการณ์ตั้งแต่ปี พ.ศ. 2539 สำนักงาน สอบบัญชี KCA ให้บริการตรวจสอบบัญชีและที่ปรึกษาระดับมาตรฐานวิชาชีพแก่บริษัทจำกัด ห้างหุ้นส่วนจำกัด องค์กรไม่แสวงหากำไร และนิติบุคคลทุกขนาด',
      heroCtaQuality: 'มาตรฐานคุณภาพ TSQM →',
      heroCtaContact: 'ติดต่อทีมผู้สอบบัญชี',
      card1Title: 'บริการตรวจสอบบัญชี',
      card1Desc: 'ตรวจสอบและรับรองงบการเงินประจำปีโดยผู้สอบบัญชีรับอนุญาต (CPA) ตามมาตรฐาน TSA',
      card2Title: 'บริการตรวจสอบพิเศษ',
      card2Desc: 'Due Diligence ตรวจสอบตามวิธีการที่ตกลงร่วมกัน ตรวจนับสินค้าคงเหลือและทำลายสินค้า',
      card3Title: 'ที่ปรึกษาด้านบัญชีและภาษี',
      card3Desc: 'ให้คำปรึกษาการปฏิบัติตามมาตรฐาน TFRS for NPAEs และโครงสร้างภาษีตามประมวลรัษฎากร',
      card4Title: 'ที่ปรึกษาด้านการบริหารจัดการ',
      card4Desc: 'วางระบบควบคุมภายในและแก้ปัญหาด้านการบริหารงานบัญชี–การเงินเพื่อความยั่งยืนขององค์กร',
      cardMore: 'ดูรายละเอียด →',
      aboutTitle: 'องค์กรวิชาชีพด้านการสอบบัญชีและที่ปรึกษา<br>ที่ดำเนินงานมากว่า 30 ปี',
      servicesTitle: 'บริการวิชาชีพสอบบัญชีและที่ปรึกษา',
      servicesDesc: 'เลือกหมวดหมู่บริการเพื่อศึกษาขอบเขตการปฏิบัติงาน มาตรฐานอ้างอิง และเอกสารส่งมอบสำคัญในแต่ละประเภทงาน',
      servicesCta: 'ประเมินค่าธรรมเนียม →',
      sectorsTitle: 'ประเภทนิติบุคคลและกลุ่มอุตสาหกรรมที่ให้บริการ',
      estTitle: 'ประเมินค่าธรรมเนียมสอบบัญชีประจำปีเบื้องต้น',
      estStep1: 'ประเภทนิติบุคคล',
      estStep2: 'ระดับรายได้รวมประจำปี (โดยประมาณ)',
      estStep3: 'ปัจจัยและขอบเขตงานเพิ่มเติม',
      addonMulti: 'มีหลายสาขา / ปริมาณรายการค้าจำนวนมาก',
      estOutLabel: 'ค่าธรรมเนียมสอบบัญชีประจำปีประมาณการ',
      estSendQuote: 'ส่งข้อมูลนี้เพื่อขอใบเสนอราคาสอบบัญชี →',
      qualTitle: 'กระบวนการสอบบัญชี 5 ขั้นตอน<br>และมาตรฐานการบริหารคุณภาพ (TSQM)',
      tsqmTitle: 'นโยบายคุณภาพงานสอบบัญชีและคู่มือเตรียมความพร้อม',
      tsqmBtn: 'เปิดคู่มือเตรียมเอกสารรับการตรวจบัญชี (Checklist) →',
      portTitle: 'รวมผลงานและกรณีศึกษาด้านการสอบบัญชี',
      revTitle: 'ความไว้วางใจและรีวิวจากผู้รับบริการ',
      insightsTitle: 'เรื่องน่ารู้ด้านการสอบบัญชีและปฏิทินกฎหมาย',
      faqTitle: 'คำถามที่พบบ่อยเกี่ยวกับการสอบบัญชี',
      ctaBannerTitle: 'ต้องการปรึกษาด้านการตรวจสอบบัญชี?',
      ctaBannerBtn: 'นัดหมายปรึกษาฝ่ายสอบบัญชี →',
      formTitle: 'แบบฟอร์มติดต่อและขอใบเสนอราคางานสอบบัญชี',
      floatTrigger: 'ติดต่อฝ่ายสอบบัญชี'
    },
    en: {
      brandSubtitle: 'KCA Auditing & Advisory',
      navHome: 'Home',
      navAbout: 'About KCA',
      navServices: 'Audit Services',
      navSectors: 'Sectors',
      navQuality: 'Quality Policy',
      navPortfolio: 'Work & Reviews',
      navFaq: 'FAQ',
      navContact: 'Contact',
      navEstimator: 'Fee Estimator',
      navCta: 'Audit Fee Estimator →',
      heroBadge: 'KCA AUDIT & ASSURANCE · INCORPORATED SINCE 1996',
      heroTitle1: 'KCA Audit Office',
      heroSub1: 'KCA Accounting and Management Consultants Co., Ltd. delivers statutory financial statement audits under Thai Standards on Auditing (TSA), aligned with International Standards on Auditing (ISA), with strict independence and professional ethics.',
      heroCtaPrimary: 'Estimate Audit Fee →',
      heroCtaSecondary: 'Explore Audit Services',
      heroTitle2: 'Assurance Built on Independent Integrity',
      heroSub2: 'Operating since 1996, KCA Audit Office provides independent audit and advisory services to limited companies, partnerships, foundations, and diverse Thai enterprises under strict professional standards.',
      heroCtaQuality: 'TSQM Quality Framework →',
      heroCtaContact: 'Contact Audit Team',
      card1Title: 'Statutory Audit Service',
      card1Desc: 'Annual statutory financial statement audits certified by CPAs under TSA standards.',
      card2Title: 'Special Audit Service',
      card2Desc: 'Financial due diligence, agreed-upon procedures, inventory counts, and certified destruction.',
      card3Title: 'Accounting & Tax Advisory',
      card3Desc: 'Technical guidance on TFRS for NPAEs reporting and Thai Revenue Code compliance.',
      card4Title: 'Management Consulting',
      card4Desc: 'Internal control architecture (COSO) and finance workflow optimization.',
      cardMore: 'View Scope →',
      aboutTitle: 'Trusted Audit & Management Advisory<br>Operating Since 1996 (30+ Years)',
      servicesTitle: 'Professional Audit & Advisory Services',
      servicesDesc: 'Select a service category to inspect the exact standards, scope of work, and key client deliverables.',
      servicesCta: 'Estimate Audit Fee →',
      sectorsTitle: 'Client Entities & Industry Sectors Served',
      estTitle: 'Interactive Annual CPA Audit Fee Estimator',
      estStep1: 'Legal Entity Type',
      estStep2: 'Estimated Annual Revenue Scale',
      estStep3: 'Additional Scope & Complexity',
      addonMulti: 'Multi-Branch / High Transaction Volume',
      estOutLabel: 'Estimated Annual Statutory Audit Fee',
      estSendQuote: 'Submit Estimate for Formal Audit Proposal →',
      qualTitle: '5-Stage Audit Methodology &<br>Quality Management (TSQM)',
      tsqmTitle: 'Audit Quality Policy & Year-End Readiness Checklist',
      tsqmBtn: 'Open Year-End Audit Readiness Checklist →',
      portTitle: 'Selected Audit Engagements & Case Studies',
      revTitle: 'Client Trust & Verified Testimonials',
      insightsTitle: 'Audit Insights & Statutory Compliance Calendar',
      faqTitle: 'Frequently Asked Questions About Statutory Audits',
      ctaBannerTitle: 'Looking for Independent Audit Consultation?',
      ctaBannerBtn: 'Schedule Consultation →',
      formTitle: 'Audit Proposal & Consultation Request Form',
      floatTrigger: 'Contact Audit Team'
    }
  };

  var langBtns = Array.prototype.slice.call(document.querySelectorAll('[data-lang]'));
  function applyLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'th';
    document.documentElement.lang = currentLang;
    var dict = I18N_DICT[currentLang];
    Array.prototype.slice.call(document.querySelectorAll('[data-i18n]')).forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (dict[key]) {
        if (dict[key].indexOf('<br>') !== -1) el.innerHTML = dict[key];
        else el.textContent = dict[key];
      }
    });
    langBtns.forEach(function (b) {
      var active = b.getAttribute('data-lang') === currentLang;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    renderServiceTab();
    renderAuditEstimator();
  }

  langBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyLanguage(btn.getAttribute('data-lang'));
    });
  });

  /* ----------------------------------------------------------------------
     7. Modals (Delegated): Audit Readiness Checklist, Article Reader, FAQ
     ---------------------------------------------------------------------- */
  var lastModalFocus = null;
  var checklistBackdrop = document.getElementById('checklist-modal-backdrop');
  var openChecklistBtn = document.getElementById('open-checklist-btn');
  var closeChecklistBtn = document.getElementById('checklist-modal-close');
  var checklistContactBtn = document.getElementById('checklist-contact-btn');
  var checklistPrintBtn = document.getElementById('checklist-print-btn');
  var checklistListEl = document.getElementById('checklist-items-list');
  var chkLabel = document.getElementById('checklist-progress-label');
  var chkFill = document.getElementById('checklist-progress-fill');

  function updateChecklistProgress() {
    var boxes = Array.prototype.slice.call(document.querySelectorAll('#checklist-items-list .audit-chk'));
    var checked = boxes.filter(function (c) { return c.checked; }).length;
    var total = boxes.length || 1;
    if (chkLabel) chkLabel.textContent = checked + ' / ' + boxes.length + ' รายการ';
    if (chkFill) chkFill.style.width = Math.round((checked / total) * 100) + '%';
  }

  if (checklistListEl) {
    checklistListEl.addEventListener('change', function (e) {
      if (e.target && e.target.classList.contains('audit-chk')) updateChecklistProgress();
    });
  }

  function setModalOpen(backdrop, open, focusTarget) {
    if (!backdrop) return;
    if (open) {
      lastModalFocus = document.activeElement;
      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');
      document.body.classList.add('drawer-open');
      if (focusTarget) setTimeout(function () { focusTarget.focus(); }, 50);
    } else {
      if (backdrop.contains(document.activeElement)) {
        if (lastModalFocus && typeof lastModalFocus.focus === 'function') lastModalFocus.focus();
        else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      }
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('drawer-open');
    }
  }

  if (openChecklistBtn) {
    openChecklistBtn.addEventListener('click', function () {
      updateChecklistProgress();
      setModalOpen(checklistBackdrop, true, closeChecklistBtn);
    });
  }
  if (closeChecklistBtn) {
    closeChecklistBtn.addEventListener('click', function () {
      setModalOpen(checklistBackdrop, false);
    });
  }
  if (checklistContactBtn) {
    checklistContactBtn.addEventListener('click', function () {
      setModalOpen(checklistBackdrop, false);
    });
  }
  if (checklistPrintBtn) {
    checklistPrintBtn.addEventListener('click', function () { window.print(); });
  }
  if (checklistBackdrop) {
    checklistBackdrop.addEventListener('click', function (e) {
      if (e.target === checklistBackdrop) setModalOpen(checklistBackdrop, false);
    });
  }

  var DEFAULT_ARTICLES = [
    {
      tag: 'AUDIT GOVERNANCE',
      title: 'ความแตกต่างระหว่างผู้ทำบัญชี (CPD) และผู้สอบบัญชีรับอนุญาต (CPA) ตามกฎหมายไทย',
      paragraphs: [
        'ตามพระราชบัญญัติการบัญชี พ.ศ. 2543 นิติบุคคลมีหน้าที่จัดให้มีผู้ทำบัญชีที่ขึ้นทะเบียนถูกต้อง (CPD) เป็นผู้รับผิดชอบในการบันทึกบัญชีและจัดทำงบการเงิน จากนั้นจึงต้องจัดให้มีผู้สอบบัญชีรับอนุญาต (CPA) ซึ่งเป็นบุคคลภายนอกที่เป็นอิสระเข้าตรวจสอบและแสดงความเห็นต่องบการเงินดังกล่าว',
        'หลักความเป็นอิสระนี้ห้ามมิให้ผู้ทำบัญชีและผู้สอบบัญชีเป็นบุคคลเดียวกันสำหรับงบการเงินชุดเดียวกัน เพื่อให้ผู้ถือหุ้น สถาบันการเงิน คู่ค้า และกรมสรรพากรเชื่อมั่นได้ว่างบการเงินแสดงฐานะการเงินและผลการดำเนินงานโดยถูกต้องตามที่ควรในสาระสำคัญ',
        'สำนักงาน สอบบัญชี KCA ยึดถือหลักความเป็นอิสระและการแบ่งแยกหน้าที่ระหว่างผู้จัดทำงบการเงินกับผู้ตรวจสอบรับรองงบการเงินอย่างเคร่งครัด เพื่อให้งบการเงินของกิจการมีมาตรฐานและความน่าเชื่อถือสูงสุดต่อทุกฝ่ายที่เกี่ยวข้อง'
      ]
    },
    {
      tag: 'YEAR-END PREPARATION',
      title: 'รายการเอกสารสำคัญที่นิติบุคคลควรจัดเตรียมก่อนปิดงบการเงินและตรวจนับสินค้าคงเหลือ',
      paragraphs: [
        'การเตรียมความพร้อมล่วงหน้าก่อนวันสิ้นรอบระยะเวลาบัญชีช่วยให้การตรวจสอบบัญชีเป็นไปอย่างราบรื่นและลดข้อผิดพลาดในการปิดงบการเงิน โดยเฉพาะรายการที่มีความสำคัญสูง ได้แก่ เงินสดและเงินฝากธนาคาร สินค้าคงเหลือ ลูกหนี้–เจ้าหนี้ และทรัพย์สินถาวร',
        'สำหรับกิจการที่มีสินค้าคงเหลือ ควรจัดทำรายงานสินค้าคงเหลือ (Stock Card / Inventory Report) ให้เรียบร้อย พร้อมแจ้งกำหนดการตรวจนับสินค้าล่วงหน้าเพื่อให้ทีมผู้สอบบัญชีเข้าร่วมสังเกตการณ์ตรวจนับ ณ วันสิ้นปีได้อย่างถูกต้อง',
        'ท่านสามารถเปิดดูและตรวจสอบความครบถ้วนของเอกสารล่วงหน้าได้จากเครื่องมือ Audit Readiness Checklist ในส่วนมาตรฐานคุณภาพ (TSQM) ของเว็บไซต์นี้'
      ]
    },
    {
      tag: 'STATUTORY COMPLIANCE',
      title: 'กำหนดการประชุมใหญ่สามัญผู้ถือหุ้น (AGM) และการนำส่งงบการเงินผ่าน DBD e-Filing',
      paragraphs: [
        'สำหรับบริษัทจำกัดที่มีรอบระยะเวลาบัญชีสิ้นสุดวันที่ 31 ธันวาคม กฎหมายกำหนดให้จัดประชุมใหญ่สามัญผู้ถือหุ้น (AGM) เพื่ออนุมัติงบการเงินภายใน 4 เดือนนับแต่วันสิ้นรอบบัญชี (ภายในเดือนเมษายนของปีถัดไป)',
        'ภายหลังจากที่ประชุมผู้ถือหุ้นอนุมัติงบการเงินแล้ว บริษัทต้องนำส่งงบการเงินต่อกรมพัฒนาธุรกิจการค้า (DBD) ผ่านระบบ DBD e-Filing ภายใน 1 เดือนนับแต่วันประชุมอนุมัติ และยื่นแบบแสดงรายการภาษีเงินได้นิติบุคคล (ภ.ง.ด. 50) ต่อกรมสรรพากรภายใน 150 วันนับแต่วันสิ้นรอบบัญชี',
        'การวางแผนปิดบัญชีและส่งมอบเอกสารให้ผู้สอบบัญชีตั้งแต่ต้นปีช่วยให้บริษัทปฏิบัติตามกรอบเวลาของทั้งสองหน่วยงานได้ครบถ้วนโดยไม่มีเบี้ยปรับ'
      ]
    }
  ];

  var articlesListEl = document.getElementById('kca-articles-list');
  var articleBackdrop = document.getElementById('article-modal-backdrop');
  var articleTagEl = document.getElementById('article-modal-tag');
  var articleTitleEl = document.getElementById('article-modal-title');
  var articleBodyEl = document.getElementById('article-modal-body');
  var articleCloseBtn = document.getElementById('article-modal-close');
  var articleContactBtn = document.getElementById('article-contact-btn');

  if (articlesListEl) {
    articlesListEl.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-article-idx]') : null;
      if (!btn) return;
      var idx = parseInt(btn.getAttribute('data-article-idx'), 10) || 0;
      var list = (window.KCA_ARTICLES && window.KCA_ARTICLES.length) ? window.KCA_ARTICLES : DEFAULT_ARTICLES;
      var art = list[idx] || list[0];
      if (!art) return;
      if (articleTagEl) articleTagEl.textContent = art.tag || 'AUDIT INSIGHTS';
      if (articleTitleEl) articleTitleEl.textContent = art.title || '';
      if (articleBodyEl) {
        var paras = Array.isArray(art.paragraphs) ? art.paragraphs : [];
        articleBodyEl.replaceChildren();
        paras.forEach(function (text) {
          var p = document.createElement('p');
          p.textContent = text;
          articleBodyEl.appendChild(p);
        });
      }
      setModalOpen(articleBackdrop, true, articleCloseBtn);
    });
  }

  if (articleCloseBtn) articleCloseBtn.addEventListener('click', function () { setModalOpen(articleBackdrop, false); });
  if (articleContactBtn) articleContactBtn.addEventListener('click', function () { setModalOpen(articleBackdrop, false); });
  if (articleBackdrop) {
    articleBackdrop.addEventListener('click', function (e) {
      if (e.target === articleBackdrop) setModalOpen(articleBackdrop, false);
    });
  }

  // FAQ Accordion (Delegated)
  var faqListEl = document.getElementById('kca-faq-list');
  if (faqListEl) {
    faqListEl.addEventListener('click', function (e) {
      var trigger = e.target && e.target.closest ? e.target.closest('.faq-trigger') : null;
      if (!trigger) return;
      var item = trigger.closest('.faq-item');
      if (!item) return;
      var willOpen = !item.classList.contains('is-open');
      Array.prototype.forEach.call(faqListEl.querySelectorAll('.faq-item'), function (row) {
        var isTarget = row === item && willOpen;
        row.classList.toggle('is-open', isTarget);
        var btn = row.querySelector('.faq-trigger');
        if (btn) btn.setAttribute('aria-expanded', isTarget ? 'true' : 'false');
      });
    });
  }

  // Portfolio Category Filter
  var activePortfolioFilter = 'all';
  var portFiltersEl = document.getElementById('kca-portfolio-filters');
  var portGridEl = document.getElementById('kca-portfolio-grid');

  function applyPortfolioFilter() {
    if (!portGridEl) return;
    Array.prototype.forEach.call(portGridEl.querySelectorAll('.portfolio-card[data-category]'), function (card) {
      var cat = card.getAttribute('data-category');
      card.hidden = activePortfolioFilter !== 'all' && cat !== activePortfolioFilter;
    });
  }

  if (portFiltersEl) {
    portFiltersEl.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-port-filter]') : null;
      if (!btn) return;
      activePortfolioFilter = btn.getAttribute('data-port-filter') || 'all';
      Array.prototype.forEach.call(portFiltersEl.querySelectorAll('[data-port-filter]'), function (b) {
        var active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      applyPortfolioFilter();
    });
  }

  /* ----------------------------------------------------------------------
     8. Consultation Form Validation & Confirmation
     ---------------------------------------------------------------------- */
  var form = document.getElementById('consultation-form');
  var formErr = document.getElementById('form-error');
  var formConfirm = document.getElementById('form-confirmation');
  var confirmNote = document.getElementById('confirm-channel-note');
  var confirmSummary = document.getElementById('confirm-summary-text');
  var copyBtn = document.getElementById('copy-quote-btn');
  var callConfirmBtn = document.getElementById('call-quote-btn');
  var mailtoBtn = document.getElementById('mailto-quote-btn');
  var resetBtn = document.getElementById('reset-form-btn');
  var toast = document.getElementById('toast');
  var compiledMsg = '';

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    setTimeout(function () { toast.classList.remove('is-visible'); }, 2800);
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (document.getElementById('contact-name').value || '').trim();
      var comp = (document.getElementById('contact-company').value || '').trim();
      var phone = (document.getElementById('contact-phone').value || '').trim();
      var subj = (contactSubject && contactSubject.value) || 'บริการตรวจสอบบัญชี';
      var msg = (contactMsg && contactMsg.value.trim()) || '-';

      if (!name || !phone) {
        if (formErr) {
          formErr.textContent = 'กรุณาระบุ "ชื่อ–นามสกุล" และ "หมายเลขโทรศัพท์" เพื่อให้ทีมผู้สอบบัญชีติดต่อกลับ';
          formErr.classList.add('is-visible');
        }
        return;
      }
      if (formErr) formErr.classList.remove('is-visible');

      compiledMsg = [
        'คำขอติดต่อฝ่ายสอบบัญชี — สำนักงาน สอบบัญชี KCA',
        'ชื่อผู้ติดต่อ: ' + name,
        'ชื่อนิติบุคคล: ' + (comp || '-'),
        'ข้อมูลติดต่อกลับ: ' + phone,
        'หัวข้อบริการ: ' + subj,
        'รายละเอียด:\n' + msg
      ].join('\n');

      var c = (window.KCA_SITE && window.KCA_SITE.contact) || {};
      var officeTelLabel = c.officePhone || '02-559-2953–4';
      var officeTelHref = 'tel:' + String(c.officePhoneTel || officeTelLabel).replace(/[^\d+]/g, '');

      if (confirmSummary) confirmSummary.textContent = compiledMsg;
      if (callConfirmBtn) {
        callConfirmBtn.setAttribute('href', officeTelHref);
        callConfirmBtn.textContent = 'โทรสำนักงาน ' + officeTelLabel;
      }
      if (mailtoBtn) {
        if (c.email) {
          mailtoBtn.hidden = false;
          mailtoBtn.setAttribute('href', 'mailto:' + c.email + '?subject=' + encodeURIComponent('[KCA Audit] ' + subj + ' — ' + name) + '&body=' + encodeURIComponent(compiledMsg));
        } else {
          mailtoBtn.hidden = true;
        }
      }
      if (confirmNote) {
        confirmNote.textContent = c.lineId
          ? ('ท่านสามารถคัดลอกสรุปรายละเอียดด้านล่างเพื่อส่งผ่าน LINE ' + c.lineId + ' หรือโทรสอบถามสำนักงาน ' + officeTelLabel + ' ได้ทันที')
          : ('ท่านสามารถคัดลอกสรุปรายละเอียดด้านล่าง หรือกดโทรประสานงานกับสำนักงาน สอบบัญชี KCA ที่เบอร์ ' + officeTelLabel + ' ได้ทันที');
      }

      form.style.display = 'none';
      if (formConfirm) formConfirm.classList.add('is-visible');
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      if (!compiledMsg) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(compiledMsg).then(function () {
          showToast('คัดลอกข้อความสรุปรายละเอียดแล้ว');
        }).catch(function () {
          showToast('กรุณาคัดลอกข้อความจากกล่องสรุปด้านบน');
        });
      } else {
        showToast('กรุณาคัดลอกข้อความจากกล่องสรุปด้านบน');
      }
    });
  }

  if (resetBtn && form && formConfirm) {
    resetBtn.addEventListener('click', function () {
      form.reset();
      formConfirm.classList.remove('is-visible');
      form.style.display = 'block';
    });
  }

  /* ----------------------------------------------------------------------
     9. Floating Contact Widget & Global Escape Key
     ---------------------------------------------------------------------- */
  var floatingWidget = document.getElementById('floating-widget');
  var floatingTrigger = document.getElementById('floating-trigger');
  var floatingMenu = document.getElementById('floating-menu');

  function setFloatingOpen(open) {
    if (!floatingWidget) return;
    floatingWidget.classList.toggle('is-open', open);
    if (floatingTrigger) floatingTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (floatingMenu) floatingMenu.setAttribute('aria-hidden', open ? 'false' : 'true');
  }

  if (floatingTrigger) {
    floatingTrigger.addEventListener('click', function (e) {
      e.stopPropagation();
      setFloatingOpen(!floatingWidget.classList.contains('is-open'));
    });
  }

  document.addEventListener('click', function (e) {
    if (floatingWidget && floatingWidget.classList.contains('is-open') && !floatingWidget.contains(e.target)) {
      setFloatingOpen(false);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      setFloatingOpen(false);
      setMobileDrawer(false);
      setModalOpen(checklistBackdrop, false);
      setModalOpen(articleBackdrop, false);
    }
  });

  /* ----------------------------------------------------------------------
     10. Sync With Async Site Data Loader
     ---------------------------------------------------------------------- */
  document.addEventListener('kca:site-data', function () {
    renderAuditEstimator();
    updateChecklistProgress();
    applyPortfolioFilter();
  });

  /* ----------------------------------------------------------------------
     11. Subtle Architectural Constellation Canvas in Hero
     ---------------------------------------------------------------------- */
  (function initHeroCanvas() {
    var canvas = document.getElementById('kca-hero-canvas');
    if (!canvas || prefersReducedMotion) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var w = 0, h = 0, pts = [], rafId = null, vis = true;

    function seed() {
      var count = w < 768 ? 14 : 24;
      pts = [];
      for (var i = 0; i < count; i++) {
        pts.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.24,
          vy: (Math.random() - 0.5) * 0.24,
          r: Math.random() * 1.4 + 1,
          gold: i % 3 === 0
        });
      }
    }

    function resize() {
      var rect = canvas.parentElement.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(rect.width, 300);
      h = Math.max(rect.height, 300);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function tick() {
      if (!vis) { rafId = null; return; }
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;
        for (var j = i + 1; j < pts.length; j++) {
          var b = pts[j];
          var dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 140) {
            var alpha = (1 - dist / 140) * 0.16;
            ctx.strokeStyle = (a.gold || b.gold) ? 'rgba(236, 172, 51, ' + alpha + ')' : 'rgba(255, 255, 255, ' + alpha + ')';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = a.gold ? 'rgba(243, 193, 93, 0.72)' : 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        vis = entries[0].isIntersecting;
        if (vis && !rafId) rafId = requestAnimationFrame(tick);
      }, { threshold: 0.01 }).observe(canvas.parentElement);
    } else {
      tick();
    }
  })();
})();
