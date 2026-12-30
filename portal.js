/* Edgewood Volunteer Hub – volunteer portal, leave-the-list page, admin view.
 * Copyright (c) 2026 NE Prints & Design, LLC. All rights reserved.
 * Talks to the Hub (Apps Script) through window.HUB_API. Holds no data, codes or settings itself;
 * a volunteer's own code is remembered only in their own browser (localStorage). */
(function () {
  'use strict';
  var API = window.HUB_API, ENV = window.HUB_ENV || 'LIVE';
  var LIAISON = 'edgewood.hs.volunteers+liaison@gmail.com', TECH = 'edgewood.hs.volunteers+help@gmail.com';
  var root = document.getElementById('hub');
  // Nov 14: "Refresh now" on remembered screens: forget everything and reload (the address bar already says which screen)
  // Share the Hub (footer): registered up here because the router below returns before the rest of this file's statements run.
  document.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('.sharehub'); if (a) { e.preventDefault(); shareHub(); } });
  // Dec 19: reload/close asks first while roster tags aren't saved or the game screen is still saving. Up here: the router returns before the rest runs.
  window.addEventListener('beforeunload', function (e) { if (window.__hubUnsaved || bQBusy(BOARD) || (LEADP && (LEADP.busy || LEADP.q.length))) { e.preventDefault(); e.returnValue = ''; } });
  if (root) root.addEventListener('click', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('memore')) { e.preventDefault(); try { window.__hubHomeC = {}; } catch (x) {} location.reload(); } });
  var PFX = ENV === 'LIVE' ? '' : 'sbx_';   // live and test sites share this address, so they keep separate saved codes and admin sign-ins
  var KEY = PFX + 'hubCodes', ACTIVE = PFX + 'hubActive';
  var state = { data: null, admin: false, adminData: null, view: 'home', cal: null, page: 'Portal' };
  var SID = (function () { try { var x = sessionStorage.getItem('hubSid'); if (!x) { x = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('hubSid', x); } return x; } catch (e) { return ''; } })();
  var ADMIN = PFX + 'hubAdmin', DIR = PFX + 'hubDir';

  // ---------- look (Nov 10, 2026: app-style restyle; scoped to #hub.portal so the loader's other pages are untouched)
  (function () {
    if (document.getElementById('hubv2css')) return;
    var f = document.createElement('link'); f.rel = 'stylesheet';
    f.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Space+Grotesk:wght@600;700&display=swap';
    document.head.appendChild(f);
    var P = '#hub.portal ', css = [
      'body{background:#EEF2F7}',
      P + '{font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0F172A}',
      P + 'header{display:block;background:#0B2545;padding:22px 18px 18px;border-radius:0 0 22px 22px}',
      P + 'header.adminhdr{background:#7c2d12}',
      P + '.hx-top{display:flex;justify-content:space-between;align-items:center;gap:8px}',
      P + '.eyebrow{font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#F5B700;text-decoration:none}',
      P + '.hello{font-family:"Space Grotesk",Inter,sans-serif;font-size:30px;font-weight:700;line-height:1.05;margin:10px 0 14px;color:#fff}',
      P + '.avatar{flex:none;width:34px;height:34px;border-radius:50%;background:#F5B700;color:#0B2545;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center}',
      P + '.pills{gap:8px}',
      P + '.pill{min-height:34px;padding:6px 15px;border:0;background:rgba(255,255,255,.14);color:#fff;font:600 14px Inter,sans-serif}',
      P + 'a.pill{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;vertical-align:middle;line-height:1.2;margin:0}',   // Nov 21: My dashboard (a link) lined up with the button pills
      P + '.pill.on{background:#fff;color:#0B2545;font-weight:700}',
      P + '.pill.add{background:transparent;border:1px dashed rgba(255,255,255,.55)}',
      P + '.pill.admin{background:transparent;border:1px solid #F5B700;color:#F5B700}' + P + '.pill.admin.on{background:#F5B700;color:#0B2545}',
      P + '.card{border:0;border-radius:18px;padding:16px;margin:12px 14px;box-shadow:0 1px 2px rgba(15,23,42,.08)}',
      P + '.card.warn{border:1px solid #fca5a5}' + P + '.card.gameday{border:1px solid #fcd34d}' + P + '.card.admincard{border:1px solid #fdba74}',
      P + '.kicker{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#475569}',
      P + '.status{display:flex;gap:12px;align-items:center}',
      P + '.ico{flex:none;width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center}',
      P + '.ico.good{background:#DCFCE7}' + P + '.ico.bad{background:#FEF3C7}' + P + '.ico.wait{background:#E0E7FF}',
      P + '.st-title{font-size:16px;font-weight:700}' + P + '.st-sub{font-size:13px;color:#475569}',
      P + '.docs{list-style:none;margin:12px 0 0;padding:12px 0 0;border-top:1px solid #EEF2F7}',
      P + '.docs li{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0 8px;padding:5px 0;font-size:14px}',
      P + '.docs .nm{display:flex;align-items:center;gap:8px}',
      P + '.tagp{display:inline-block;padding:2px 8px;border-radius:99px;background:#E0E7FF;color:#1E3A8A;font-size:11px;font-weight:600}',
      P + '.btn{min-height:44px;border-radius:12px;font:600 14px Inter,sans-serif;display:flex;align-items:center;justify-content:center;gap:6px}',
      P + 'a.btn{display:flex;border-radius:12px;font-weight:600;min-height:44px;box-sizing:border-box}',
      P + '.btn.primary,' + P + 'a.btn.primary{background:#0B2545;border-color:#0B2545;color:#fff}',
      P + '.btn.sm{min-height:34px;display:inline-flex}',
      P + '.shift{display:flex;gap:14px;align-items:center;margin-top:10px}',
      P + '.dtile{flex:none;width:56px;height:60px;border-radius:14px;background:#0B2545;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center}',
      P + '.dtile .dw{font-size:11px;font-weight:700;letter-spacing:.08em;color:#F5B700}',
      P + '.dtile .dd{font-family:"Space Grotesk",Inter,sans-serif;font-size:24px;font-weight:700;line-height:1}',
      P + '.ev{font-size:17px;font-weight:700;line-height:1.2}' + P + '.ev-sub{font-size:14px;color:#475569}',
      P + '.lead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px;padding:10px 12px;background:#F4F6FA;border-radius:12px;font-size:14px}',
      P + '.lead .acts{display:flex;gap:6px}',
      P + '.lead .acts a{min-height:34px;padding:0 14px;border-radius:99px;background:#0B2545;color:#fff;font-weight:700;font-size:13px;text-decoration:none;display:flex;align-items:center}',
      P + '.lead .acts a.light{background:#E0E7FF;color:#1E3A8A}',
      P + '.note{margin-top:10px;font-size:12.5px;color:#475569;line-height:1.45}',
      P + '.hrs{display:flex;align-items:baseline;gap:6px;margin-top:6px}',
      P + '.hrs .n{font-family:"Space Grotesk",Inter,sans-serif;font-size:38px;font-weight:700;line-height:1;color:#0B2545}',
      P + '.bar{display:flex;height:8px;border-radius:4px;overflow:hidden;background:#E2E8F0;margin-top:12px}',
      P + '.legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:8px;font-size:13px;color:#334155}',
      P + '.legend span{display:flex;align-items:center;gap:6px}' + P + '.legend i{width:9px;height:9px;border-radius:2px;display:inline-block}',
      P + '.cta{background:#0B2545;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:12px}',
      P + '.cta .t{font-size:16px;font-weight:700}' + P + '.cta .s{font-size:13px;color:#CBD5E1}',
      P + '.cta a.go{flex:none;min-height:44px;padding:0 16px;border-radius:12px;background:#F5B700;color:#0B2545;font-weight:800;font-size:14px;text-decoration:none;display:flex;align-items:center}',
      P + '.links{padding:4px 0}',
      P + '.links .li{display:flex;width:100%;align-items:center;justify-content:space-between;min-height:52px;padding:0 16px;box-sizing:border-box;border:0;border-top:1px solid #EEF2F7;background:none;color:#0F172A;font:600 15px Inter,sans-serif;text-decoration:none;cursor:pointer;text-align:left}',
      P + '.links .li:first-child{border-top:0}',
      P + '.links .li svg{flex:none}',
      P + '.links .li .l{display:flex;align-items:center;gap:12px}',
      P + 'footer{color:#64748B}',
      P + 'footer a,' + P + '.center a{color:#1E3A8A}',
      P + '.stat{background:#fff;border-radius:18px}',
      P + '.famtop{display:flex;align-items:flex-end;gap:18px;margin:6px 0 2px}' + P + '.famtop .you{border-left:1px solid #e5e7eb;padding-left:18px}' + P + '.famtop .n2{font-family:"Space Grotesk",Inter,sans-serif;font-size:30px;font-weight:700;line-height:1.05;color:#0B2545}',
      P + '.bar.fam{margin-top:14px}' + P + '.famrows{margin-top:10px;border-top:1px solid #eef2f6}' + P + '.frow{display:flex;justify-content:space-between;align-items:baseline;padding:9px 0;border-bottom:1px solid #eef2f6}',
      P + '.frow .fn{font-weight:600;font-size:15px;display:flex;align-items:center}' + P + '.frow .fn i{width:9px;height:9px;border-radius:2px;display:inline-block;margin-right:8px}' + P + '.frow .fs{margin-left:17px}' + P + '.frow .ft{font-weight:700;font-size:17px}',
      '#hub.portal .cols.packed{display:block}#hub.portal .pk{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}#hub.portal .pk>div{min-width:0}@media (max-width:899px){#hub.portal .pk{display:block}}',
      P + '.pend{display:flex;align-items:center;gap:8px;margin-top:12px;padding:10px 12px;border-radius:12px;background:#FEF3C7;color:#78350F;font-size:13.5px}',
      P + '.pend .dot{flex:none;width:8px;height:8px;border-radius:50%;background:#D97706}',
      P + '.pend .muted{color:#92400E}',
      // Dec 16 (78): ticket required (corner flag + ticket stub), no ticket (quiet line), Parking info pill
      P + '.card.hastk{position:relative}' + P + '.tkflag{position:absolute;top:14px;right:14px;background:#DC2626;color:#fff;font:800 11px Inter,sans-serif;letter-spacing:.06em;padding:5px 9px;border-radius:8px}',
      P + '.tkstub{display:flex;align-items:stretch;margin-top:12px;border-radius:12px;overflow:hidden;border:2px dashed #DC2626;background:#FFF1F2}',
      P + '.tkstub .l{flex:none;width:52px;background:#DC2626;color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px}',
      P + '.tkstub .r{padding:9px 12px;color:#7F1D1D;font-size:12.5px}' + P + '.tkstub .r b{display:block;font-size:15px}',
      P + '.tknone{margin-top:8px;font-size:12.5px;color:#64748B}',
      P + 'button.tkstub{width:100%;padding:0;font:inherit;text-align:left;cursor:pointer}' + P + '.tkstub .tkmore{display:block;margin-top:3px;font-weight:700;text-decoration:underline}',
      P + '.pkpill{display:inline-flex;align-items:center;gap:6px;min-height:34px;margin-top:12px;padding:0 14px;border:0;border-radius:99px;background:#E0E7FF;color:#1E3A8A;font:600 13px Inter,sans-serif;cursor:pointer}',
      P + '.annbox{margin-top:12px;padding:10px 12px;border-radius:12px;background:#FEF3C7;border:1px solid #F59E0B;color:#78350F;font-size:14px;line-height:1.45}' + P + '.annh{font-weight:800;font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:2px}',
      P + '.pkrow{display:flex;flex-wrap:wrap;gap:8px}' + P + '.pkrow .pkpill{margin-top:12px}',
      P + '.pkpill::after{content:"\\203A";font-size:17px;margin-left:2px}'
    ].join('\n');
    var s = document.createElement('style'); s.id = 'hubv2css'; s.textContent = css; document.head.appendChild(s);
  })();
  // ---------- dark mode (Nov 14, Nick; live since Nov 15). html.dark when the setting says Dark, or Match my phone and the phone is dark.
  // Overrides only: the light styles above stay the source. Inline colors are caught with [style*=...] selectors.
  (function () {
    var D = 'html.dark ', H = D + '#hub.portal ', c = [
      D + 'body{background:#0A0F1A;color:#E2E8F0}',
      D + '.wrap h1{color:#E2E8F0}' + D + '.wrap p{color:#A3B1C6}' + D + '.spin{border-color:#334155;border-top-color:#F5B700}',
      H + '{color:#E2E8F0}',
      H + 'header{background:#0F1E38}' + H + 'header.adminhdr{background:#4A1E0C}',
      H + '.card{background:#131C2E;border-color:#22304A;box-shadow:none}',
      H + '.card.inner{background:#0F1726}' + H + '.card.warn{background:#2A1416;border-color:#7F1D1D}' + H + '.card.gameday{background:#2A220C;border-color:#7A5B0F}' + H + '.card.admincard{background:#2A1A0E;border-color:#7C3A12}',
      H + '.card h2,' + H + '.big,' + H + '.num,' + H + '.hrs .n,' + H + '.famtop .n2,' + H + '.ev,' + H + '.st-title{color:#E2E8F0}',
      H + '.kicker,' + H + '.st-sub,' + H + '.ev-sub,' + H + '.note,' + H + '.legend,' + H + '.muted,' + H + '.wd,' + H + '.dn,' + H + 'footer{color:#94A3B8}',
      H + '.tag{color:#FCD34D}' + H + '.err{color:#F87171}' + H + '.ok{color:#4ADE80}',
      H + 'footer a,' + H + '.center a,' + H + 'a:not(.btn):not(.go):not(.pill):not(.li):not(.eyebrow){color:#93C5FD}',
      H + '.btn,' + H + 'a.btn{background:#182338;color:#E2E8F0;border-color:#2B3A55}',
      H + '.btn.primary,' + H + 'a.btn.primary{background:#F5B700;border-color:#F5B700;color:#0B2545}',
      H + '.btn.danger{background:#B91C1C;border-color:#B91C1C;color:#fff}',
      D + '#hub.portal input,' + D + '#hub.portal select,' + D + '#hub.portal textarea{background:#0F1726;color:#E2E8F0;border-color:#2B3A55;color-scheme:dark}',
      H + '.lead{background:#0F1726}' + H + '.lead .acts a{background:#F5B700;color:#0B2545}' + H + '.lead .acts a.light{background:#1E2B45;color:#C7D2FE}',
      H + '.dtile{background:#0B2545;border:1px solid #2B3A55}',
      H + '.ico.good{background:#14361F}' + H + '.ico.bad{background:#3A2E0A}' + H + '.ico.wait{background:#1E2B45}' + H + '.tagp{background:#1E2B45;color:#C7D2FE}',
      H + '.docs,' + H + '.links .li,' + H + '.hrow,' + H + '.famrows,' + H + '.frow{border-color:#22304A}',
      H + '.links .li{color:#E2E8F0}' + H + '.bar{background:#22304A}' + H + '.famtop .you{border-color:#2B3A55}',
      H + '.cta{background:#0F1E38;border:1px solid #2B3A55}',
      H + '.pend{background:#3A2E0A;color:#FCD98A}' + H + '.pend .muted{color:#E9C46A}' + H + '.pend .dot{background:#F5B700}',
      H + '.annbox{background:#3A2E0A;border-color:#B45309;color:#FCD98A}',
      H + '.tkstub{background:#2A1416;border-color:#EF4444}' + H + '.tkstub .r{color:#FECACA}' + H + '.tknone{color:#94A3B8}' + H + '.pkpill{background:#1E2B45;color:#C7D2FE}',   // 78
      H + '.stat{background:#0F1726}' + H + '.hit{background:#0F1726;border-color:#2B3A55;color:#E2E8F0}',
      H + '.cell{border-color:#22304A}' + H + '.cell.today{border-color:#F5B700}' + H + '.chip{background:#1E3A8A;color:#DBEAFE}' + H + '.chip.past{background:#1F2937;color:#9CA3AF}',
      D + '.msst{background:#0F1726;border-color:#2B3A55}' + D + '.mspos{border-color:#22304A}' + D + '.ms2 label,' + D + '.mslab{color:#94A3B8}' + D + '.msfoot{background:#131C2E;border-color:#22304A}',
      // icons drawn in navy
      D + '#hub svg[stroke="#0B2545"]{stroke:#C9D6EE}' + D + '#hub svg[stroke="#1E3A8A"]{stroke:#93C5FD}',
      // inline colors
      H + '[style*="background:#0B2545"],' + H + '[style*="background:#0b2545"]{background:#9DB8E8 !important}',
      H + '[style*="color:#0b2545"],' + H + '[style*="color:#0B2545"]{color:#E2E8F0 !important}',
      H + '[style*="background:#fff;"],' + H + '[style*="background:#fff\\""],' + H + '[style*="background:#eef3fb"],' + H + '[style*="background:#eef2ff"],' + H + '[style*="background:#f8fafc"]{background:#0F1726 !important}',
      H + '[style*="background:#fff6f3"]{background:#2A1416 !important;border-color:#7F1D1D !important}',
      H + '[style*="background:#FEF3C7"],' + H + '[style*="background:#fef3c7"]{background:#3A2E0A !important;color:#FCD98A !important}',
      // Dec 2 (Nick's screenshot): lead crew page, time requests card (#fffbeb) stayed cream with light text; co-lead hint (#4b5563) was gray on brown
      H + '[style*="background:#fffbeb"]{background:#2A220C !important;color:#F1E3B8 !important;border-color:#7A5B0F !important}' +
      H + '[style*="background:#f0f9ff"]{background:#0F1E3A !important;color:#BFDBFE !important;border-color:#1D4ED8 !important}' +
      H + '.stgbar{background:#0F1E3A !important;color:#BFDBFE !important;border-color:#3B82F6 !important}' + H + '.stgbar .muted,' + H + '.stgbar .small{color:#BFDBFE !important}' + H + '.spmath{background:#0B1220 !important;color:#E5E7EB !important}' +   // Dec 19: roster tags bar + split math (class, since a style change re-serializes the attribute)
      H + '[style*="background:#fef2f2"]{background:#2A1416 !important;color:#FECACA !important;border-color:#7F1D1D !important}' + H + '[style*="background:#eff6ff"]{background:#0F1E3A !important;color:#BFDBFE !important;border-color:#1D4ED8 !important}' +
      H + '[style*="background:#ecfdf5"]{background:#0C2A1E !important;color:#BBF7D0 !important;border-color:#166534 !important}' + H + '[style*="background:#ecfdf5"] b{color:#86EFAC !important}' +   // Dec 19: roster remove box, swap banner, board send card + H + '[style*="border-top:1px solid #fde68a"]{border-color:#7A5B0F !important}',
      H + '[style*="color:#4b5563"]{color:#CBD5E1 !important}',
      H + '[style*="#e5e7eb"],' + H + '[style*="#e2e8f0"],' + H + '[style*="#e6ebf1"],' + H + '[style*="#eef2f6"],' + H + '[style*="#d6dde6"],' + H + '[style*="#c7d2fe"],' + H + '[style*="#e0b4a8"]{border-color:#2B3A55 !important}',
      H + '[style*="color:#b45309"],' + H + '[style*="color:#B45309"]{color:#FBBF24 !important}' + H + '[style*="color:#15803d"],' + H + '[style*="color:#1e7e34"]{color:#4ADE80 !important}',
      H + '[style*="color:#b91c1c"]{color:#F87171 !important;border-color:#F87171 !important}',
      H + '[style*="background:#DCFCE7"]{background:#14361F !important;color:#BBF7D0 !important}',
      // Dec 10 (Nick's screenshot): admin Remove/Move/Hand off/Add panel, volunteer hand-off panel and the "email is shared" note kept
      // their dark #1f2937 text after the panel background went dark. Same for the light-blue spot note and the blue spot/time-fix text.
      H + '[style*="color:#1f2937"]{color:#E2E8F0 !important}',
      H + '[style*="background:#e0f2fe"]{background:#0C2A3E !important;color:#BAE6FD !important}',
      H + '[style*="color:#0c4a6e"],' + H + '[style*="color:#0369a1"]{color:#7DD3FC !important}' + H + '[style*="color:#1d4ed8"]{color:#93C5FD !important}'
    ].join('\n');
    var st = document.createElement('style'); st.id = 'hubdarkcss'; st.textContent = c; document.head.appendChild(st);
    var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    window.__hubTheme = function (set) {
      if (set) { try { localStorage.setItem('hubTheme', set); } catch (e) {} }
      var t = 'auto'; try { t = localStorage.getItem('hubTheme') || 'auto'; } catch (e) {}
      var on = t === 'dark' || (t === 'auto' && mq && mq.matches);
      document.documentElement.classList.toggle('dark', on);
      var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = on ? '#0A0F1A' : '#0b2545';
      return t;
    };
    window.__hubTheme();
    if (mq && mq.addEventListener) mq.addEventListener('change', function () { window.__hubTheme(); });
  })();
  var ICON = {
    ok: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#15803D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    bad: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#B45309" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 6v8M12 18.5v.01"/></svg>',
    wait: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1E3A8A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
    sOk: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#15803D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    sBad: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#B45309" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.01"/></svg>',
    chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    clock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0B2545" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0B2545" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    mail: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0B2545" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    cal: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0B2545" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'
  };

  // ---------- home-screen card (Nov 14, Nick: "add a button on their dashboard to launch the action for them").
  // Android (Chrome/Samsung): the button opens the phone's own Install box (beforeinstallprompt; needs /sw.js).
  // iPhone: Apple lets no page do that, so the button shows the 3 taps over the page. Never shown inside the
  // home-screen app itself, on computers, in the admin view, or after "Not now" on that phone.
  // A2HS_LIVE false = sandbox only (live turns on when Nick says).
  var A2HS_LIVE = true;   // Nov 15: on for live
  var A2 = (function () {
    var ua = navigator.userAgent || '', ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var android = /Android/.test(ua), standalone = false;
    try { standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch (e) {}
    // Dec 17 (Nick: "depends on iOS and how their QR code reader opens the website"): which iPhone browser opened the page.
    //  safari: Safari, or Safari's own sheet (Camera / Code Scanner) — the 3 taps work.  chrome: Chrome for iPhone — Share is in its address bar.
    //  inapp: a viewer inside another app (Google app, Facebook, Instagram, a scanner app) or Firefox/Edge — no reliable
    //  Add to Home Screen there, so the card offers "Open in Safari" (x-safari-https:, iOS 17+) and a Copy link fallback.
    var iosKind = !ios ? '' : /CriOS\//.test(ua) ? 'chrome' :
      (/FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA\/|FBAN|FBAV|FB_IAB|Instagram|Snapchat|LinkedInApp|Line\/|Twitter|MicroMessenger|Pinterest/.test(ua) || !/Safari\//.test(ua)) ? 'inapp' : 'safari';
    var on = (A2HS_LIVE || ENV !== 'LIVE'), o = { ios: ios, iosKind: iosKind, android: android, standalone: standalone, on: on, prompt: null, done: false };
    if (!on) return o;
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); o.prompt = e; });
    window.addEventListener('appinstalled', function () { o.done = true; try { localStorage.setItem(PFX + 'a2hsDone', '1'); } catch (x) {} var c = document.getElementById('a2hs'); if (c) c.parentNode.removeChild(c); });
    if (!standalone && (ios || android) && 'serviceWorker' in navigator) { try { navigator.serviceWorker.register('/sw.js'); } catch (e) {} }
    return o;
  })();
  function a2hsShow() {
    if (!A2.on || A2.standalone || A2.done || !(A2.ios || A2.android)) return false;
    try { if (localStorage.getItem(PFX + 'a2hsNo') || localStorage.getItem(PFX + 'a2hsDone')) return false; } catch (e) {}
    return true;
  }
  /** Dec 14 (Nick: "some people are missing it at the bottom"): the card moved up the page (see dashboard), and it differs by phone.
   *  Android: a slim one-line banner; the button opens the phone's own Install box, and the phone tells us when it's installed.
   *  iPhone: no page can open an install box or learn that the icon was added, so the card shows the 3 steps right away,
   *  with "I already added it" so it stops coming back in Safari. */
  function a2hsCard() {
    if (!a2hsShow()) return '';
    if (!A2.ios) return '<div class="card wide" id="a2hs" style="border:1px solid #fcd34d;padding:10px 12px">' +
      '<div style="display:flex;gap:10px;align-items:center"><img src="/apple-touch-icon.png" alt="" style="width:32px;height:32px;border-radius:8px;flex:none">' +
      '<div style="flex:1;min-width:0;line-height:1.3"><b>Put the Hub on your home screen</b><div class="small"><a href="#" id="a2hsNo">Not now</a></div></div>' +
      '<button class="btn primary" id="a2hsGo" style="flex:none;width:auto;margin:0;padding:0 16px">Add</button></div></div>';
    return '<div class="card wide" id="a2hs" style="border:1px solid #fcd34d">' +
      '<div style="display:flex;gap:12px;align-items:center"><img src="/apple-touch-icon.png" alt="" style="width:44px;height:44px;border-radius:10px;flex:none">' +
      '<div><b>Put the Hub on your home screen</b><div class="small muted">One tap to this page, like an app. Nothing to download from an app store.</div></div></div>' +
      a2hsSteps() +
      (A2.iosKind === 'inapp' ? '' : '<div class="center small" style="margin-top:8px"><a href="#" id="a2hsDid">I already added it</a> &nbsp;·&nbsp; ') +
      (A2.iosKind === 'inapp' ? '<div class="center small" style="margin-top:8px">' : '') + '<a href="#" id="a2hsNo">Not now</a></div></div>';
  }
  function a2hsGone(k) { try { localStorage.setItem(PFX + k, '1'); } catch (x) {} var c = document.getElementById('a2hs'); if (c) c.parentNode.removeChild(c); }
  function a2hsWire() {
    on('#a2hsNo', 'click', function (e) { e.preventDefault(); a2hsGone('a2hsNo'); });
    on('#a2hsDid', 'click', function (e) { e.preventDefault(); A2.done = true; a2hsGone('a2hsDone'); });
    on('#a2hsCopy', 'click', function (e) {
      e.preventDefault(); var b = this, u = location.origin + location.pathname;
      try { navigator.clipboard.writeText(u).then(function () { b.textContent = 'Link copied. Paste it in Safari.'; }, function () { window.prompt('Copy this link, then paste it in Safari:', u); }); }
      catch (x) { window.prompt('Copy this link, then paste it in Safari:', u); }
    });
    on('#a2hsGo', 'click', function () {
      if (A2.prompt && !A2.ios) {
        var p = A2.prompt; A2.prompt = null;
        p.prompt();
        p.userChoice.then(function (r) { if (r && r.outcome === 'accepted') { A2.done = true; a2hsGone('a2hsDone'); } }, function () {});
        return;
      }
      a2hsHowTo();
    });
  }
  /** The 3 install steps for this phone (on the iPhone card, and in the Android how-to sheet when Chrome gives no Install box). */
  function a2hsSteps() {
    var dots = function (v) { return '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">' + (v ? '<circle cx="12" cy="5" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="19" r="2.2"/>' : '<circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/>') + '</svg>'; };
    var share = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B2545" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11v9h12v-9"/></svg>';
    var ic = function (x) { return '<span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;background:#EEF2F7;border:1px solid #d6dde6;fill:#0B2545;vertical-align:middle;margin:0 2px">' + x + '</span>'; };
    var li = function (n, t) { return '<div style="display:flex;gap:10px;align-items:flex-start;margin:12px 0"><span style="flex:none;width:26px;height:26px;border-radius:50%;background:#0B2545;color:#F5B700;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:14px">' + n + '</span><div style="line-height:1.5">' + t + '</div></div>'; };
    if (A2.ios && A2.iosKind === 'inapp') return '<div style="line-height:1.5;margin:12px 0">This page opened inside another app, which can\'t add it to your home screen. ' +
      '<b>Open it in Safari</b> first, then follow the steps there.</div>' +
      '<a class="btn primary" href="x-safari-' + esc(location.origin + location.pathname) + '" style="display:block;text-align:center;text-decoration:none">Open in Safari</a>' +
      '<div class="center small" style="margin-top:8px">Didn\'t open? <a href="#" id="a2hsCopy">Copy the link</a>, open Safari, and paste it.</div>';
    if (A2.ios && A2.iosKind === 'chrome') return li(1, 'Tap Share ' + ic(share) + ' at the right end of the address bar.<br><span style="color:#64748B;font-size:13px">Don\'t see it? Tap ' + ic(dots(false)) + ' at the bottom, then <b>Share</b>.</span>') +
      li(2, 'Scroll down and tap <b>Add to Home Screen</b>.') +
      li(3, 'Leave <b>Open as Web App</b> on and tap <b>Add</b>.') +
      '<div style="background:#FEF3C7;border-radius:10px;padding:10px 12px;font-size:14px;line-height:1.45;color:#78350F"><b>Then sign in once</b> inside the new icon. It keeps its own sign-in, separate from Chrome. Use your code, or <b>Email me my code</b>.</div>';
    return A2.ios ?
      li(1, 'Tap ' + ic(dots(false)) + ' next to the address bar, then <b>Share</b> ' + ic(share) + '.<br><span style="color:#64748B;font-size:13px">Older iPhone: tap Share ' + ic(share) + ' on the bottom bar.</span>') +
      li(2, 'Scroll down and tap <b>Add to Home Screen</b>.') +
      li(3, 'Leave <b>Open as Web App</b> on and tap <b>Add</b>.') +
      '<div style="background:#FEF3C7;border-radius:10px;padding:10px 12px;font-size:14px;line-height:1.45;color:#78350F"><b>Then sign in once</b> inside the new icon. It keeps its own sign-in, separate from Safari. Use your code, or <b>Email me my code</b>.</div>' :
      li(1, 'Tap ' + ic(dots(true)) + ' at the top right of Chrome.<br><span style="color:#64748B;font-size:13px">Samsung Internet: tap ☰ at the bottom, then <b>Add page to</b>.</span>') +
      li(2, 'Tap <b>Add to Home screen</b> (or <b>Install app</b>).') +
      li(3, 'Tap <b>Install</b>, or <b>Add</b>.');
  }
  function a2hsHowTo() {
    var body = a2hsSteps();
    var ov = document.createElement('div'); ov.id = 'a2hsOv';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(11,37,69,.55);display:flex;align-items:flex-end;justify-content:center;font-family:Inter,system-ui,sans-serif';
    ov.innerHTML = '<div role="dialog" aria-label="Add to home screen" style="background:#fff;color:#0F172A;width:100%;max-width:480px;border-radius:20px 20px 0 0;padding:20px 20px calc(20px + env(safe-area-inset-bottom));box-shadow:0 -4px 20px rgba(0,0,0,.2)">' +
      '<div style="font:700 20px \'Space Grotesk\',Inter,sans-serif;color:#0B2545">Add the Hub to your home screen</div>' + body +
      '<button id="a2hsOk" style="width:100%;min-height:46px;margin-top:14px;border:0;border-radius:12px;background:#0B2545;color:#fff;font:600 15px Inter,sans-serif">Got it</button>' +
      '<div style="text-align:center;margin-top:10px;font-size:14px"><a href="/help/home-screen/" target="_blank" rel="noopener" style="color:#0B2545">See the full guide</a></div></div>';
    var close = function (fromPop) { if (ov.parentNode) ov.parentNode.removeChild(ov); if (fromPop !== true) sheetDone(close); };
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.id === 'a2hsOk') close(); });
    document.body.appendChild(ov); sheetOpen(close);
  }

  // ---------- helpers
  function to24(t) { var m = String(t || '').match(/(\d{1,2}):(\d{2})\s*([AP]M)?/i); if (!m) return ''; var hh = +m[1]; if (m[3]) { hh = hh % 12; if (/p/i.test(m[3])) hh += 12; } return ('0' + hh).slice(-2) + ':' + m[2]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function normCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function fmtCode(c) { c = normCode(c); return c.length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : c; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  /** People remembered on this device. Full: {id, code}. Email only (limited): {id, email, personId, limited}. */
  function codes() { return (store(KEY) || []).map(function (x) { if (!x.id) x.id = x.code; return x; }); }
  function saveEntry(e) {
    e.id = e.code || ('E:' + e.email + '|' + (e.personId || ''));
    var list = codes().filter(function (x) { return x.id !== e.id && !(e.code && x.limited && x.personId === e.personId); });   // a code replaces the same person's email sign-in
    list.unshift(e); store(KEY, list.slice(0, 8)); store(ACTIVE, e.id);
  }
  function saveCode(code, first, personId, g) { var e = { code: code, first: first || '', personId: personId || '' }; if (g) e.g = 1; saveEntry(e); }   // g: came from Sign in with Google
  function dropEntry(id) { store(KEY, codes().filter(function (x) { return x.id !== id; })); if (store(ACTIVE) === id) store(ACTIVE, (codes()[0] || {}).id || null); }
  function activeEntry() { var a = store(ACTIVE), list = codes(); return list.filter(function (x) { return x.id === a; })[0] || list[0] || null; }
  function activeCode() { var e = activeEntry(); return e && e.code ? e.code : null; }
  /** Dec 2 (Nick): a lead's quick stand stats: green Full, or what is still open. */
  function fillHtml(f) {
    if (!f || !f.q) return '';
    if (!f.open.length) return '<br><span class="pill" style="background:#DCFCE7;color:#14532D;font-weight:bold;display:inline-block;margin-top:6px;padding:3px 10px;border-radius:999px;font-size:13px;line-height:1.3;height:auto">Full · ' + overNum(f.f, f.over) + ' of ' + f.q + '</span>' + (f.over ? ' ' + overTag(f.over) : '');
    var n = f.open.reduce(function (a, o) { return a + o.n; }, 0);
    return '<br><span class="pill" style="background:#FEF3C7;color:#78350F;font-weight:bold;display:inline-block;margin-top:6px;padding:3px 10px;border-radius:999px;font-size:13px;line-height:1.3;height:auto">' + n + ' open · ' + overNum(f.f, f.over) + ' of ' + f.q + ' filled</span>' + (f.over ? ' ' + overTag(f.over) : '') +
      '<br><span class="small">Still open: ' + f.open.map(function (o) { return o.n + ' ' + esc(o.pos); }).join(' · ') + '</span>';
  }
  function reqOf(e) { return e.code ? { code: e.code } : { email: e.email, personId: e.personId }; }
  /** Links the Hub builds point at the web app until Public site URL is set; keep people on this site. */
  function toSite(u) {
    if (!u) return '';
    var base = location.origin + location.pathname;
    if (API && u.indexOf(API) === 0) return base + u.slice(API.length).replace(/^\/?/, '');
    return u;
  }
  var READ_RE = /^(portal|myCrew|adminGlance|visit|clientError|directory|dirGoogle|leaveInfo|admin(HubGames|SuGames|Stands|Search|View|HubRoster|SuRoster|Tools|Health|Google|NoShows|Family|StandForm|CancelOptions|DocFile|DocQueue|LogStands|SheetList|WalkInStands|OffStands))$/;
  /** Nov 14: when the Hub is busy (too many people at once, a timeout, a dropped connection) wait and try again quietly
   *  instead of showing an error. Reads retry on any of those. Changes retry only when Google turned the request away
   *  before the Hub ran it (too many at once), so nothing is ever saved twice. Up to 5 tries: waits 2, 4, 6, 8 seconds (about 20 s), with a note on screen while it waits. */
  var BUSY_RE = /too many|simultaneous|rate limit|try again later|timed out|timeout|\block\b|service unavailable|internal error|server error|temporarily/i;
  function call(action, body) {
    body = body || {}; body.action = action;
    var read = READ_RE.test(action), quiet = !!body._bg; delete body._bg;   // _bg: a background load (no busy note)
    if (!read) { try { window.__hubHomeC = {}; } catch (e) {} }   // Nov 14: any change (anything that isn't a read) clears the remembered screens
    body._c = { page: state.page, ua: navigator.userAgent, tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || ''), scr: screen.width + 'x' + screen.height, lang: navigator.language || '', sid: SID };
    var payload = JSON.stringify(body);
    function once(n) {
      var again = function (why) {
        if (quiet) throw new Error('busy');   // a background load just gives up: no point adding to a busy Hub
        if (n >= 4) throw new Error(why === 'busy' ? 'The Hub is very busy right now. Wait a minute and try again.' : why);
        if (!shown && !quiet) { shown = true; busyNote(1); }
        return new Promise(function (ok) { setTimeout(ok, 2000 * (n + 1)); }).then(function () { return once(n + 1); });
      };
      // Dec 1, 2026: a read that hasn't answered in 45 s is dropped and retried (a dead connection used to freeze a card for good).
      var ac = (read && typeof AbortController !== 'undefined') ? new AbortController() : null, tmo = ac ? setTimeout(function () { try { ac.abort(); } catch (e) {} }, 45000) : 0;
      return fetch(API, ac ? { method: 'POST', body: payload, signal: ac.signal } : { method: 'POST', body: payload }).then(function (r) {
        if (tmo) clearTimeout(tmo);
        return r.text().then(function (t) {
          var j; try { j = JSON.parse(t); } catch (e) { j = null; }
          if (!j) {   // Google's own error page, not the Hub's answer
            if (read || r.status === 429 || /too many|simultaneous/i.test(t)) return again('busy');
            throw new Error('Something went wrong. Check the page before trying again, so nothing is saved twice.');
          }
          if (!j.ok) {
            if (read && BUSY_RE.test(j.error || '')) return again('busy');
            throw new Error(j.error || 'Something went wrong.');
          }
          return j.result;
        });
      }, function () {   // no connection, it dropped, or it timed out (reads)
        if (tmo) clearTimeout(tmo);
        if (read) return again('busy');
        throw new Error('The connection dropped. Check the page before trying again, so nothing is saved twice.');
      });
    }
    var shown = false, done = function () { if (shown) { shown = false; busyNote(-1); } };
    return once(0).then(function (v) { done(); return v; }, function (e) { done(); throw e; });
  }
  /** Nov 14: a friendly note at the bottom of the screen while a request is being retried (it stays put while the page underneath changes). */
  function busyNote(d) {
    var w = window; w.__hubBusyN = Math.max(0, (w.__hubBusyN || 0) + d);
    var el = document.getElementById('hubbusy');
    if (w.__hubBusyN && !el) {
      el = document.createElement('div'); el.id = 'hubbusy'; el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;max-width:92vw;background:#4a2c17;color:#fff;padding:12px 16px;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.25);font-size:15px;line-height:1.35;text-align:center';
      el.innerHTML = '<b>This is taking a bit longer.</b><br>Lots of people are using the Hub right now. Hang tight, we\'re still working on it…';
      document.body.appendChild(el);
    } else if (!w.__hubBusyN && el) el.parentNode.removeChild(el);
  }
  function h(html) { root.innerHTML = html; window.scrollTo(0, 0); packCols(); if (typeof wireFooter === 'function') wireFooter(); backTrap(); }
  /** Dec 2 (Nick): the phone's / browser's Back does what our ← Back button does. A page with a Back button keeps one extra
   *  history entry; pressing the browser's Back pops it and we tap our own Back button instead of leaving the site. */
  function backSel() { return '#back,#rback,#fback,#gback,#mback,#msback,#tback,#sback,#bback'; }
  /** Dec 17 (Nick): Back / swipe back closes any popup instead of leaving the page. sheetOpen(close) when a popup opens
   *  (one history entry, shared if a popup replaces another); close(true) runs on Back; a close by its own button calls sheetDone(close). */
  function sheetOpen(close) { try { if (window.__hubSheet) window.__hubSheet = null; else history.pushState({ hubSheet: 1 }, '', location.href); window.__hubSheet = close; } catch (e) {} }
  function sheetDone(close) { if (window.__hubSheet !== close) return; window.__hubSheet = null; window.__hubSkipPop = true; window.__hubSkipY = window.scrollY; try { history.back(); } catch (e) { window.__hubSkipPop = false; } }
  function backTrap() { try { if (!window.__hubTrap && root.querySelector(backSel())) { history.pushState({ hubTrap: 1 }, '', location.href); window.__hubTrap = true; } } catch (e) {} }
  window.addEventListener('popstate', function () {
    // Dec 17 (Nick): an open bottom sheet (Parking / Event info / ticket pickup) closes on Back instead of leaving the page.
    if (window.__hubSheet) { var f = window.__hubSheet; window.__hubSheet = null; f(true); return; }
    if (window.__hubSkipPop) { window.__hubSkipPop = false; var ky = window.__hubSkipY; if (ky != null) { window.__hubSkipY = null; var keep = function () { if (Math.abs(window.scrollY - ky) > 2) window.scrollTo(0, ky); }; keep(); setTimeout(keep, 0); requestAnimationFrame(keep); } return; }   // our own history.back() after Done; Dec 19: the browser must not jump the page to the top
    if (!window.__hubTrap) return;
    window.__hubTrap = false;
    var b = root.querySelector(backSel());
    if (b) b.click();          // same as our Back; if that page has a Back too, backTrap() sets the next entry
    else history.back();       // nothing to go back to inside the Hub: leave, as the browser would have
  });
  /** Nov 14 (Nick): on wide screens, stack the cards in two columns with no gaps (each card goes under the shorter column,
   *  in page order). Wide cards still span both columns. Phones keep the single column. */
  function packCols() {
    if (window.innerWidth < 900) return;   // Nov 15: live too
    Array.prototype.forEach.call(root.querySelectorAll('.cols'), function (el) {
      if (el.classList.contains('packed')) return;
      var kids = Array.prototype.slice.call(el.children), hts = kids.map(function (k) { return k.offsetHeight; }), seg = null, L, R, hl = 0, hr = 0;
      el.classList.add('packed');
      kids.forEach(function (k, i) {
        if (k.classList.contains('wide') || k.classList.contains('calcard')) { el.appendChild(k); seg = null; return; }
        if (!seg) { seg = document.createElement('div'); seg.className = 'pk'; L = document.createElement('div'); R = document.createElement('div'); seg.appendChild(L); seg.appendChild(R); el.appendChild(seg); hl = hr = 0; }
        if (hl <= hr) { L.appendChild(k); hl += hts[i]; } else { R.appendChild(k); hr += hts[i]; }
      });
    });
  }
  /** Button shows a small spinner and a working label while a request runs; returns a function that puts it back. */
  function busy(btn, label) {
    if (!btn) return function () {};
    var html = btn.innerHTML; btn.disabled = true;
    btn.innerHTML = '<span class="bspin"></span>' + esc(label || 'Opening your page…');
    return function () { btn.disabled = false; btn.innerHTML = html; };
  }
  function spinner(msg) { h('<div class="card center"><div class="spin"></div><p class="muted">' + esc(msg || 'Loading…') + '</p></div>'); }
  function on(sel, ev, fn) { Array.prototype.forEach.call(root.querySelectorAll(sel), function (el) { el.addEventListener(ev, fn); }); }
  function telLink(p, kind, body) {   // body (texts): prefilled message. Nov 20: one-to-one texts open "Hi <their name>, this is <my name>"
    var d = String(p || '').replace(/[^\d+]/g, ''); if (!d) return '';
    if (kind !== 'sms') return 'tel:' + d;
    return 'sms:' + d + (body ? (/iPhone|iPad|iPod|Mac/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(body) : '');
  }
  function hiText(to, me, extra) { return 'Hi ' + (to ? to + ', ' : '') + 'this is ' + (me || 'a volunteer') + (extra || '') + '. '; }
  function meName(d) { return (d && (d.name || d.first)) || ''; }
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function sameDay(t) { return dayKey(t) === dayKey(Date.now()); }
  function todayIso() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  // ---------- routing
  var qs = new URLSearchParams(location.search);
  var view = qs.get('view');
  if (view === 'leave') return leavePage(qs.get('email') || '');
  if (view === 'admin') {   // "Back to admin portal" from an admin-opened page (p = the volunteer they were working on)
    // Nov 12: the address bar keeps where the admin is (search, a volunteer, a roster), so a refresh reopens the same screen.
    if (adminSess()) return adminRoute();
    return adminStart();
  }
  if (view === 'directory') { history.replaceState(null, '', location.pathname + '?view=directory'); return dirStart(); }   // section 26 on the Hub
  if (qs.get('code') && view === 'home') {   // a personal portal link: remember the code on this device, then clean the address bar
    var c0 = normCode(qs.get('code')); if (c0.length >= 6) { saveCode(c0, ''); state.viaLink = c0; }   // Nov 16: the Hub logs this first load as "Personal link opened"
    history.replaceState(null, '', location.pathname);
  }
  home();

  // ---------- portal home
  function home() {
    state.adding = false;   // Nov 16: leaving the "+ Add" sign-in screen
    var ent = activeEntry();
    if (!ent) return signIn();
    spinner('Loading your page…');
    var rq = reqOf(ent);
    if (state.viaLink && state.viaLink === ent.code) rq = { code: ent.code, via: 'link' };   // only the load that came from the link
    state.viaLink = null;
    memoCall('portal', rq, JSON.stringify(rq), dashTtl()).then(function (d) {   // switching between people on this device is instant after the first look
      if (d.pick) return pickPerson(ent.email, d.pick);
      state.data = d; ent.first = d.me.first; ent.personId = d.me.personId; saveEntry(ent);
      renderHome(d, false);
      prefetchOthers(ent.id);
    }).catch(function (e) {
      if (/couldn't find that/i.test(e.message)) { dropEntry(ent.id); return signIn('That saved sign-in no longer works. Enter your current code or email.'); }
      if (/signs in with Google/i.test(e.message) && ent.limited) { dropEntry(ent.id); return signIn(e.message); }   // email sign-in no longer allowed for this email
      h('<div class="card"><p class="err">' + esc(e.message) + '</p><button class="btn" id="retry">Try again</button></div>'); on('#retry', 'click', home);
    });
  }

  function signIn(note) {
    INVITE_URL = '';   // Dec 3: the sign-in page shares the plain Hub link, never the last person's invite link
    // Nov 21 (Nick): "first time here?" video links for each section of the sign-in page (open in a new tab)
    var watch = function (slug, label) { return '<a class="watch" href="/help/' + slug + '/" target="_blank" rel="noopener"><span class="play">▶</span> ' + esc(label) + '</a>'; };
    if (!document.getElementById('watchcss')) { var wc = document.createElement('style'); wc.id = 'watchcss';
      wc.textContent = '#hub .watch{display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:#B45309;text-decoration:none;margin:6px 0 2px}#hub .watch:hover{text-decoration:underline}' +
        '#hub .watch .play{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#F2C230;color:#111;font-size:10px;padding-left:2px;box-sizing:border-box}' +
        '#hub .card.firsttime{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border:1px solid #FCD34D;background:#FFFBEB}' +
        '#hub .firsttime b{font-size:16px}#hub .firsttime .small{margin:2px 0 0}' +
        'html.dark #hub .watch{color:#F2C230}html.dark #hub .card.firsttime{border-color:rgba(242,194,48,.45);background:rgba(242,194,48,.08)}';
      document.head.appendChild(wc); }
    h(header('', false) +
      (state.adding ? '' : '<div class="card firsttime"><div><b>First time here?</b><p class="small muted">Watch the quick start: signing up, paperwork and your first shift.</p></div>' +
        '<a class="btn primary" href="/help/getting-started/" target="_blank" rel="noopener" style="min-width:150px">▶ Getting started</a></div>') +
      '<div class="card"><h2>Your volunteer page</h2>' +
      (note ? '<p class="err">' + esc(note) + '</p>' : '') +
      (window.HUB_GOOGLE_CLIENT_ID ? '<div id="gbtn" class="gbtn"></div><p class="small muted">New volunteer? Sign in with Google to get started.</p><p class="center" style="margin:0">' + watch('google-sign-in', 'Watch: signing in with Google the first time') + '</p><div class="or"><span>or</span></div>' : '') +
      '<p class="muted">Enter the volunteer code from your Hub email (it looks like K7Q4-M9XD) for everything, or your email address to see your shifts, hours and paperwork. This device will remember it.</p>' +
      '<input id="code" autocomplete="off" placeholder="ABCD-1234 or you@example.com">' +
      '<button class="btn primary" id="go">Open my page</button><p class="err" id="msg"></p>' +
      '<p class="small center" style="margin-top:10px"><a href="#" id="getcode">Don\'t have your code? Email it to me</a></p>' +
      '<p class="center" style="margin:4px 0 0">' + watch('code-sign-in', 'Watch: signing in with your code') + '</p>' +
      (state.adding && codes().length ? '<p class="small center" style="margin-top:6px"><a href="#" id="addx">Cancel: back to my page</a></p>' : '') + '</div>' +
      '<div class="card"><a class="btn" href="?view=coverage">See open spots</a><p class="center" style="margin:6px 0 0">' + watch('open-spots', 'Watch: finding and grabbing an open spot') + '</p>' +
      '<p class="center" style="margin:0">' + watch('home-screen', 'Watch: put the Hub on your phone\'s home screen') + '</p></div>' + footer());
    wireHeader();   // Nov 16 (Nick): the name pills here were dead after "+ Add", so there was no way back
    on('#addx', 'click', function (e) { e.preventDefault(); home(); });
    var go = function () {
      var raw = document.getElementById('code').value.trim(), msg = document.getElementById('msg'), btn = document.getElementById('go');
      msg.textContent = '';
      if (btn.disabled) return;   // already working (Enter pressed twice)
      if (/@/.test(raw)) {
        var em = raw.toLowerCase(), undo = busy(btn);
        call('portal', { email: em }).then(function (d) {
          if (d.pick) return pickPerson(em, d.pick);
          saveEntry({ email: em, personId: d.me.personId, first: d.me.first, limited: true }); state.data = d; renderHome(d, false);
        }).catch(function (e) { undo(); if (/couldn't find that email/i.test(e.message)) return newEmail(em); msg.textContent = e.message; });
        return;
      }
      var c = normCode(raw);
      if (c.length < 6) { msg.textContent = 'Enter your email address, or the 8-letter code from your Hub email.'; return; }
      var undo2 = busy(btn);
      call('portal', { code: c }).then(function (d) { saveCode(c, d.me.first, d.me.personId); state.data = d; renderHome(d, false); })
        .catch(function (e) { undo2(); msg.textContent = e.message; });
    };
    on('#go', 'click', go);
    on('#code', 'keydown', function (e) { if (e.key === 'Enter') go(); });
    on('#getcode', 'click', function (e) { e.preventDefault(); var v = document.getElementById('code').value.trim(); codeEmail(/@/.test(v) ? v : ''); });
    gsi('gbtn', function (cred) {
      state.page = 'Portal (Google)';
      spinner('Signing you in with Google…');   // the Hub check takes a few seconds; show it right away
      call('portalGoogle', { credential: cred }).then(function (r) {
        if (r.people && r.people.length) { r.people.slice().reverse().forEach(function (p) { saveCode(p.code, p.first, p.personId, true); }); return home(); }
        googleNew(r, cred);
      }).catch(function (e) { signIn(); var m = document.getElementById('msg'); if (m) m.textContent = e.message; });
    });
  }

  /** Nov 10: a typed email that isn't on the volunteer list. Offer sign-up (the paperwork form, email filled in) instead of a dead end.
   *  The email goes to the form through sessionStorage (same site), not the address bar. Nothing is saved on the device until they finish. */
  function newEmail(em) {
    state.page = 'Portal (email, new)';
    h(header('', false) +
      '<div class="card"><h2>Welcome!</h2>' +
      '<p class="muted">We don\'t have <b>' + esc(em) + '</b> on the volunteer list yet.</p>' +
      '<button class="btn primary" id="new">I\'m new: sign me up</button>' +
      '<p class="small muted">Opens the volunteer form with your email filled in. When you finish, tap <b>Open my volunteer page</b>.</p></div>' +
      '<div class="card"><h2>Already a volunteer?</h2><p class="muted">Use the email your Hub emails come to, or the code from your Hub email (it looks like K7Q4-M9XD).</p>' +
      '<button class="btn" id="back">Try a different email or code</button>' +
      '<button class="btn" id="getcode">Email me my code</button></div>' + footer());
    wireHeader();
    on('#new', 'click', function () {
      try { sessionStorage.setItem('hubNewEmail', em); } catch (x) {}
      location.href = location.pathname + '?view=form';
    });
    on('#back', 'click', function () { signIn(); var c = document.getElementById('code'); if (c) c.value = em; });
    on('#getcode', 'click', function () { codeEmail(''); });
  }

  /** Nov 12: "Email me my code". The Hub emails the code(s) on file for that address, only to that address (section 30);
   *  the code never comes back to the page. Not on file: says so right away, like the sign-in page does. */
  function codeEmail(prefill, back) {
    state.page = 'Portal (email my code)';
    back = back || function () { signIn(); };
    h(header('', false) +
      '<div class="card"><h2>Email me my code</h2>' +
      '<p class="muted">Enter the email your Hub emails come to. We\'ll send your volunteer code and a button that opens your page. Family sharing one email? Everyone\'s code comes in the same email.</p>' +
      '<input id="cem" type="email" autocomplete="email" placeholder="you@example.com" value="' + esc(prefill || '') + '">' +
      '<button class="btn primary" id="csend">Email my code</button><p class="err" id="msg"></p><div id="cres"></div></div>' +
      '<div class="center small"><a href="#" id="back">Back</a></div>' + footer());
    wireHeader();
    var go = function () {
      var em = document.getElementById('cem').value.trim().toLowerCase(), msg = document.getElementById('msg'), res = document.getElementById('cres'), btn = document.getElementById('csend');
      msg.textContent = ''; res.innerHTML = '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { msg.textContent = 'Enter the email address your Hub emails come to.'; return; }
      if (btn.disabled) return;
      var undo = busy(btn, 'Sending…');
      call('sendCode', { email: em }).then(function (r) {
        undo();
        if (!r.found) {
          res.innerHTML = '<p class="err">We couldn\'t find that email.</p><p class="small muted">Try the email your Hub emails come to. New to volunteering?</p>' +
            '<button class="btn" id="cnew">I\'m new: sign me up</button>';
          on('#cnew', 'click', function () { try { sessionStorage.setItem('hubNewEmail', em); } catch (x) {} location.href = location.pathname + '?view=form'; });
          var i = document.getElementById('cem'); if (i) { i.focus(); i.select(); }
          return;
        }
        var t = r.sent ? '<b>Sent!</b> Check <b>' + esc(em) + '</b> for ' + (r.count > 1 ? 'your family\'s codes' : 'your code') + '. It usually arrives in a minute or two. Not there? Check your spam folder.'
          : r.recent ? 'We already sent it to <b>' + esc(em) + '</b> in the last few minutes. Check your inbox and your spam folder.'
          : r.limit ? 'We\'ve already sent your code to <b>' + esc(em) + '</b> several times today. Check your inbox and spam folder, or <a href="mailto:' + LIAISON + '">email the IU liaison</a>.'
          : 'We couldn\'t send email right now. Try again later, or <a href="mailto:' + LIAISON + '">email the IU liaison</a>.';
        res.innerHTML = '<div style="margin-top:12px;padding:12px 14px;border-radius:12px;line-height:1.45;font-size:14px;' +
          (r.sent ? 'background:#DCFCE7;color:#14532D' : 'background:#FEF3C7;color:#78350F') + '">' + t + '</div>';
      }).catch(function (e) { undo(); msg.textContent = /unknown request/i.test(e.message) ? 'This isn\'t ready yet. Please email the IU liaison for your code.' : e.message; });
    };
    on('#csend', 'click', go); on('#cem', 'keydown', function (e) { if (e.key === 'Enter') go(); });
    on('#back', 'click', function (e) { e.preventDefault(); back(); });
  }

  /** Nov 16 (Nick): someone who opened their page with a code (the personal link we text or email) gets a card to link
   *  their Google account, so next time "Sign in with Google" opens their page with no code. Uses the same portalGoogleLink
   *  as the "Already a volunteer?" box. Hidden once this device signed in with Google, or after "Not now" (per person, per device). */
  function gLinkCard(d, always) {   // always: on Sign-ins & my data, even after "Not now"
    var ent = activeEntry() || {};
    if (!window.HUB_GOOGLE_CLIENT_ID || d.limited || !ent.code || ent.g) return '';
    if (!always) try { if (localStorage.getItem(PFX + 'gNo_' + ent.id)) return ''; } catch (e) {}
    return '<div class="card" id="glink"><h2>Sign in faster with Google</h2>' +
      '<p class="muted">Link your Google account once. Next time, just tap <b>Sign in with Google</b>: no code needed.</p>' +
      '<div id="gbtnL" class="gbtn"></div><p class="err" id="gmsg"></p>' +
      (always ? '' : '<div class="center small" style="margin-top:8px"><a href="#" id="gNo">Not now</a> · <span class="muted">You can link it later under Sign-ins &amp; my data.</span></div>') + '</div>';
  }
  function gLinkWire() {
    var ent = activeEntry() || {}, card = document.getElementById('glink'); if (!card) return;
    on('#gNo', 'click', function (e) { e.preventDefault(); try { localStorage.setItem(PFX + 'gNo_' + ent.id, '1'); } catch (x) {} card.parentNode.removeChild(card); });
    gsi('gbtnL', function (cred) {
      var m = document.getElementById('gmsg'); if (m) m.textContent = '';
      call('portalGoogleLink', { credential: cred, code: ent.code }).then(function (p) {
        saveCode(p.code, p.first, p.personId, true);
        card.innerHTML = '<div style="padding:12px 14px;border-radius:12px;background:#DCFCE7;color:#14532D;line-height:1.45"><b>Linked!</b> Next time, tap <b>Sign in with Google</b> to open your page.</div>';
      }).catch(function (e) { if (m) m.textContent = /confirm that sign-in/i.test(e.message) ? 'Your Google sign-in timed out. Try the button again.' : e.message; });
    });
  }

  /** Google sign-in button (the same Google client as admin sign-in). */
  function gsi(elId, onCred, auto, fedcmBtn) {   // auto (Nov 22): try Google's automatic sign-in too (no tap when this device has signed in before)
    // fedcmBtn (Nov 27): the button goes through the browser's FedCM sign-in too. Chrome only signs someone in automatically after
    // a FedCM sign-in on that browser; the old pop-up button never counted, so automatic admin sign-in never kicked in.
    var cid = window.HUB_GOOGLE_CLIENT_ID, el = document.getElementById(elId); if (!cid || !el) return;
    var draw = function () {
      google.accounts.id.initialize({ client_id: cid, auto_select: !!auto, use_fedcm_for_prompt: true, use_fedcm_for_button: !!fedcmBtn, button_auto_select: !!fedcmBtn,
        callback: function (r) { onCred(r.credential); } });
      google.accounts.id.renderButton(document.getElementById(elId), { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill' });
      if (auto) { try { google.accounts.id.prompt(); } catch (e) {} }   // the button stays as the fallback
    };
    if (window.google && google.accounts && google.accounts.id) return draw();
    var sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; sc.onload = draw;
    sc.onerror = function () { el.textContent = 'Google sign-in could not load. Use your code or email instead.'; };
    document.head.appendChild(sc);
  }

  /** Signed in with Google, but that email is not on the volunteer list: sign up, or link it once with the code. */
  function googleNew(r, cred) {
    state.page = 'Portal (Google, new)';
    h(header('', false) +
      '<div class="card"><h2>Welcome' + (r.first ? ', ' + esc(r.first) : '') + '!</h2>' +
      '<p class="muted">We don\'t have <b>' + esc(r.email) + '</b> on the volunteer list yet.</p>' +
      '<a class="btn primary" href="' + esc(toSite(r.newLink)) + '">I\'m new: sign me up</a>' +
      '<p class="small muted">Opens the volunteer form with your name and email filled in. Your page opens as soon as you finish.</p></div>' +
      '<div class="card"><h2>Already a volunteer?</h2><p class="muted">Enter the code from your Hub email once. After that, this Google account opens your page. Your Hub emails keep going where they go now.</p>' +
      '<input id="lcode" autocomplete="off" placeholder="ABCD-1234"><button class="btn" id="link">Link my Google account</button><p class="err" id="msg"></p>' +
      '<p class="small center" style="margin-top:10px"><a href="#" id="getcode">Don\'t have your code? Email it to me</a></p></div>' +
      '<div class="center small"><a href="#" id="back">Back</a></div>' + footer());
    wireHeader();
    var go = function () {
      var c = normCode(document.getElementById('lcode').value), msg = document.getElementById('msg'); msg.textContent = '';
      if (c.length < 6) { msg.textContent = 'Enter the 8-letter code from your Hub email.'; return; }
      var lb = document.getElementById('link'); if (lb.disabled) return; var undo = busy(lb, 'Linking…');
      call('portalGoogleLink', { credential: cred, code: c }).then(function (p) { saveCode(p.code, p.first, p.personId, true); home(); })
        .catch(function (e) { undo(); msg.textContent = /confirm that sign-in/i.test(e.message) ? 'Your Google sign-in timed out. Tap Back and sign in with Google again.' : e.message; });
    };
    on('#link', 'click', go); on('#lcode', 'keydown', function (e) { if (e.key === 'Enter') go(); });
    on('#back', 'click', function (e) { e.preventDefault(); signIn(); });
    on('#getcode', 'click', function (e) { e.preventDefault(); codeEmail('', function () { googleNew(r, cred); }); });
  }

  function pickPerson(email, list) {
    h(header('', false) + '<div class="card"><h2>Who are you?</h2><p class="muted">More than one volunteer uses this email.</p>' +
      list.map(function (p) { return '<button class="btn" data-pid="' + esc(p.personId) + '">' + esc(p.first) + '</button>'; }).join('') + '<p class="err" id="msg"></p></div>' + footer());
    wireHeader();
    on('[data-pid]', 'click', function () {
      var pid = this.getAttribute('data-pid'); if (this.disabled) return; var undo = busy(this);
      memoCall('portal', { email: email, personId: pid }, JSON.stringify({ email: email, personId: pid }), dashTtl()).then(function (d) {
        saveEntry({ email: email, personId: pid, first: d.me.first, limited: true }); state.data = d; renderHome(d, false);
      }).catch(function (e) { undo(); document.getElementById('msg').textContent = e.message; });
    });
  }

  function header(first, isAdmin) {
    var list = codes(), act = (activeEntry() || {}).id;
    var pills = list.map(function (x) {
      return '<button class="pill' + (x.id === act && !state.admin && !state.adding ? ' on' : '') + '" data-code="' + esc(x.id) + '">' + esc(x.first || (x.code ? fmtCode(x.code) : x.email)) + '</button>';
    }).join('');
    // Nov 11: others on the same email (the Hub sends them only to a code sign-in): one tap adds them to this device
    var d0 = state.data || {}, have = {};
    list.forEach(function (x) { if (x.personId) have[x.personId] = 1; if (x.code) have[normCode(x.code)] = 1; });
    state.houseAdd = (!state.admin && !d0.limited && d0.house || []).filter(function (p) { return p && p.code && !have[p.personId] && !have[normCode(p.code)]; });
    pills += state.houseAdd.map(function (p, i) { return '<button class="pill add" data-house="' + i + '" title="Shares your email. Add to this device">+ ' + esc(p.first) + '</button>'; }).join('');
    pills += (list.length && !state.adding ? '<button class="pill add" id="addp" title="Add another person on this device">+ Add</button>' : '');
    var ini = String(first || '').trim().charAt(0).toUpperCase();
    return '<header><div class="hx-top"><a class="eyebrow" href="' + location.pathname + '">Edgewood Volunteer Hub</a>' + (ini ? '<div class="avatar" aria-hidden="true">' + esc(ini) + '</div>' : '') + '</div>' +
      '<div class="hello">' + (first ? 'Hi, ' + esc(first) : 'Volunteer pages') + '</div>' +
      '<div class="pills">' + pills + headerRoles(isAdmin) + '</div></header>';
  }
  /** Admin / Directory buttons: only for people the Hub says are allowed (their code's People row), or who already signed in for it on this device. */
  function headerRoles(isAdmin) {
    var d = state.data || {}, full = d && !d.limited;
    var adm = (isAdmin && full) || !!adminSess(), dir = adm || (full && d.isDir) || !!dirSess();
    return (adm ? '<button class="pill admin' + (state.admin ? ' on' : '') + '" id="adm">Admin</button>' : '') +
      (dir ? '<button class="pill admin" id="dirp">Directory</button>' : '');
  }
  function wireHeader() {
    on('.pill[data-code]', 'click', function () { state.admin = false; store(ACTIVE, this.getAttribute('data-code')); home(); });
    on('#addp', 'click', function () { state.admin = false; state.adding = true; signIn(); });
    on('.pill[data-house]', 'click', function () { var p = (state.houseAdd || [])[+this.getAttribute('data-house')]; if (!p) return; saveCode(p.code, p.first, p.personId); state.admin = false; home(); });
    on('#adm', 'click', function () { if (state.admin) { state.admin = false; renderHome(state.data, false); } else adminStart(); });
    on('#dirp', 'click', function () { dirStart(); });
  }
  function footer() {
    var help = (state.data && state.data.help) || window.HUB_HELP || '';
    if (!help || /sites\.google\.com/.test(help)) help = '/help/';   // Nov 14: the tutorials on this site (the old Google Site help page is retired)
    return '<footer>' + (help ? '<a href="' + esc(help) + '" target="_blank" rel="noopener">Help and how-to guides</a><br>' : '') +
      'Questions about shifts, stands or paperwork: <a href="mailto:' + LIAISON + '">email the IU liaison</a>.<br>' +
      'Website or technical problems: <a href="mailto:' + TECH + '">Nick Ely, tech support</a>.<br>' +
      '<a href="#" class="sharehub" style="display:inline-flex;align-items:center;gap:6px;font-weight:700;margin:4px 0">' +
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v7h-7"/></svg>' +
      'Share the Hub</a><br>' +
      '© 2026 NE Prints &amp; Design, LLC' + (ENV !== 'LIVE' ? ' · ' + esc(ENV) : '') + '</footer>';
  }
  // Nov 21 (Nick): "Share the Hub" in every footer: a QR code someone can scan off your screen, plus share / copy the link.
  // Always the public Hub address (never a personal link or the sandbox), so sharing never hands out anyone's access.
  // Dec 3 (invite promo): signed in, the same screen shares YOUR invite link (…/?ref=CODE) with a QR drawn for it.
  var INVITE_URL = '';
  function shareHub() {
    var SHARE_URL = INVITE_URL || 'https://edgewood-volunteers.github.io/', mine = !!INVITE_URL;
    var old = document.getElementById('shareov'); if (old) old.remove();
    var ov = document.createElement('div'); ov.id = 'shareov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Share the Hub');
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(7,10,18,.92);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px';
    ov.innerHTML = '<div style="background:#fff;color:#111827;border-radius:24px;padding:22px;max-width:380px;width:100%;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.5);font-family:Inter,sans-serif">' +
      '<div style="font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#b45309">Edgewood Volunteer Hub</div>' +
      '<div style="font-size:22px;font-weight:800;margin:6px 0 2px">' + (mine ? 'Be my Plus One' : 'Scan to volunteer') + '</div>' +
      '<div style="font-size:14px;color:#4b5563;margin-bottom:12px">Point a phone camera at the code.' + (mine ? ' It\'s your Plus One link: new people who sign up with it count for you.' : '') + '</div>' +
      (mine ? '<div id="shqr" style="width:100%;max-width:300px;aspect-ratio:1;margin:0 auto;display:flex;align-items:center;justify-content:center;color:#6b7280;font-size:13px">Drawing the code…</div>'
            : '<img src="' + (window.HUB_ASSETS || '') + 'qr-hub.svg" alt="QR code for edgewood-volunteers.github.io" style="width:100%;max-width:300px;aspect-ratio:1;image-rendering:pixelated;display:block;margin:0 auto">') +
      '<div style="font-size:14px;color:#4b5563;margin:10px 0 14px;word-break:break-all">' + esc(SHARE_URL.replace(/^https:\/\//, '')) + '</div>' +
      '<div style="display:flex;gap:8px">' + (navigator.share ? '<button id="shgo" style="flex:1;min-height:46px;border:0;border-radius:12px;background:#f2c230;color:#1a1300;font:700 15px Inter,sans-serif;cursor:pointer">Share link</button>' : '') +
      '<button id="shcopy" style="flex:1;min-height:46px;border:1px solid #d1d5db;border-radius:12px;background:#fff;color:#111827;font:700 15px Inter,sans-serif;cursor:pointer">Copy link</button></div>' +
      '<button id="shx" style="margin-top:10px;background:none;border:0;color:#6b7280;font:600 14px Inter,sans-serif;cursor:pointer;padding:8px">Close</button></div>';
    document.body.appendChild(ov);
    if (mine) {   // QR for the personal link; falls back to the plain Hub QR if the library can't load
      var drawQr = function () { var box = document.getElementById('shqr'); if (!box) return; try { var qr = window.qrcode(0, 'M'); qr.addData(SHARE_URL); qr.make(); box.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); var sv = box.querySelector('svg'); if (sv) { sv.style.width = '100%'; sv.style.height = '100%'; } } catch (e) { box.innerHTML = '<img src="' + (window.HUB_ASSETS || '') + 'qr-hub.svg" alt="" style="width:100%">'; } };
      if (window.qrcode) drawQr(); else { var qs = document.createElement('script'); qs.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js'; qs.onload = drawQr; qs.onerror = function () { window.qrcode = null; drawQr(); }; document.body.appendChild(qs); }
    }
    var lock = null; try { navigator.wakeLock && navigator.wakeLock.request('screen').then(function (l) { lock = l; }).catch(function () {}); } catch (e) {}
    var close = function (fromPop) { try { lock && lock.release(); } catch (e) {} ov.remove(); document.removeEventListener('keydown', esc1); if (fromPop !== true) sheetDone(close); };
    sheetOpen(close);
    var esc1 = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc1);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.getElementById('shx').onclick = close;
    var sg = document.getElementById('shgo');
    if (sg) sg.onclick = function () { navigator.share({ title: 'Edgewood Volunteer Hub', text: mine ? 'I volunteer with Edgewood at IU games — come be my Plus One! It\'s easy to sign up and you pick your own shifts:' : 'Volunteer with Edgewood at IU games, graduation and the Auditorium. Sign up here:', url: SHARE_URL }).catch(function () {}); };
    document.getElementById('shcopy').onclick = function () {
      var b = this; var done = function () { b.textContent = 'Copied!'; setTimeout(function () { b.textContent = 'Copy link'; }, 1800); };
      try { navigator.clipboard.writeText(SHARE_URL).then(done, function () { prompt('Copy this link:', SHARE_URL); }); } catch (e) { prompt('Copy this link:', SHARE_URL); }
    };
  }

  /** Dec 3 (Nick): invite promo card. Counts come from People › Invited by; a credit is earned once the new person's first shift is approved. */
  function inviteCard(iv) {   // Dec 3 (Nick): Plus One Program. C = nobody yet, D = scoreboard once they've brought someone in
    var list = iv.invited || [], n = list.length, e = iv.earned || 0;
    var K = '<div class="kicker" style="letter-spacing:.11em"><span style="color:#D97706">Plus One Program</span> ' + (n ? '🔥' : '🎺') + '</div>';
    var H2 = function (t) { return '<div style="font-size:19px;font-weight:800;line-height:1.25;margin:6px 0 8px">' + t + '</div>'; };
    var BTN = '<button class="btn primary sharehub" style="width:100%">Share my Plus One link</button>';
    if (!n) return '<div class="card">' + K + H2('Every stand runs better with one more.') +
      '<p class="small" style="margin:0 0 14px;line-height:1.5">Know someone who\'d be great at a game? Send them your link. When they work their first shift, you earn a reward. Adding family to your account counts too.</p>' + BTN + '</div>';
    var hi = function (x) { return '<span style="color:#D97706">' + x + '</span>'; };
    return '<div class="card">' + K +
      H2(e ? 'You\'ve brought in ' + hi(n) + ', and ' + hi(e) + (e === 1 ? ' has' : ' have') + ' earned you ' + (e === 1 ? 'a reward' : 'rewards') + '!'
           : 'You\'ve brought in ' + hi(n) + '! Rewards land when they work their first shift.') +
      '<div style="height:8px;border-radius:99px;background:rgba(148,163,184,.25);overflow:hidden;margin:2px 0 10px"><i style="display:block;height:100%;width:' + Math.round(100 * e / n) + '%;background:linear-gradient(90deg,#F5B700,#22C55E);border-radius:99px"></i></div>' +
      '<div class="small" style="line-height:1.7;margin-bottom:6px">' + list.map(function (x) { return x.earned ? '<span style="color:#16A34A;font-weight:700">✓</span> ' + esc(x.name) : '<span class="muted">⏳ ' + esc(x.name) + ' (waiting on a first shift)</span>'; }).join(' &nbsp;·&nbsp; ') + '</div>' +
      '<p class="small muted" style="margin:0 0 14px">Keep it going. There\'s no limit.</p>' + BTN + '</div>';
  }
  function wireFooter() {
  }

  /** Dec 16 (78): special announcements (game-wide from the liaison, stand from the lead), yellow boxes. */
  function annHtml(ann, sann) {
    var box = function (t, h) { return '<div class="annbox"><div class="annh">📣 ' + t + '</div>' + esc(h).replace(/\n/g, '<br>') + '</div>'; };
    return (ann ? box('Announcement', ann) : '') + (sann ? box('From your stand lead', sann) : '');
  }
  /** Dec 16 (78): Hub game ticket + parking on a shift tile. x.ticket = 'yes' | 'no' ('' = not a Hub game: say nothing). */
  function ticketHtml(x) {
    var h = x.ticket !== 'yes' ? '' : x.pickup   // Dec 16: tap the stub for ticket pickup info (standard from Settings, or the game's own)
      ? '<button class="tkstub tkgo" id="tkinfo"><div class="l">🎟️</div><div class="r"><b>Ticket required</b>Bring your game ticket to get in.<span class="tkmore">Ticket pickup info ›</span></div></button>'
      : '<div class="tkstub"><div class="l">🎟️</div><div class="r"><b>Ticket required</b>Bring your game ticket to get in.</div></div>';
    if (x.parking || x.pmap || x.info) h += '<div class="pkrow">' + (x.parking || x.pmap ? '<button class="pkpill" id="pkinfo">🅿️ Parking info</button>' : '') + (x.info ? '<button class="pkpill" id="evinfo">ℹ️ Event info</button>' : '') + '</div>';   // Dec 16: Event info = the game's notes
    if (x.ticket === 'no') h += '<div class="tknone">No ticket needed</div>';
    return h;
  }
  /** Parking or ticket pickup info for a game, in a sheet over the page. Text is escaped; https links become tappable. */
  function parkingSheet(x, pickup) {   // pickup: true = ticket pickup, 'info' = event info, else parking
    var old = document.getElementById('pkov'); if (old) old.remove();
    var dk = document.documentElement.classList.contains('dark'), bg = dk ? '#131C2E' : '#fff', fg = dk ? '#E2E8F0' : '#0F172A', sub = dk ? '#94A3B8' : '#64748B', box = dk ? '#0F1726' : '#F8FAFC', ln = dk ? '#93C5FD' : '#1E3A8A';
    var info = pickup === 'info'; if (info) pickup = false;
    var lnk = function (t) { return esc(t).replace(/(https:\/\/[^\s<]+[^\s<.,;:!)])/g, '<a href="$1" target="_blank" rel="noopener" style="color:' + ln + ';word-break:break-all">$1</a>'); };
    var txt = '', ul = false;   // lines starting with * - or • become a bulleted list
    String((info ? x.info : pickup ? x.pickup : x.parking) || '').replace(/\r\n/g, '\n').trim().split('\n').forEach(function (l) {
      var m = l.match(/^\s*[*\-•]\s+(.*)$/);
      if (m) { txt += (ul ? '' : '<ul style="margin:0;padding-left:20px">') + '<li style="margin:2px 0 6px">' + lnk(m[1]) + '</li>'; ul = true; }
      else { if (ul) { txt += '</ul>'; ul = false; } txt += lnk(l) + '<br>'; }
    });
    if (ul) txt += '</ul>'; txt = txt.replace(/(<br>)+$/, '');
    var pm = !info && !pickup && x.pmap && /^https:\/\//.test(x.pmap.url) ? x.pmap : null;   // Dec 16: parking map image (tap for full size)
    if (pm) txt += (txt ? '<div style="height:10px"></div>' : '') + '<a href="' + esc(pm.url) + '" target="_blank" rel="noopener"><img src="' + esc(pm.url) + '" alt="' + esc(pm.name) + '" style="display:block;width:100%;height:auto;border-radius:10px;background:#fff"></a><div style="font-size:12px;color:' + sub + ';margin-top:4px">' + esc(pm.name) + ' · tap to zoom</div>';
    var ov = document.createElement('div'); ov.id = 'pkov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', info ? 'Event info' : pickup ? 'Ticket pickup' : 'Parking info');
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.5);display:flex;align-items:flex-end;justify-content:center';
    ov.innerHTML = '<div style="background:' + bg + ';color:' + fg + ';border-radius:22px 22px 0 0;padding:10px 18px 22px;width:100%;max-width:560px;box-sizing:border-box;max-height:85vh;overflow:auto;font-family:Inter,sans-serif">' +
      '<div style="width:40px;height:5px;border-radius:9px;background:#CBD5E1;margin:0 auto 12px"></div>' +
      '<div style="font-size:18px;font-weight:700">' + (info ? 'ℹ️ Event info' : pickup ? '🎟️ Ticket pickup' : '🅿️ Parking') + '</div><div style="font-size:13px;color:' + sub + ';margin:2px 0 10px">' + esc(x.event || '') + (x.date ? ' · ' + esc(x.date) : '') + '</div>' +
      '<div style="font-size:14.5px;line-height:1.5;background:' + box + ';border-radius:12px;padding:12px;overflow-wrap:anywhere">' + txt + '</div>' +
      '<button id="pkx" style="margin-top:12px;width:100%;min-height:46px;border:0;border-radius:12px;background:' + (dk ? '#F5B700' : '#0B2545') + ';color:' + (dk ? '#0B2545' : '#fff') + ';font:700 15px Inter,sans-serif;cursor:pointer">Done</button></div>';
    document.body.appendChild(ov);
    var close = function (fromPop) { ov.remove(); document.removeEventListener('keydown', k1); if (fromPop !== true) sheetDone(close); };
    sheetOpen(close);
    var k1 = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', k1);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.getElementById('pkx').onclick = close;
  }

  function renderHome(d, asAdmin) {
    state.crewKey = null;   // leaving the My crew screen
    var me = d.me, sh = d.shifts || {}, up = sh.upcoming || [], next = up[0];
    state.page = asAdmin ? 'Portal admin view' : d.limited ? 'Portal (email)' : 'Portal (code)';
    var out = (asAdmin ? adminBar(d) : header(me.first, d.isAdmin)) + '<div class="cols">';
    if (asAdmin) out += adminCard(d);
    if (d.limited && !asAdmin) out += '<div class="card wide"><b>Signed in with your email.</b><div class="small">You can see your shifts, hours and paperwork. For your personal links (paperwork page, naming your spots, logging stand hours), enter the code from your Hub email.</div><button class="btn" id="usecode">Enter my code</button></div>';
    if (!me.active) out += '<div class="card warn wide">' + esc(me.first) + ' is not on the volunteer list right now. Signing up for a shift adds you back automatically.</div>';

    // Game day
    (d.standToday || []).forEach(function (s) {
      out += '<div class="card gameday wide"><div class="tag">' + (s.late ? esc(s.date || '') + ' · stand sheet not submitted yet' : 'Today · you\'re the stand lead') + '</div><div class="big">' + esc(s.stand) + (s.event ? ' · ' + esc(s.event) : '') + '</div>' +
        (s.link ? '<a class="btn primary" href="' + esc(toSite(s.link)) + '">Log your stand\'s hours</a>' : s.act ? '<a class="btn primary" href="' + esc(toSite(s.act)) + '">Open this stand\'s time sheet (as admin)</a>' : '<p class="small muted">' + (asAdmin ? 'Admin view hides the stand link.' : 'Your stand link is in your Hub email, or enter your code above to open it here.') + '</p>') +
        (d.techPhone ? '<a class="btn" href="' + telLink(d.techPhone, 'sms', hiText('Nick', meName(d), ' (volunteer page problem)')) + '">Page not working? Text tech support (Nick)</a>' : '') + '</div>';
    });

    // Paperwork (status first: cleared / being checked / needs attention)
    var a2Card = asAdmin ? '' : a2hsCard(), a2At = out.length;   // Dec 14 (Nick): home-screen card goes first when nothing is urgent, else under the urgent cards
    var docs = me.docs || [], miss = (me.missing || []).concat(me.permitMissing || []);
    // A document already shown as "needs a fix" also comes back as "<label> needs to be redone": count and show it once
    var fixed = docs.filter(function (x) { return x.fix; }).map(function (x) { return String(x.label || '').toLowerCase(); });
    miss = miss.filter(function (m) { var t = String(m).toLowerCase(); return !fixed.some(function (l) { return l && t.indexOf(l) === 0 && /redone|fix/.test(t); }); });
    var bad = miss.length + docs.filter(function (x) { return x.fix || (x.days != null && x.days < 30); }).length;
    var pend = docs.some(function (x) { return x.pending; });
    var lastExp = docs.map(function (x) { return x.exp; }).filter(Boolean)[0] || '';
    var stIco = bad ? 'bad' : pend ? 'wait' : 'good';
    var stTitle = bad ? bad + (bad > 1 ? ' things need' : ' thing needs') + ' attention' : pend ? 'Paperwork received' : 'You\'re cleared to work';
    var stSub = bad ? 'Fix these before your next shift.' : pend ? 'The liaison is checking it now.' : (lastExp ? 'Good through ' + esc(lastExp) : 'Everything is on file.');
    out += '<div class="card"><div class="status"><div class="ico ' + stIco + '">' + ICON[stIco === 'good' ? 'ok' : stIco] + '</div>' +
      '<div><div class="kicker">Paperwork</div><div class="st-title">' + stTitle + '</div><div class="st-sub">' + stSub + '</div></div></div><ul class="docs">';
    docs.forEach(function (x) {
      var warn = x.fix || (x.days != null && x.days < 30);
      out += '<li><span class="nm">' + (warn ? ICON.sBad : ICON.sOk) + esc(x.label) + '</span><span>' +
        (x.pending ? '<span class="tagp">being checked</span>' : '<span class="' + (warn ? 'err' : 'muted') + ' small">' + (x.fix ? (x.rejected ? 'not accepted' : 'needs a fix') : x.exp ? 'to ' + esc(x.exp) : '') + '</span>') + '</span>' +
        (x.fix && x.reason ? '<div class="small err" style="flex-basis:100%;margin:2px 0 0 22px">Why: ' + esc(x.reason) + '</div>' : '') + '</li>';
    });
    miss.forEach(function (m) { out += '<li><span class="nm">' + ICON.sBad + esc(m) + '</span></li>'; });
    // Nov 12: people kept trying to upload the ATC application/receipt. The permit itself comes by email after the ATC approves it.
    var atcDue = miss.some(function (m) { return /atc permit/i.test(m); });
    var atcNote = atcDue ? '<div style="background:#FEF3C7;border:2px solid #F59E0B;border-radius:10px;padding:10px 12px;margin:10px 0;color:#78350F">' +
      '<b>⏳ ATC permit: it comes by email, and not right away.</b> <span class="small">(Only needed for alcohol spots.)</span><div class="small" style="margin-top:4px">After you apply, the ATC reviews your application and emails your permit once it\'s approved. That can take a few days. ' +
      'Upload the permit from that email (the full page or the wallet card). The application or payment receipt isn\'t the permit.</div></div>' : '';
    // Levy packet missing, needing a fix or expiring soon: offer to sign it online (needs a code on this device, not an email sign-in)
    var levyDue = miss.some(function (m) { return /levy packet/i.test(m); }) || docs.some(function (x) { return /levy packet/i.test(x.label) && !x.pending && (x.fix || (x.days != null && x.days < 30)); });
    var levyBtn = !asAdmin && !d.limited && levyDue && d.levyMode !== 'upload' && (activeEntry() || {}).code ? '<a class="btn primary" href="?view=levy">Sign the Levy packet online</a>' : '';
    // Minor release missing, needing a fix or expiring soon: sign it online with a parent (same device or a link for them)
    var relDue = miss.some(function (m) { return /minor release/i.test(m); }) || docs.some(function (x) { return /minor release/i.test(x.label) && !x.pending && (x.fix || (x.days != null && x.days < 30)); });
    var relBtn = !asAdmin && !d.limited && relDue && d.relMode !== 'upload' && (activeEntry() || {}).code ? '<a class="btn' + (!levyBtn ? ' primary' : '') + '" href="?view=release">Sign the minor release online</a>' : '';
    out += '</ul>' + atcNote + levyBtn + relBtn + (!asAdmin && d.links.upload && bad ? '<a class="btn' + (!levyBtn && !relBtn ? ' primary' : '') + '" href="' + esc(toSite(d.links.upload)) + '">Upload paperwork</a>' : '') + '</div>';
    // Spots needing names
    (d.spots || []).forEach(function (s) {
      out += '<div class="card warn"><b>' + esc(s.date) + (s.event ? ' · ' + esc(s.event) : '') + '</b><div class="small">Spots under your name still need a name for who\'s working them.</div>' +
        (s.link ? '<a class="btn primary" href="' + esc(toSite(s.link)) + '">Name my spots</a>' : s.act ? '<a class="btn primary" href="' + esc(toSite(s.act)) + '">Name spots for them (as admin)</a>' : (asAdmin ? '' : '<div class="small muted">Use the link in your Hub email, or enter your code to open it here.</div>')) + '</div>';
    });

    if (a2Card) { if (d.standToday && d.standToday.length || bad || (d.spots || []).length) out += a2Card; else out = out.slice(0, a2At) + a2Card + out.slice(a2At); }

    // Next shift
    out += '<div class="card' + (next && next.ticket === 'yes' ? ' hastk' : '') + '">' + (next && next.ticket === 'yes' ? '<div class="tkflag">🎟️ TICKET</div>' : '') + '<div class="kicker">' + (next ? 'Your next shift' : 'Shifts') + '</div>';
    if (!next) out += '<p class="muted" style="margin:8px 0 0">No upcoming shifts yet.</p>';
    else {
      var nd = next.t ? new Date(next.t) : null;
      out += '<div class="shift">' + (nd ? '<div class="dtile"><div class="dw">' + ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][nd.getDay()] + '</div><div class="dd">' + nd.getDate() + '</div></div>' : '') +
        '<div><div class="ev">' + esc(next.event || next.date) + '</div><div class="ev-sub">' + esc(nd ? next.date : '') + (nd && next.stand ? ' · ' : '') + esc(next.stand || '') + '</div>' +
        (next.start ? '<div class="ev-sub">' + esc(next.start) + (next.end ? ' – ' + esc(next.end) : '') + '</div>' : '') + '</div></div>';
      out += annHtml(next.ann, next.sann) + ticketHtml(next);   // Dec 16 (78): ticket stub / no ticket line, Parking info pill
      if (next.spot) out += '<div class="note" style="background:#e0f2fe;color:#0c4a6e;border-radius:8px;padding:8px 10px;margin-top:8px">Your location: <b>' + esc(next.spot) + '</b></div>';   // Dec 10: spot within the stand (75)
      if (next.moved) out += '<div class="note" style="background:#fef3c7;color:#7c2d12;border-radius:8px;padding:8px 10px;margin-top:8px"><b>Stand moved:</b> was ' + esc(next.moved.from) + ', now <b>' + esc(next.moved.to) + '</b>. Same shift, just report to ' + esc(next.moved.to) + '.</div>';   // Dec 2: stand renamed (59)
      if (next.youLead) out += '<div class="lead"><span><b>' + (next.youCoLead ? 'You\'re the co-lead' + (next.lead ? ' with ' + esc(next.lead) : '') + '.' : 'You\'re the stand lead.') + '</b>' + fillHtml(next.fill) + '</span></div>';
      else if (next.lead) {
        out += '<div class="lead"><span><span class="muted small">Stand lead</span><br><b>' + esc(next.lead) + '</b></span>';
        if (next.leadPhone) out += '<span class="acts"><a class="light" href="' + telLink(next.leadPhone) + '">Call</a><a href="' + telLink(next.leadPhone, 'sms', hiText(next.lead, meName(d), ', on your ' + (next.stand || 'stand') + ' crew for ' + (next.date || 'the game'))) + '">Text</a></span>';
        else if (next.phoneLater) out += '<span class="muted small" style="text-align:right">Call/text shows<br>' + esc(sh.showH || 48) + ' h before</span>';
        out += '</div>';
      }
      if (sh.callH && next.youLead) out += '<div class="note">Your crew calls or texts you if they\'re running late within ' + esc(sh.callH) + ' hours of the shift. Can\'t make it yourself? Contact the IU liaison right away. Please clock in no more than ' + esc(sh.early || 15) + ' minutes early.</div>';   // Dec 1 (Nick): the lead isn't told to call the lead
      else if (sh.callH) out += '<div class="note">Running late or can\'t make it within ' + esc(sh.callH) + ' hours of your shift? Call or text your stand lead. Please clock in no more than ' + esc(sh.early || 15) + ' minutes early.</div>';
    }
    if (next && next.key && !asAdmin) out += '<button class="btn' + (next.youLead ? ' primary' : '') + '" id="nextman">' + (next.youLead ? 'My crew: stand roster, call or text' : 'Who\'s on my stand · hand off · drop') + '</button>';   // Dec 1 (Nick): leads get a roster button
    if (up.length || (sh.rows || []).length) out += '<button class="btn" id="cal">' + ICON.cal + 'See all my shifts (' + up.length + ' upcoming)</button>';
    out += '</div>';

    // Open spots
    out += '<div class="card cta"><div><div class="t">' + (next ? 'Pick up another shift' : 'Find a shift') + '</div><div class="s">Tap an open spot and you\'re on.</div></div><a class="go" href="?view=coverage">Open spots</a></div>';

    // Hours, split by the student each shift credited
    var byStud = {}, order = [];
    (sh.rows || []).forEach(function (x) { var k = x.student || ''; if (!k) return; if (!(k in byStud)) { byStud[k] = 0; order.push(k); } byStud[k] += Number(x.hours) || 0; });
    var tot = order.reduce(function (a, k) { return a + byStud[k]; }, 0), COL = ['#0B2545', '#F5B700', '#3B82F6', '#14B8A6', '#94A3B8'];
    var studs = (sh.students || []).map(function (s) { return esc(s.name); }).join(', ');
    // Nov 14 (Nick): 2+ students and more than one volunteer = the card shows the family total by student; your hours sit beside it.
    var fs = (sh.students || []).filter(function (s) { return Number(s.hours) > 0; }).sort(function (a, b) { return b.hours - a.hours; });
    var fam = fs.length >= 2 && Number(sh.famPeople) > 1;
    out += '<div class="card"><div class="row" style="margin:0"><span class="kicker">Hours this season</span><span class="small muted">' + esc(sh.shifts || 0) + ' game' + (Number(sh.shifts) === 1 ? '' : 's') + '</span></div>';
    if (fam) {
      var ft = Math.round(fs.reduce(function (a, s) { return a + Number(s.hours); }, 0) * 100) / 100, allUnpaid = fs.every(function (s) { return Number(s.unpaid) === Number(s.hours); });
      out += '<div class="famtop"><div><div class="hrs" style="margin:0"><span class="n">' + esc(ft) + '</span></div><div class="small muted">Your ' + fs.length + ' students, ' + esc(sh.famPeople) + ' volunteers</div></div>' +
        '<div class="you"><div class="n2">' + esc(sh.hours || 0) + '</div><div class="small muted">Your hours</div></div></div>';
      out += '<div class="bar fam">' + fs.map(function (s, i) { return '<div style="width:' + (100 * s.hours / ft).toFixed(1) + '%;background:' + COL[i % COL.length] + '"></div>'; }).join('') + '</div>';
      out += '<div class="famrows">' + fs.map(function (s, i) {
        var mineH = Math.round((byStud[s.name] || 0) * 100) / 100, n = Number(s.people) || 1, u = Math.round(Number(s.unpaid) * 100) / 100;
        return '<div class="frow"><div><div class="fn"><i style="background:' + COL[i % COL.length] + '"></i>' + esc(s.name) + '</div>' +
          '<div class="small muted fs">' + (mineH ? 'You ' + esc(mineH) + ' · ' : '') + esc(n) + (n === 1 ? ' volunteer' : ' volunteers') + (!allUnpaid && u ? ' · ' + esc(u) + ' not paid' : '') + '</div></div>' +
          '<div class="ft">' + esc(Math.round(Number(s.hours) * 100) / 100) + '</div></div>';
      }).join('') + '</div>';
      if (allUnpaid) out += '<div class="small muted" style="margin-top:8px">None paid out yet</div>';
    } else {
      out += '<div class="hrs"><span class="n">' + esc(sh.hours || 0) + '</span><span class="small muted" style="font-weight:600">hours</span></div>';
      if (tot > 0) {
        out += '<div class="bar">' + order.map(function (k, i) { return '<div style="width:' + (100 * byStud[k] / tot).toFixed(1) + '%;background:' + COL[i % COL.length] + '"></div>'; }).join('') + '</div>' +
          '<div class="legend">' + order.map(function (k, i) { return '<span><i style="background:' + COL[i % COL.length] + '"></i>' + esc(k) + ' <b>' + esc(Math.round(byStud[k] * 100) / 100) + '</b></span>'; }).join('') + '</div>';
      } else out += '<div class="small muted" style="margin-top:8px">Credited to: ' + (studs || '—') + (sh.unpaid ? ' · ' + esc(sh.unpaid) + ' not paid out yet' : '') + '</div>';
      // Student totals from everyone credited to them (families split shifts). Restored Nov 11: the old My shifts page had this per student.
      fs.forEach(function (s) {
        var n = Number(s.people) || 1, h = Math.round(Number(s.hours) * 100) / 100, u = Math.round(Number(s.unpaid) * 100) / 100;
        out += '<div class="stutot" style="margin-top:8px;padding:8px 10px;border:1px solid #e5e7eb;border-radius:8px"><b>' + esc(s.name) + '\u2019s total from everyone: ' + esc(h) + ' hours</b>' +
          '<div class="small muted">' + (u ? esc(u) + ' not paid out yet · ' : '') + 'from ' + esc(n) + (n === 1 ? ' volunteer' : ' volunteers') + '</div></div>';
      });
      if (sh.unpaid && tot > 0) out += '<div class="small muted" style="margin-top:6px">' + esc(sh.unpaid) + ' not paid out yet</div>';
    }
    // Pending review: the whole family's (anyone's shifts credited to one of these students, plus yours); yours underneath.
    var pq = (sh.pending || []).concat(sh.awaiting || []), pH = pq.reduce(function (a, x) { return a + (Number(x.hours) || 0); }, 0);
    var fp = sh.famPending || { hours: 0, shifts: 0 }, aw = (sh.awaiting || []), awH = aw.reduce(function (a, x) { return a + (Number(x.hours) || 0); }, 0);
    var fH = Math.round(((Number(fp.hours) || 0) + awH) * 100) / 100, fN = (Number(fp.shifts) || 0) + aw.length, more = Number(sh.hours) ? ' more' : '';
    var pl = function (n) { return n + ' shift' + (n === 1 ? '' : 's'); }, plm = function (n) { return n + more + ' shift' + (n === 1 ? '' : 's'); }, hr = function (h) { h = Math.round(h * 100) / 100; return esc(h) + more + ' hour' + (h === 1 ? '' : 's'); };
    // Nov 15: flagged lines come without hours (review: true) and aren't in the hour totals; say how many are still being checked.
    // Dec 14 (Nick): "1 shift more pending review / 1 shift being checked" read twice. When none of the count has hours yet, say it once
    // ("1 more shift pending review. Its hours show once approved."); otherwise say how many of them are still being checked.
    var chk = function (n, all, hasH) {
      if (!n) return '';
      if (!hasH && n >= all) return '. <span class="small">' + (n === 1 ? 'Its' : 'Their') + ' hours show once approved.</span>';
      return '<br><span class="small">' + (n === 1 ? '1 of them is being checked; its hours show' : n + ' of them are being checked; their hours show') + ' once approved.</span>';
    }, myRv = pq.filter(function (x) { return x.review; }).length;
    if (fN > pq.length) {
      out += '<div class="pend"><span class="dot"></span><span><b>' + (fH ? hr(fH) : plm(fN)) + '</b> pending review' + (fH ? ' <span class="muted">(' + pl(fN) + ')</span>' : '') +
        (pq.length ? '<br><span class="small">Yours: ' + (pH ? esc(Math.round(pH * 100) / 100) + ' (' + pl(pq.length) + ')' : pl(pq.length)) + '</span>' : '') + chk(Number(fp.review) || 0, fN, !!fH || pq.length > 0) + '</span></div>';
    } else if (pq.length) out += '<div class="pend"><span class="dot"></span><span><b>' + (pH ? hr(pH) : plm(pq.length)) + '</b> pending review' +
      (pH ? ' <span class="muted">(' + pl(pq.length) + ')</span>' : '') + chk(myRv, pq.length, !!pH) + '</span></div>';
    out += '</div>';

    if (!asAdmin) out += gLinkCard(d);
    INVITE_URL = (!asAdmin && d.invite && d.invite.link) ? d.invite.link : '';
    if (INVITE_URL) out += inviteCard(d.invite);
    // Quick links
    out += '<div class="card links">' +
      '<button class="li" id="hist"><span class="l">' + ICON.clock + 'Hours history</span>' + ICON.chev + '</button>' +
      (!asAdmin && d.links.upload ? '<a class="li" href="' + esc(toSite(d.links.upload)) + '"><span class="l">' + ICON.user + 'Update my info &amp; paperwork</span>' + ICON.chev + '</a>' : '') +
      '<a class="li" href="mailto:' + LIAISON + '"><span class="l">' + ICON.mail + 'Contact the liaison</span>' + ICON.chev + '</a></div>';

    out += '</div>';
    if (!asAdmin) out += '<div class="center small"><a href="#" id="manage">Sign-ins &amp; my data on this device</a></div>';
    out += footer();
    h(out);
    if (!asAdmin) wireHeader(); else { wireAdminBar(); toolPersonWire(d.adminView || {}); }
    on('#cal', 'click', function () { calendar(d, asAdmin); });
    on('#pkinfo', 'click', function () { parkingSheet(next); });   // 78
    on('#tkinfo', 'click', function () { parkingSheet(next, true); });
    on('#evinfo', 'click', function () { parkingSheet(next, 'info'); });
    on('#nextman', 'click', function () { var nt = new Date(next.t); state.cal = new Date(nt.getFullYear(), nt.getMonth(), 1); state.crewKey = next.key; calendar(d, asAdmin); });   // Dec 2 (Nick): My crew is its own screen
    on('#hist', 'click', function () { history_(d, asAdmin); });
    on('#manage', 'click', function (e) { e.preventDefault(); manageDevice(d); });
    if (!asAdmin) { a2hsWire(); gLinkWire(); }
    on('#usecode', 'click', function () { signIn(); });
  }

  /** Nov 14 (Nick): "Forget me", "Forget everyone" and "Leave the volunteer list" moved off the dashboard to their own screen,
   *  each with an in-page confirm (no browser pop-ups). Forgetting also wipes the remembered pages, so nobody else's dashboard stays in memory. */
  function manageDevice(d) {
    state.page = 'Dashboard (manage device)';
    var en = activeEntry() || {}, list = codes(), nm = esc(en.first || 'this person');
    var nameOf = function (x) { return esc(x.first || (x.code ? fmtCode(x.code) : x.email)); };
    var gl = list.filter(function (x) { return x.g; });
    var ask = function (id, q, yes) {
      return '<div class="confirm" id="' + id + 'c" hidden style="margin-top:10px;padding:10px 12px;border:1px solid #e0b4a8;border-radius:10px;background:#fff6f3"><p style="margin-top:0"><b>' + q + '</b></p>' +
        '<button class="btn danger" id="' + id + 'y">' + yes + '</button> <button class="btn" data-no="' + id + '">Cancel</button></div>';
    };
    var rows = list.map(function (x, i) {
      var n = nameOf(x);
      return '<div class="fgrow" style="padding:10px 0;border-top:' + (i ? '1px solid #e6ebf1' : '0') + '">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px"><b style="font-size:17px">' + n + '</b>' +
        '<button class="btn sm" id="f' + i + '" style="width:auto;margin:0">Forget ' + n + '</button></div>' +
        ask('f' + i, 'Forget ' + n + ' on this device?', 'Yes, forget ' + n) + '</div>';
    }).join('');
    h(header(en.first, false) +
      '<div class="card"><button class="btn sm" id="mback">← Back to my dashboard</button>' +
      '<h2 style="margin-top:12px">Sign-ins &amp; my data</h2>' +
      '<p class="muted small">Forgetting someone removes them from this phone or computer only. Nothing changes in the Hub. To get back in, use the code from your Hub email or your email address.</p></div>' +
      '<div class="card"><h3>Saved on this device</h3>' + rows +
      (list.length > 1 ? '<div style="padding-top:12px;border-top:1px solid #e6ebf1"><button class="btn" id="fa">Forget everyone (' + list.length + ')</button>' +
        '<p class="muted small" style="margin:6px 0 0">Use this on a shared or borrowed device.</p>' +
        ask('fa', 'Forget all ' + list.length + ' people on this device?', 'Yes, forget everyone') + '</div>' : '') +
      '<p class="small" style="margin:10px 0 0;padding:10px 12px;border-radius:10px;background:#eef3fb">' +
        (gl.length ? '<b>Signed in with Google:</b> ' + gl.map(nameOf).join(', ') + '. ' : '<b>Signed in with Google?</b> ') +
        'Signing in with Google again brings back everyone on that Google account. On a shared device, also sign out of Google in this browser.' +
        '<br><a class="btn sm" href="https://accounts.google.com/Logout" target="_blank" rel="noopener" style="margin-top:8px;display:inline-block;width:auto">Sign out of Google</a>' +
        '<br><span class="muted">This signs this browser out of every Google account (Gmail too).</span></p>' + '</div>' +
      gLinkCard(d, true) +
      (window.__hubTheme ? '<div class="card"><h3>Appearance</h3><p class="muted small" style="margin:0 0 8px">Light or dark, on this device only.</p>' +
        '<div style="display:flex;gap:6px">' + [['auto', 'Match phone'], ['light', 'Light'], ['dark', 'Dark']].map(function (o) {
          return '<button class="btn sm thm" data-t="' + o[0] + '" style="flex:1">' + o[1] + '</button>'; }).join('') + '</div></div>' : '') +
      '<div class="card"><h3>Leave the volunteer list</h3>' +
      '<p class="muted small">Stops Hub emails about shifts and paperwork. You pick who leaves on the next screen.</p>' +
      '<button class="btn" id="lv">Leave the volunteer list…</button></div>' + footer());
    wireHeader(); gLinkWire();
    var show = function (id) {
      Array.prototype.forEach.call(root.querySelectorAll('.confirm'), function (c) { c.hidden = true; });
      var c = document.getElementById(id + 'c'); c.hidden = false; c.scrollIntoView({ block: 'nearest' });
    };
    on('#mback', 'click', function () { renderHome(d, false); });
    var thmMark = function () { var t = window.__hubTheme(); Array.prototype.forEach.call(root.querySelectorAll('.thm'), function (x) { x.classList.toggle('primary', x.getAttribute('data-t') === t); }); };
    if (window.__hubTheme) { thmMark(); on('.thm', 'click', function () { window.__hubTheme(this.getAttribute('data-t')); thmMark(); }); }
    on('[data-no]', 'click', function () { document.getElementById(this.getAttribute('data-no') + 'c').hidden = true; });
    list.forEach(function (x, i) {
      on('#f' + i, 'click', function () { show('f' + i); });
      on('#f' + i + 'y', 'click', function () {
        homeC(true); dropEntry(x.id);
        if (!codes().length) return home();          // nobody left: sign-in screen
        if (x.id === en.id) return home();           // forgot the person on screen: open the next one
        manageDevice(d);                             // forgot someone else: stay here
      });
    });
    on('#fa', 'click', function () { show('fa'); });
    on('#fay', 'click', function () {
      homeC(true); try { localStorage.removeItem(KEY); localStorage.removeItem(ACTIVE); } catch (x) {}
      try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect(); } catch (x) {}   // Google won't pick an account on its own next time
      home();
    });
    on('#lv', 'click', function () { leaveFlow(en.code ? { code: en.code } : { email: en.email }, function () { manageDevice(d); }); });
  }

  // ---------- calendar of my shifts
  function calendar(d, asAdmin) {
    var sh = d.shifts || {}, items = [];
    (sh.upcoming || []).forEach(function (x) { items.push({ t: x.t, label: (x.stand || '') + (x.start ? ' ' + x.start : ''), up: true, x: x }); });
    (sh.rows || []).forEach(function (x) { if (x.t) items.push({ t: x.t, label: (x.stand || '') + ' ' + (x.hours || 0) + 'h', up: false, x: x }); });
    var first = items.length ? new Date(Math.min.apply(null, items.filter(function (i) { return i.up; }).map(function (i) { return i.t; }).concat([Date.now()]))) : new Date();
    var m = state.cal || new Date(first.getFullYear(), first.getMonth(), 1);
    state.cal = m;
    var y = m.getFullYear(), mo = m.getMonth(), start = new Date(y, mo, 1), pad = start.getDay(), days = new Date(y, mo + 1, 0).getDate();
    var byDay = {}; items.forEach(function (i) { (byDay[dayKey(i.t)] = byDay[dayKey(i.t)] || []).push(i); });
    var cells = '';
    for (var b = 0; b < pad; b++) cells += '<div class="cell empty"></div>';
    for (var dd = 1; dd <= days; dd++) {
      var k = y + '-' + (mo + 1) + '-' + dd, list = byDay[k] || [], today = k === dayKey(Date.now());
      cells += '<div class="cell' + (today ? ' today' : '') + '"><div class="dn">' + dd + '</div>' + list.map(function (i, n) {
        return '<button class="chip' + (i.up ? '' : ' past') + '" data-k="' + k + '" data-n="' + n + '">' + esc(i.label) + '</button>';
      }).join('') + '</div>';
    }
    var name = m.toLocaleString(undefined, { month: 'long', year: 'numeric' });
    // Dec 1, 2026 (Nick): Calendar / List switch; the choice is remembered on this device.
    var asList = false; try { asList = localStorage.getItem('hubCalView') === 'list'; } catch (e) {}
    var seg = '<span style="display:inline-flex;gap:4px"><button class="btn sm' + (asList ? '' : ' primary') + '" id="vcal">Calendar</button><button class="btn sm' + (asList ? ' primary' : '') + '" id="vlist">List</button></span>';
    var listHtml = '';
    if (asList) {
      var ups = items.filter(function (i) { return i.up; }).sort(function (a, b) { return a.t - b.t; }), past = items.filter(function (i) { return !i.up; }).sort(function (a, b) { return b.t - a.t; });
      var li = function (i) { var x = i.x, k = dayKey(i.t), n = (byDay[k] || []).indexOf(i);
        return '<button class="chip' + (i.up ? '' : ' past') + '" data-k="' + k + '" data-n="' + n + '" style="display:block;width:100%;text-align:left;margin:6px 0;padding:10px 12px;white-space:normal">' +
          '<b>' + esc(x.date || new Date(i.t).toLocaleDateString()) + '</b>' + (x.event ? ' · ' + esc(x.event) : '') + '<br><span class="small">' + esc(x.stand || '') +
          (i.up ? (x.start ? ' · ' + esc(x.start) + (x.end ? '–' + esc(x.end) : '') : '') : ' · ' + esc(String(x.hours || 0)) + ' h') + '</span></button>'; };
      listHtml = '<h3 style="margin:10px 0 4px">Upcoming (' + ups.length + ')</h3>' + (ups.length ? ups.map(li).join('') : '<p class="small muted">No upcoming shifts.</p>') +
        (past.length ? '<h3 style="margin:14px 0 4px">Worked</h3>' + past.slice(0, 20).map(li).join('') + (past.length > 20 ? '<p class="small muted">Showing the last 20.</p>' : '') : '');
    }
    var crewIt = state.crewKey ? items.filter(function (i) { return i.up && i.x.key === state.crewKey; })[0] : null;
    if (state.crewKey && !crewIt) state.crewKey = null;   // the shift is gone (dropped / handed off): show My shifts
    if (crewIt) {   // Dec 2 (Nick): My crew / my next shift on its own screen, not under the shifts list
      h((asAdmin ? adminBar(state.adminData) : header(d.me.first, d.isAdmin)) +
        '<div class="card calcard"><div class="row"><button class="btn sm" id="back">← Back</button><b>' + (crewIt.x.youLead ? 'My crew' : 'My shift') + '</b><span></span></div><div id="det"></div>' +
        '<button class="btn" id="allsh" style="margin-top:10px">See all my shifts</button></div>' + footer());
      if (!asAdmin) wireHeader(); else wireAdminBar();
      on('#back', 'click', function () { state.cal = null; renderHome(d, asAdmin); });
      on('#allsh', 'click', function () { state.crewKey = null; calendar(d, asAdmin); });
      showDet(crewIt);
      return;
    }
    h((asAdmin ? adminBar(state.adminData) : header(d.me.first, d.isAdmin)) +
      '<div class="card calcard"><div class="row"><button class="btn sm" id="back">← Back</button><b>My shifts</b>' + seg + '</div>' +
      (asList ? '<div id="det"></div>' + listHtml + '<p class="small muted">Tap a shift for details.</p>' :
      '<div class="row"><button class="btn sm" id="prev">‹</button><b>' + esc(name) + '</b><button class="btn sm" id="next">›</button></div>' +
      '<div class="cal"><div class="wd">Sun</div><div class="wd">Mon</div><div class="wd">Tue</div><div class="wd">Wed</div><div class="wd">Thu</div><div class="wd">Fri</div><div class="wd">Sat</div>' + cells + '</div>' +
      '<p class="small muted">Blue = upcoming · grey = worked. Tap a shift for details.</p><div id="det"></div>') + '</div>' + footer());
    on('#vcal', 'click', function () { try { localStorage.setItem('hubCalView', 'cal'); } catch (e) {} calendar(d, asAdmin); });
    on('#vlist', 'click', function () { try { localStorage.setItem('hubCalView', 'list'); } catch (e) {} calendar(d, asAdmin); });
    if (!asAdmin) wireHeader(); else wireAdminBar();
    on('#back', 'click', function () { state.cal = null; renderHome(d, asAdmin); });
    on('#prev', 'click', function () { state.cal = new Date(y, mo - 1, 1); calendar(d, asAdmin); });
    on('#next', 'click', function () { state.cal = new Date(y, mo + 1, 1); calendar(d, asAdmin); });
    on('.chip', 'click', function () { showDet(byDay[this.getAttribute('data-k')][+this.getAttribute('data-n')]); });
    if (state.calOpen) { var want = state.calOpen; state.calOpen = null; items.forEach(function (i) { if (i.up && i.x.key === want) showDet(i); }); }
    function showDet(i) {
      var x = i.x, o = '<div class="card inner"><b>' + esc(x.date) + (x.event ? ' · ' + esc(x.event) : '') + '</b><div>' + esc(x.stand) + '</div>';
      if (i.up) {
        o += '<div>' + esc(x.start || '') + (x.end ? '–' + esc(x.end) : '') + '</div>';
        if (x.spot) o += '<div>Your location: <b>' + esc(x.spot) + '</b></div>';   // Dec 10 (75)
        o += '<div id="xann">' + annHtml(x.ann, x.sann) + '</div>';   // Dec 16 (78): special announcements (the crew load refreshes them)
        // Dec 18 (Nick): add this shift to a calendar. Google's link works on phones; iPhone / Mac / Outlook subscribes to all their shifts (updates on its own).
        if (x.gcal) o += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><a class="btn sm" style="margin-top:0" href="' + esc(x.gcal) + '" target="_blank" rel="noopener">' + ICON.cal + 'Add to Google Calendar</a>' +
          (sh.cal && sh.cal.webcal ? '<a class="btn sm" style="margin-top:0" href="' + esc(sh.cal.webcal) + '">' + ICON.cal + 'iPhone / Mac / Outlook</a>' : '') + '</div>' +
          (x.req ? '<div class="small muted">Adds the time you\'re on now. If your time request is approved, change the event (iPhone / Mac / Outlook updates on its own).</div>' : '');
        if (x.youCoLead) o += '<div class="small">You\'re the <b>co-lead</b>: same access as the stand lead' + (x.lead ? ' (' + esc(x.lead) + ')' : '') + '.</div>';
        else if (x.youLead) o += '<div class="small">You\'re the stand lead.' + (x.coLead ? ' Co-lead: ' + esc(x.coLead) + '.' : '') + '</div>';
        else if (x.lead) o += '<div class="small">Stand lead: ' + esc(x.lead) + (x.leadPhone ? ' · <a href="' + telLink(x.leadPhone) + '">Call</a> · <a href="' + telLink(x.leadPhone, 'sms', hiText(x.lead, meName(d), ', on your ' + (x.stand || 'stand') + ' crew for ' + (x.date || 'the game'))) + '">Text</a>' : x.phoneLater ? ' <span class="muted">(call/text show closer to the shift)</span>' : '') + '</div>';
      } else {
        o += '<div>' + esc(x.start || '') + (x.end ? '–' + esc(x.end) : '') + ' · ' + esc(x.hours) + ' hours' + (x.student ? ' · credited to ' + esc(x.student) : '') + '</div><div class="small muted">' + esc(x.status || '') + '</div>';
      }
      var act = i.up && x.key && !asAdmin;
      var noDrop = x.state === 'locked' || x.dropLocked;
      if (act && x.hub) o += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn sm" id="xhand">Hand off</button>' + (noDrop ? '<button class="btn sm" disabled style="opacity:.5;cursor:not-allowed"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-1px;margin-right:4px"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Drop my spot</button>' : '<button class="btn sm" id="xdrop">Drop my spot</button>') + '</div><div id="xact">' + (noDrop ? '<p class="small" style="font-weight:bold;color:#b45309">' + (x.state === 'locked' ? 'Sign-up is closed' : 'Too close to the game') + ' to drop your spot. Can\'t make it? Use Hand off, or tell the IU Liaison.</p>' : '') + '</div>';
      // Dec 2 (Nick): ask for a different time (later start / earlier end); the stand lead, co-lead or an admin approves it.
      if (act && x.hub && x.slotStart) o += x.req ? '<div id="xreq" style="border:1px solid #fcd34d;background:#fffbeb;border-radius:10px;padding:8px 10px;margin-top:8px"><b>You asked for ' + esc(x.req) + '</b> <span class="small muted">(waiting for your stand lead)</span>' +
          (x.reqNote ? '<div class="small">' + esc(x.reqNote) + '</div>' : '') + '<div class="small">Until it\'s approved you\'re on ' + esc(x.slotStart) + '–' + esc(x.slotEnd) + '.</div><button class="btn sm" id="xreqno" style="margin-top:6px">Withdraw request</button><p class="err" id="xreqmsg"></p></div>'
        : '<div id="xreq" style="margin-top:6px"><button class="btn sm" id="xreqgo">' + (x.custom ? 'Ask for a different time' : 'Request a different time') + '</button></div>';
      if (act) o += '<div id="crew" class="small muted" style="margin-top:10px">Loading who\'s working…</div>';
      var det = document.getElementById('det'); det.innerHTML = o + '</div>'; det.scrollIntoView({ behavior: 'smooth', block: asList ? 'start' : 'nearest' });
      if (!act) return;
      var me = activeEntry(), rq = function (b) { return Object.assign(reqOf(me), b); };
      var loadCrew = function () { call('myCrew', rq({ key: x.key })).then(function (r) { var c = document.getElementById('crew'); if (c) { c.className = ''; c.innerHTML = crewHtml(r); wireCrew(r, x.key, rq, loadCrew); } })
        .catch(function (e) { var c = document.getElementById('crew'); if (c) c.textContent = e.message; }); };
      loadCrew();
      on('#xreqgo', 'click', function () {
        var box = document.getElementById('xreq');
        box.innerHTML = '<div style="border:1px solid #fcd34d;background:#fffbeb;color:#1f2937;border-radius:10px;padding:10px;margin-top:8px"><b>Request a different time</b>' +
          '<p class="small" style="margin:4px 0;color:#4b5563">The shift is ' + esc(x.slotStart) + '–' + esc(x.slotEnd) + '. You can ask to start later and/or leave earlier. Your stand lead (or co-lead) approves it; until then you\'re on the regular time.</p>' +
          '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label class="small">Get there <input type="time" id="rqs" value="' + esc(to24(x.start || x.slotStart)) + '" style="width:auto"></label>' +
          '<label class="small">Leave <input type="time" id="rqe" value="' + esc(to24(x.end || x.slotEnd)) + '" style="width:auto"></label></div>' +
          '<input id="rqw" placeholder="Why (e.g. work until 5, can be there by 5:45)">' +
          '<div style="display:flex;gap:8px;margin-top:6px"><button class="btn primary sm" id="rqgo">Send request</button><button class="btn sm" id="rqno">Cancel</button></div><p class="err" id="xreqmsg"></p></div>';
        on('#rqno', 'click', function () { state.calOpen = x.key; calendar(d, asAdmin); });
        on('#rqgo', 'click', function () {
          var b = this; b.disabled = true; b.textContent = 'Sending…';
          call('myTimeReq', rq({ key: x.key, start: document.getElementById('rqs').value, end: document.getElementById('rqe').value, reason: document.getElementById('rqw').value }))
            .then(function (r) { homeC(true); box.innerHTML = '<p style="color:#1e7e34;font-weight:bold">' + esc(r.text) + '</p>'; setTimeout(function () { state.cal = null; state.calOpen = x.key; home(); }, 2600); })
            .catch(function (e) { b.disabled = false; b.textContent = 'Send request'; document.getElementById('xreqmsg').textContent = e.message; });
        });
      });
      on('#xreqno', 'click', function () {
        var b = this; b.disabled = true; b.textContent = 'Withdrawing…';
        call('myTimeReq', rq({ key: x.key, withdraw: true })).then(function (r) { homeC(true); document.getElementById('xreq').innerHTML = '<p style="color:#1e7e34;font-weight:bold">' + esc(r.text) + '</p>'; setTimeout(function () { state.cal = null; state.calOpen = x.key; home(); }, 2200); })
          .catch(function (e) { b.disabled = false; b.textContent = 'Withdraw request'; document.getElementById('xreqmsg').textContent = e.message; });
      });
      var after = function (msg) { homeC(true); var box = document.getElementById('xact'); if (box) box.innerHTML = '<p style="color:#1e7e34;font-weight:bold">' + esc(msg) + '</p>'; setTimeout(function () { state.cal = null; home(); }, 2200); };
      on('#xdrop', 'click', function () {
        var b = this;
        if (b.getAttribute('data-armed') !== '1') { b.setAttribute('data-armed', '1'); b.textContent = 'Tap again to drop my spot'; b.style.background = '#b91c1c'; b.style.color = '#fff';
          document.getElementById('xact').innerHTML = '<p class="small">' + (x.state === 'locked' ? 'Sign-up is locked for this game, so it may need the IU liaison. Hand off is the better choice now.' : 'The spot opens for someone else. Dropping close to the game counts as a late drop.') + '</p>'; return; }
        b.disabled = true; b.textContent = 'Dropping…';
        call('hubCancel', rq({ key: x.key })).then(function (r) {
          if (r && r.status === 'confirm') { b.textContent = 'Check your email'; document.getElementById('xact').innerHTML = '<p class="small">We emailed you a link to confirm. (Signing in with your code or Google skips this.)</p>'; return; }
          after('Dropped. Thanks for letting us know.');
        }).catch(function (e) { b.disabled = false; b.textContent = 'Drop my spot'; document.getElementById('xact').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
      });
      on('#xhand', 'click', function () {
        var saved = codes().filter(function (e) { return e.code && e.id !== (me || {}).id; });
        var box = document.getElementById('xact');
        box.innerHTML = '<div style="border:1px solid #c7d2fe;background:#eef2ff;color:#1f2937;border-radius:10px;padding:10px;margin-top:8px"><b>Who\'s taking it?</b>' +
          (saved.length ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">' + saved.map(function (e) { return '<button class="btn sm hpick" data-code="' + esc(e.code) + '">' + esc(e.first || fmtCode(e.code)) + '</button>'; }).join('') + '</div>' : '') +
          '<input id="hmail" type="text" autocomplete="off" placeholder="' + (saved.length ? 'Or their name, phone or email' : 'Their name, phone or email') + '"><div id="hres" style="display:flex;flex-direction:column;gap:6px;margin-top:6px"></div><div style="display:flex;gap:8px;margin-top:6px"><button class="btn primary sm" id="hgo">Send</button><button class="btn sm" id="hno">Cancel</button></div>' +
          '<p class="small" style="color:#4b5563">Someone saved on this phone, or who shares your email, gets it right away. Anyone else gets an email and has to accept; until then it stays yours.</p><p class="err" id="hmsg"></p></div>';
        var send = function (to, b) {
          b.disabled = true; var t0 = b.textContent; b.textContent = 'Sending…';
          call('hubHand', rq({ key: x.key, to: to })).then(function (r) {
            if (r.status === 'confirm') { box.innerHTML = '<p class="small">We emailed you a link to confirm the hand-off.</p>'; return; }
            if (r.status === 'pick') {   // that email is shared by several people: pick who
              b.disabled = false; b.textContent = t0;
              document.getElementById('hmsg').innerHTML = '<span style="color:#1f2937">That email is shared. Who is taking it?</span><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' +
                r.people.map(function (p) { return '<button class="btn sm hwho" data-p="' + esc(p.personId) + '">' + esc(p.first + (p.li ? ' ' + p.li + '.' : '')) + '</button>'; }).join('') + '</div>';
              on('.hwho', 'click', function () { send({ email: to.email, personId: this.getAttribute('data-p') }, this); });
              return;
            }
            after(r.status === 'done' ? 'Handed off to ' + r.to + '.' : 'Asked ' + r.to + '. It stays yours until they accept.');
          }).catch(function (e) { b.disabled = false; b.textContent = t0; document.getElementById('hmsg').textContent = e.message; });
        };
        on('.hpick', 'click', function () { send({ code: this.getAttribute('data-code') }, this); });
        var hres = [], hq = 0, htimer = null;
        var showRes = function (r, q) {
          hres = r.people || []; var el = document.getElementById('hres'); if (!el) return;
          el.innerHTML = hres.map(function (p) { return '<button class="btn sm hres" style="text-align:left" data-p="' + esc(p.personId) + '">' + esc(p.name) + (p.shared ? ' <span class="small">· shares your email</span>' : '') + '</button>'; }).join('') +
            (r.need ? '' : !hres.length ? '<p class="small" style="color:#4b5563">Nobody on the volunteer list matches \u201c' + esc(q) + '\u201d. Check it, or try their email.</p>' : r.more ? '<p class="small" style="color:#4b5563">More match. Type more of the last name.</p>' : '');
          on('.hres', 'click', function () { send({ personId: this.getAttribute('data-p') }, this); });
        };
        on('#hmail', 'input', function () {
          var q = this.value.trim(); clearTimeout(htimer); document.getElementById('hmsg').textContent = '';
          var dg = q.replace(/\D/g, ''), isPh = /^[\d\s().+\-]+$/.test(q);
          if (/@/.test(q) || (isPh ? dg.replace(/^1(?=\d{10}$)/, '').length !== 10 : q.split(/\s+/).length < 2)) { showRes({ people: [], need: true }, q); return; }
          htimer = setTimeout(function () { var n = ++hq; call('hubHandSearch', rq({ q: q })).then(function (r) { if (n === hq) showRes(r, q); }).catch(function (e) { document.getElementById('hmsg').textContent = e.message; }); }, 350);
        });
        on('#hgo', 'click', function () {
          var em = document.getElementById('hmail').value.trim();
          if (/@/.test(em)) return send({ email: em }, this);
          if (hres.length === 1) return send({ personId: hres[0].personId }, this);
          document.getElementById('hmsg').textContent = hres.length ? 'Tap who is taking it in the list.' : 'Type their first and last name, full phone number or email, or tap someone saved on this phone.';
        });
        on('#hno', 'click', function () { box.innerHTML = ''; });
      });
    }
    function crewHtml(r) {
      var o = '<div class="card inner" style="margin-top:8px"><b>' + (r.lead ? 'Your crew' : 'Who\'s working') + ' · ' + esc(r.stand) + '</b> <span class="small muted">(' + r.crew.length + ')</span>';
      if (r.lead) {
        var nums = []; r.crew.forEach(function (c) { var n = digitsOf(c.phone); if (n && !c.me && nums.indexOf(n) < 0) nums.push(n); });
        if (nums.length) o += '<div style="margin:6px 0"><a class="btn primary sm" id="crewtxt" href="#">Text the whole crew (' + nums.length + ')</a></div><p class="small muted" style="margin:0 0 4px">Opens a group text on this phone; everyone in it sees each other\'s numbers.</p>';
        r.__nums = nums;
        // Dec 2 (Nick): one co-lead, picked from the adults on the stand. Same access as the lead.
        var cands = r.crew.filter(function (c) { return c.canCo; }), cur = r.crew.filter(function (c) { return c.colead; })[0];
        o += '<div style="border:1px solid #F5B700;background:#FEF3C7;border-radius:10px;padding:8px 10px;margin:8px 0"><label class="small" style="font-weight:bold;color:#b45309">CO-LEAD</label>' +
          '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><select id="cosel" style="flex:1;min-width:160px;margin:0"><option value="">None</option>' +
          cands.map(function (c) { return '<option value="' + esc(c.key) + '"' + (cur && cur.key === c.key ? ' selected' : '') + '>' + esc(c.name) + ' · ' + esc(c.pos) + '</option>'; }).join('') +
          '</select><button class="btn sm" id="cogo" style="display:none">Save</button></div>' +
          '<p class="small" style="margin:4px 0 0;color:#4b5563">Gets everything the lead gets: the stand email and link to record time, this crew list, and approving time requests. Their own spot doesn\'t change. Adults only.</p><p class="err small" id="comsg"></p></div>';
        // Dec 16 (78): the lead / co-lead posts a special announcement for this stand (blank = none)
        o += '<div style="border:1px solid #F59E0B;background:#FEF3C7;border-radius:10px;padding:8px 10px;margin:8px 0"><label class="small" style="font-weight:bold;color:#b45309" for="annt">📣 ANNOUNCEMENT FOR YOUR CREW</label>' +
          '<textarea id="annt" maxlength="1000" rows="3" placeholder="Blank = none. Example: Meet at Gate 4 at 5:15." style="width:100%;box-sizing:border-box;margin:4px 0 0">' + esc(r.sann || '') + '</textarea>' +
          '<div style="display:flex;gap:6px;align-items:center"><button class="btn sm" id="anngo">Save announcement</button><span class="small" id="annmsg"></span></div>' +
          '<p class="small" style="margin:4px 0 0;color:#4b5563">Your crew sees it at the top of their next shift and on this page.</p></div>';
        // Dec 19 (Nick): split stands. The lead picks each person's location on game day and can add one on the spot
        // (Levy: "2 people to the portable"). No location = at the stand itself, so leaving it blank is fine.
        var locs = r.locs || [];
        o += '<div style="border:1px solid #7dd3fc;background:#f0f9ff;border-radius:10px;padding:8px 10px;margin:8px 0"><label class="small" style="font-weight:bold;color:#0369a1">📍 LOCATIONS</label>' +
          '<p class="small" style="margin:2px 0 6px;color:#0c4a6e">' + (locs.length ? 'Drag a name to where they work tonight (on a phone, press and hold first), or tap a name, then tap where they go. Tap two names to swap them. Blank = at the stand. Nobody gets an email; their seat and time sheet don\'t change.' : 'One place tonight? Nothing to do here. If you\'re asked to send people somewhere else (like a portable), tap <b>Split</b>.') + '</p>' +
          (locs.length ? leadPills(r) : '') +
          '<div style="margin-top:6px">' + (locs.length && r.crew.some(function (c) { return c.key && !c.spot; }) ? '<button class="btn sm" id="locbest" style="margin-right:6px">✦ Best fit</button>' : '') +
          '<button class="btn sm" id="locsplit">✂ ' + (locs.length ? 'Edit the split' : 'Split') + '</button></div><div id="locbox" style="display:none;margin-top:6px"></div>' +
          '<p class="small" id="locmsg" style="margin:4px 0 0"></p></div>';
        var reqs = r.crew.filter(function (c) { return c.req && !c.me; });
        if (reqs.length) o += '<div style="border:1px solid #fcd34d;background:#fffbeb;border-radius:10px;padding:8px 10px;margin:8px 0"><b>Time requests (' + reqs.length + ')</b>' + reqs.map(function (c) {
          return '<div style="border-top:1px solid #fde68a;padding:6px 0"><b>' + esc(c.name) + '</b> <span class="small muted">· ' + esc(c.pos) + '</span><div class="small">Asked for <b>' + esc(c.req) + '</b> instead of ' + esc(c.time) + (c.reqNote ? ': “' + esc(c.reqNote) + '”' : '') + '</div>' +
            '<div style="display:flex;gap:6px;margin-top:4px"><button class="btn primary sm treq" data-k="' + esc(c.key) + '" data-a="1">Approve</button><button class="btn sm treq" data-k="' + esc(c.key) + '" data-a="0">Decline</button></div></div>';
        }).join('') + '<p class="err small" id="treqmsg"></p></div>';
      }
      r.crew.forEach(function (c) {
        var tag = r.lead ? (c.permitSpot ? (c.missing.some(function (m) { return /permit|alcohol/i.test(m); }) ? ' <span class="err small">permit missing</span>' : ' <span class="small" style="color:#1e7e34">permit OK</span>') : '') +
          (c.missing && c.missing.length && !(c.permitSpot && c.missing.every(function (m) { return /permit|alcohol/i.test(m); })) ? ' <span class="err small">missing: ' + esc(c.missing.join(', ')) + '</span>' : '') : '';
        o += '<div class="hrow"' + (r.lead && c.atc && !c.permitSpot && !c.lead ? ' style="border-left:4px solid #16a34a;padding-left:8px"' : '') + '><span><b>' + esc(c.name) + '</b>' + (c.me ? ' <span class="small muted">(you)</span>' : '') + (c.lead ? ' <span class="small muted">· lead</span>' : '') + (c.colead ? ' <span class="small" style="color:#b45309;font-weight:bold">· co-lead</span>' : '') + (r.lead && c.minor ? ' <span class="small muted">(minor)</span>' : '') + (r.lead ? atcBadge(c) : '') + tag +
          (r.lead && c.atc && !c.permitSpot && !c.lead ? '<div class="small" style="color:#16a34a;font-weight:bold">Has a permit · could work a Permit spot</div>' : '') +   // Dec 8 (Nick)
          '<div class="small muted">' + (c.spot ? '<b style="color:#0c4a6e">' + esc(c.spot) + '</b> · ' : '') + esc(c.pos) + ' · ' + esc(c.time) + (c.custom ? ' (custom)' : '') + (c.spots > 1 ? ' · ' + c.spots + ' spots' : '') + '</div></span>' +
          (r.lead && !c.me && c.phone ? '<span class="acts" style="display:flex;gap:4px;align-self:center;flex-shrink:0"><a class="btn sm" style="height:auto" href="' + telLink(c.phone) + '">Call</a><a class="btn sm" href="' + telLink(c.phone, 'sms', hiText(c.first + (c.parent ? '\'s parent' : ''), r.me, ', your stand lead for ' + r.stand + ' on ' + r.date)) + '" style="height:auto">Text</a></span>' : '') + '</div>';
      });
      // Dec 2 (Nick): open spots on the stand, so the crew can see what's left; leads can send an invite to fill one.
      // Dec 6 (Nick): early-access leads, before sign-up opens: Invite holds the seat for one person (r.inv, section 66 on the Hub).
      var hold = !!(r.lead && r.inv && r.inv.on);
      if (r.fill && r.fill.open && r.fill.open.length) {
        o += '<div style="margin-top:10px"><b>Still open</b> <span class="small muted">(' + overNum(r.fill.f, r.fill.over) + ' of ' + r.fill.q + ' filled' + (r.fill.held ? ', ' + r.fill.held + ' held for invites' : '') + ')</span>' + (r.fill.over ? ' ' + overTag(r.fill.over) : '') + r.fill.open.map(function (s, i) {
          return '<div class="hrow" style="align-items:center"><span><b style="color:#b45309">' + s.n + ' open</b> · ' + esc(s.pos) + '<div class="small muted">' + esc(s.time) + (s.permit ? ' · alcohol permit' : s.lead ? '' : ' · adults or students') + (s.held ? ' · ' + s.held + ' held' : '') + '</div></span>' +
            (r.lead ? '<a class="btn sm crinv" href="#" data-i="' + i + '" style="flex-shrink:0">' + (hold ? 'Invite + hold' : 'Invite') + '</a>' : '') + '</div>';
        }).join('') + (r.lead ? '<p class="small muted" style="margin:4px 0 0">' + (hold ? (r.inv.open ? 'Invite + hold' : 'Sign-up isn\'t open yet. Invite + hold') + ' saves that seat for one person and opens a text (or your share menu) with their own link. It\'s theirs once they accept with their own sign-in and paperwork. The hold lasts 24 hours, or until 24 hours after sign-up opens' + (r.inv.opens && !r.inv.open ? ' (' + esc(r.inv.opens) + ')' : '') + ', whichever is later. Then the seat goes back to everyone.'
          : 'Invite opens a text (or your share menu) with a link to this game. They still sign up themselves, with their own paperwork.') + '</p>' : '') + '</div>';
      } else if (r.fill && r.fill.q) o += '<p class="small" style="margin-top:10px"><span class="pill" style="background:#DCFCE7;color:#14532D;font-weight:bold">Full · ' + overNum(r.fill.f, r.fill.over) + ' of ' + r.fill.q + '</span>' + (r.fill.over ? ' ' + overTag(r.fill.over) : '') + '</p>';
      if (r.lead && r.inv) {
        var il = r.inv.list || [];
        o += '<div style="margin-top:10px"><b>Lead invites</b> <span class="small muted">(' + r.inv.used + (r.inv.unlimited ? ' sent' + (r.inv.open ? ', no limit now that sign-up is open' : '') : ' of ' + r.inv.limit + ' used') + ')</span>' +
          (r.inv.why ? '<p class="small muted" style="margin:4px 0 0">' + esc(r.inv.why) + '</p>' : '') +
          il.map(function (v) {
            return '<div class="hrow" style="align-items:center"><span>' + esc(v.pos) + '<div class="small muted">' + esc(/^Accepted/.test(v.status) ? v.status + ' by ' + v.to : v.status) + (v.mineInv ? '' : ' · from ' + esc(v.by)) + '</div></span>' +
              (/^Waiting/.test(v.status) ? '<a class="btn sm crinvx" href="#" data-id="' + esc(v.id) + '" style="flex-shrink:0">Take back</a>' : '') + '</div>';
          }).join('') + '<p class="err small" id="crinvmsg"></p></div>';
      }
      if (r.leadLocked) o += '<p class="small" style="border:1px solid #fcd34d;background:#fffbeb;border-radius:8px;padding:8px 10px;margin-top:10px"><b>You\'re the ' + (r.coLeadMe ? 'co-lead' : 'lead') + ' here.</b> To see phone numbers, Call / Text and the co-lead picker, sign in with your volunteer code or with Google (this phone is signed in by email only). <a href="#" id="crgetcode">Email me my code</a></p>';
      if (r.lead && r.crew.some(function (c) { return !c.me && !c.phone; })) o += '<p class="small err">No phone on file: ' + r.crew.filter(function (c) { return !c.me && !c.phone; }).map(function (c) { return esc(c.name); }).join(', ') + '</p>';
      return o + '</div>';
    }
    function wireCrew(r, myKey, rq, reload) {
      var xa = document.getElementById('xann'); if (xa) xa.innerHTML = annHtml(r.ann, r.lead ? '' : r.sann);   // fresh from the Hub; the lead edits theirs below
      on('#anngo', 'click', function () {
        var b = this, m = document.getElementById('annmsg'); b.disabled = true; m.textContent = 'Saving…'; m.className = 'small';
        call('myAnnounce', rq({ key: myKey, text: document.getElementById('annt').value })).then(function (x) { b.disabled = false; m.textContent = x.text; m.className = 'small ok'; })
          .catch(function (e) { b.disabled = false; m.textContent = e.message; m.className = 'small err'; });
      });
      on('.crinv', 'click', function (e) {
        e.preventDefault(); var s = r.fill.open[+this.getAttribute('data-i')], url = toSite(r.link);
        if (r.inv && r.inv.on) {   // Dec 6: hold the seat first, then share that person's own link
          var b = this, im = document.getElementById('crinvmsg'); b.textContent = 'Holding…'; b.style.pointerEvents = 'none';
          call('leadInvite', rq({ key: myKey, task: s.task })).then(function (x) {
            var t = 'Hi! I saved you a ' + x.pos + ' spot on my stand (' + x.stand + ') for ' + x.game + ' on ' + x.date + (x.time && !/TBD/.test(x.time) ? ' (' + x.time + ')' : '') + (x.permit ? '. It needs an alcohol permit' : '') +
              '. It\'s held just for you for now. Tap to grab it: ' + toSite(x.link);
            // The hold takes a few seconds, so the share menu needs a fresh tap (phones only open it straight from a tap).
            b.textContent = 'Held'; if (!im) return reload();
            im.className = 'small'; im.innerHTML = '<span style="color:#1e7e34;font-weight:bold">Seat held. Now send them their link:</span><div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">' +
              '<a class="btn primary sm" id="crinvsend" href="#">' + (navigator.share ? 'Share link' : 'Text it') + '</a><a class="btn sm" id="crinvcopy" href="#">Copy</a><a class="btn sm" id="crinvdone" href="#">Done</a></div>';
            on('#crinvsend', 'click', function (ev) { ev.preventDefault(); if (navigator.share) navigator.share({ text: t }).catch(function () {}); else location.href = smsHref([], t); });
            on('#crinvcopy', 'click', function (ev) { ev.preventDefault(); var c = this; try { navigator.clipboard.writeText(t).then(function () { c.textContent = 'Copied'; }); } catch (x) { window.prompt('Copy this:', t); } });
            on('#crinvdone', 'click', function (ev) { ev.preventDefault(); reload(); });
          }).catch(function (err) { b.textContent = 'Invite + hold'; b.style.pointerEvents = ''; if (im) im.textContent = err.message; });
          return;
        }
        if (r.invRef) url += (url.indexOf('?') >= 0 ? '&' : '?') + 'inv=' + encodeURIComponent(r.invRef);   // Dec 6: who shared it (invite stats)
        call('inviteShared', rq({ key: myKey, task: s.task })).catch(function () {});
        var msg = 'Hi! We still need ' + s.n + ' ' + s.pos + (s.n > 1 ? ' spots' : '') + ' at ' + r.stand + ' for ' + r.game + ' on ' + r.date + (s.time && !/TBD/.test(s.time) ? ' (' + s.time + ')' : '') + '. Want to work it with us? Grab a spot here: ' + url;
        if (navigator.share) { navigator.share({ text: msg }).catch(function () {}); return; }
        location.href = smsHref([], msg);
      });
      on('.crinvx', 'click', function (e) {
        e.preventDefault(); var b = this, im = document.getElementById('crinvmsg'); b.textContent = 'Taking back…'; b.style.pointerEvents = 'none';
        call('leadInviteWithdraw', rq({ key: myKey, id: b.getAttribute('data-id') })).then(function () { reload(); })
          .catch(function (err) { b.textContent = 'Take back'; b.style.pointerEvents = ''; if (im) im.textContent = err.message; });
      });
      on('#crgetcode', 'click', function (e) { e.preventDefault(); codeEmail((activeEntry() || {}).email || ''); });
      on('#crewtxt', 'click', function () { this.href = smsHref(r.__nums, 'Hi, this is ' + r.me + ', your ' + (r.coLeadMe ? 'co-lead' : 'stand lead') + ' for ' + r.stand + ' at ' + r.game + ' on ' + r.date + '. '); });
      var cs = document.getElementById('cosel'), cg = document.getElementById('cogo'), was = cs ? cs.value : '';
      if (cs) cs.onchange = function () { cg.style.display = cs.value === was ? 'none' : ''; cg.textContent = cs.value ? 'Save' : 'Remove co-lead'; };
      if (cg) cg.onclick = function () {
        cg.disabled = true; cg.textContent = 'Saving…';
        call('myCoLead', rq({ key: myKey, target: cs.value })).then(function (x) { document.getElementById('comsg').innerHTML = '<span style="color:#1e7e34;font-weight:bold">' + esc(x.text) + '</span>'; setTimeout(reload, 1200); })
          .catch(function (e) { cg.disabled = false; cg.textContent = 'Save'; document.getElementById('comsg').textContent = e.message; });
      };
      on('.crloc', 'change', function () {
        var sel = this, ok = sel.parentNode.querySelector('.crlocok'); sel.disabled = true; ok.textContent = 'Saving…'; ok.style.color = '';
        call('myLocation', rq({ key: myKey, target: sel.getAttribute('data-k'), spot: sel.value })).then(function () { sel.disabled = false; sel.setAttribute('data-was', sel.value); ok.textContent = '✓ Saved'; ok.style.color = '#1e7e34';
          var sp = sel.closest('.hrow'), ml = sp && sp.querySelector('div.small.muted'), bb = ml && ml.querySelector('b'), v = sel.value;   // Dec 19 (QA): the line under the name follows the pick
          if (ml) { if (bb && bb.nextSibling && bb.nextSibling.nodeType === 3) bb.nextSibling.textContent = bb.nextSibling.textContent.replace(/^ · /, ''); if (bb) bb.remove(); if (v) ml.insertAdjacentHTML('afterbegin', '<b style="color:#0c4a6e">' + esc(v) + '</b> · '); } })
          .catch(function (e) { sel.disabled = false; sel.value = sel.getAttribute('data-was'); ok.textContent = e.message; ok.style.color = '#b91c1c'; });
      });
      on('#locbest', 'click', function () {
        var b = this, m = document.getElementById('locmsg'), plan = locBestFit(r.locs || [], r.locNeed || {}, r.crew.filter(function (c) { return c.key; }).map(function (c) { return { key: c.key, t: c.lead ? 'L' : c.permitSpot ? 'P' : 'N', spot: c.spot || '' }; })), i = 0;
        if (!plan.length) return; b.disabled = true;
        var next = function () {
          if (i >= plan.length) { m.innerHTML = '<span style="color:#1e7e34;font-weight:bold">Placed ' + plan.length + '. Change anyone with the Location under their name.</span>'; return setTimeout(reload, 1000); }
          b.textContent = 'Placing ' + (i + 1) + ' of ' + plan.length + '…';
          call('myLocation', rq({ key: myKey, target: plan[i].key, spot: plan[i].spot })).then(function () { i++; next(); })
            .catch(function (e) { b.disabled = false; b.textContent = '✦ Best fit'; m.textContent = e.message; m.style.color = '#b91c1c'; });
        };
        next();
      });
      leadWire(r, myKey, rq, reload, crewHtml, wireCrew);
      on('.treq', 'click', function () {
        var b = this, yes = b.getAttribute('data-a') === '1', note = '';   // declining twice-tap; they're told to talk to the lead
        if (!yes && b.getAttribute('data-armed') !== '1') { b.setAttribute('data-armed', '1'); b.textContent = 'Tap again to decline'; b.style.background = '#b91c1c'; b.style.color = '#fff'; return; }
        b.disabled = true; b.textContent = yes ? 'Approving…' : 'Declining…';
        call('myTimeDecide', rq({ key: myKey, target: b.getAttribute('data-k'), approve: yes, note: note })).then(function (x) { document.getElementById('treqmsg').innerHTML = '<span style="color:#1e7e34;font-weight:bold">' + esc(x.text) + '</span>'; setTimeout(reload, 1200); })
          .catch(function (e) { b.disabled = false; b.textContent = yes ? 'Approve' : 'Decline'; document.getElementById('treqmsg').textContent = e.message; });
      });
    }
  }

  // ---------- hours history
  function history_(d, asAdmin) {
    var sh = d.shifts || {}, rows = (sh.rows || []).slice().sort(function (a, b) { return b.t - a.t; });
    var o = (asAdmin ? adminBar(state.adminData) : header(d.me.first, d.isAdmin)) + '<div class="card"><div class="row"><button class="btn sm" id="back">← Back</button><b>Hours history</b><span></span></div>';
    o += '<p class="small muted">' + esc(sh.hours || 0) + ' hours over ' + esc(sh.shifts || 0) + ' games' + (sh.unpaid ? ' · ' + esc(sh.unpaid) + ' not paid out yet' : '') + '</p>';
    if (!rows.length) o += '<p class="muted">No hours on file yet.</p>';
    var bySport = {}, sports = [];   // Nov 25 (Nick): total hours per sport
    rows.forEach(function (x) { var k = x.sport || 'Other', n = Number(x.hours) || 0; if (!(k in bySport)) { bySport[k] = 0; sports.push(k); } bySport[k] += n; });
    if (sports.length > 1) {
      sports.sort(function (a, b) { return bySport[b] - bySport[a]; });
      o += '<div class="sporttot">' + sports.map(function (k) { return '<span><b>' + esc(Math.round(bySport[k] * 100) / 100) + 'h</b> ' + esc(k) + '</span>'; }).join('') + '</div>';
    }
    rows.forEach(function (x) {
      o += '<div class="hrow"><div><b>' + esc(x.date) + '</b> ' + esc(x.event || x.sport || '') + '<div class="small muted">' + esc(x.stand) + (x.start ? ' · ' + esc(x.start) + '–' + esc(x.end) : '') + (x.student ? ' · ' + esc(x.student) : '') + '</div></div>' +
        '<div class="right"><b>' + esc(x.hours) + 'h</b><div class="small muted">' + esc(x.status || '') + '</div></div></div>';
    });
    (sh.pending || []).concat(sh.awaiting || []).forEach(function (x) {
      o += '<div class="hrow"><div><b>' + esc(x.date) + '</b> ' + esc(x.event || '') + '<div class="small muted">' + esc(x.stand || '') + '</div></div><div class="right">' + (Number(x.hours) ? '<b>' + esc(x.hours) + 'h</b>' : '') + '<div class="small" style="color:#B45309">' + (x.review ? 'times being checked' : x.adjusted ? 'adjusted by the liaison' : 'pending review') + '</div></div></div>';
    });
    h(o + '</div>' + footer());
    if (!asAdmin) wireHeader(); else wireAdminBar();
    on('#back', 'click', function () { renderHome(d, asAdmin); });
  }

  // ---------- leave the list (portal and standalone page share this)
  function leaveFlow(who, onCancel) {
    spinner();
    call('leaveInfo', who).then(function (info) {
      var o = '<div class="card"><h2>Leave the volunteer list</h2>' +
        '<p class="small">This stops Hub emails about shifts and paperwork. It does not change any fundraising-shift requirement for your family; the IU liaison and treasurer handle that. If you sign up for a shift again later, you\'re added back automatically.</p>';
      if (!info.people.length) o += '<p class="err">No volunteers found for that email.</p>';
      info.people.forEach(function (p) {
        var busy = (p.upcoming || []).length;
        o += '<label class="chk' + (busy ? ' dim' : '') + '"><input type="checkbox" value="' + esc(p.personId) + '"' + (busy || !p.active ? ' disabled' : (info.people.length === 1 ? ' checked' : '')) + '> ' + esc(p.first) +
          (busy ? ' <span class="small err">— still signed up for ' + esc(p.upcoming.join(', ')) + '. Cancel those spots first.</span>' : !p.active ? ' <span class="small muted">— already off the list</span>' : '') + '</label>';
      });
      o += '<label class="lbl">Why are you leaving?</label><select id="why"><option value="">Choose one…</option>' +
        info.reasons.map(function (r) { return '<option>' + esc(r) + '</option>'; }).join('') + '</select>' +
        '<textarea id="other" placeholder="Tell us a little more" style="display:none"></textarea>' +
        '<button class="btn danger" id="doLeave" disabled>Leave the list</button> <button class="btn" id="cancel">Cancel</button><p class="err" id="msg"></p></div>';
      h(o + footer());
      var why = document.getElementById('why'), other = document.getElementById('other'), btn = document.getElementById('doLeave');
      var check = function () {
        var picked = root.querySelectorAll('.chk input:checked').length, isOther = /^other/i.test(why.value);
        other.style.display = isOther ? 'block' : 'none';
        btn.disabled = !picked || !why.value || (isOther && other.value.trim().length < 3);
      };
      on('.chk input', 'change', check); why.addEventListener('change', check); other.addEventListener('input', check);
      on('#cancel', 'click', function () { onCancel ? onCancel() : home(); });
      btn.addEventListener('click', function () {
        var ids = Array.prototype.map.call(root.querySelectorAll('.chk input:checked'), function (x) { return x.value; });
        btn.disabled = true; document.getElementById('msg').textContent = '';
        call('leave', { code: who.code || '', email: info.email, ids: ids, reason: why.value, other: other.value }).then(function (r) {
          h('<div class="card center"><h2>You\'re off the list</h2><p>' + esc((r.names || []).join(' and ')) + ' will no longer get Hub emails. A confirmation is on its way.</p>' +
            (r.kept && r.kept.length ? '<p class="small err">Not removed (still signed up): ' + esc(r.kept.join('; ')) + '</p>' : '') + '<p class="muted">Thank you for volunteering.</p></div>' + footer());
          var en = activeEntry(); if (en && ((who.code && en.code === who.code) || (who.email && en.email === who.email))) dropEntry(en.id);
        }).catch(function (e) { document.getElementById('msg').textContent = e.message; btn.disabled = false; });
      });
    }).catch(function (e) { h('<div class="card"><p class="err">' + esc(e.message) + '</p></div>' + footer()); });
  }
  function leavePage(email) {
    state.page = 'Leave the list';
    if (email) return leaveFlow({ email: email });
    var c = activeCode();
    h(header('', false) + '<div class="card"><h2>Leave the volunteer list</h2><p class="muted">Enter the email address Hub emails come to.</p>' +
      '<input id="em" type="email" placeholder="you@example.com"><button class="btn primary" id="go">Continue</button>' +
      (c ? '<p class="small">Or <a href="#" id="usecode">continue as the volunteer saved on this device</a>.</p>' : '') + '<p class="err" id="msg"></p></div>' + footer());
    wireHeader();
    on('#go', 'click', function () { var v = document.getElementById('em').value.trim(); if (!/@/.test(v)) { document.getElementById('msg').textContent = 'Enter an email address.'; return; } leaveFlow({ email: v }); });
    on('#usecode', 'click', function (e) { e.preventDefault(); leaveFlow({ code: c }); });
  }

  // ---------- admin (Google sign-in; the Hub checks the account against Lists › Portal admins)
  function adminSess() { var a = store(ADMIN); return a && a.session && a.expires > Date.now() ? a : null; }
  /** Admin level (section 33 on the Hub): 1 Viewer, 2 Coordinator, 3 Manager, 4 Full. Older Hubs send none = Full. The Hub enforces it; this only hides buttons. */
  function adminLevel() { var a = adminSess() || {}; return a.level || 4; }
  function adminLevelSet(r) { if (!r || !r.level) return; var a = adminSess(); if (a && (a.level !== r.level || a.levelName !== r.levelName)) { a.level = r.level; a.levelName = r.levelName; store(ADMIN, a); var e = document.getElementById('admlvl'); if (e) e.textContent = r.levelName; } }
  /** Put the current admin screen in the address bar (replace, not a new history entry). extra = { p } or { hub, d } or { su, d }. */
  function adminUrl(extra) {
    var q = new URLSearchParams({ view: 'admin' }); for (var k in (extra || {})) if (extra[k]) q.set(k, extra[k]);
    try { history.replaceState(null, '', location.pathname + '?' + q.toString()); } catch (e) {}
  }
  function adminLeaveUrl() { try { history.replaceState(null, '', location.pathname); } catch (e) {} }
  function adminReq(extra) { var a = adminSess() || {}, o = { adminSession: a.session }; for (var k in extra) o[k] = extra[k]; return o; }
  function adminFail(e) {
    if (/expired|sign in with google/i.test(e.message)) { try { localStorage.removeItem(ADMIN); } catch (x) {} return adminStart('Your admin sign-in expired. Sign in again.'); }
    h(adminBar() + '<div class="card"><p class="err">' + esc(e.message) + '</p></div>' + footer()); wireAdminBar();
  }
  // Nov 22 (Nick): the admin screen named in the address (warp links, refresh). Also used right after admin sign-in,
  // so a warp link opened with an expired sign-in lands on its screen, not admin home.
  function adminRoute() {
    var qs = new URLSearchParams(location.search);
    var p0 = qs.get('p'), r0 = qs.get('hub'), s0 = qs.get('su'), d0 = qs.get('d') || '';
      state.admin = true;
      if (p0) return adminView(p0);
      var t0 = qs.get('tool'), T0 = { home: adminToolsHome, review: toolReview, family: toolFamily, cancel: toolCancel, sheets: toolSheets, logs: toolLogs, noshows: toolNoShows, walkin: toolWalkIn, offhours: function () { toolOffHours(); }, health: toolHealth, perms: toolPerms, glance: toolGlance, stats: function () { toolStats(0); }, top: function () { toolTop(0, qs.get('by') === 'events' ? 'events' : 'hours', false, (qs.get('type') || '').split(',').filter(String)); } };
      if (t0 && T0[t0]) return T0[t0]();
      if (qs.get('ms')) { state.canManage = adminLevel() >= 3; return adminManage(qs.get('ev') || '', d0); }
      if (qs.get('board') && d0) return adminBoard(qs.get('board'), d0);   // Dec 18 (81): Stand board
      if (r0 && d0) return adminRoster(r0, d0);
      if (s0 && d0) return adminSuRoster(s0, d0);
      if (qs.get('day')) return adminDay(qs.get('day') === 'today' ? todayIso() : qs.get('day'));
      if (qs.get('find')) return adminFind(qs.get('q') || '');   // Nov 21: &q= searches right away (warp links from Nick's launcher)
      return adminSearch();
  }
  function adminStart(note) {
    state.admin = true; state.page = 'Portal admin';
    if (adminSess()) return adminSearch();
    var cid = window.HUB_GOOGLE_CLIENT_ID;
    h(header('', false) + '<div class="card"><h2>Admin sign-in</h2><p class="muted">Sign in with the Google account that is on the Portal admins list.</p>' +
      (note ? '<p class="err">' + esc(note) + '</p>' : '') + (cid ? '<div id="gbtn"></div>' : '<p class="err">Admin sign-in is not set up yet.</p>') +
      '<p class="err" id="msg"></p><button class="btn" id="cancelAdm">Cancel</button></div>' + footer());
    wireHeader();
    on('#cancelAdm', 'click', function () { adminLeaveUrl(); state.admin = false; state.data ? renderHome(state.data, false) : home(); });
    if (!cid) return;
    // Nov 22 (Nick): automatic sign-in on a device that has signed in as admin before (and didn't press Sign out). Google still
    // verifies the account every time and the Hub still checks the Portal admins list, so nothing is weaker than tapping the button.
    var autoOk = false; try { autoOk = localStorage.getItem(ADMIN + 'Seen') === '1' && localStorage.getItem(ADMIN + 'Out') !== '1'; } catch (e) {}
    gsi('gbtn', function (cred) {
      spinner('Signing you in with Google…');
      call('adminGoogle', { credential: cred }).then(function (a) { store(ADMIN, a); try { localStorage.setItem(ADMIN + 'Seen', '1'); localStorage.removeItem(ADMIN + 'Out'); } catch (e) {} adminRoute(); })
        .catch(function (e) { adminStart(e.message); });
    }, autoOk && !note || autoOk && /expired/i.test(note || ''), true);
  }
  function adminBar() {
    if (state.page !== 'Portal admin stand board') { var bt = document.getElementById('btoast'); if (bt) bt.remove(); }
    var a = adminSess() || {};
    return '<header class="adminhdr"><div><div class="title">Admin view</div><div class="sub">' + esc(a.name || '') + (a.levelName ? ' · <span id="admlvl">' + esc(a.levelName) + '</span>' : '') + ' · every lookup and change is logged</div></div>' +
      '<div class="pills"><button class="pill" id="adms">Admin home</button><button class="pill" id="admt">Hub tools</button><button class="pill" id="admd">Directory</button><button class="pill" id="admx">My dashboard</button><button class="pill" id="admo">Sign out</button></div></header>';   // Dec 19 (Nick): fewer pills
  }
  function wireAdminBar() {
    on('#adms', 'click', adminSearch);
    on('#admf', 'click', function () { adminFind(); });
    on('#admt', 'click', adminToolsHome);
    on('#admd', 'click', function () { try { history.replaceState(null, '', location.pathname + '?view=directory'); } catch (e) {} dirView(); });
    on('#admx', 'click', function () { homeC(true); adminLeaveUrl(); state.admin = false; state.page = 'Portal'; state.data ? renderHome(state.data, false) : home(); });
    on('#admo', 'click', function () {
      var a = adminSess(); try { localStorage.removeItem(ADMIN); localStorage.setItem(ADMIN + 'Out', '1'); } catch (x) {}   // Nov 22: a real Sign out turns automatic sign-in off until the next manual sign-in
      try { window.google && google.accounts && google.accounts.id && google.accounts.id.disableAutoSelect(); } catch (x) {}
      if (a) call('adminSignOut', { adminSession: a.session }).catch(function () {});
      homeC(true); adminLeaveUrl(); state.admin = false; state.page = 'Portal'; state.data ? renderHome(state.data, false) : home();
    });
  }
  /** Nov 14 (Nick): the admin home's lists come back instantly. Each list's answer is kept for 2 minutes; going back to the
   *  admin home within that time redraws from memory instead of asking the Hub again. "Refresh" on the home forces a reload. */
  // A function, not a var: the router near the top returns before a var placed here would be set.
  function homeC(clear) { if (clear || !window.__hubHomeC) window.__hubHomeC = {}; if (clear) window.__hubPend = {}; return window.__hubHomeC; }   // Dec 1: clearing also drops requests still waiting
  function homeCall(action) { return memoCall(action, adminReq({}), ''); }
  /** Nov 14: same 2-minute memory for the volunteer dashboard (switching people), a volunteer's admin page, rosters,
   *  Whole day and the directory. Copies go in and out so a screen that changes its data can't change the memory. */
  function memoCall(action, body, key, ttl) {
    var k = action + '|' + (key || ''), c = homeC()[k], pend = window.__hubPend || (window.__hubPend = {});
    if (c && Date.now() - c.at < (ttl || 120000)) return Promise.resolve(JSON.parse(c.j));
    var C = homeC(), bg = !!(body && body._bg);
    if (pend[k]) return bg ? pend[k] : pend[k].catch(function () { return memoCall(action, body, key, ttl); });   // already on its way (a background load): wait for it; if it gave up, load it normally
    pend[k] = call(action, body).then(function (r) { delete pend[k]; try { if (C === homeC()) C[k] = { j: JSON.stringify(r), at: Date.now() }; } catch (e) {} return r; },
      function (e) { delete pend[k]; throw e; });   // C === homeC(): a change made meanwhile cleared the memory, so don't keep this answer
    return pend[k];
  }
  /** Nov 14: after the dashboard shows, quietly load the other people saved on this phone, one at a time,
   *  so tapping their name is instant. bg:1 tells the Hub not to count it as a dashboard visit. Kept 10 minutes. */
  function dashTtl() { return 600000; }   // a function, not a var: the router runs home() before a var down here is set
  function prefetchOthers(curId) {
    if (window.__hubPre) return;
    var list = codes().filter(function (x) { return x.id !== curId; });
    if (!list.length) return;
    window.__hubPre = 1;
    list.reduce(function (p, x) {
      return p.then(function () {
        if (state.admin) return;
        var rq = reqOf(x), b = { bg: 1, _bg: 1 }; Object.keys(rq).forEach(function (q) { b[q] = rq[q]; });
        return memoCall('portal', b, JSON.stringify(rq), dashTtl()).catch(function () {});
      });
    }, Promise.resolve()).then(function () { window.__hubPre = 0; });
  }

  /** People search on its own screen (was a card on the admin home). */
  function adminFind(q0) {
    adminUrl({ find: '1' }); state.page = 'Portal admin find';
    h(adminBar() + '<div class="card"><div class="row"><button class="btn sm" id="fback">← Admin home</button><b>Find a volunteer</b><span></span></div>' +
      '<input id="q" placeholder="Name, email, or phone number" autocomplete="off"><button class="btn primary" id="go">Search</button><p class="err" id="msg"></p><div id="res"></div></div>' + footer());
    wireAdminBar(); on('#fback', 'click', adminSearch);
    var go = function () {
      var q = document.getElementById('q').value.trim(), msg = document.getElementById('msg'), res = document.getElementById('res');
      msg.textContent = ''; res.innerHTML = '<div class="spin"></div>';
      call('adminSearch', adminReq({ q: q })).then(function (r) {
        if (!r.hits.length) { res.innerHTML = '<p class="muted">No matches.</p>'; return; }
        if (q0 && q === q0 && r.hits.length === 1 && !r.more) return adminView(r.hits[0].personId);   // a warp search with one match goes straight to them
        res.innerHTML = r.hits.map(function (x) {
          return '<button class="hit" data-id="' + esc(x.personId) + '"><b>' + esc(x.name) + '</b>' + (x.minor ? ' <span class="small muted">(minor)</span>' : '') +
            '<div class="small muted">' + esc(x.email) + (x.phone ? ' · ' + esc(x.phone) : '') + ' · ' + esc(x.status) + '</div></button>';
        }).join('') + (r.more ? '<p class="small muted">' + r.more + ' more. Narrow the search.</p>' : '');
        on('.hit', 'click', function () { adminView(this.getAttribute('data-id')); });
      }).catch(function (e) { res.innerHTML = ''; if (/expired|sign in with google/i.test(e.message)) return adminFail(e); msg.textContent = e.message; });
    };
    on('#go', 'click', go); on('#q', 'keydown', function (e) { if (e.key === 'Enter') go(); });
    var qi = document.getElementById('q'); if (q0) { qi.value = q0; go(); } else { try { qi.focus(); } catch (e) {} }
  }
  function adminSearch() {
    adminUrl();
    // Dec 19 (Nick): search right on the home (no separate button), and the last 3 days' time sheets folded into the Game day card
    h(adminBar() + '<div class="cols"><div class="card"><div style="display:flex;gap:6px;align-items:center"><input id="hq" placeholder="Find a volunteer: name, email or phone" autocomplete="off" style="flex:1;margin:0"><button class="btn primary" id="gofind" style="width:auto;margin:0">Search</button></div>' +
      '<p class="small muted" style="margin:8px 0 0">Lists below are kept for 2 minutes so this page comes back fast. <a href="#" id="homerefresh">Refresh now</a></p></div>' +
      '<div class="card" id="statscard"><h2>Stats</h2><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" id="hstats">Hub stats</button><button class="btn" id="htop">Top volunteers</button></div></div>' +   // Dec 19 (Nick): stats tile, nested under Stands
      '<div class="card wide"><div style="display:flex;align-items:center;gap:8px"><h2 style="margin:0;flex:1">Hub games</h2><span id="hgadd"></span></div><p class="small muted">Every change is stamped and logged.</p><div id="hubgames"><div class="spin"></div></div></div>' +
      '<div class="card wide"><h2>SignUp.com games</h2><p class="small muted">Who is working each stand, with group-text buttons. Changes still happen on SignUp.com.</p><div id="sugames"><div class="spin"></div></div></div></div>' + footer());
    wireAdminBar();
    var hq = function () { var q = (document.getElementById('hq') || {}).value || ''; adminFind(q.trim()); };
    on('#gofind', 'click', hq); on('#hq', 'keydown', function (e) { if (e.key === 'Enter') hq(); });
    // Nov 21 (Nick): Game day gets its own card at the top of admin home (not inside Find a volunteer)
    var gf = document.getElementById('gofind'), gc = gf && gf.closest('.card');
    if (gc && !document.getElementById('goday')) {
      var td = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' });
      gc.insertAdjacentHTML('beforebegin', '<div class="card gameday" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
        '<div><h2 style="margin:0">Game day · ' + esc(td) + '</h2><div class="small muted">Every game today: stands, leads to call or text, time sheets.</div></div>' +
        '<button class="btn primary" id="goday" style="min-width:170px">Open game day</button>' +
        '<details id="sheetsbox" style="flex-basis:100%"><summary class="small" style="cursor:pointer;color:#92400e" id="sheetsum">Time sheets, last 3 days</summary><div id="stands"><div class="spin"></div></div></details></div>');
      on('#goday', 'click', function () { adminDay(todayIso()); });
    }
    on('#homerefresh', 'click', function (e) { e.preventDefault(); homeC(true); window.__hubPend = {}; adminSearch(); });
    on('#hstats', 'click', function () { toolStats(0); }); on('#htop', 'click', function () { toolTop(0, 'hours'); });
    adminHubList();
    adminSuList();
    homeCall('adminStands').then(function (r) {
      var el = document.getElementById('stands'); if (!el) return;
      if (!r.stands.length) { el.innerHTML = '<p class="muted">No stands today or in the last 2 days.</p>'; return; }
      var wait = r.stands.filter(function (x) { return x.act; }).length, sm = document.getElementById('sheetsum');
      if (sm) sm.innerHTML = wait ? '<b>' + wait + ' time sheet' + (wait === 1 ? '' : 's') + ' not approved yet</b> · last 3 days' : 'Time sheets, last 3 days · all approved';
      var day = '';
      el.innerHTML = r.stands.map(function (x) {
        var head = x.date !== day ? '<div class="small muted" style="margin-top:8px"><b>' + (x.today ? 'Today · ' : '') + esc(x.date) + '</b></div>' : ''; day = x.date;
        return head + '<div class="hrow"><span><b>' + esc(x.stand) + '</b>' + (x.event ? ' · ' + esc(x.event) : '') +
          '<div class="small muted">' + (x.chair ? 'Lead ' + esc(x.chair) + ' · ' : '') + esc(x.status) + (x.submittedBy ? ' · by ' + esc(x.submittedBy) : '') + '</div></span>' +
          (x.act ? '<a class="btn sm" href="' + esc(toSite(x.act)) + '">Time sheet</a>' : x.view ? '' : '<span class="small muted">approved</span>') + '</div>';
      }).join('');
    }).catch(function (e) { var el = document.getElementById('stands'); if (/expired|sign in with google/i.test(e.message)) return adminFail(e); if (el) el.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  }
  // ---------- admin: Hub tools (section 34 on the Hub). Menu jobs from the Hub spreadsheet, by admin level.
  var TOOLS = null;
  function toolErr(el, e) { if (/expired|sign in with google/i.test(e.message)) return adminFail(e); if (el) { el.textContent = e.message; el.className = 'err'; } }
  function toolHead(title, sub) {
    return adminBar() + '<div class="card"><div class="row"><button class="btn sm" id="tback">← Back</button><b>' + esc(title) + '</b><span></span></div>' +
      (sub ? '<p class="small muted">' + sub + '</p>' : '') + '<p id="tmsg" class="ok" style="font-weight:700;white-space:pre-line"></p></div>';
  }
  function toolWire() { wireAdminBar(); on('#tback', 'click', adminToolsHome); }
  function toolMsg(t, c) { var m = document.getElementById('tmsg'); if (!m) return; m.textContent = t || ''; m.className = c || 'ok'; m.style.fontWeight = '700'; }
  /** Two taps for anything that sends email or can't be undone. */
  function twoTap(btn, label, go) {
    if (btn.getAttribute('data-arm')) { btn.removeAttribute('data-arm'); btn.textContent = btn.getAttribute('data-was'); go(); return; }
    btn.setAttribute('data-arm', '1'); btn.setAttribute('data-was', btn.textContent); btn.textContent = label;
    setTimeout(function () { if (btn.getAttribute('data-arm')) { btn.removeAttribute('data-arm'); btn.textContent = btn.getAttribute('data-was'); } }, 10000);   // Dec 19 (QA): 10 s, slow readers
  }
  /** Nov 14 (Nick): Hub tools is its own screen, opened from the "Hub tools" pill in the admin bar. */
  function adminToolsHome() {
    adminUrl({ tool: 'home' }); state.page = 'Portal admin tools';
    h(adminBar() + '<div class="card"><div class="row"><button class="btn sm" id="tback">← Back</button><b>Hub tools</b><span></span></div>' +
      '<p class="small muted">Jobs from the Hub spreadsheet\'s menu. You see the ones your admin level can use. Counts are kept 2 minutes; <a href="#" id="toolsrefresh">refresh now</a>.</p><div id="htools"><div class="spin"></div></div></div>' + footer());
    wireAdminBar(); on('#tback', 'click', adminSearch);
    adminToolsCard();
    on('#toolsrefresh', 'click', function (e) { e.preventDefault(); homeC(true); adminToolsHome(); });
  }
  /** The list of tools this admin's level can use (on the Hub tools screen). */
  function adminToolsCard() {
    var el = document.getElementById('htools'); if (!el) return;
    homeCall('adminTools').then(function (r) {   // Nov 14: kept 2 minutes like the admin home lists; any admin change clears it
      TOOLS = r; adminLevelSet(r);
      var L = r.level || 4, b = [];
      var add = function (lv, id, label, n, sub) { if (L >= lv) b.push('<button class="hit" id="' + id + '"><b>' + label + (n ? ' <span style="background:#b91c1c;color:#fff;border-radius:10px;padding:1px 8px;font-size:12px">' + n + '</span>' : '') + '</b><div class="small muted">' + sub + '</div></button>'); };
      add(3, 'tl_review', 'Paperwork to review', r.review, 'Check new documents: OK, needs fix, or rejected');
      add(3, 'tl_logs', 'Approve stand logs', r.logs, 'Send checked time sheets to the hours database');
      add(3, 'tl_noshows', 'No-show decisions', r.noshows, 'NCNS, excused, or they worked');
      add(3, 'tl_family', 'Family manager requests', r.family, 'Approve or decline');
      add(2, 'tl_sheets', 'Send stand sheets', 0, 'Email stand leads their stand link and sign-in sheet');
      add(2, 'tl_walkin', 'Add a worker by hand', 0, 'Someone working a stand who isn\'t signed up');
      if ((r.tools || []).indexOf('offhours') >= 0) add(2, 'tl_offhours', 'Add off-signup hours', 0, 'Someone already worked a past stand but was never on the sign-up');
      add(3, 'tl_cancel', 'Cancel a stand or game', 0, 'Weather, IU or Levy changes; emails who is signed up');
      add(4, 'tl_health', 'Hub health', r.health, r.health ? 'Things to look at' : 'Safety breakers, email, daily checks');
      if (r.superAdmin) b.push('<button class="hit" id="tl_perms"><b>Admins and permissions</b><div class="small muted">Who is an admin and at what level (super admins only)</div></button>');
      if (!b.length) { el.innerHTML = '<p class="muted">Your admin level doesn\'t include any Hub tools.</p>'; return; }
      el.innerHTML = b.join('');
      on('#tl_review', 'click', function () { toolReview(); });
      on('#tl_family', 'click', toolFamily);
      on('#tl_logs', 'click', toolLogs);
      on('#tl_noshows', 'click', toolNoShows);
      on('#tl_sheets', 'click', toolSheets);
      on('#tl_walkin', 'click', toolWalkIn);
      on('#tl_offhours', 'click', function () { toolOffHours(); });
      on('#tl_cancel', 'click', toolCancel);
      on('#tl_health', 'click', toolHealth);
      on('#tl_perms', 'click', toolPerms);
    }).catch(function (e) {
      if (/expired|sign in with google/i.test(e.message)) return adminFail(e);
      el.innerHTML = '<p class="muted">Hub tools aren\'t available on this Hub yet.</p>';   // an older Hub without section 34
    });
  }
  // --- paperwork review
  var REV = null;
  function toolReview(flash) {
    adminUrl({ tool: 'review' }); spinner('Loading paperwork to review…');
    call('adminDocQueue', adminReq({})).then(function (r) {
      REV = r;
      var o = toolHead('Paperwork to review', r.docs.length + ' waiting, oldest first. The volunteer sees your decision (and the reason) on their page.');
      o += '<div class="card">' + (r.docs.length ? r.docs.map(function (x, i) {
        return '<button class="hit rv" data-i="' + i + '"><b>' + esc(x.person) + '</b>' + (x.minor ? ' <span class="small muted">(minor)</span>' : '') +
          '<div class="small muted">' + esc(x.type || 'Type not set') + ' · ' + esc(x.source) + ' · ' + esc(x.added) + '</div></button>';
      }).join('') : '<p class="muted">Nothing waiting. Nice.</p>') + '</div>';
      h(o + footer()); toolWire(); if (flash) toolMsg(flash);
      on('.rv', 'click', function () { toolReviewOne(Number(this.getAttribute('data-i'))); });
    }).catch(adminFail);
  }
  function toolReviewOne(i) {
    var x = REV.docs[i]; if (!x) return toolReview();
    adminUrl({ tool: 'review' });
    var types = REV.types.map(function (t) { return '<option' + (t === x.type ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('');
    var o = toolHead(x.person, esc(x.source) + ' · received ' + esc(x.added) + (x.note ? '<br>' + esc(x.note) : ''));
    o += '<div class="card"><h2>The file</h2>' + (x.files.length ? x.files.map(function (f) { return '<button class="btn rf" data-n="' + f.n + '">Show file' + (x.files.length > 1 ? ' ' + f.n : '') + '</button>'; }).join('') : '<p class="err">No file came with this one.</p>') +
      '<div id="rprev" style="margin-top:8px"></div></div>' +
      '<div class="card"><h2>Check the details</h2><label class="small">Document type<select id="rtype"><option value="">Pick…</option>' + types + '</select></label>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="small">Date (signed or completed)<input type="date" id="rdate" value="' + esc(x.date) + '"></label>' +
      '<label class="small">Expires<input type="date" id="rexp" value="' + esc(x.expires) + '"></label></div>' +
      '<label class="small">Permit number (ATC permit only)<input id="rnum" value="' + esc(x.number) + '" placeholder="VB…"></label>' +
      '<p class="small muted">Levy documents get Levy\'s contract date if Expires is blank.</p>' +
      '<button class="btn primary" id="rok" style="background:#15803d;border-color:#15803d">OK: it counts</button>' +
      '<label class="small" style="display:block;margin-top:12px">Reason (needed for Needs fix or Rejected; the volunteer sees it)<textarea id="rwhy" maxlength="300" placeholder="Signature missing on page 8"></textarea></label>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" id="rfix">Needs fix</button><button class="btn" id="rrej" style="color:#b91c1c;border-color:#b91c1c">Rejected</button></div>' +
      '<p id="rmsg" class="small"></p>' + (i + 1 < REV.docs.length ? '<button class="btn sm" id="rskip" style="margin-top:6px">Skip to the next one</button>' : '') + '</div>';
    h(o + footer()); wireAdminBar(); on('#tback', 'click', function () { toolReview(); });
    on('.rf', 'click', function () {
      var b = this, pv = document.getElementById('rprev'); b.disabled = true; pv.innerHTML = '<div class="spin"></div>';
      call('adminDocFile', adminReq({ id: x.id, n: Number(b.getAttribute('data-n')) })).then(function (f) {
        b.disabled = false;
        if (f.big) { pv.innerHTML = '<p class="small">Too big to show here. <a href="' + esc(f.url) + '" target="_blank" rel="noopener">Open it in Drive</a></p>'; return; }
        var bin = atob(f.data), u8 = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
        var url = URL.createObjectURL(new Blob([u8], { type: f.mime }));
        pv.innerHTML = (/^image\//.test(f.mime) ? '<img src="' + url + '" style="width:100%;border:1px solid #e2e8f0;border-radius:8px">' :
          /pdf/.test(f.mime) ? '<iframe src="' + url + '" style="width:100%;height:70vh;border:1px solid #e2e8f0;border-radius:8px"></iframe>' : '') +
          '<p class="small"><a href="' + url + '" target="_blank" rel="noopener">Open full size</a> · <a href="' + esc(f.url) + '" target="_blank" rel="noopener">Open in Drive</a> · ' + esc(f.name) + '</p>';
      }).catch(function (e) { b.disabled = false; pv.innerHTML = ''; toolErr(document.getElementById('rmsg'), e); });
    });
    var send = function (act, btn) {
      var m = document.getElementById('rmsg'); m.className = 'small'; m.textContent = 'Saving…'; btn.disabled = true;
      call('adminDocReview', adminReq({ id: x.id, review: act, reason: document.getElementById('rwhy').value, type: document.getElementById('rtype').value,
        date: document.getElementById('rdate').value, expires: document.getElementById('rexp').value, number: document.getElementById('rnum').value })).then(function (r) {
        REV.docs.splice(i, 1);
        var t = x.person + ': ' + (x.type || document.getElementById('rtype').value) + ' marked ' + r.word + '.';
        if (REV.docs[i]) { toolReviewOne(i); toolMsg(t); } else if (REV.docs.length) { toolReviewOne(0); toolMsg(t); } else toolReview(t);
      }).catch(function (e) { btn.disabled = false; toolErr(m, e); });
    };
    on('#rok', 'click', function () { send('ok', this); });
    on('#rfix', 'click', function () { send('fix', this); });
    on('#rrej', 'click', function () { send('rejected', this); });
    on('#rskip', 'click', function () { toolReviewOne(i + 1); });
  }
  // --- family manager requests
  function toolFamily(flash) {
    adminUrl({ tool: 'family' }); spinner('Loading requests…');
    call('adminFamily', adminReq({})).then(function (r) {
      var o = toolHead('Family manager requests', 'A family manager will decide how the family\'s share of volunteer credit is split between their students when payouts start. One per family.');
      o += '<div class="card">' + (r.requests.length ? r.requests.map(function (x) {
        return '<div class="hrow" style="flex-wrap:wrap"><span><b>' + esc(x.name) + '</b><div class="small muted">' + esc(x.email) + '</div><div class="small">Students: ' + esc(x.students || '(none listed)') + '</div>' +
          '<div class="small muted">' + esc(x.request) + '</div></span><span style="display:flex;gap:6px"><button class="btn sm primary fy" data-p="' + esc(x.pid) + '">Approve</button>' +
          '<button class="btn sm fn" data-p="' + esc(x.pid) + '">Decline</button></span></div>';
      }).join('') : '<p class="muted">No open requests.</p>') + '<p id="fmsg" class="small"></p></div>';
      h(o + footer()); toolWire(); if (typeof flash === 'string') toolMsg(flash);
      var go = function (pid, yes, btn) {
        btn.disabled = true;
        call('adminFamilyDo', adminReq({ pid: pid, approve: yes })).then(function (x) { toolFamily(x.text); })
          .catch(function (e) { btn.disabled = false; toolErr(document.getElementById('fmsg'), e); });
      };
      on('.fy', 'click', function () { go(this.getAttribute('data-p'), true, this); });
      on('.fn', 'click', function () { var b = this; twoTap(b, 'Tap again to decline', function () { go(b.getAttribute('data-p'), false, b); }); });
    }).catch(adminFail);
  }
  // --- cancel a stand or game
  function toolCancel(flash) {
    adminUrl({ tool: 'cancel' }); spinner('Loading games…');
    call('adminCancelOptions', adminReq({})).then(function (r) {
      var o = toolHead('Cancel a stand or game', 'Canceled shifts are logged as Excused, so they never count against anyone.');
      o += '<div class="card"><label class="small">Game<select id="cg"><option value="">Pick a game…</option>' + r.games.map(function (g, i) { return '<option value="' + i + '">' + esc(g.label) + '</option>'; }).join('') + '</select></label>' +
        '<div id="cst"></div></div>';
      h(o + footer()); toolWire(); if (typeof flash === 'string') toolMsg(flash);
      on('#cg', 'change', function () {
        var g = r.games[Number(this.value)], box = document.getElementById('cst'); if (!g) { box.innerHTML = ''; return; }
        box.innerHTML = '<p class="small muted" style="margin-top:10px">Pick the stands. Pick them all to cancel the whole game.</p>' + g.stands.map(function (s) {
          return '<label class="chk"><input type="checkbox" class="cx" value="' + esc(s.id) + '"' + (s.canceled ? ' data-c="1"' : '') + '> <b>' + esc(s.name) + '</b> <span class="small muted">' +
            (s.chair ? 'lead ' + esc(s.chair) + ' · ' : '') + s.workers + ' worker' + (s.workers === 1 ? '' : 's') + (s.canceled ? ' · <span class="err">canceled</span>' : '') + '</span></label>';
        }).join('') +
          '<label class="small">Reason<select id="cr"><option value="">Pick…</option>' + r.reasons.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select></label>' +
          '<label class="small">Note (optional; goes in the email)<input id="cn" maxlength="200"></label>' +
          '<label class="chk"><input type="checkbox" id="cm" checked> Email the people signed up</label>' +
          '<button class="btn danger" id="cgo" style="width:100%">Cancel the checked stands</button>' +
          '<button class="btn" id="crs">Reinstate the checked stands</button><p id="cmsg" class="small" style="white-space:pre-line"></p>';
        var ids = function () { return Array.prototype.map.call(root.querySelectorAll('.cx:checked'), function (c) { return c.value; }); };
        var run = function (restore, btn) {
          var m = document.getElementById('cmsg'); m.className = 'small'; m.textContent = 'Working…'; btn.disabled = true;
          call('adminCancel', adminReq({ p: { ids: ids(), reason: document.getElementById('cr').value, note: document.getElementById('cn').value, notify: document.getElementById('cm').checked, restore: restore } }))
            .then(function (x) { toolCancel(x.text); }).catch(function (e) { btn.disabled = false; toolErr(m, e); });
        };
        on('#cgo', 'click', function () { var b = this; if (!ids().length) return toolErr(document.getElementById('cmsg'), new Error('Check at least one stand.')); twoTap(b, 'Tap again to cancel ' + ids().length + ' stand(s)', function () { run(false, b); }); });
        on('#crs', 'click', function () { var b = this; if (!ids().length) return toolErr(document.getElementById('cmsg'), new Error('Check at least one stand.')); twoTap(b, 'Tap again to reinstate', function () { run(true, b); }); });
      });
    }).catch(adminFail);
  }
  // --- send stand sheets
  function toolSheets(flash) {
    adminUrl({ tool: 'sheets' }); spinner('Loading stands…');
    call('adminSheetList', adminReq({})).then(function (r) {
      var o = toolHead('Send stand sheets', 'Emails each stand lead their stand link and a printable sign-in sheet. Stands with no lead send each worker their own time log link. The Hub also sends these on its own schedule; use this to send early or again.');
      var day = '';
      o += '<div class="card">' + (r.stands.length ? r.stands.map(function (x) {
        var hd = x.when !== day ? '<div class="small muted" style="margin-top:8px"><b>' + esc(x.when) + '</b></div>' : ''; day = x.when;
        return hd + '<label class="chk"><input type="checkbox" class="sx" value="' + esc(x.id) + '"> <b>' + esc(x.stand) + '</b>' + (x.start ? ' ' + esc(x.start) : '') +
          '<div class="small muted" style="margin-left:24px">To ' + esc(x.to) + ' · ' + esc(x.status || 'Not sent') + '</div></label>';
      }).join('') + '<button class="btn primary" id="sgo">Send the checked stand sheets</button>' : '<p class="muted">No upcoming stands.</p>') + '<p id="smsg" class="small"></p></div>';
      h(o + footer()); toolWire(); if (typeof flash === 'string') toolMsg(flash);
      on('#sgo', 'click', function () {
        var b = this, ids = Array.prototype.map.call(root.querySelectorAll('.sx:checked'), function (c) { return c.value; }), m = document.getElementById('smsg');
        if (!ids.length) return toolErr(m, new Error('Check at least one stand.'));
        twoTap(b, 'Tap again to email ' + ids.length + ' stand sheet(s)', function () {
          b.disabled = true; m.className = 'small'; m.textContent = 'Sending…';
          call('adminSheetSend', adminReq({ ids: ids })).then(function (x) { toolSheets(x.text); }).catch(function (e) { b.disabled = false; toolErr(m, e); });
        });
      });
    }).catch(adminFail);
  }
  // --- add a worker by hand
  function toolWalkIn(flash) {
    adminUrl({ tool: 'walkin' }); spinner('Loading stands…');
    call('adminWalkInStands', adminReq({})).then(function (r) {
      var o = toolHead('Add a worker by hand', 'For someone working a stand who isn\'t signed up. They go on the stand\'s list and are matched to their volunteer record (or added as new).');
      o += '<div class="card"><label class="small">Stand<select id="ws">' + (r.stands.length ? r.stands.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.label) + '</option>'; }).join('') : '<option value="">No current stands</option>') + '</select></label>' +
        '<label class="small">Full name<input id="wn" maxlength="80"></label><label class="small">Email (needed for their own time log link)<input id="we" type="email"></label>' +
        '<label class="small">Phone (optional)<input id="wp" type="tel"></label>' +
        '<label class="small">Role<select id="wr"><option value="Permit">Adult with permit</option><option value="No permit">No permit (adult or student)</option><option value="Chair">Stand lead</option></select></label>' +
        '<label class="small">Hours count for (student\'s full name or General fund; optional)<input id="wc" maxlength="80"></label>' +
        '<button class="btn primary" id="wgo">Add worker</button><p id="wmsg" class="small"></p></div>';
      h(o + footer()); toolWire(); if (typeof flash === 'string') toolMsg(flash);
      on('#wgo', 'click', function () {
        var b = this, m = document.getElementById('wmsg'), v = function (i) { return document.getElementById(i).value; };
        b.disabled = true; m.className = 'small'; m.textContent = 'Adding…';
        call('adminWalkIn', adminReq({ w: { id: v('ws'), name: v('wn'), email: v('we'), phone: v('wp'), role: v('wr'), credit: v('wc') } }))
          .then(function (x) { toolWalkIn(x.text); }).catch(function (e) { b.disabled = false; toolErr(m, e); });
      });
    }).catch(adminFail);
  }
  // --- add off-signup hours (Dec 10): a past stand, someone who worked it but was never on the sign-up
  function toolOffHours(flash, keep) {
    adminUrl({ tool: 'offhours' }); spinner('Loading stands…');
    call('adminOffStands', adminReq({})).then(function (r) {
      var o = toolHead('Add off-signup hours', 'For someone who already worked a stand but was never on the sign-up. Their hours go to Approve stand logs like any other line, then to the hours database. Stands from the last ' + (r.days || 120) + ' days.');
      var groups = [], byDate = {};
      (r.stands || []).forEach(function (x) { var k = x.date + ' · ' + x.sport; if (!byDate[k]) { byDate[k] = []; groups.push(k); } byDate[k].push(x); });
      var sel = groups.map(function (g) { return '<optgroup label="' + esc(g) + '">' + byDate[g].map(function (x) { return '<option value="' + esc(x.id) + '"' + (keep && keep.id === x.id ? ' selected' : '') + '>' + esc(x.label) + '</option>'; }).join('') + '</optgroup>'; }).join('');
      o += '<div class="card"><label class="small">Stand they worked<select id="os">' + (sel ? '<option value="">Pick the game and stand</option>' + sel : '<option value="">No stands in that time</option>') + '</select></label>' +
        '<label class="small">Find them in the directory (name, email or phone)<div class="row" style="gap:6px"><input id="oq" style="flex:1" autocomplete="off"><button class="btn sm" id="oqgo">Search</button></div></label>' +
        '<div id="ohits"></div><p id="opick" class="small ok" style="font-weight:700"></p>' +
        '<label class="small">Full name (or type it if they\'re new)<input id="on" maxlength="80" autocomplete="off"></label>' +
        '<label class="small">Email (optional; matches their volunteer record)<input id="oe" type="email"></label>' +
        '<label class="small">Phone (optional)<input id="op" type="tel"></label>' +
        '<div class="row" style="gap:10px"><label class="small" style="flex:1">Time in<input id="oi" type="time"></label><label class="small" style="flex:1">Time out<input id="oo" type="time"></label></div>' +
        '<label class="small">Hours count for (student\'s full name, or General fund)<input id="oc" maxlength="80"></label>' +
        '<label class="small">Why they weren\'t on the sign-up<input id="or" maxlength="200" placeholder="e.g. Filled in for a no-show; lead added them on paper"></label>' +
        '<p id="ohrs" class="small muted"></p>' +
        '<button class="btn primary" id="ogo">Add hours</button><p id="omsg" class="small"></p></div>';
      h(o + footer()); toolWire(); if (typeof flash === 'string') toolMsg(flash);
      var v = function (i) { return document.getElementById(i).value; }, pickId = '';
      var unpick = function () { pickId = ''; document.getElementById('opick').textContent = ''; };
      var pick = function (p) {
        pickId = p.personId;
        document.getElementById('on').value = p.name; document.getElementById('oe').value = p.email || ''; document.getElementById('op').value = p.phone || '';
        var kids = String(p.students || '').split(/\s*(?:[,;\/&]|\band\b)\s*/).filter(Boolean);
        if (kids.length === 1 && !v('oc')) document.getElementById('oc').value = kids[0];
        document.getElementById('opick').textContent = '✓ ' + p.name + ' (' + p.personId + ')' + (kids.length > 1 ? '. Students on file: ' + p.students : '');
      };
      if (keep && keep.person) pick(keep.person);
      var search = function () {
        var q = v('oq').trim(), box = document.getElementById('ohits');
        if (q.length < 3) { box.innerHTML = '<p class="small muted">Type at least 3 letters, an email, or 4+ digits of a phone number.</p>'; return; }
        box.innerHTML = '<div class="spin"></div>';
        call('adminSearch', adminReq({ q: q })).then(function (x) {
          var hits = x.hits || [];
          if (!hits.length) { box.innerHTML = '<p class="small muted">No one found. Type their name below and they\'ll be added as new.</p>'; return; }
          box.innerHTML = hits.map(function (p, i) { return '<button class="hit" data-i="' + i + '"><b>' + esc(p.name) + '</b>' + (p.status !== 'Active' ? ' <span class="small muted">(' + esc(p.status) + ')</span>' : '') +
            '<div class="small muted">' + esc([p.personId, p.email, p.phone, p.students].filter(Boolean).join(' · ')) + '</div></button>'; }).join('') + (x.more ? '<p class="small muted">' + x.more + ' more: type more of the name.</p>' : '');
          Array.prototype.forEach.call(box.querySelectorAll('button[data-i]'), function (bt) {
            bt.onclick = function () { box.innerHTML = ''; pick(hits[+bt.getAttribute('data-i')]); };
          });
        }).catch(function (e) { toolErr(box, e); });
      };
      on('#oqgo', 'click', search);
      on('#oq', 'keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); search(); } });
      on('#on', 'input', unpick);
      var stOf = function () { var id = v('os'); return (r.stands || []).filter(function (x) { return x.id === id; })[0]; };
      var mins = function (t) { var m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
      var showHrs = function () {
        var a = mins(v('oi')), b = mins(v('oo')), el = document.getElementById('ohrs'), st = stOf();
        el.textContent = (st && st.start ? 'Scheduled ' + st.start + (st.end ? '–' + st.end : '') + '. ' : '') + (a !== null && b !== null ? 'That is ' + (Math.round(((b - a + 1440) % 1440) / 60 * 100) / 100) + ' hours.' : '');
      };
      ['os', 'oi', 'oo'].forEach(function (i) { on('#' + i, 'change', showHrs); on('#' + i, 'input', showHrs); });
      showHrs();
      on('#ogo', 'click', function () {
        var b = this, m = document.getElementById('omsg');
        if (!v('os')) { m.className = 'err'; m.textContent = 'Pick the stand they worked.'; return; }
        b.disabled = true; m.className = 'small'; m.textContent = 'Adding…';
        call('adminOffAdd', adminReq({ w: { id: v('os'), personId: pickId, name: v('on'), email: v('oe'), phone: v('op'), timeIn: v('oi'), timeOut: v('oo'), credit: v('oc'), reason: v('or') } }))
          .then(function (x) { toolOffHours(x.text, { id: v('os') }); }).catch(function (e) { b.disabled = false; toolErr(m, e); });
      });
    }).catch(adminFail);
  }
  // --- approve stand logs
  function toolLogs(flash) {
    adminUrl({ tool: 'logs' }); spinner('Loading time sheets…');
    call('adminLogStands', adminReq({})).then(function (r) {
      var o = toolHead('Approve stand logs', 'Submitted time sheets waiting to go into the hours database. Check each line against the sign-in photo. Flagged lines need a reason. No-shows go to No-show decisions instead of the database.');
      if (!r.stands.length) o += '<div class="card"><p class="muted">Nothing waiting.</p></div>';
      r.stands.forEach(function (g, gi) {
        o += '<div class="card"><h2>' + esc(g.stand) + ' · ' + esc(g.date) + '</h2><div class="small muted">' + esc(g.status || '') + (g.by ? ' · sent by ' + esc(g.by) : '') + '</div>' +
          (g.photos.length ? '<div class="small">' + g.photos.map(function (u, k) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">Sign-in sheet photo' + (g.photos.length > 1 ? ' ' + (k + 1) : '') + '</a>'; }).join(' · ') + '</div>' : '<div class="small err">No sign-in sheet photo</div>');
        g.lines.forEach(function (x) {
          o += '<div style="border-top:1px solid #e2e8f0;padding:8px 0"><label class="chk" style="padding:0"><input type="checkbox" class="lg" data-g="' + gi + '" value="' + esc(x.id) + '"' + (x.two ? ' disabled' : ' checked') + '> <b>' + esc(x.worker) + '</b> ' +
            (x.worked === 'Worked' ? esc(x.tin) + '–' + esc(x.tout) + ' · ' + x.hours + ' h' : '<span class="err">' + esc(x.worked || 'No-show') + '</span>') + '</label>' +
            '<div class="small muted" style="margin-left:24px">For ' + esc(x.student || x.credit || '(no student)') + (x.program ? ' · ' + esc(x.program) : '') + '</div>' +
            // Nov 15: the liaison's time fix (the lead's times stay as sent; the adjusted ones count)
            (x.adj ? '<div class="small" style="margin-left:24px;color:#1d4ed8">' + esc(x.adj) + (x.aby ? ' · ' + esc(x.aby) : '') + '</div>' : '') +
            (x.worked === 'Worked' ? '<div style="margin-left:24px"><a href="#" class="small ladj" data-id="' + esc(x.id) + '">' + (x.adj ? 'Change adjustment' : 'Adjust times') + '</a>' +
              '<div class="lafm" hidden data-id="' + esc(x.id) + '" style="margin-top:6px;padding:8px;border:1px solid #cbd5e1;border-radius:8px">' +
              '<div class="small muted">Lead sent ' + esc(x.lin || '?') + '–' + esc(x.lout || '?') + '. Change what the sign-in sheet shows; the lead\'s times are kept.</div>' +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px"><label class="small">Time in<input type="time" class="lai" value="' + to24(x.ain || x.lin) + '"></label>' +
              '<label class="small">Time out<input type="time" class="lao" value="' + to24(x.aout || x.lout) + '"></label></div>' +
              '<label class="small" style="display:block;margin-top:6px">Reason<input class="lar" list="adjReasons" value="' + esc(x.areason || (r.reasons || [])[0] || '') + '" placeholder="Matched to sign-in photo"></label>' +
              '<div style="margin-top:6px"><button class="btn primary lasave" data-id="' + esc(x.id) + '" data-lin="' + esc(to24(x.lin)) + '" data-lout="' + esc(to24(x.lout)) + '">Save adjustment</button>' +
              (x.adj ? ' <button class="btn laclr" data-id="' + esc(x.id) + '">Undo (use the lead\'s times)</button>' : '') + '<span class="small lamsg"></span></div></div></div>' : '') +
            (x.two ? '<div class="small err" style="margin-left:24px">Names more than one student (' + esc(x.credit) + '). Fix "Credit to" on the Stand Log tab first.</div>' : '') +
            (x.flags && !x.two ? '<div class="small" style="margin-left:24px;color:#b45309">Flags: ' + esc(x.flags) + (x.early ? ' · early start ' + esc(x.early) : '') + (x.adj && x.areason ? ' (from the lead\'s times; the adjustment is the reason)' : '') + '</div>' +
              (x.adj && x.areason ? '' : '<input class="lr" data-id="' + esc(x.id) + '" placeholder="Why is this OK? (saved as the approval reason)" value="' + esc(x.reason) + '" style="margin-left:24px;width:calc(100% - 24px)">') : '') + '</div>';
        });
        o += '<button class="btn primary lgo" data-g="' + gi + '">Approve the checked lines</button><p class="small lmsg" data-g="' + gi + '"></p></div>';
      });
      o += '<datalist id="adjReasons">' + (r.reasons || []).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>';
      h(o + footer()); toolWire(); if (typeof flash === 'string') toolMsg(flash);
      on('.ladj', 'click', function (e) { e.preventDefault(); var f = root.querySelector('.lafm[data-id="' + this.getAttribute('data-id') + '"]'); if (f) f.hidden = !f.hidden; });
      var adjSend = function (b, clear) {
        var f = b.closest('.lafm'), m = f.querySelector('.lamsg'), ai = clear ? '' : f.querySelector('.lai').value, ao = clear ? '' : f.querySelector('.lao').value, why = clear ? '' : f.querySelector('.lar').value.trim();
        if (!clear && ai === b.getAttribute('data-lin') && ao === b.getAttribute('data-lout')) { m.className = 'small err lamsg'; m.textContent = ' Those are the lead\'s times. Change a time first.'; return; }
        if (!clear && !why) { m.className = 'small err lamsg'; m.textContent = ' Pick a reason.'; return; }
        b.disabled = true; m.className = 'small lamsg'; m.textContent = ' Saving…';
        call('adminLogAdjust', adminReq({ id: b.getAttribute('data-id'), adjIn: ai, adjOut: ao, reason: why })).then(function (x) {
          toolLogs('Saved: ' + x.note + (x.hours !== '' ? ' (' + x.hours + ' h)' : '') + '.');
        }).catch(function (e) { b.disabled = false; toolErr(m, e); });
      };
      on('.lasave', 'click', function () { adjSend(this, false); });
      on('.laclr', 'click', function () { adjSend(this, true); });
      on('.lgo', 'click', function () {
        var b = this, gi = b.getAttribute('data-g'), m = root.querySelector('.lmsg[data-g="' + gi + '"]'), reasons = {};
        var ids = Array.prototype.map.call(root.querySelectorAll('.lg[data-g="' + gi + '"]:checked'), function (c) { return c.value; });
        Array.prototype.forEach.call(root.querySelectorAll('.lr'), function (i) { if (i.value.trim()) reasons[i.getAttribute('data-id')] = i.value.trim(); });
        if (!ids.length) return toolErr(m, new Error('Check at least one line.'));
        twoTap(b, 'Tap again to send ' + ids.length + ' line(s) to the hours database', function () {
          b.disabled = true; m.className = 'small'; m.textContent = 'Approving…';
          call('adminLogApprove', adminReq({ ids: ids, reasons: reasons })).then(function (x) {
            toolLogs(x.added + ' shift(s) added to the hours database' + (x.skipped ? ', ' + x.skipped + ' no-show(s) sent to No-show decisions' : '') + '.' +
              (x.left ? ' ' + x.left + ' line(s) were not approved (a flag with no reason, or two students named).' : '') + (x.notes.length ? ' ' + x.notes.join(' ') : ''));
          }).catch(function (e) { b.disabled = false; toolErr(m, e); });
        });
      });
    }).catch(adminFail);
  }
  // --- no-show decisions
  function toolNoShows(flash) {
    adminUrl({ tool: 'noshows' }); spinner('Loading no-shows…');
    call('adminNoShows', adminReq({})).then(function (r) {
      var o = toolHead('No-show decisions', 'A stand lead marked these people as no-shows. NCNS (no call, no show) counts toward the limit of ' + r.limit + ' (' + esc(r.window) + ') and emails them. Excused never counts. Mistake means they did work.');
      o += '<div class="card">' + (r.items.length ? r.items.map(function (x) {
        return '<div style="border-top:1px solid #e2e8f0;padding:8px 0"><b>' + esc(x.worker) + '</b> <span class="small muted">' + esc(x.stand) + ' · ' + esc(x.date) + (x.by ? ' · marked by ' + esc(x.by) : '') + '</span>' +
          (x.note ? '<div class="small muted">' + esc(x.note) + '</div>' : '') +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><select class="nd" data-id="' + esc(x.id) + '">' + r.decisions.map(function (d) { return '<option' + (d === x.decision ? ' selected' : '') + '>' + esc(d) + '</option>'; }).join('') + '</select>' +
          '<input class="nn" data-id="' + esc(x.id) + '" placeholder="Note (optional)" value="' + esc(x.dnote) + '"></div></div>';
      }).join('') : '<p class="muted">No open no-shows.</p>') + '</div>' +
        '<div class="card"><h2>What recording will do</h2><p id="npv" class="small" style="white-space:pre-line">' + esc(r.preview || 'Nothing new decided yet.') + '</p>' +
        '<button class="btn primary" id="ngo"' + (r.preview ? '' : ' disabled') + '>Record these decisions</button><p id="nmsg" class="small" style="white-space:pre-line"></p></div>';
      h(o + footer()); toolWire(); if (typeof flash === 'string') toolMsg(flash);
      var save = function () {
        var id = this.getAttribute('data-id'), sel = root.querySelector('.nd[data-id="' + id + '"]'), nt = root.querySelector('.nn[data-id="' + id + '"]'), m = document.getElementById('nmsg');
        m.className = 'small'; m.textContent = 'Saving…';
        call('adminNoShowSet', adminReq({ id: id, decision: sel.value, note: nt.value })).then(function (x) {
          m.textContent = ''; document.getElementById('npv').textContent = x.preview || 'Nothing new decided yet.'; document.getElementById('ngo').disabled = !x.preview;
        }).catch(function (e) { toolErr(m, e); });
      };
      on('.nd', 'change', save); on('.nn', 'change', save);
      on('#ngo', 'click', function () {
        var b = this, m = document.getElementById('nmsg');
        twoTap(b, 'Tap again to record (NCNS emails go out)', function () {
          b.disabled = true; m.className = 'small'; m.textContent = 'Recording…';
          call('adminNoShowRecord', adminReq({})).then(function (x) { toolNoShows(x.text); }).catch(function (e) { b.disabled = false; toolErr(m, e); });
        });
      });
    }).catch(adminFail);
  }
  // --- Hub health
  function toolHealth() {
    adminUrl({ tool: 'health' }); spinner('Checking the Hub…');
    call('adminHealth', adminReq({})).then(function (r) {
      var o = toolHead('Hub health', 'Read only. Fixes (resetting the email breaker, approving held changes) stay in the Hub spreadsheet: Admin › Health check + safety breakers.');
      o += '<div class="card"><div class="hrow"><span>Mode</span><b>' + esc(r.mode || '?') + '</b></div>' +
        '<div class="hrow"><span>Email breaker</span><b class="' + (r.breaker ? 'err' : 'ok') + '">' + esc(r.breaker || 'off (normal)') + '</b></div>' +
        '<div class="hrow"><span>Held big changes</span><b>' + r.held + '</b></div>' +
        '<div class="hrow"><span>Emails left today (Google)</span><b>' + (r.quota == null ? '?' : r.quota) + '</b></div></div>' +
        '<div class="card"><h2>Health check</h2>' + (r.issues.length ? '<ol style="padding-left:20px">' + r.issues.map(function (x) { return '<li style="margin-bottom:6px">' + esc(x) + '</li>'; }).join('') + '</ol>' : '<p class="ok">All clear.</p>') + '</div>';
      o += '<div class="card"><h2>Phone alerts</h2><p class="small muted">The Hub pushes an alert to your phone (ntfy app) when someone fails to sign in 3 times, a time sheet is overdue, or a breaker trips. Alerts never include names or contact info.</p>' +
        '<button class="btn" id="alerttest">Send a test alert</button><p id="alertmsg" class="small"></p></div>';
      h(o + footer()); toolWire();
      on('#alerttest', 'click', function () {
        var b = this, m = document.getElementById('alertmsg'); b.disabled = true; m.className = 'small'; m.textContent = 'Sending…';
        call('adminAlertTest', adminReq({})).then(function (x) { b.disabled = false; m.className = 'small ok'; m.textContent = x.text; }).catch(function (e) { b.disabled = false; m.className = 'small err'; m.textContent = e.message; });
      });
    }).catch(adminFail);
  }
  // --- Nov 21: Admins and permissions (super admins only). Lists › Portal admins + Admin level; Super admins are read only here.
  function toolPerms(flash) {
    adminUrl({ tool: 'perms' }); spinner('Loading admins…');
    call('adminPerms', adminReq({})).then(function (r) {
      PERM_LEVELS = r.levels || PERM_LEVELS;
      var o = toolHead('Admins and permissions', 'Changes take effect on the person\'s next tap. Super admins are changed only in the spreadsheet (Lists › Super admins).');
      o += '<div class="card"><h2>Super admins</h2>' + (r.supers.length ? r.supers.map(function (x) { return '<div class="hrow"><span>' + esc(x.who || x.key) + '</span><b class="small">' + esc(x.who ? x.key : '') + '</b></div>'; }).join('') : '<p class="muted">None.</p>') + '</div>';
      o += '<div class="card"><h2>Portal admins (' + r.admins.length + ')</h2>' + r.admins.map(function (x, i) {
        return '<div style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,.08)"><b>' + esc(x.who || x.key) + '</b>' + (x.inactive ? ' <span class="err small">inactive</span>' : '') +
          '<div class="small muted">' + esc(x.who ? x.key : 'not matched to anyone on People') + (x.raw && x.raw !== x.level ? ' · sheet says "' + esc(x.raw) + '"' : '') + '</div>' +
          '<div class="row" style="gap:8px"><select class="pmlvl" data-i="' + i + '">' + permOpts(x.level) + '</select><button class="btn sm pmsave" data-i="' + i + '">Save</button></div></div>';
      }).join('') + '</div>';
      o += '<div class="card"><h2>Add an admin</h2><p class="small muted">Easiest: find the volunteer and set their level on their admin page. Or type the Google email they sign in with, or a Person ID.</p>' +
        '<input id="pmkey" placeholder="email or Person ID"><select id="pmnew">' + permOpts('Viewer').replace('<option>None</option>', '') + '</select><button class="btn primary" id="pmadd">Add admin</button></div>';
      h(o + footer()); toolWire(); if (typeof flash === 'string') toolMsg(flash);
      var go = function (b, body, label) {
        twoTap(b, label, function () {
          b.disabled = true; toolMsg('Saving…', 'small');
          call('adminPermsSet', adminReq(body)).then(function (x) { toolPerms(x.text); }).catch(function (e) { b.disabled = false; toolMsg(e.message, 'err'); });
        });
      };
      on('.pmsave', 'click', function () {
        var i = Number(this.getAttribute('data-i')), x = r.admins[i], v = document.querySelector('.pmlvl[data-i="' + i + '"]').value;
        go(this, v === 'None' ? { key: x.key, remove: true } : { key: x.key, level: v }, v === 'None' ? 'Tap again: remove' : 'Tap again: ' + v);
      });
      on('#pmadd', 'click', function () {
        var k = document.getElementById('pmkey').value.trim(), v = document.getElementById('pmnew').value;
        if (!k) { toolMsg('Type an email or Person ID.', 'err'); return; }
        go(this, { key: k, level: v }, 'Tap again: add ' + k + ' as ' + v);
      });
    }).catch(adminFail);
  }
  // --- one volunteer: fix name, email their code, new code (on their admin page)
  function toolPersonCard(a) {
    if (!a || !a.pid || !TOOLS || (TOOLS.level || 4) < 2) return '';
    return '<div class="card wide"><h2>More for this volunteer</h2>' +
      ((TOOLS.tools || []).indexOf('offhours') >= 0 ? '<button class="btn" id="voff">Add off-signup hours for them</button>' : '') +
      ((TOOLS.tools || []).indexOf('qr') >= 0 ? '<button class="btn primary" id="vqr">Show sign-in QR for their phone</button>' : '') +
      '<button class="btn" id="vname">Fix their name</button><div id="vnbox" style="display:none">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="small">First (legal)<input id="vf" value="' + esc(a.first) + '"></label><label class="small">Last<input id="vl" value="' + esc(a.last) + '"></label></div>' +
      '<label class="small">Goes by (optional)<input id="vg" value="' + esc(a.goesBy) + '"></label><button class="btn primary" id="vnsave">Save the name</button>' +
      '<p class="small muted">Their folder and files are renamed too, and the old name is kept under Also appears as.</p></div>' +
      '<button class="btn" id="vcode">Email them their code</button>' +
      '<button class="btn" id="vtext">Text them their code</button><div id="vtbox"></div>' +
      '<button class="btn" id="vreset">Give them a new code</button><label class="chk"><input type="checkbox" id="vremail" checked> Email the new code to them</label>' +
      '<p class="small muted">A new code stops their old code and links right away. Use it if someone else got hold of theirs.</p>' +
      // Nov 21: unlink Google sign-in. Shown only when the Hub reports a linked Google email (older Hubs send none, so it stays hidden).
      '<div id="vgbox">' + (a.google || []).map(function (g) { return '<button class="btn vgun" data-g="' + esc(g) + '">Unlink Google sign-in (' + esc(g) + ')</button>'; }).join('') +
      ((a.google || []).length ? '<p class="small muted">Use it when they can\'t get in by typing their email ("This email signs in with Google"). Their code and Hub emails don\'t change.</p>' : '') + '</div>' +
      permCard(a.perm) + '<p id="vmsg" class="small"></p></div>';
  }
  // Dec 10 (Nick): "pull up a QR code they can scan that gets them registered on their phone", instead of texting them a link.
  // Full-screen QR of their personal link (Hub section 74), no expiry. Scanning it opens their page and remembers them on that phone.
  function qrLib(cb) {
    if (window.qrcode) return cb();
    var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
    s.onload = function () { cb(); }; s.onerror = function () { cb(new Error('The QR drawing library could not load. Check the connection and try again.')); }; document.body.appendChild(s);
  }
  function qrShow(pid, btn) {
    var m = document.getElementById('vmsg'); if (btn) btn.disabled = true; if (m) { m.className = 'small'; m.textContent = 'Making their QR code…'; }
    call('adminQrLink', adminReq({ pid: pid })).then(function (x) {
      qrLib(function (err) {
        if (btn) btn.disabled = false;
        if (err) { if (m) { m.className = 'err'; m.textContent = err.message; } return; }
        if (m) m.textContent = '';
        qrOverlay(x);
      });
    }).catch(function (e) { if (btn) btn.disabled = false; toolErr(m, e); });
  }
  function qrOverlay(x) {
    var old = document.getElementById('qrov'); if (old) old.remove();
    var ov = document.createElement('div'); ov.id = 'qrov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Sign-in QR code');
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(7,10,18,.92);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px';
    ov.innerHTML = '<div style="background:#fff;color:#111827;border-radius:24px;padding:22px;max-width:400px;width:100%;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.5);font-family:Inter,sans-serif">' +
      '<div style="font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#b45309">Edgewood Volunteer Hub</div>' +
      '<div style="font-size:22px;font-weight:800;margin:6px 0 2px">' + esc(x.name || x.first || 'Volunteer') + '</div>' +
      '<div style="font-size:15px;color:#374151;margin-bottom:12px">Scan with ' + (x.minor ? 'your (or your parent\'s)' : 'your') + ' phone camera to open your volunteer page. Your phone will remember you.</div>' +
      '<div id="qrbox" style="position:relative;width:100%;max-width:320px;aspect-ratio:1;margin:0 auto"></div>' +
      '<div style="font-size:12px;color:#6b7280;margin:10px 0 14px">This is their personal link. Only show it to them in person.</div>' +
      '<button id="qrx" style="width:100%;min-height:46px;border:0;border-radius:12px;background:#f2c230;color:#1a1300;font:700 15px Inter,sans-serif;cursor:pointer">Done</button></div>';
    document.body.appendChild(ov);
    var box = document.getElementById('qrbox');
    try { var qr = window.qrcode(0, 'M'); qr.addData(x.url); qr.make(); box.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); var sv = box.querySelector('svg'); if (sv) { sv.style.width = '100%'; sv.style.height = '100%'; sv.style.display = 'block'; } }
    catch (e) { box.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; }
    var lock = null; try { navigator.wakeLock && navigator.wakeLock.request('screen').then(function (l) { lock = l; }).catch(function () {}); } catch (e) {}
    var close = function (fromPop) { try { lock && lock.release(); } catch (e) {} ov.remove(); document.removeEventListener('keydown', esc1); if (fromPop !== true) sheetDone(close); };
    sheetOpen(close);
    var esc1 = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc1);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.getElementById('qrx').onclick = close;
  }
  // Nov 21: super admin (Lists › Super admins, sheet only) manages admin access. a.perm comes only to super admins.
  function permOpts(cur) { return ['None'].concat(PERM_LEVELS).map(function (x) { return '<option' + (x === cur ? ' selected' : '') + '>' + x + '</option>'; }).join(''); }
  var PERM_LEVELS = ['Viewer', 'Coordinator', 'Manager', 'Full'];
  function permCard(p) {
    if (!p) return '';
    if (p.levels) PERM_LEVELS = p.levels;
    var byPid = null, others = [];
    (p.entries || []).forEach(function (e) { if (e.key === String(p.pid).toLowerCase()) byPid = e; else others.push(e); });
    return '<div style="border-top:1px solid rgba(255,255,255,.12);margin-top:12px;padding-top:12px"><h2 style="margin-top:0">Admin access <span class="small muted">(super admin)</span></h2>' +
      (p.superAdmin ? '<p class="small"><b>Super admin.</b> That is set on Lists › Super admins in the spreadsheet only.</p>' : '') +
      '<label class="small">Admin level (by Person ID ' + esc(p.pid) + ', follows their emails)<select id="vplvl">' + permOpts(byPid ? byPid.level : 'None') + '</select></label>' +
      '<button class="btn" id="vpsave">Save admin level</button>' +
      others.map(function (e) { return '<div class="small" style="margin:6px 0">Also listed by email <b>' + esc(e.key) + '</b> as ' + esc(e.level) + ' <button class="btn sm vprm" data-k="' + esc(e.key) + '">Remove</button></div>'; }).join('') +
      '<p class="small muted">Viewer: look up, rosters, directory, texts. Coordinator: + act for volunteers, time sheets, roster changes, codes. Manager: + Manage stands, paperwork, approvals, cancel. Full: everything. They sign in with Google using an email on their People row.</p></div>';
  }
  function toolPersonWire(a) {
    if (!document.getElementById('vname')) return;
    var m = function () { return document.getElementById('vmsg'); }, pid = a.pid;
    on('#voff', 'click', function () { toolOffHours(null, { person: { personId: pid, name: a.name, email: String(a.email || '').split(/\s*,\s*/)[0], phone: String(a.phone || '').split(';')[0], students: a.students } }); });
    on('#vqr', 'click', function () { qrShow(pid, this); });
    on('#vname', 'click', function () { var x = document.getElementById('vnbox'); x.style.display = x.style.display === 'none' ? '' : 'none'; });
    on('#vnsave', 'click', function () {
      var b = this; b.disabled = true; m().className = 'small'; m().textContent = 'Saving…';
      call('adminFixName', adminReq({ pid: pid, first: document.getElementById('vf').value, last: document.getElementById('vl').value, goesBy: document.getElementById('vg').value }))
        .then(function (x) { b.disabled = false; m().className = 'small ok'; m().textContent = x.text; }).catch(function (e) { b.disabled = false; toolErr(m(), e); });
    });
    on('#vcode', 'click', function () {
      var b = this; twoTap(b, 'Tap again to email their code', function () {
        b.disabled = true; m().className = 'small'; m().textContent = 'Sending…';
        call('adminSendCode', adminReq({ pid: pid })).then(function (x) { b.disabled = false; m().className = 'small ok'; m().textContent = x.text; }).catch(function (e) { b.disabled = false; toolErr(m(), e); });
      });
    });
    // Nov 16: opens Messages on this phone with their link and code filled in (sent from the admin's own number). On a computer: copy the text.
    on('#vtext', 'click', function () {
      var b = this; b.disabled = true; m().className = 'small'; m().textContent = 'Getting their number…';
      call('adminTextCode', adminReq({ pid: pid })).then(function (x) {
        b.disabled = false; m().className = 'small ok'; m().textContent = 'Text ready for ' + x.to + ' (' + x.phone + '). Check it, then tap Send.';
        var href = 'sms:' + x.phone + (/iPhone|iPad|iPod|Mac/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(x.body);
        if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) { location.href = href; return; }
        document.getElementById('vtbox').innerHTML = '<p class="small">On a phone this opens Messages. From here, copy it and text it to <b>' + esc(x.phone) + '</b>:</p>' +
          '<textarea id="vtt" rows="5" readonly style="width:100%">' + esc(x.body) + '</textarea><button class="btn" id="vtcopy">Copy the text</button>';
        on('#vtcopy', 'click', function () { var t = document.getElementById('vtt'); t.select(); try { navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); } this.textContent = 'Copied'; });
      }).catch(function (e) { b.disabled = false; toolErr(m(), e); });
    });
    on('#vreset', 'click', function () {
      var b = this; twoTap(b, 'Tap again: their old code stops working', function () {
        b.disabled = true; m().className = 'small'; m().textContent = 'Working…';
        call('adminResetCode', adminReq({ pid: pid, email: document.getElementById('vremail').checked })).then(function (x) { b.disabled = false; m().className = 'small ok'; m().textContent = x.text; }).catch(function (e) { b.disabled = false; toolErr(m(), e); });
      });
    });
    on('#vpsave', 'click', function () {
      var b = this, v = document.getElementById('vplvl').value;
      twoTap(b, v === 'None' ? 'Tap again: remove their admin access' : 'Tap again: make them ' + v, function () {
        b.disabled = true; m().className = 'small'; m().textContent = 'Saving…';
        call('adminPermsSet', adminReq(v === 'None' ? { key: pid, remove: true } : { key: pid, level: v })).then(function (x) { b.disabled = false; m().className = 'small ok'; m().textContent = x.text; })
          .catch(function (e) { b.disabled = false; toolErr(m(), e); });
      });
    });
    on('.vprm', 'click', function () {
      var b = this, k = b.getAttribute('data-k');
      twoTap(b, 'Tap again', function () {
        b.disabled = true; call('adminPermsSet', adminReq({ key: k, remove: true })).then(function (x) { b.parentNode.style.display = 'none'; m().className = 'small ok'; m().textContent = x.text; })
          .catch(function (e) { b.disabled = false; toolErr(m(), e); });
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.vgun'), function (btn) {
      btn.addEventListener('click', function () {
        var b = this, g = b.getAttribute('data-g'); twoTap(b, 'Tap again to unlink ' + g, function () {
          b.disabled = true; m().className = 'small'; m().textContent = 'Unlinking…';
          call('adminGoogleUnlink', adminReq({ pid: pid, gEmail: g })).then(function (x) { b.style.display = 'none'; m().className = 'small ok'; m().textContent = x.text; })
            .catch(function (e) { b.disabled = false; toolErr(m(), e); });
        });
      });
    });
  }
  // ---------- admin: Manage stands (section 32 on the Hub). The Manage stands dialog from the Hub spreadsheet, for phones.
  // Create a Hub game, add stands and positions (or start from a saved layout), set open / lock, notes; edit or delete it later.
  // The Hub refuses changes that would strand people already signed up.
  var MS = null;
  function msCss() {
    if (document.getElementById('mscss')) return;
    var s = document.createElement('style'); s.id = 'mscss';
    s.textContent = '.ms2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ms2 label,.mslab{display:block;font-size:13px;color:#475569;margin-top:8px}' +
      '.msst{border:1px solid #cbd5e1;border-radius:10px;padding:10px;margin:12px 0;background:#f8fafc}.msst .hd{display:flex;gap:6px;align-items:center}' +
      '.msst .code{width:80px;text-transform:uppercase;font-weight:700;margin:0}.msst .tpl{margin:0;flex:1}.msx{border:0;background:none;color:#b91c1c;font-size:20px;padding:0 6px;cursor:pointer}' +
      '.mspos{border-top:1px solid #e2e8f0;padding:8px 0 4px}.mspos .r1{display:flex;gap:6px;align-items:center}.mspos .n{margin:0;flex:1}.mspos .q{margin:0;width:64px}' +
      '.mspos .r2{display:flex;gap:14px;flex-wrap:wrap;font-size:14px;margin-top:4px}.mspos .r2 label{display:flex;align-items:center;gap:4px}.mspos .r2 input{width:auto;margin:0}' +
      '.mspos .tm{display:none;gap:6px;align-items:center;font-size:13px;margin-top:4px}.mspos .tm.on{display:flex}.mspos .tm input{margin:0}' +
      '.msck{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:15px}.msck input{width:auto;margin:0}' +
      '.msfoot{position:sticky;bottom:0;background:#fff;border-top:1px solid #e2e8f0;padding:10px 12px;margin:0 -12px -12px;border-radius:0 0 12px 12px}' +
      '.mssv{display:none;gap:6px;margin-top:6px}.mssv.on{display:flex}.mssv input{margin:0}';
    document.head.appendChild(s);
  }
  function msMin(t) { var m = String(t || '').match(/^(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }
  function msHm(m) { m = ((m % 1440) + 1440) % 1440; return (m < 600 ? '0' : '') + Math.floor(m / 60) + ':' + (m % 60 < 10 ? '0' : '') + (m % 60); }
  function msQ(sel, el) { return (el || root).querySelector(sel); }
  function msAll(sel, el) { return Array.prototype.slice.call((el || root).querySelectorAll(sel)); }
  /** Open Manage stands. event/date (optional) opens that game for editing. */
  function adminManage(event, date, flash) {
    adminUrl({ ms: '1', ev: event || '', d: date || '' });
    state.page = 'Portal admin manage stands'; spinner('Loading Manage stands…');
    call('adminStandForm', adminReq({})).then(function (r) {
      MS = { data: r, orig: null }; msCss();
      var lockO = (r.lockOpts || []).map(function (h) { return '<option value="' + h + '">' + (h ? h + ' hours before start' : 'No lock') + '</option>'; }).join('');
      h(adminBar() + '<div class="card"><div class="row"><button class="btn sm" id="msback">← Back</button><b>Manage stands</b><span></span></div>' +
        '<p class="small muted">To change a game, use its Manage button on the admin home. Every save is logged with your name.</p>' +
        '<select id="msgames" style="display:none"></select><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn" id="msnew" style="width:auto">+ New game</button>' +
        '<select id="msgt" style="flex:1;min-width:180px;margin:0"></select><button class="btn sm" id="mscopy" style="display:none;width:auto">Copy this game</button></div>' +
        '<p id="msmode" style="font-weight:700;color:#0b2545;margin:12px 0 0"></p><p class="ok" id="msflash" style="font-weight:700"></p></div>' +
        '<div class="card"><h2>The game</h2><label class="mslab">Event name<input id="msev" maxlength="60" placeholder="IU Football vs Purdue"></label>' +
        '<label class="mslab">Game date<input type="date" id="msdt"></label>' +
        '<label class="msck"><input type="checkbox" id="mstbd"> Time TBD</label>' +
        '<div class="ms2"><label>Stands open<input type="time" id="msop" value="10:30"></label><label>Stands close<input type="time" id="mscl" value="16:00"></label></div>' +
        '<h2 style="margin-top:16px">Sign-up</h2><label class="msck"><input type="checkbox" id="msoa"> Open sign-up at a set time</label>' +
        '<input type="datetime-local" id="msgl" disabled>' +
        '<label class="mslab">Lock sign-up<select id="mslk">' + lockO + '</select></label>' +
        '<label class="mslab">Status<select id="msst"><option value="Auto">Auto (follow open and lock)</option><option value="Open">Open now</option><option value="Locked">Closed now</option></select></label>' +
        '<p class="small muted">Not set to open at a time = open as soon as you save. Lock = no new sign-ups or self-cancels after that (hand-offs still work). Status overrides both.</p>' +
        '<label class="mslab">Event info (the Event info button on the board and their dashboard; start a line with * for a bullet)<textarea id="msnt" maxlength="5000" placeholder="* Where to check in&#10;* What to wear…"></textarea></label>' +
        // Dec 16 (78): ticket + parking. Ticket shows on the board, the sign-up email and the dashboard; parking is a pill on both.
        '<label class="msck"><input type="checkbox" id="mstk"> Ticket required for volunteers</label><p class="small muted" style="margin:2px 0 0 24px">Shows a bold "Ticket required" on the sign-up board, the sign-up email and their dashboard. Unticked = a small "No ticket needed".</p>' +
        '<div id="mspubox" style="display:none;margin-left:24px"><label class="mslab">Ticket pickup info<select id="mspu"><option value="std">Standard (Settings › Ticket pickup info)</option><option value="own">This game\'s own pickup info</option></select></label>' +
        '<div id="mspustd" class="small muted" style="white-space:pre-wrap;background:#f8fafc;border-radius:8px;padding:8px;margin-top:6px"></div>' +
        '<textarea id="mspuown" maxlength="2000" placeholder="Where and when volunteers pick up their ticket for this game…" style="display:none"></textarea></div>' +
        '<label class="mslab">Parking map<select id="mspm"><option value="">None</option></select></label>' +
        '<label class="mslab">Parking info<textarea id="mspk" maxlength="2000" placeholder="Where to park, which gate to use, a map link…"></textarea></label><p class="small muted" style="margin:2px 0 0">Blank = no Parking button. Links become tappable.</p></div>' +
        '<div class="card"><h2>Stands</h2><p class="small muted" id="mshint"></p><datalist id="mspl"></datalist><div id="msstands"></div><button class="btn" id="msadd">+ Add stand</button>' +
        '<div class="msfoot"><div class="small" id="mssum" style="font-weight:700;color:#0b2545"></div><button class="btn primary" id="msgo"></button><p class="small" id="msmsg"></p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="mssend">Send updates now</button><button class="btn sm" id="msgsv">Save game as template</button><button class="btn sm" id="msdel" style="color:#b91c1c;border-color:#b91c1c;display:none">Delete this game</button></div>' +
        '<div id="msgtbox" style="display:none;margin-top:10px;padding:10px 12px;border:1px solid #d6dde6;border-radius:10px">' +
        '<b>Save this whole game as a template</b><p class="small muted" style="margin:4px 0 8px">Saves every stand, position, stand note, the game notes, the lock and the stand hours (times are kept relative to stands open, so it fits any game). Same name = replaces it.</p>' +
        '<div style="display:flex;gap:6px"><input id="msgtn" maxlength="40" placeholder="Template name, like Football (all stands)" style="flex:1;margin:0"><button class="btn sm" id="msgtgo" style="width:auto">Save</button><button class="msx" id="msgtx">✕</button></div>' +
        '<div id="msgtlist" class="small" style="margin-top:8px"></div></div></div></div>' + footer());
      wireAdminBar();
      (r.positions || []).forEach(function (p) { var o = document.createElement('option'); o.value = p.name; msQ('#mspl').appendChild(o); });
      on('#msback', 'click', adminSearch);
      on('#msnew', 'click', function () { msNew(); });
      on('#msgt', 'change', function () { var k = this.value; this.value = ''; if (k) msFromTpl(k); });
      on('#mscopy', 'click', msCopy);
      on('#mstk', 'change', msPickupShow); on('#mspu', 'change', msPickupShow);   // 78: ticket pickup choice
      on('#msgsv', 'click', function () { var b = msQ('#msgtbox'); b.style.display = b.style.display === 'none' ? '' : 'none'; if (b.style.display === '') { msGtList(); msQ('#msgtn').focus(); } });
      on('#msgtx', 'click', function () { msQ('#msgtbox').style.display = 'none'; });
      on('#msgtgo', 'click', msGtSave);
      msGtOpts();
      on('#msgames', 'change', function () { var i = this.value; if (i !== '') msLoad(MS.data.games[Number(i)]); });
      on('#mstbd', 'change', msTbd);
      on('#msoa', 'change', function () { msQ('#msgl').disabled = !this.checked; });
      on('#msop', 'focus', function () { this.setAttribute('data-prev', this.value); });
      on('#msop', 'change', msShift);
      on('#msadd', 'click', function () { msStand('', null, '', false); msTbd(); });
      on('#msgo', 'click', msSave); on('#mssend', 'click', msSend); on('#msdel', 'click', msDel);
      // Opened from a roster or the games list: go straight to that game (names compared loosely; dates as yyyy-mm-dd).
      var nm = function (x) { return String(x || '').replace(/^hub:\s*/i, '').toLowerCase().replace(/[^a-z0-9]+/g, ''); };
      var dk = function (x) { var m = String(x || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/) || String(x || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (!m) return ''; return m[1].length === 4 ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : m[3] + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2); };
      var hit = -1, sameDay = []; (r.games || []).forEach(function (g, i) {
        if (!event || dk(g.date) !== dk(date)) return; sameDay.push(i); if (nm(g.event) === nm(event)) hit = i; });
      if (hit < 0 && sameDay.length === 1) hit = sameDay[0];
      if (hit >= 0) msLoad(r.games[hit]);
      else { msNew(); if (event) msMsg('Couldn\'t find ' + String(event).replace(/^hub:\s*/i, '') + ' ' + (date || '') + ' in the list. Pick it from "Open a Hub game".', 'err'); }
      if (flash) msQ('#msflash').textContent = flash;
    }).catch(adminFail);
  }
  function msFillGames(sel) {
    var g = MS.data.games || [];
    msQ('#msgames').innerHTML = '<option value="">' + (g.length ? 'Open a Hub game…' : 'No Hub games yet') + '</option>' +
      g.map(function (x, i) { return '<option value="' + i + '">' + esc(x.label) + '</option>'; }).join('');
    msQ('#msgames').value = sel == null ? '' : String(sel);
  }
  function msMode() {
    var o = MS.orig;
    msQ('#msmode').textContent = o ? 'Editing ' + o.label : (MS.from ? 'New game · ' + MS.from : 'New game');
    msQ('#mscopy').style.display = o ? '' : 'none';
    msQ('#msgo').textContent = o ? 'Save changes' : 'Create the game';
    msQ('#msdel').style.display = o ? '' : 'none'; msDisarm();
    msQ('#mshint').textContent = o ? 'Saving rewrites changed positions and deletes stands you removed. People already signed up are protected: their position can grow but not shrink below them, and the name and date can\'t change.'
      : 'Each stand gets a short code (like 1W or SE) and its positions. Start from layout fills in a saved set of positions.';
  }
  function msNew() {
    MS.orig = null; MS.from = ''; MS.numbered = !!MS.data.idsOn; msQ('#msstands').innerHTML = ''; msQ('#msmsg').textContent = '';
    msQ('#msev').value = ''; msQ('#msdt').value = ''; msQ('#msop').value = '10:30'; msQ('#mscl').value = '16:00'; msQ('#mstbd').checked = false;
    msQ('#msoa').checked = false; msQ('#msgl').value = ''; msQ('#msgl').disabled = true; msQ('#mslk').value = String(MS.data.lockDefault); msQ('#msst').value = 'Auto'; msQ('#msnt').value = ''; msQ('#mstk').checked = false; msQ('#mspk').value = ''; msPickup(''); msMapOpts(''); 
    msFillGames(); msStand('', null, '', true); msTbd(); msMode(); adminUrl({ ms: '1' });
  }
  function msLoad(g) {
    MS.from = ''; MS.orig = { event: g.event, date: g.date, codes: g.stands.map(function (s) { return s.code; }), label: g.label };
    MS.numbered = !!MS.data.idsOn || g.stands.some(function (s) { return !!s.id; });
    msQ('#msstands').innerHTML = ''; msQ('#msmsg').textContent = '';
    msQ('#msev').value = g.event; msQ('#msdt').value = g.date; msQ('#msop').value = g.opens; msQ('#mscl').value = g.closes; msQ('#mstbd').checked = !!g.tbd;
    msQ('#msoa').checked = !!g.goesLive; msQ('#msgl').value = g.goesLive || ''; msQ('#msgl').disabled = !g.goesLive;
    msQ('#mslk').value = String(g.lockHours === '' || g.lockHours == null ? MS.data.lockDefault : g.lockHours); msQ('#msst').value = g.status || 'Auto'; msQ('#msnt').value = g.notes || ''; msQ('#mstk').checked = !!g.ticket; msQ('#mspk').value = g.parking || ''; msPickup(g.pickup || ''); msMapOpts(g.pmap || '');
    g.stands.forEach(function (s) { msStand(s.code, s.positions, (g.standNotes || {})[s.code] || '', true, s.id); });
    var i = MS.data.games.indexOf(g); msFillGames(i >= 0 ? i : null);
    msTbd(); msMode(); msSum(); adminUrl({ ms: '1', ev: g.event, d: g.date });
  }
  /** Nov 14 (Nick): copy a whole game, and whole-game templates (Game templates tab). */
  function msGtOpts() {
    var T = MS.data.gtpl || {}, k = Object.keys(T);
    msQ('#msgt').innerHTML = '<option value="">' + (k.length ? 'New game from template…' : 'No game templates yet') + '</option>' +
      k.map(function (x) { return '<option value="' + esc(x) + '">' + esc(T[x].name) + ' (' + T[x].stands.length + ' stand' + (T[x].stands.length === 1 ? '' : 's') + ')</option>'; }).join('');
    msQ('#msgt').disabled = !k.length;
  }
  function msFromTpl(k) {
    var t = (MS.data.gtpl || {})[k]; if (!t) return;
    msNew(); msQ('#msstands').innerHTML = '';
    var tbd = t.close == null;
    if (!tbd && t.opens != null && t.opens !== '') msQ('#msop').value = msHm(Number(t.opens));
    var op = msMin(msQ('#msop').value);
    msQ('#mstbd').checked = tbd;
    if (!tbd) msQ('#mscl').value = msHm(op + t.close);
    if (t.lockHours !== '' && t.lockHours != null) msQ('#mslk').value = String(t.lockHours);
    msQ('#msnt').value = t.notes || ''; msQ('#mstk').checked = !!t.ticket; msQ('#mspk').value = t.parking || ''; msPickup(t.pickup || ''); msMapOpts(t.pmap || '');
    t.stands.forEach(function (st) {
      msStand(st.code, st.rows.map(function (r) {
        var x = { name: r.name, count: r.count, permit: r.permit, lead: r.lead };
        if (!tbd && r.so != null && r.eo != null) { x.diff = true; x.start = msHm(op + r.so); x.end = msHm(op + r.eo); }
        return x;
      }), st.note || '', true);
    });
    MS.from = 'from template "' + t.name + '"'; msTbd(); msMode(); msSum();
    msMsg('Filled in from "' + t.name + '". Give it a name and date, check the times, then Create the game.', 'ok'); msQ('#msev').focus();
  }
  function msCopy() {
    if (!MS.orig) return;
    var lbl = MS.orig.label; MS.orig = null; MS.from = 'copy of ' + lbl;
    msQ('#msdt').value = ''; msQ('#msoa').checked = false; msQ('#msgl').value = ''; msQ('#msgl').disabled = true; msQ('#msst').value = 'Auto';
    msFillGames(); msMode(); msSum(); adminUrl({ ms: '1' }); window.scrollTo(0, 0);
    msMsg('Copied. Nothing is saved yet: change the name or date, then Create the game. Nobody signed up comes along.', 'ok'); msQ('#msdt').focus();
  }
  function msGtList() {
    var T = MS.data.gtpl || {}, k = Object.keys(T);
    msQ('#msgtlist').innerHTML = k.length ? 'Saved templates: ' + k.map(function (x) {
      return '<span style="display:inline-flex;align-items:center;gap:2px;margin:2px 8px 2px 0">' + esc(T[x].name) + ' <button class="msx msgtd" data-k="' + esc(x) + '" title="Delete this template">✕</button></span>'; }).join('') : '';
    msAll('.msgtd').forEach(function (b) {
      b.onclick = function () {
        var k = this.getAttribute('data-k'), nm = (MS.data.gtpl[k] || {}).name || k;
        if (!this.classList.contains('arm')) { this.classList.add('arm'); this.textContent = 'Tap again to delete'; this.style.color = '#b91c1c'; return; }
        call('adminGameTplDelete', adminReq({ name: nm })).then(function (t) { MS.data.gtpl = t; msGtOpts(); msGtList(); msMsg('Deleted template "' + nm + '".', 'ok'); })
          .catch(function (e) { if (/expired|sign in with google/i.test(e.message)) return adminFail(e); msMsg(e.message, 'err'); });
      };
    });
  }
  function msGtSave() {
    var n = msQ('#msgtn').value.trim(), b = msQ('#msgtgo'); if (!n) return msMsg('Name the template first.', 'err');
    b.disabled = true;
    call('adminGameTplSave', adminReq({ name: n, game: msCollect() })).then(function (t) {
      b.disabled = false; MS.data.gtpl = t; msGtOpts(); msGtList(); msQ('#msgtn').value = '';
      msMsg('Saved template "' + n + '". It is in New game from template now.', 'ok');
    }).catch(function (e) { b.disabled = false; if (/expired|sign in with google/i.test(e.message)) return adminFail(e); msMsg(e.message, 'err'); });
  }
  function msTbd() {
    var t = msQ('#mstbd').checked; msQ('#msop').disabled = t; msQ('#mscl').disabled = t;
    msAll('.msst .df').forEach(function (c) { c.disabled = t; if (t) { c.checked = false; c.closest('.mspos').querySelector('.tm').classList.remove('on'); } });
  }
  function msShift() {   // positions with their own time move with the stand open time
    var e = msQ('#msop'), a = msMin(e.getAttribute('data-prev')), b = msMin(e.value); e.setAttribute('data-prev', e.value);
    if (a == null || b == null || a === b) return; var d = b - a;
    msAll('.mspos').forEach(function (p) {
      if (!p.querySelector('.df').checked) return;
      ['.ts', '.te'].forEach(function (c) { var x = p.querySelector(c), m = msMin(x.value); if (m != null) x.value = msHm(m + d); });
    });
    msMsg('Positions with their own times moved ' + (d > 0 ? d + ' min later' : (-d) + ' min earlier') + ' with the stand.', 'ok');
  }
  function msTplOpts() {
    var T = MS.data.tpl || {};
    return '<option value="">Start from layout…</option>' + Object.keys(T).map(function (k) { return '<option value="' + esc(k) + '">' + esc(T[k].name) + '</option>'; }).join('');
  }
  function msStand(code, rows, note, quiet, id) {
    var s = document.createElement('div'); s.className = 'msst';
    s.innerHTML = '<div class="hd"><input class="code" maxlength="6" placeholder="1W" aria-label="Stand code"><select class="tpl">' + msTplOpts() + '</select>' +
      '<button class="msx sx" title="Remove this stand (deleted when you save)">✕</button></div><div class="list"></div>' +
      '<button class="btn sm pa" style="margin-top:6px">+ Add position</button>' +
      '<textarea class="snote" maxlength="1000" placeholder="Note for this stand (optional)" style="min-height:44px"></textarea>' +
      '<div style="display:flex;gap:6px;margin-top:6px"><button class="btn sm cp">Copy stand</button><button class="btn sm sl">Save as layout</button></div>' +
      '<div class="mssv"><input class="svn" placeholder="Layout name" maxlength="40"><button class="btn sm svg">Save</button><button class="msx svx">✕</button></div>';
    msQ('#msstands').appendChild(s);
    var list = s.querySelector('.list'), c = s.querySelector('.code');
    if (id) { s.setAttribute('data-id', id); c.maxLength = 24; c.placeholder = 'Stand name'; }   // Dec 19: a numbered stand: type a new name = rename it (everyone keeps their spot)
    else if (MS.numbered) { c.maxLength = 24; c.placeholder = 'Name, like 5E'; }
    c.value = code || ''; c.oninput = msSum; s.querySelector('.snote').value = note || '';
    s.querySelector('.tpl').onchange = function () {
      var k = this.value; if (!k) return; var op = msMin(msQ('#msop').value), tb = msQ('#mstbd').checked;
      list.innerHTML = '';
      MS.data.tpl[k].rows.forEach(function (r) {
        var x = { name: r.name, count: r.count, permit: r.permit, lead: r.lead };
        if (!tb && op != null && r.so != null && r.eo != null) { x.diff = true; x.start = msHm(op + r.so); x.end = msHm(op + r.eo); }
        msPos(list, x);
      });
      this.value = ''; msTbd(); msSum();
    };
    s.querySelector('.sx').onclick = function () { s.remove(); msSum(); };
    s.querySelector('.pa').onclick = function () { msPos(list, {}).querySelector('.n').focus(); msTbd(); msSum(); };
    s.querySelector('.cp').onclick = function () { msStand('', msRows(list), s.querySelector('.snote').value, false); msTbd(); };
    var sv = s.querySelector('.mssv');
    s.querySelector('.sl').onclick = function () { sv.classList.add('on'); sv.querySelector('.svn').focus(); };
    s.querySelector('.svx').onclick = function () { sv.classList.remove('on'); };
    s.querySelector('.svg').onclick = function () {
      var n = sv.querySelector('.svn').value.trim(), b = this; if (!n) return msMsg('Name the layout first.', 'err');
      b.disabled = true;
      call('adminStandLayout', adminReq({ layout: { name: n, opens: msQ('#msop').value, tbd: msQ('#mstbd').checked, rows: msRows(list) } })).then(function (t) {
        b.disabled = false; MS.data.tpl = t; msAll('.msst .tpl').forEach(function (x) { x.innerHTML = msTplOpts(); }); sv.classList.remove('on');
        msMsg('Saved layout "' + n + '". It is in Start from layout on every stand now.', 'ok');
      }).catch(function (e) { b.disabled = false; if (/expired|sign in with google/i.test(e.message)) return adminFail(e); msMsg(e.message, 'err'); });
    };
    (rows && rows.length ? rows : [{ name: 'Stand Lead', count: 1, lead: true }, { name: 'Permit', count: 2, permit: true }, { name: 'Non-permit', count: 2 }]).forEach(function (r) { msPos(list, r); });
    if (!code && !quiet) c.focus();
    msSum(); return s;
  }
  function msType(r) {   // Dec 2026: every position is Stand Lead, Permit or Non-permit
    var n = String(r.name || '').replace(/^\([^)]*\)\s*/, '').toLowerCase();
    if (r.lead || /chair|stand\s*lead/.test(n)) return 'Stand Lead';
    if (/^non-?permit/.test(n)) return 'Non-permit';
    if (r.permit || /^permit/.test(n)) return 'Permit';
    return 'Non-permit';
  }
  function msPos(list, r) {
    var p = document.createElement('div'); p.className = 'mspos';
    p.innerHTML = '<div class="r1"><select class="n" aria-label="Position"><option>Stand Lead</option><option>Permit</option><option>Non-permit</option></select><input class="q" type="number" min="1" max="50" aria-label="People"><button class="msx px" title="Remove position">✕</button></div>' +
      '<div class="r2"><label class="pml"><input type="checkbox" class="pm"> Permit</label><label><input type="checkbox" class="df"> Own time</label></div>' +
      '<div class="tm"><input type="time" class="ts"><span>to</span><input type="time" class="te"></div>';
    list.appendChild(p);
    var n = p.querySelector('.n'), q = p.querySelector('.q'), pm = p.querySelector('.pm'), df = p.querySelector('.df'), ts = p.querySelector('.ts'), te = p.querySelector('.te');
    var ty = msType(r);
    n.value = ty; q.value = r.count || 1; pm.checked = ty === 'Permit' || (ty === 'Stand Lead' && !!r.permit); df.checked = !!r.diff;
    // Permit box: on a Stand Lead it means "this lead needs a permit"; otherwise it flips the line between Permit and Non-permit.
    var sync = function () { p.querySelector('.pml').title = n.value === 'Stand Lead' ? 'This stand lead needs an alcohol permit' : 'Alcohol permit spot'; };
    sync();
    pm.onchange = function () { if (n.value !== 'Stand Lead') { n.value = pm.checked ? 'Permit' : 'Non-permit'; sync(); msSum(); } };
    ts.value = r.start || msQ('#msop').value || ''; te.value = r.end || msQ('#mscl').value || '';
    if (r.diff) p.querySelector('.tm').classList.add('on');
    if (r.orig) { p.setAttribute('data-orig', r.orig); p.setAttribute('data-otype', ty); }   // Dec 19: an existing position keeps its name while its type stays
    df.onchange = function () { p.querySelector('.tm').classList.toggle('on', df.checked); if (df.checked && !ts.value) { ts.value = msQ('#msop').value; te.value = msQ('#mscl').value; } };
    n.onchange = function () { if (n.value !== 'Stand Lead') pm.checked = n.value === 'Permit'; sync(); msSum(); }; q.oninput = msSum;
    p.querySelector('.px').onclick = function () { p.remove(); msSum(); };
    return p;
  }
  function msRows(list) {
    return msAll('.mspos', list).map(function (p) {
      var d = p.querySelector('.df').checked, ty = p.querySelector('.n').value;
      return { name: ty, count: Number(p.querySelector('.q').value) || 0, permit: ty === 'Permit' || (ty === 'Stand Lead' && p.querySelector('.pm').checked), lead: ty === 'Stand Lead',
        diff: d, start: d ? p.querySelector('.ts').value : '', end: d ? p.querySelector('.te').value : '', orig: p.getAttribute('data-otype') === ty ? p.getAttribute('data-orig') || '' : '' };
    });
  }
  /** Dec 16 (78): ticket pickup: standard (Settings) or this game's own. own = the game's own text ('' = standard). */
  function msPickup(own) {
    msQ('#mspu').value = String(own || '').trim() ? 'own' : 'std'; msQ('#mspuown').value = own || ''; msPickupShow();
  }
  /** Dec 16: parking map picker (maps from the Hub; the images are on the public site under maps/). */
  function msMapOpts(cur) {
    var L = MS.data.maps || [], s = msQ('#mspm');
    s.innerHTML = '<option value="">None</option>' + L.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>'; }).join('') +
      (cur && !L.some(function (m) { return m.id === cur; }) ? '<option value="' + esc(cur) + '">' + esc(cur) + ' (not found)</option>' : '');
    s.value = cur || '';
  }
  function msPickupShow() {
    var tk = msQ('#mstk').checked, mine = msQ('#mspu').value === 'own', std = String(MS.data.pickupStd || '').trim();
    msQ('#mspubox').style.display = tk ? '' : 'none';
    msQ('#mspuown').style.display = mine ? '' : 'none';
    msQ('#mspustd').style.display = mine ? 'none' : '';
    msQ('#mspustd').textContent = std || 'No standard pickup info yet. Add it on the Settings tab (Ticket pickup info), or give this game its own.';
  }
  function msCollect() {
    var st = [], notes = {};
    msAll('.msst').forEach(function (s) {
      var id = s.getAttribute('data-id') || '', raw = s.querySelector('.code').value.trim(), code = id || MS.numbered ? raw.replace(/\s+/g, ' ') : raw.toUpperCase(), sn = s.querySelector('.snote').value.trim();
      st.push({ code: code, id: id, positions: msRows(s.querySelector('.list')) }); if (code && sn) notes[code] = sn;
    });
    var v = function (id) { return msQ(id).value.trim(); }, o = MS.orig;
    return { event: v('#msev'), date: v('#msdt'), opens: v('#msop'), closes: v('#mscl'), tbd: msQ('#mstbd').checked, openAt: msQ('#msoa').checked, goesLive: msQ('#msoa').checked ? v('#msgl') : '',
      lockHours: msQ('#mslk').value, status: msQ('#msst').value, notes: msQ('#msnt').value, ticket: msQ('#mstk').checked, parking: msQ('#mspk').value, pickup: msQ('#mspu').value === 'own' ? msQ('#mspuown').value : '', pmap: msQ('#mspm').value, standNotes: notes, stands: st,
      orig: o ? { event: o.event, date: o.date, codes: o.codes } : null };
  }
  function msSum() {
    var d = msCollect(), np = 0, seats = 0, codes = {};
    d.stands.forEach(function (s) { codes[s.code] = 1; s.positions.forEach(function (p) { if (p.name) { np++; seats += p.count; } }); });
    var gone = MS.orig ? MS.orig.codes.filter(function (c) { return !codes[c]; }) : [];
    msQ('#mssum').textContent = d.stands.length + ' stand' + (d.stands.length === 1 ? '' : 's') + ' · ' + np + ' position' + (np === 1 ? '' : 's') + ' · ' + seats + ' seats' +
      (gone.length ? ' · will delete ' + gone.join(', ') : '');
  }
  function msMsg(t, c) { var m = msQ('#msmsg'); if (!m) return; m.textContent = t; m.className = 'small ' + (c || ''); }
  function msBusy(b) { ['#msgo', '#msdel', '#mssend'].forEach(function (s) { msQ(s).disabled = b; }); }
  function msSave() {
    msBusy(true); msMsg('Saving…'); msQ('#msflash').textContent = '';
    call('adminStandSave', adminReq({ game: msCollect() })).then(function (r) {
      var t = r.event + ': ' + r.added + ' positions saved, ' + r.seats + ' seats';
      if (r.deleted) t += ', ' + r.deleted + ' old rows removed';
      if (r.promoted) t += '. ' + r.promoted + ' moved up from the waitlist';
      if (r.notified) t += '. ' + r.notified + ' signed-up shift' + (r.notified === 1 ? '' : 's') + ' got new times; their emails go out in ' + MS.data.updateWait + ' min, or tap Send updates now';
      if (r.over) t += '. Now overstaffed: ' + r.over + '. Nobody was removed';
      MS.data.games = r.games || MS.data.games; msBusy(false); homeC(true);   // Dec 22: Back to the game shows the new counts, not the 2-minute memory
      var g = MS.data.games.filter(function (x) { return x.event.toLowerCase() === String(r.eventName).toLowerCase() && x.date === r.date; })[0];
      if (g) msLoad(g); else msNew();
      msQ('#msflash').textContent = t + '.'; window.scrollTo(0, 0);
    }).catch(function (e) { msBusy(false); if (/expired|sign in with google/i.test(e.message)) return adminFail(e); msMsg(e.message, 'err'); });
  }
  function msSend() {
    msBusy(true); msMsg('Sending queued updates…');
    call('adminStandSendNow', adminReq({})).then(function (n) { msBusy(false); msMsg(n ? n + ' update email' + (n === 1 ? '' : 's') + ' sent.' : 'Nothing was waiting to send.', 'ok'); })
      .catch(function (e) { msBusy(false); if (/expired|sign in with google/i.test(e.message)) return adminFail(e); msMsg(e.message, 'err'); });
  }
  var msArm = null;
  function msDisarm() { var b = msQ('#msdel'); if (!b) return; b.classList.remove('danger'); b.style.color = '#b91c1c'; b.textContent = 'Delete this game'; clearTimeout(msArm); }
  function msDel() {
    var b = msQ('#msdel');
    if (!b.classList.contains('danger')) { b.classList.add('danger'); b.style.color = '#fff'; b.textContent = 'Tap again to delete ' + MS.orig.label; msArm = setTimeout(msDisarm, 5000); return; }
    msDisarm(); msBusy(true); msMsg('Deleting…');
    var lbl = MS.orig.label;
    call('adminStandDelete', adminReq({ event: MS.orig.event, date: MS.orig.date })).then(function (r) {
      MS.data.games = r.games || []; msBusy(false); homeC(true); msNew(); msQ('#msflash').textContent = 'Deleted ' + lbl + ' (' + r.deleted + ' positions).'; window.scrollTo(0, 0);
    }).catch(function (e) { msBusy(false); if (/expired|sign in with google/i.test(e.message)) return adminFail(e); msMsg(e.message, 'err'); });
  }
  // ---------- admin: Hub game rosters (section 24d on the Hub). Move / Remove / Add / Hand off; every action is stamped and logged.
  function adminHubList() {
    var el = document.getElementById('hubgames'); if (!el) return;
    Promise.all([homeCall('adminHubGames'), homeCall('adminGlance').catch(function () { return null; })]).then(function (both) {
      var r = both[0], gl = both[1];
      adminLevelSet(r);
      state.canManage = !!r.manage && adminLevel() >= 3;   // Hubs with section 32 (Manage stands in the admin view); Manager and up
      var mb = '';   // Dec 19 (Nick): games only here; "+ Add game" pill in the header, stats in their own tile
      var ad = document.getElementById('hgadd');
      if (ad) ad.innerHTML = state.canManage ? '<button class="btn sm" id="mstands" style="width:auto;margin:0;border-radius:99px">+ Add game</button>' : '';
      mb = mb.replace(/<button class="btn" id="glance">[^<]*<\/button>/, '');   // Dec 19 (Nick): at a glance lives here now
      if (gl) {   // every game with its fill, leads, stands, lock and rename right here
        var fl = state.glFlash; state.glFlash = '';
        el.innerHTML = mb + glanceHtml(gl, fl);
        on('#mstands', 'click', function () { adminManage(); });
        glanceWire(gl);
        if (fl) { var cd = el.closest('.card') || el; setTimeout(function () { cd.scrollIntoView({ block: 'start' }); }, 50); }
        return;
      }
      if (!r.games.length) { el.innerHTML = mb + '<p class="muted">No upcoming Hub games.</p>'; on('#mstands', 'click', function () { adminManage(); }); return; }
      el.innerHTML = mb + r.games.map(function (g) {
        return '<div class="hrow"><span><b>' + esc(g.name) + '</b><div class="small muted">' + esc(g.day) + ' · ' + g.f + ' of ' + g.q + ' filled · ' +
          (g.state === 'notyet' ? (g.opensAt ? 'opens ' + esc(g.opensAt) : 'not open yet') : g.state === 'open' ? (g.closesAt ? 'open · closes ' + esc(g.closesAt) : 'open') : g.state === 'locked' ? 'closed' : esc(g.state)) + (g.canceled ? ' · ' + g.canceled + ' stand(s) canceled' : '') + '</div></span>' +
          '<span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">' +   // Dec 19 (Nick): Manage + Stand board right on each game, like Roster
          (state.canManage ? '<button class="btn sm hgm" data-src="' + esc(g.src) + '" data-date="' + esc(g.date) + '">Manage</button>' : '') +
          (adminLevel() >= 2 ? '<button class="btn sm hgb" data-src="' + esc(g.src) + '" data-date="' + esc(g.date) + '">Stand board</button>' : '') +
          '<button class="btn sm rost" data-src="' + esc(g.src) + '" data-date="' + esc(g.date) + '">Roster</button></span></div>';
      }).join('');
      on('.rost', 'click', function () { adminBoard(this.getAttribute('data-src'), this.getAttribute('data-date')); });
      on('.hgm', 'click', function () { adminManage(this.getAttribute('data-src').replace(/^hub:\s*/i, ''), this.getAttribute('data-date')); });
      on('.hgb', 'click', function () { adminBoard(this.getAttribute('data-src'), this.getAttribute('data-date')); });
      on('#mstands', 'click', function () { adminManage(); });

    }).catch(function (e) { if (/expired|sign in with google/i.test(e.message)) return adminFail(e); el.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  }
  // ---------- Dec 2 (59): a renamed (moved) stand. One group text to the crew from the admin's own phone (Nick: group text, not one by one).
  // A household's number is in it once. Over groupMax() numbers the crew is split into several group texts.
  function glMoveText(g, m, me) {
    return 'Hi all, this is ' + (me || 'the Edgewood Volunteer Hub') + ' with Edgewood Concessions Volunteers. Heads up for ' + g.name + ' ' + g.day +
      ': your stand moved from ' + m.from + ' to ' + m.code + '. Same shift' + (m.start ? ' (' + m.start + ')' : '') + ', just report to ' + m.code + '. Thanks!';
  }
  function glChunks(m) { var out = [], n = groupMax(); for (var k = 0; k < m.people.length; k += n) out.push(m.people.slice(k, k + n)); return out; }
  function glMoves(g, i) {
    return (g.moves || []).map(function (m, mi) {
      var n = m.people.length, ch = glChunks(m), done = n && !m.left;
      return '<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#fef3c7;color:#7c2d12"><b>' + esc(m.code) + ' was ' + esc(m.from) + '</b> · ' +
        (!n ? 'nobody to text' : done ? '✓ crew texted' : n + ' number' + (n === 1 ? '' : 's') + ' to text') +
        (n ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + ch.map(function (c, ci) {
          return '<button class="btn sm' + (done ? '' : ' primary') + ' glmt" data-i="' + i + '" data-m="' + mi + '" data-c="' + ci + '">' + (done ? 'Text them again' : 'Group text the ' + esc(m.code) + ' crew') +
            (ch.length > 1 ? ' (' + (ci * groupMax() + 1) + '–' + (ci * groupMax() + c.length) + ')' : ' (' + c.length + ')') + '</button>';
        }).join('') + '</div><div class="small">' + esc(m.people.map(function (p) { return p.names.join(' & '); }).join(', ')) + '</div>' : '') +
        (m.noPhone.length ? '<div class="small">No phone on file: ' + esc(m.noPhone.join(', ')) + '</div>' : '') + '</div>';
    }).join('');
  }
  // ---------- admin: Hub stats (Dec 3, Nick): sign-ups in the Hub (not the SignUp.com move), how, drops, hand-offs, time requests
  function toolStats(days) {
    adminUrl({ tool: 'stats' }); state.page = 'Portal admin stats'; spinner('Counting…');
    call('adminHubStats', adminReq({ days: days })).then(function (r) {
      adminLevelSet(r);
      var big = function (n, lbl, sub) { return '<div style="flex:1;min-width:140px;border:1px solid #e5e7eb;border-radius:12px;padding:10px 12px"><div style="font-size:28px;font-weight:bold;line-height:1.1">' + n + '</div><div class="small"><b>' + lbl + '</b></div>' + (sub ? '<div class="small muted">' + sub + '</div>' : '') + '</div>'; };
      var row = function (lbl, n, note) { return '<div class="hrow"><span>' + lbl + (note ? ' <span class="small muted">' + note + '</span>' : '') + '</span><b>' + n + '</b></div>'; };
      var chips = [[0, 'All time'], [1, 'Past 24 hours'], [7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days']].map(function (c) { return '<button class="btn sm hsd' + (c[0] === r.days ? ' primary' : '') + '" data-d="' + c[0] + '">' + c[1] + '</button>'; }).join('');
      var mx = Math.max.apply(null, [1].concat(r.weeks.map(function (w) { return Math.max(w.signups, w.drops + w.handoffs); })));
      var bars = r.weeks.map(function (w) {
        var bw = function (n, col) { return '<div style="height:12px;width:' + Math.round(n / mx * 100) + '%;min-width:' + (n ? 3 : 0) + 'px;background:' + col + ';border-radius:3px"></div>'; };
        return '<div style="display:grid;grid-template-columns:62px 1fr 64px;gap:8px;align-items:center;margin:4px 0"><span class="small">' + esc(w.wk.slice(5).replace('-', '/')) + '</span><div>' + bw(w.signups, '#16a34a') + '<div style="height:2px"></div><div style="display:flex">' + bw(w.drops, '#dc2626') + bw(w.handoffs, '#2563eb') + '</div></div>' +
          '<span class="small">+' + w.signups + ' / −' + w.drops + (w.handoffs ? ' / ⇄' + w.handoffs : '') + '</span></div>';
      }).join('');
      var o = adminBar() + '<div class="card wide"><div class="row"><button class="btn sm" id="sback">← Back</button><b>Hub stats</b><span class="small muted">as of ' + esc(r.asOf) + '</span></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">' + chips + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">' +
          big(r.hub.people, 'people signed up in the Hub', r.hub.spots + ' spots · ' + r.hub.firstTimers + ' never on SignUp.com') +
          big(r.hub.peopleActive, 'still on a spot', r.hub.active + ' spots active') +
          big(r.migrated.people, 'moved from SignUp.com', r.migrated.spots + ' spots, Dec 1 (not counted as Hub sign-ups)') + '</div>' +
        '<p class="small muted" style="margin:8px 0 0">' + (r.days ? (r.days === 1 ? 'Past 24 hours' : 'Last ' + r.days + ' days') + ', by when it happened.' : 'Everything since the Hub sign-up started.') + ' Read only.</p></div>' +
        '<div class="card wide"><b>How people got their spot</b>' + row('Signed up themselves', r.how.self) + row('Added by an admin', r.how.admin) + row('Moved by an admin', r.how.moved, '(to another stand or game)') + row('Moved up from a waitlist', r.how.waitlist) + row('Got a spot handed to them', r.how.handoff) +
          (r.leadDays ? '<p class="small muted" style="margin:6px 0 0">Volunteers sign up a median of <b>' + r.leadDays.median + ' days</b> before the game (average ' + r.leadDays.avg + ').</p>' : '') + '</div>' +
        '<div class="card wide"><b>Drops and hand-offs</b>' + row('Dropped their spot', r.out.selfDrop) + row('Late drops', r.out.late, '(inside the late-drop window)') + row('Removed by an admin', r.out.removed) + row('Handed off', r.out.handedOff) + row('Stand or game canceled', r.out.standCanceled) + '</div>' +
        '<div class="card wide"><b>Time requests and co-leads</b>' + row('Time requests approved', r.timeReq.approved) + row('Declined', r.timeReq.declined) + row('Waiting now', r.timeReq.pending) + row('Co-leads on upcoming stands', r.coLeads) + '</div>' +
        '<div class="card wide"><b>By week</b> <span class="small muted">(weeks start Sunday · <span style="color:#16a34a">■</span> sign-ups · <span style="color:#dc2626">■</span> drops · <span style="color:#2563eb">■</span> hand-offs)</span>' + (bars || '<p class="muted">Nothing yet.</p>') + '</div>' +
        '<div class="card wide"><b>Most spots</b>' + (r.top.length ? r.top.map(function (t) { return row(esc(t.name) + (t.first ? ' <span class="pill" style="background:#DCFCE7;color:#14532D;font-size:11px;padding:1px 6px">new</span>' : ''), t.spots); }).join('') : '<p class="muted">Nobody yet.</p>') +
          '<p class="small muted" style="margin:6px 0 0">New = never signed up on SignUp.com. Spots signed up for, not hours worked: <a href="#" id="stop">see who has worked the most</a>.</p></div>' + (r.logErr ? '<p class="small err">Shift Changes log: ' + esc(r.logErr) + '</p>' : '');
      h(o + footer()); wireAdminBar();
      on('#sback', 'click', adminSearch);
      on('.hsd', 'click', function () { toolStats(+this.getAttribute('data-d')); });
      on('#stop', 'click', function (e) { e.preventDefault(); toolTop(0, 'hours'); });
    }).catch(adminFail);
  }
  // ---------- admin: top volunteers (Dec 7, Nick): who has worked the most, by approved hours and by number of events
  // Dec 29 (Nick): game type buttons, pick one or several (types = [] means all games). Added up here from each person's per-type numbers.
  function toolTop(days, by, all, types) {
    by = by === 'events' ? 'events' : 'hours'; types = types || [];
    adminUrl({ tool: 'top', by: by === 'events' ? 'events' : '', type: types.join(',') }); state.page = 'Portal admin top'; var tc = state.topCache, hit = tc && tc.days === days && Date.now() - tc.at < 120000;   // sort / show all redraw from the last answer
    if (!hit) spinner('Adding up hours…');
    (hit ? Promise.resolve(tc.r) : call('adminTopVolunteers', adminReq({ days: days }))).then(function (r) {
      adminLevelSet(r); if (!hit) state.topCache = { days: days, at: Date.now(), r: r };
      var fmtH = function (n) { return (Math.round(n * 10) / 10).toLocaleString(); };
      var chips = [[0, 'All time'], [-1, 'This school year'], [7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days']].map(function (c) { return '<button class="btn sm tvd' + (c[0] === r.days ? ' primary' : '') + '" data-d="' + c[0] + '">' + c[1] + '</button>'; }).join('');
      var sorts = [['hours', 'By hours'], ['events', 'By events']].map(function (c) { return '<button class="btn sm tvb' + (c[0] === by ? ' primary' : '') + '" data-b="' + c[0] + '">' + c[1] + '</button>'; }).join('');
      var have = r.types || [], keep = function (t) { return types.indexOf(t) >= 0; };
      types = have.map(function (t) { return t.name; }).filter(keep);   // drops anything unknown (an old link), keeps the button order
      if (types.length === have.length) types = [];   // every type picked = all games
      var mdy = function (iso) { var m = iso.split('-'); return +m[1] + '/' + +m[2] + '/' + m[0]; };
      var list = r.people.slice(), tot = r.totals, lastGame = r.lastGame;
      if (types.length) {
        list = list.map(function (p) {
          var o = { name: p.name, linked: p.linked, hours: 0, events: 0, last: '' }, any = false;
          types.forEach(function (t) { var q = p.types[t]; if (!q) return; any = true; o.hours += q.h; o.events += q.e; if (q.last > o.last) o.last = q.last; });
          o.hours = Math.round(o.hours * 100) / 100; if (o.last) o.last = mdy(o.last).replace(/\/\d\d(\d\d)$/, '/$1');
          return any ? o : null;
        }).filter(Boolean).sort(function (a, b) { return b.hours - a.hours || b.events - a.events || (a.name < b.name ? -1 : 1); });
        tot = { people: list.length, hours: list.reduce(function (n, p) { return n + p.hours; }, 0), events: 0 }; lastGame = '';
        have.forEach(function (t) { if (keep(t.name)) { tot.events += t.events; if (t.last > lastGame) lastGame = t.last; } });
        if (lastGame) lastGame = mdy(lastGame);
      }
      var tbtn = function (t, lbl, sel) { return '<button class="btn sm tvt' + (sel ? ' primary' : '') + '" aria-pressed="' + sel + '" data-t="' + esc(t) + '">' + esc(lbl) + '</button>'; };
      var typeRow = have.length > 1 ? '<div class="small muted" style="margin:8px 0 4px">Game type (pick one or more)</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 6px">' + tbtn('', 'All games', !types.length) +
        have.map(function (t) { return tbtn(t.name, t.name === 'Basketball' ? 'Basketball (team not recorded)' : t.name, types.indexOf(t.name) >= 0); }).join('') + '</div>' : '';
      if (by === 'events') list.sort(function (a, b) { return b.events - a.events || b.hours - a.hours || (a.name < b.name ? -1 : 1); });
      var top = list[0] ? (by === 'events' ? list[0].events : list[0].hours) : 1, show = all ? list : list.slice(0, 25), rank = 0, prev = null;
      var rows = show.map(function (p, i) {
        var val = by === 'events' ? p.events : p.hours; if (val !== prev) { rank = i + 1; prev = val; }   // ties share a rank
        return '<div style="display:grid;grid-template-columns:34px 1fr auto;gap:8px;align-items:center;padding:6px 0;border-top:1px solid #f1f5f9">' +
          '<span class="small muted" style="text-align:right">' + rank + '.</span>' +
          '<div><div>' + esc(p.name) + (p.linked ? '' : ' <span class="small muted" title="This name in the hours database isn\'t linked to anyone in the Hub">(not linked)</span>') + '</div>' +
            '<div style="height:6px;margin-top:3px;width:' + Math.max(2, Math.round(val / (top || 1) * 100)) + '%;background:' + (by === 'events' ? '#2563eb' : '#16a34a') + ';border-radius:3px"></div></div>' +
          '<span style="text-align:right;white-space:nowrap"><b>' + (by === 'events' ? p.events + ' event' + (p.events === 1 ? '' : 's') : fmtH(p.hours) + ' hrs') + '</b>' +
            '<div class="small muted">' + (by === 'events' ? fmtH(p.hours) + ' hrs' : p.events + ' event' + (p.events === 1 ? '' : 's')) + (p.last ? ' · last ' + esc(p.last) : '') + '</div></span></div>';
      }).join('');
      var big = function (n, lbl) { return '<div style="flex:1;min-width:120px;border:1px solid #e5e7eb;border-radius:12px;padding:10px 12px"><div style="font-size:26px;font-weight:bold;line-height:1.1">' + n + '</div><div class="small"><b>' + lbl + '</b></div></div>'; };
      var rng = r.days === -1 ? 'This school year (since ' + esc(r.since) + ')' : r.days ? 'Games in the last ' + r.days + ' days (since ' + esc(r.since) + ')' : 'All games in the hours database';
      var o = adminBar() + '<div class="card wide"><div class="row"><button class="btn sm" id="tback">← Back</button><b>Top volunteers</b><span class="small muted">as of ' + esc(r.asOf) + '</span></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">' + chips + '</div>' + typeRow +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">' + big(tot.people.toLocaleString(), 'volunteers worked') + big(fmtH(tot.hours), 'hours worked') + big(tot.events.toLocaleString(), 'events') + '</div>' +
        '<p class="small muted" style="margin:8px 0 0">' + rng + '. Approved hours only: hours still waiting for approval and upcoming sign-ups don\'t count.' + (lastGame ? ' Latest game with approved hours: ' + esc(lastGame) + '.' : '') + ' Read only.</p></div>' +
        '<div class="card wide"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b>Who has worked the most' + (types.length ? ': ' + esc(types.join(', ')) : '') + '</b><span style="display:flex;gap:6px">' + sorts + '</span></div>' +
          (rows || '<p class="muted">No approved hours for these games.</p>') +
          (!all && list.length > 25 ? '<div style="margin-top:8px"><button class="btn sm" id="tvall">Show all ' + list.length + '</button></div>' : '') +
          '<p class="small muted" style="margin:6px 0 0">Events = games worked (each game counts once, even with two shifts). Hours include the stand lead admin credit.</p></div>';
      h(o + footer()); wireAdminBar();
      on('#tback', 'click', adminSearch);
      on('.tvd', 'click', function () { toolTop(+this.getAttribute('data-d'), by, false, types); });
      on('.tvt', 'click', function () { var t = this.getAttribute('data-t'); toolTop(r.days, by, all, !t ? [] : types.indexOf(t) >= 0 ? types.filter(function (x) { return x !== t; }) : types.concat(t)); });
      on('.tvb', 'click', function () { toolTop(r.days, this.getAttribute('data-b'), all, types); });
      on('#tvall', 'click', function () { toolTop(r.days, by, true, types); });
    }).catch(adminFail);
  }
  // ---------- admin: all Hub games at a glance (Nov 29): chairs / permit / non-permit fill, stands, lock toggle
  /** Dec 19 (Nick): "All games at a glance" is folded into the admin home's Hub games card. An old ?tool=glance link
   *  (and every refresh after a lock / rename) lands on the admin home, scrolled to Hub games. */
  function toolGlance(flash) { state.glFlash = flash || ''; homeC(true); adminSearch(); }
  function glanceHtml(r, flash) {
    {
      var can = adminLevel() >= 3, open = 0, need = 0;
      var pill = function (lbl, c) {
        if (!c.q) return '';
        var p = c.f / c.q, col = p >= 1 ? '#1e7e34' : p >= 0.5 ? '#b45309' : '#b91c1c', bg = p >= 1 ? '#dcfce7' : p >= 0.5 ? '#fef3c7' : '#fee2e2';
        return '<span style="display:inline-block;border-radius:12px;padding:2px 9px;margin:2px 4px 2px 0;font-size:13px;font-weight:bold;color:' + col + ';background:' + bg + '">' + lbl + ' ' + overNum(c.f, c.over) + '/' + c.q + '</span>';
      };
      var stTag = function (g) {
        var t = g.state === 'locked' ? ['Closed', '#b91c1c'] : g.state === 'open' ? ['Open' + (g.lockAt ? ' · closes ' + g.lockAt : ''), '#1e7e34'] : ['Opens ' + (g.opens || 'later'), '#6b7280'];
        return '<span style="font-size:12px;font-weight:bold;color:#fff;background:' + t[1] + ';border-radius:10px;padding:2px 8px;white-space:nowrap">' + esc(t[0]) + '</span>' + (g.status !== 'Auto' ? ' <span class="small muted">(set by hand)</span>' : '');
      };
      r.games.forEach(function (g) { var o = g.q - g.f; open += o; if (o > 0) need++; });
      var o = '<p class="small muted" style="margin:4px 0">' + r.games.length + ' games · ' + open + ' open spots · ' + need + ' need help. Permit = alcohol-permit spots. Closed = no new sign-ups or self-drops (hand-offs and admins still work).</p>' +
        (flash ? '<p style="color:#1e7e34;font-weight:bold">' + esc(flash) + '</p>' : '') + '<p class="err" id="glmsg"></p>';
      if (!r.games.length) o += '<p class="muted">No upcoming Hub games.</p>';
      r.games.forEach(function (g, i) {
        // Dec 19 (Nick): one tap per game. The whole row opens the game screen (pills), which holds Lock, Manage, rename and texts.
        var todo = (g.moves || []).filter(function (m) { return m.people.length && m.left; });
        o += '<div class="hrow glrow" data-i="' + i + '" role="button" tabindex="0" style="cursor:pointer;align-items:center;padding:10px 0"><span><b>' + esc(g.day) + ' · ' + esc(g.name) + '</b> ' + stTag(g) + (gameFull(g) ? ' ' + fullTag() : '') + (g.over ? ' ' + overTag(g.over) : '') +
          '<div style="margin-top:4px">' + pill('Stand leads', g.cats.chair) + pill('Permit', g.cats.permit) + pill('Non-permit', g.cats.non) + '</div>' +
          (g.cats.chair.q && g.leads && !g.leads.length ? '<div class="small" style="color:#b91c1c">No stand lead yet</div>' : '') +
          (todo.length ? '<div class="small" style="color:#b45309;font-weight:bold">' + esc(todo.map(function (m) { return m.code; }).join(', ')) + ' crew not texted yet</div>' : '') +
          (g.canceled ? '<div class="small muted">' + g.canceled + ' stand(s) removed</div>' : '') + '</span><span style="font-size:24px;color:#9ca3af;flex:none">›</span></div>';
      });
      if (r.games.length) o += '<p class="small muted" style="margin:6px 0 0">Tap a game to open it.</p>';
      return o;
    }
  }
  /** Dec 19 (Nick): a game is Full once every lead, permit and non-permit spot is filled. */
  function gameFull(g) { var c = g.cats || {}; return g.q > 0 && ['chair', 'permit', 'non'].every(function (k) { return !c[k] || !c[k].q || c[k].f >= c[k].q; }); }
  function fullTag() { return '<span style="font-size:12px;font-weight:bold;color:#fff;background:#15803d;border-radius:10px;padding:2px 8px;white-space:nowrap">✓ Full</span>'; }
  /** Dec 22 (Nick): more people than the count (the count was lowered, or an admin overfilled). */
  function overTag(n) { return '<span class="overtag" style="display:inline-block;font-size:12px;font-weight:bold;color:#b91c1c;background:#fee2e2;border-radius:10px;padding:2px 8px;white-space:nowrap;text-transform:none">Overstaffed by ' + n + '</span>'; }
  /** Dec 22 (Nick): counts show everyone signed up (5/3), the 5 in red when a position is over its count. f = filled spots, over = the extras. */
  function overNum(f, over) { return over ? '<span class="overnum" style="color:#dc2626;font-weight:900">' + (f + over) + '</span>' : String(f); }
  function posOver(ps) { return ps.reduce(function (a, p) { return a + Math.max(0, p.people.length - p.q); }, 0); }
  function glanceWire(r) {
    {
      on('.glrow', 'click', function () { var g = r.games[+this.getAttribute('data-i')]; adminBoard(g.src, g.date); });
      on('.glrow', 'keydown', function (e) { if (e.key === 'Enter') this.click(); });
      on('.glr', 'click', function () { var g = r.games[+this.getAttribute('data-i')]; adminRoster(g.src, g.date); });
      on('.glb', 'click', function () { var g = r.games[+this.getAttribute('data-i')]; adminBoard(g.src, g.date); });   // Dec 18 (81)
      on('.glmt', 'click', function () {
        var b = this, g = r.games[+b.getAttribute('data-i')], m = g.moves[+b.getAttribute('data-m')], c = glChunks(m)[+b.getAttribute('data-c')], body = glMoveText(g, m, r.me);
        var nums = c.map(function (p) { return p.phone; });
        call('adminStandMoveTexted', adminReq({ src: g.src, date: g.date, code: m.code, phones: nums })).catch(function () {});   // best effort: marks the crew texted
        b.className = 'btn sm glmt'; b.textContent = '✓ Texted';
        if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) { location.href = smsHref(nums, body); return; }
        var box = document.getElementById('glmsg'); if (box) { box.className = 'small'; box.innerHTML = 'On a phone this opens one group text. From here, text <b>' + esc(nums.map(prettyPhone).join(', ')) + '</b>:<br><textarea rows="4" readonly style="width:100%">' + esc(body) + '</textarea>'; window.scrollTo(0, 0); }
      });
      on('.glrn', 'click', function () {
        var i = +this.getAttribute('data-i'), g = r.games[i], box = document.getElementById('glrn' + i);
        if (box.innerHTML) { box.innerHTML = ''; return; }
        box.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:end;margin-top:6px"><label class="small">Stand<select id="glrf' + i + '">' + g.stands.map(function (st) { return '<option>' + esc(st.code) + '</option>'; }).join('') + '</select></label>' +
          '<label class="small">New name<input id="glrt' + i + '" maxlength="24" style="width:9em" placeholder="1E"></label><button class="btn sm" id="glrp' + i + '">Preview</button></div>' +
          '<p class="small" id="glrm' + i + '">Everyone on the stand keeps their spot, and stand sheet links already sent keep working. Not allowed once time was turned in for it.</p>';
        var msg = function (t, cls) { var m = document.getElementById('glrm' + i); m.className = 'small' + (cls ? ' ' + cls : ''); m.innerHTML = t; };
        on('#glrp' + i, 'click', function () {
          var b = this, from = document.getElementById('glrf' + i).value, to = document.getElementById('glrt' + i).value.trim();
          if (!/^S\d{4,5}$/i.test(from)) to = to.toUpperCase();   // Dec 18 (79): a numbered stand takes any short name; an old-style stand is still a code
          var req = { src: g.src, date: g.date, from: from, to: to };
          if (b.getAttribute('data-armed') === '1') {
            b.disabled = true; b.textContent = 'Renaming…';
            call('adminStandRename', adminReq(req)).then(function (x) { toolGlance(x.msg); })
              .catch(function (e) { b.disabled = false; b.removeAttribute('data-armed'); b.textContent = 'Preview'; if (/expired|sign in with google/i.test(e.message)) return adminFail(e); msg(esc(e.message), 'err'); });
            return;
          }
          b.disabled = true; msg('Checking…');
          call('adminStandRename', adminReq(Object.assign({ dry: true }, req))).then(function (x) {
            b.disabled = false; b.setAttribute('data-armed', '1'); b.textContent = 'Tap again: rename ' + from + ' to ' + to;
            msg(esc(x.msg) + (x.people && x.people.length ? '<br>You\'ll text them after: ' + esc(x.people.join(', ')) : ''));
          }).catch(function (e) { b.disabled = false; if (/expired|sign in with google/i.test(e.message)) return adminFail(e); msg(esc(e.message), 'err'); });
        });
        on('#glrt' + i, 'input', function () { var b = document.getElementById('glrp' + i); b.removeAttribute('data-armed'); b.textContent = 'Preview'; });
        on('#glrf' + i, 'change', function () { var b = document.getElementById('glrp' + i); b.removeAttribute('data-armed'); b.textContent = 'Preview'; });
      });
      on('.gle', 'click', function () { var g = r.games[+this.getAttribute('data-i')]; state.canManage = true; adminManage(g.src.replace(/^hub:\s*/i, ''), g.date); });
      on('.glk', 'click', function () {
        var b = this, g = r.games[+b.getAttribute('data-i')], st = b.getAttribute('data-st');
        var lbl = { Open: 'Unlock', Locked: 'Lock', Auto: 'Back to auto' }[st];
        if (b.getAttribute('data-armed') !== '1') { b.setAttribute('data-armed', '1'); b.textContent = 'Tap again: ' + lbl; return; }
        b.disabled = true; b.textContent = 'Saving…';
        call('adminGameLock', adminReq({ src: g.src, date: g.date, status: st })).then(function (x) {
          toolGlance(g.day + ' · ' + g.name + ': ' + ({ open: 'open', locked: 'locked', notyet: 'not open yet' }[x.state] || x.state) + (st === 'Auto' ? ' (following its times again)' : '') + '.');
        }).catch(function (e) { b.disabled = false; b.textContent = lbl; if (/expired|sign in with google/i.test(e.message)) return adminFail(e); var m = document.getElementById('glmsg'); if (m) m.textContent = e.message; });
      });
    }
  }
  // ---------- admin: SignUp.com games (section 29 on the Hub). Read only: who is on each stand, plus Reach out.
  function adminSuList() {
    var el = document.getElementById('sugames'); if (!el) return;
    homeCall('adminSuGames').then(function (r) {
      if (!r.games.length) { var cd = el.closest('.card'); if (cd) cd.remove(); else el.innerHTML = ''; return; }   // Dec 1: SignUp.com is retired; hide the card when it has nothing
      var show = function (all) {
        var list = all ? r.games : r.games.slice(0, 8), per = {}, seenDay = {};
        r.games.forEach(function (g) { per[g.date] = (per[g.date] || 0) + 1; });
        el.innerHTML = list.map(function (g) {
          var dayRow = '';
          if (per[g.date] > 1 && !seenDay[g.date]) {   // Nov 13: several games on one day (e.g. HS and JH football) -> one view for all of them
            seenDay[g.date] = 1;
            dayRow = '<div class="hrow" style="background:#eef2ff;border-radius:8px;padding:6px 8px;margin-top:6px"><span><b>' + (g.today ? 'Today · ' : '') + esc(g.day) + ': ' + per[g.date] + ' games</b>' +
              '<div class="small muted">Text all the stand leads or everyone working that day at once</div></span><button class="btn sm primary sueday" data-date="' + esc(g.date) + '">Whole day</button></div>';
          }
          return dayRow + '<div class="hrow"><span><b>' + esc(g.name) + '</b><div class="small muted">' + (g.today ? 'Today · ' : '') + esc(g.day) + (g.past ? ' (past)' : '') + ' · ' + g.n + ' signed up · ' + g.stands + ' stand' + (g.stands === 1 ? '' : 's') + '</div></span>' +
            '<button class="btn sm surost" data-src="' + esc(g.src) + '" data-date="' + esc(g.date) + '">Roster</button></div>';
        }).join('') + (!all && r.games.length > 8 ? '<button class="btn sm" id="sumore" style="margin-top:6px">Show all ' + r.games.length + '</button>' : '');
        on('.surost', 'click', function () { adminSuRoster(this.getAttribute('data-src'), this.getAttribute('data-date')); });
        on('.sueday', 'click', function () { adminDay(this.getAttribute('data-date')); });
        on('#sumore', 'click', function () { show(true); });
      };
      show(false);
    }).catch(function (e) {
      if (/expired|sign in with google/i.test(e.message)) return adminFail(e);
      el.innerHTML = /unknown|not.*(found|defined)|action/i.test(e.message) ? '<p class="muted small">Not available yet: the Hub needs its web app redeployed.</p>' : '<p class="err">' + esc(e.message) + '</p>';
    });
  }
  function adminSuRoster(src, date) {
    adminUrl({ su: src, d: date });
    state.page = 'Portal admin SignUp roster'; spinner('Loading roster…');
    memoCall('adminSuRoster', adminReq({ src: src, date: date }), src + '|' + date).then(function (r) {
      var o = adminBar() + '<div class="card"><div class="row"><button class="btn sm" id="rback">← Back</button><b>' + esc(r.name) + ' · ' + esc(r.day) + '</b><span class="small muted">SignUp.com</span></div>' + '<p class="small muted" style="margin:6px 0 0">Kept 2 minutes. <a href="#" class="memore">Refresh now</a></p>' +
        '<p class="small muted">Read only. Move or remove people on SignUp.com, or use Game Tasks › Add a worker by hand.</p></div>';
      var rc = reachOf(r);
      o += reachCard(rc, r);
      r.stands.forEach(function (st) {
        var sn = rc.byStand[st.code] || [];
        o += '<div class="card"><h2 style="display:flex;justify-content:space-between;align-items:center;gap:8px">' + esc(st.code) + (st.canceled ? ' <span class="err">canceled</span>' : '') +
          (!st.canceled && sn.length ? '<a class="btn sm rtxt" href="#" data-stand="' + esc(st.code) + '">Text this stand (' + sn.length + ')</a>' : '') + '</h2>';
        st.positions.forEach(function (p) {
          o += '<div style="margin:10px 0 4px"><b>' + esc(p.task.replace(/^\([^)]*\)\s*/, '')) + '</b> <span class="small muted">' + p.people.length + (p.lead ? ' · lead' : '') + '</span></div>';
          p.people.forEach(function (x) {
            o += '<div class="hrow"><span>' + esc(x.name) + (x.minor ? ' <span class="small muted">(minor)</span>' : '') +
              '<div class="small muted">' + (x.phone ? '<a href="' + telLink(x.phone) + '">' + esc(x.phone) + '</a> · ' : 'no phone · ') + esc(x.credit || 'credit on file') + (x.program ? ' · ' + esc(x.program) : '') + '</div></span>' +
              (x.pid ? '<button class="btn sm suview" data-id="' + esc(x.pid) + '">Open</button>' : '') + '</div>';
          });
        });
        o += '</div>';
      });
      h(o + footer()); wireAdminBar();
      on('#rback', 'click', adminSearch);
      on('.suview', 'click', function () { adminView(this.getAttribute('data-id')); });
      wireReach(rc, r);
    }).catch(adminFail);
  }
  /** Nov 13: every game on one date (SignUp.com and Hub) in one view, so the admin can text all the stand leads, or everyone, at once.
   *  Read only. Stand names get the game's short name when there is more than one game (HS and JH both have stands). */
  function adminDay(date) {
    adminUrl({ day: date });
    state.page = 'Portal admin day'; spinner('Loading every game that day…');
    var su = homeCall('adminSuGames').then(function (r) { return r.games.filter(function (g) { return g.date === date; }); });
    var hub = homeCall('adminHubGames').then(function (r) { return r.games.filter(function (g) { return g.date === date; }); }, function () { return []; });
    var sheets = homeCall('adminStands').then(function (r) { return r.stands || []; }, function () { return []; });   // time sheet status + link per stand
    var isToday = date === todayIso(), SH = [];
    Promise.all([su, hub, sheets]).then(function (lists) {
      SH = lists[2];
      if (!lists[0].length && !lists[1].length && isToday) {
        h(adminBar() + '<div class="card"><div class="row"><button class="btn sm" id="rback">← Back</button><b>Game day · today</b><span></span></div><p class="muted" style="margin-top:10px">No games today. Enjoy the night off.</p></div>' + footer());
        wireAdminBar(); on('#rback', 'click', adminSearch); return null;
      }
      var jobs = lists[0].map(function (g) { return memoCall('adminSuRoster', adminReq({ src: g.src, date: date }), g.src + '|' + date).then(function (r) { r.kind = 'su'; return r; }); })
        .concat(lists[1].map(function (g) { return memoCall('adminHubRoster', adminReq({ src: g.src, date: date }), g.src + '|' + date).then(function (r) { r.kind = 'hub'; return r; }); }));
      if (!jobs.length) throw new Error('No games found on that day.');
      return Promise.all(jobs);
    }).then(function (rs) {
      if (!rs) return;
      var shortOf = function (n) { var parts = String(n || '').split(/\s+[-–]\s+/); return parts.length > 1 ? parts.slice(1).join(' - ') : String(n || ''); };
      var many = rs.length > 1, day = rs[0].day, all = { name: 'the ' + rs.length + ' games', day: day, stands: [] };
      rs.forEach(function (r, gi) {
        r.short = many ? shortOf(r.name) : '';
        r.stands.forEach(function (st) {
          all.stands.push({ code: st.code + (many ? ' · ' + r.short : ''), canceled: st.canceled, positions: st.positions, game: gi });
        });
      });
      var rc = reachOf(all);
      var o = adminBar() + '<div class="card"><div class="row"><button class="btn sm" id="rback">← Back</button><b>' + (isToday ? 'Game day · ' : 'All games · ') + esc(day) + '</b><span class="small muted">' + rs.length + ' game' + (rs.length === 1 ? '' : 's') + '</span></div>' + '<p class="small muted" style="margin:6px 0 0">Kept 2 minutes. <a href="#" class="memore">Refresh now</a></p>' +
        '<p class="small muted">' + rs.map(function (r) { return esc(r.name) + (r.kind === 'hub' ? ' (Hub)' : ''); }).join(' · ') + '</p></div>';
      o += reachCard(rc, all, 'these games');
      rs.forEach(function (r, gi) {
        o += '<div class="card"><h2 style="display:flex;justify-content:space-between;align-items:center;gap:8px">' + esc(r.name) +
          '<button class="btn sm dgo" data-k="' + r.kind + '" data-src="' + esc(r.src) + '">Full roster</button></h2>';
        all.stands.filter(function (st) { return st.game === gi; }).forEach(function (st) {
          var leads = [], n = (rc.byStand[st.code] || []).length, code = st.code.split(' · ')[0];
          st.positions.forEach(function (p) { if (p.lead) p.people.forEach(function (x) { leads.push(x); }); });
          // Nov 21: Game day. The stand's time sheet (status + link) and call/text buttons for the lead.
          var sh = SH.filter(function (x) { return x.iso === date && x.code === code && String(x.src || '').toLowerCase().replace(/^hub:\s*/, '') === String(r.src || '').toLowerCase().replace(/^hub:\s*/, ''); })[0];
          var me = (adminSess() || {}).name || '';
          var lb = leads.filter(function (x) { return x.phone; }).slice(0, 1).map(function (x) {
            return '<a class="btn sm" href="' + telLink(x.phone) + '">Call ' + esc(String(x.name).split(' ')[0]) + '</a>' +
              '<a class="btn sm" href="' + telLink(x.phone, 'sms', hiText(x.name, me, ' with Edgewood Concessions Volunteers')) + '">Text</a>';
          }).join('');
          o += '<div class="hrow" style="align-items:flex-start"><span><b>' + esc(code) + '</b>' + (st.canceled ? ' <span class="err">canceled</span>' : '') +
            '<div class="small muted">Lead: ' + (leads.length ? leads.map(function (x) { return esc(x.name); }).join(', ') : '<span class="err">none signed up</span>') +
            (sh ? ' · time sheet: <b>' + esc(sh.status) + '</b>' + (sh.submittedBy ? ' by ' + esc(sh.submittedBy) : '') : '') + '</div></span>' +
            '<span style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">' + (st.canceled ? '' : lb) +
            (!st.canceled && n ? '<a class="btn sm rtxt" href="#" data-stand="' + esc(st.code) + '">Text stand (' + n + ')</a>' : '') +
            (sh && sh.act ? '<a class="btn sm" href="' + esc(toSite(sh.act)) + '">Time sheet</a>' : '') + '</span></div>';
        });
        o += '</div>';
      });
      h(o + footer()); wireAdminBar();
      on('#rback', 'click', adminSearch);
      on('.dgo', 'click', function () { var k = this.getAttribute('data-k'), sr = this.getAttribute('data-src'); if (k === 'hub') adminRoster(sr, date); else adminSuRoster(sr, date); });
      wireReach(rc, all);
    }).catch(adminFail);
  }
  var ROSTER = null;
  function crown_() { return '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#F5B700" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M3 18h18l-2-10-5 4-2-6-2 6-5-4z"/></svg>'; }   // a function, not a var: hoisted, so it is never undefined
  /** The Chair line on the admin roster: a gold card per chair, or a dashed "No chair yet" card with + Add chair. */
  /** Dec 2: a volunteer's time request on the roster, with Approve / Decline for Hub admins. */
  function rosterReq(x, edit) {
    if (!x.req) return '';
    return '<div class="small" style="border:1px solid #fcd34d;background:#fffbeb;border-radius:8px;padding:4px 8px;margin-top:4px">Asked for <b>' + esc(x.req) + '</b>' + (x.reqNote ? ': ' + esc(x.reqNote) : '') +
      (edit ? ' <span style="display:inline-flex;gap:4px;margin-left:4px"><button class="btn sm rtq" data-key="' + esc(x.key) + '" data-a="1">Approve</button><button class="btn sm rtq" data-key="' + esc(x.key) + '" data-a="0">Decline</button></span>' : '') + '</div>';
  }
  /** Dec 2: the stand's co-lead (one), picked from the adults on the stand who aren't the lead. */
  function rosterCoLead(st, edit) {
    var others = [], cur = null;
    st.positions.forEach(function (q) { if (!q.lead) q.people.forEach(function (y) { others.push({ y: y, q: q }); if (y.co) cur = y; }); });
    if (!others.length || st.canceled) return '';
    var ok = others.filter(function (o) { return !o.y.minor; });
    return '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:-4px 0 10px;padding:6px 14px;border-left:4px solid #F5B700">' +
      '<span class="small" style="color:#b45309;font-weight:bold;letter-spacing:.06em">CO-LEAD</span>' +
      (edit ? '<select class="cosel" data-ref="' + esc(others[0].y.key) + '" data-was="' + esc(cur ? cur.key : '') + '" style="width:auto;min-width:160px;margin:0"><option value="">None</option>' +
        ok.map(function (o) { return '<option value="' + esc(o.y.key) + '"' + (cur && cur.key === o.y.key ? ' selected' : '') + '>' + esc(o.y.name) + ' · ' + esc(o.q.task.replace(/^\([^)]*\)\s*/, '')) + '</option>'; }).join('') + '</select>' +
        '<span class="small muted">Same access as the lead.</span>' : '<b>' + esc(cur ? cur.name : 'None') + '</b>') + '</div>';
  }
  /** Dec 8 (Nick): green ATC badge for anyone with an alcohol permit on file (good on the game day).
   *  On a Non-permit spot it says so, so an admin can move them to a Permit spot. */
  function atcBadge(x) { return x.atc ? ' <span title="ATC alcohol permit on file" style="background:#16a34a;color:#fff;font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;white-space:nowrap;vertical-align:middle">&#10003; ATC</span>' : ''; }
  /** Dec 10 (Nick, 12/12 portables): spots within a stand. The sign-up stays the same; an admin names the stand's spots
   *  (Grab & Go, Portable 3...) and picks one per person. Hours and payouts stay on the stand. No email goes out. */
  /** Dec 19 (Nick): Best fit for a split stand. people = [{ key, t: 'L'|'P'|'N', spot }]; need = { loc: { L, P, N } }.
   *  Each person with no location goes where their position is still most needed; with no counts set, to the location with the fewest people. */
  function locBestFit(locs, need, people) {
    var have = {}, tot = {}, out = [];
    locs.forEach(function (t) { have[t] = { L: 0, P: 0, N: 0 }; tot[t] = 0; });
    people.forEach(function (x) { if (x.spot && have[x.spot]) { have[x.spot][x.t]++; tot[x.spot]++; } });
    people.filter(function (x) { return !x.spot; }).sort(function (a, b) { return 'LPN'.indexOf(a.t) - 'LPN'.indexOf(b.t); }).forEach(function (x) {
      var best = null, gap = 0;
      locs.forEach(function (t) { var g = ((need[t] || {})[x.t] || 0) - have[t][x.t]; if (g > gap) { gap = g; best = t; } });
      if (!best) locs.forEach(function (t) { if (best === null || tot[t] < tot[best]) best = t; });
      if (!best) return;
      have[best][x.t]++; tot[best]++; out.push({ key: x.key, spot: best });
    });
    return out;
  }
  /** Dec 19: the lead's Location picker for one crew member in My crew (saves in place, myLocation). */
  function crLocSel(r, c) {
    if (!r.lead || !c.key || !(r.locs || []).length) return '';
    var opts = r.locs.slice(); if (c.spot && opts.indexOf(c.spot) < 0) opts.push(c.spot);
    return '<div class="small" style="margin-top:2px">Location <select class="crloc" data-k="' + esc(c.key) + '" data-was="' + esc(c.spot || '') + '" style="width:auto;min-width:130px;margin:0;padding:2px 6px"><option value="">At the stand</option>' +
      opts.map(function (t) { return '<option' + (t === c.spot ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select> <span class="crlocok"></span></div>';
  }
  /** Dec 19 (Nick: "lets allow the lead to split and drag and drop as well"). My crew for a lead / co-lead: the stand's locations as
   *  pill groups (like the admin game screen). Drag a name, or tap a name then a place; tap two names to swap. Only the Location
   *  changes (Shifts › Spot): no email, same seat, same time sheet. Saves in the background (myLocation picks). Split = the lead's
   *  own list of locations with how many of each position each one needs (myLocation split). Moving to another stand stays admin-only. */
  var LEADP = null;
  function leadGroups(r) {
    var g = [''].concat(r.locs || []); r.crew.forEach(function (c) { if (c.key && c.spot && g.indexOf(c.spot) < 0) g.push(c.spot); });
    return g;
  }
  function leadPills(r) {
    var pk = LEADP && LEADP.r === r ? LEADP.picked : '';
    return leadGroups(r).map(function (g) {
      var ppl = r.crew.filter(function (c) { return c.key && (c.spot || '') === g; }), nd = g ? (r.locNeed || {})[g] : null;
      var ndt = nd ? ['L', 'P', 'N'].filter(function (y) { return nd[y]; }).map(function (y) { var have = ppl.filter(function (c) { return (c.lead ? 'L' : c.permitSpot ? 'P' : 'N') === y; }).length; return have + '/' + nd[y] + ' ' + { L: 'lead', P: 'Permit', N: 'Non-permit' }[y]; }).join(' · ') : '';
      return '<div class="lgrp" data-loc="' + esc(g) + '" style="border:1px solid #7dd3fc;background:#f0f9ff;color:#0c4a6e;border-radius:10px;padding:6px 8px;margin:6px 0;cursor:' + (pk ? 'pointer' : 'default') + (pk ? ';outline:2px dashed #fbbf24;outline-offset:1px' : '') + '">' +
        '<div class="small" style="font-weight:bold">' + esc(g || 'At the stand') + ' <span class="muted" style="font-weight:normal">(' + ppl.length + ')' + (ndt ? ' · ' + esc(ndt) : '') + '</span>' + (pk ? ' <span style="float:right;color:#b45309">Tap to move here</span>' : '') + '</div>' +
        '<div style="display:flex;flex-wrap:wrap">' + (ppl.length ? ppl.map(function (c) {
          var on = pk === c.key, bg = c.lead ? '#1e3a8a' : c.permitSpot ? '#b45309' : '#334155';
          return '<button class="lpk" data-k="' + esc(c.key) + '" style="border:0;border-radius:99px;padding:6px 11px;margin:3px;font:inherit;font-size:14px;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;color:#fff;background:' + (on ? '#0a2240' : bg) + ';' + (on ? 'box-shadow:0 0 0 3px #fbbf24;' : '') + '">' +
            esc(c.name) + (c.lead ? ' ★' : c.colead ? ' ☆' : '') + (c.atc ? ' <span style="background:#16a34a;border-radius:99px;padding:0 5px">✓</span>' : '') + '</button>';
        }).join('') : '<span class="small muted" style="padding:4px">Nobody yet</span>') + '</div></div>';
    }).join('') + '<p class="small muted" style="margin:2px 0 0">★ lead · ☆ co-lead · blue = Stand Lead, orange = Permit, grey = Non-permit · <span style="background:#16a34a;color:#fff;border-radius:99px;padding:0 5px">✓</span> ATC permit on file</p>';
  }
  function leadRedraw() {
    var L = LEADP; if (!L) return; var c = document.getElementById('crew'); if (!c) return;
    var y = window.scrollY; c.innerHTML = L.html(L.r); L.wire(L.r, L.myKey, L.rq, L.reload); window.scrollTo(0, y);
    var f = L.pickSheet;
    if (L.picked && !f) { L.pickSheet = function () { L.pickSheet = null; L.picked = ''; leadRedraw(); }; sheetOpen(L.pickSheet); }
    else if (!L.picked && f) { L.pickSheet = null; setTimeout(function () { sheetDone(f); }, 0); }
  }
  /** picks = [{ key, spot }]: shown at once, saved one call per change, one after another. */
  function leadSave(picks) {
    var L = LEADP; if (!L || !picks.length) return;
    picks.forEach(function (p) { L.r.crew.forEach(function (c) { if (c.key === p.key) c.spot = p.spot; }); });
    L.picked = ''; leadRedraw();
    (L.q = L.q || []).push(picks); leadRun(L);
  }
  function leadRun(L) {
    if (L.busy) return; var picks = L.q.shift();
    if (!picks) { bToast('✓ Saved', 'ok'); return; }
    L.busy = true; bToast('Saving…');
    call('myLocation', L.rq({ key: L.myKey, picks: picks.map(function (p) { return { target: p.key, spot: p.spot }; }) })).then(function () { L.busy = false; leadRun(L); })
      .catch(function (e) {
        L.busy = false; L.q = [];
        var t = bToast('<div>Not saved: ' + esc(e.message) + '</div><div style="text-align:right;margin-top:6px"><button class="btn sm" id="btx" style="width:auto;margin:0">OK</button></div>', 'err');
        t.querySelector('#btx').onclick = function () { bToast(''); };
        if (LEADP === L) L.reload();   // show what really happened
      });
  }
  function leadTap(k) {
    var L = LEADP; if (!L || Date.now() - (window.__bDragged || 0) < 400) return;
    if (!L.picked) { L.picked = k; return leadRedraw(); }
    if (L.picked === k) { L.picked = ''; return leadRedraw(); }
    var a = L.r.crew.filter(function (c) { return c.key === L.picked; })[0], b = L.r.crew.filter(function (c) { return c.key === k; })[0];
    if (!a || !b) { L.picked = ''; return leadRedraw(); }
    if ((a.spot || '') === (b.spot || '')) { L.picked = k; return leadRedraw(); }   // same place: pick the other one instead
    leadSave([{ key: a.key, spot: b.spot || '' }, { key: b.key, spot: a.spot || '' }]);
  }
  function dragLeadMode_() { return {
    src: '.lpk',
    can: function () { return !!(LEADP && document.querySelector('.lgrp')); },
    list: function (el) { var k = el.getAttribute('data-k'), c = LEADP.r.crew.filter(function (x) { return x.key === k; })[0]; return c ? [c] : null; },
    target: function (D, el) {
      var me = D.list[0], chip = el.closest('.lpk');
      if (chip) { var o = LEADP.r.crew.filter(function (x) { return x.key === chip.getAttribute('data-k'); })[0]; if (o && o.key !== me.key && (o.spot || '') !== (me.spot || '')) return { el: chip, swap: o, label: '⇄ Swap with ' + String(o.name).split(' ')[0] }; }
      var z = el.closest('.lgrp'); if (!z) return null; var g = z.getAttribute('data-loc');
      if (g === (me.spot || '')) return null;
      return { el: z, spot: g, label: 'Move to ' + (g || 'the stand') };
    },
    drop: function (D, T) {
      var me = D.list[0];
      if (T.swap) leadSave([{ key: me.key, spot: T.swap.spot || '' }, { key: T.swap.key, spot: me.spot || '' }]);
      else leadSave([{ key: me.key, spot: T.spot }]);
    }
  }; }
  /** The lead's Split panel: one row per location (name + how many of each position), ✕ marks a row for removal (Undo until Save). */
  function leadSplitRow(t, nd) {
      nd = nd || {};
      return '<div class="lsrow" data-old="' + esc(t) + '" style="border-top:1px solid #e0f2fe;padding:6px 0">' +
        '<div style="display:flex;gap:6px;align-items:center"><input class="lsname" maxlength="40" value="' + esc(t) + '" placeholder="Location name, like Portable 7" style="flex:1;margin:0"><button class="btn sm lsx" style="width:auto;margin:0">✕</button></div>' +
        '<div class="small lsneed" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;color:#0c4a6e">Needs: ' + ['L', 'P', 'N'].map(function (y) {
          return '<label style="white-space:nowrap"><input type="number" min="0" max="99" inputmode="numeric" class="lsn" data-t="' + y + '" value="' + (nd[y] || '') + '" placeholder="0" style="width:52px;margin:0 4px 0 0;padding:4px">' + { L: 'Lead', P: 'Permit', N: 'Non-permit' }[y] + '</label>';
        }).join('') + '</div></div>';
  }
  function leadSplitHtml(r) {
    var row = leadSplitRow, locs = r.locs || [];
    return '<div style="border:2px solid #7dd3fc;border-radius:10px;padding:8px 10px;background:#f0f9ff;color:#0c4a6e"><b>Split ' + esc(r.stand) + '</b>' +
      '<p class="small" style="margin:2px 0 4px">Add each place your crew works tonight. The counts are optional: they help Best fit put the right people in each place. Anyone not placed works at the stand.</p>' +
      '<div id="lsrows">' + (locs.length ? locs.map(function (t) { return row(t, (r.locNeed || {})[t]); }).join('') : row('', null)) + '</div>' +
      '<button class="btn sm" id="lsadd" style="margin:6px 0">＋ Add another location</button>' +
      '<div style="display:flex;gap:6px"><button class="btn primary sm" id="lsgo">Save</button><button class="btn sm" id="lscx">Cancel</button></div><p class="small" id="lsmsg" style="margin:4px 0 0"></p></div>';
  }
  function leadWire(r, myKey, rq, reload, html, wire) {
    if (!r.lead) return;
    var L = LEADP && LEADP.myKey === myKey ? LEADP : (LEADP = { myKey: myKey, q: [], busy: false, picked: '', pickSheet: null });   // the same object while saves run
    if (L.r !== r) { L.picked = ''; if (L.pickSheet) { var f0 = L.pickSheet; L.pickSheet = null; setTimeout(function () { sheetDone(f0); }, 0); } }
    L.r = r; L.rq = rq; L.reload = reload; L.html = html; L.wire = wire;
    if ((r.locs || []).length) dragInstall();
    on('.lpk', 'click', function (e) { e.stopPropagation(); leadTap(this.getAttribute('data-k')); });
    on('.lgrp', 'click', function () { var L = LEADP; if (!L || !L.picked || Date.now() - (window.__bDragged || 0) < 400) return; var g = this.getAttribute('data-loc'), a = L.r.crew.filter(function (c) { return c.key === L.picked; })[0]; if (!a) return; if ((a.spot || '') === g) { L.picked = ''; return leadRedraw(); } leadSave([{ key: a.key, spot: g }]); });
    var box = document.getElementById('locbox'), sb = document.getElementById('locsplit'); if (!box || !sb) return;
    var close = function () { box.style.display = 'none'; box.innerHTML = ''; sb.style.display = ''; };
    on('#locsplit', 'click', function () {
      sb.style.display = 'none'; box.style.display = ''; box.innerHTML = leadSplitHtml(r); sheetOpen(close);
      var rows = document.getElementById('lsrows');
      var wireRow = function (el) {
        el.querySelector('.lsx').onclick = function () {
          var gone = el.getAttribute('data-gone') === '1';
          el.setAttribute('data-gone', gone ? '' : '1'); el.style.opacity = gone ? '' : '.45'; el.querySelector('.lsname').style.textDecoration = gone ? '' : 'line-through'; this.textContent = gone ? '✕' : 'Undo';
        };
      };
      [].forEach.call(rows.querySelectorAll('.lsrow'), wireRow);
      document.getElementById('lsadd').onclick = function () { var t = document.createElement('div'); t.innerHTML = leadSplitRow('', null); var el = t.firstChild; rows.appendChild(el); wireRow(el); el.querySelector('.lsname').focus(); };
      document.getElementById('lscx').onclick = function () { close(); sheetDone(close); };
      document.getElementById('lsgo').onclick = function () {
        var b = this, m = document.getElementById('lsmsg'), names = [], need = {}, ren = {}, seen = {}, bad = '';
        [].forEach.call(rows.querySelectorAll('.lsrow'), function (el) {
          if (el.getAttribute('data-gone') === '1') return;
          var nm = el.querySelector('.lsname').value.replace(/\s+/g, ' ').trim(), old = el.getAttribute('data-old'); if (!nm) return;
          if (seen[nm.toLowerCase()]) bad = 'Two locations are called "' + nm + '".'; seen[nm.toLowerCase()] = 1;
          names.push(nm); if (old && old !== nm) ren[old] = nm;
          var o = {}; [].forEach.call(el.querySelectorAll('.lsn'), function (x) { var v = parseInt(x.value, 10); if (v > 0) o[x.getAttribute('data-t')] = Math.min(99, v); });
          if (Object.keys(o).length) need[nm] = o;
        });
        if (bad) { m.textContent = bad; m.style.color = '#b91c1c'; return; }
        var lost = r.crew.filter(function (c) { return c.key && c.spot && !names.some(function (n) { return n.toLowerCase() === c.spot.toLowerCase(); }) && !ren[c.spot]; }).length;
        b.disabled = true; b.textContent = 'Saving…';
        call('myLocation', rq({ key: myKey, split: { spots: names, need: need, renames: ren } })).then(function (x) { sheetDone(close); var lm = document.getElementById('locmsg'); if (lm) lm.innerHTML = '<span style="color:#1e7e34;font-weight:bold">' + esc(x.text) + (lost ? ' ' + lost + ' back at the stand.' : '') + '</span>'; setTimeout(reload, 600); })
          .catch(function (e) { b.disabled = false; b.textContent = 'Save'; m.textContent = e.message; m.style.color = '#b91c1c'; });
      };
    });
  }
  /** Dec 10 (75) spots, shown as LOCATIONS (Dec 19, Nick): one crew working a few places under one lead and one time sheet.
   *  No comma box: the stand's Split button opens a list of names (+ Add another, ✕ to drop one). */
  function rosterSpots(st, edit, rc) {
    var sp = st.spots || [];
    var su = state.splitUndo && state.splitUndo.code === st.code && !sp.length && edit ? '<div style="margin:-4px 0 10px;padding:6px 14px;border-left:4px solid #0284c7"><span class="small">' + esc(window.hubStandName ? window.hubStandName(st.code) : st.code) + ' was split into ' + esc(state.splitUndo.spots.join(', ')) + '.</span> <button class="btn sm spundo" data-code="' + esc(st.code) + '" style="width:auto">Undo: split it again</button></div>' : '';
    if (st.canceled || !sp.length) return su + '<div class="spedit" id="sped-' + esc(st.code) + '"></div>';
    var cnt = {}, none = 0;
    st.positions.forEach(function (q) { q.people.forEach(function (y) { if (y.spot) cnt[y.spot] = (cnt[y.spot] || 0) + 1; else none++; }); });
    var sum = sp.map(function (t) { var nn = rc && rc.bySpot[st.code + '|' + t] || []; var ldr = []; st.positions.forEach(function (q) { var ql = q.lead || /stand lead|chair/i.test(q.task || ''); q.people.forEach(function (y) { if ((ql || y.co) && y.spot === t) ldr.push((y.name || '').split(' ')[0]); }); }); var nd = (st.need || {})[t], ndt = nd ? ['L', 'P', 'N'].filter(function (y) { return nd[y]; }).map(function (y) { return nd[y] + ' ' + { L: 'lead', P: 'Permit', N: 'Non-permit' }[y]; }).join(', ') : ''; return esc(t) + ' <b>' + (cnt[t] || 0) + (ndt ? ' of ' + ['L', 'P', 'N'].reduce(function (a, y) { return a + (nd[y] || 0); }, 0) : '') + '</b>' + (ndt ? ' <span class="small muted">(needs ' + esc(ndt) + ')</span>' : '') + (ldr.length ? ' <span class="small">(lead ' + esc(ldr.join(', ')) + ')</span>' : '') + (nn.length ? ' <a class="btn sm rtxt" href="#" data-stand="' + esc(st.code) + '" data-spot="' + esc(t) + '" style="padding:1px 8px">Text (' + nn.length + ')</a>' : ''); }).join(' · ') +
      (none ? ' · <span style="color:#b45309">no location yet <b>' + none + '</b></span>' : '');
    var nextLoc = none && edit ? '<div class="small" style="margin:6px 0;padding:6px 10px;border-radius:8px;background:#f0f9ff;color:#0c4a6e">Pick a <b>Location</b> under each person, or leave it to the stand lead: they can pick and add locations from My crew on game day. ' + none + ' not placed yet (that\'s OK).<div style="margin-top:6px"><button class="btn sm spbest" data-code="' + esc(st.code) + '" style="width:auto">✦ Best fit: place the ' + none + '</button></div></div>' : '';
    return '<div style="margin:-4px 0 10px;padding:6px 14px;border-left:4px solid #0284c7"><span class="small" style="color:#0369a1;font-weight:bold;letter-spacing:.06em">SPLIT INTO</span> <span class="small">' + sum + '</span>' + nextLoc +
      '</div><div class="spedit" id="sped-' + esc(st.code) + '"></div>';
  }
  /** The Split editor for one stand: a name box per location, + Add another, ✕ to drop one, Save. */
  function rosterSplit(st, save) {
    var box = document.getElementById('sped-' + st.code); if (!box) return;
    if (box.innerHTML) { box.innerHTML = ''; return; }
    var nm = window.hubStandName ? window.hubStandName(st.code) : st.code, names = (st.spots || []).slice(), need = names.map(function (t) { return Object.assign({}, (st.need || {})[t] || {}); });
    if (names.length < 2) { if (!names.length) { names = [nm]; need = [{}]; } names.push(''); need.push({}); }
    var cnt = function (i, y, label) { return '<label class="small" style="display:inline-flex;align-items:center;gap:3px;margin-right:8px">' + label + ' <input class="spc" data-i="' + i + '" data-y="' + y + '" type="number" min="0" max="99" inputmode="numeric" value="' + (need[i][y] || '') + '" placeholder="0" style="width:3.2em;margin:0;padding:2px 4px;font-size:16px"></label>'; };
    var unsplit = function (b) {
      if (!(st.spots || []).length) { box.innerHTML = ''; return; }
      var picks = []; st.positions.forEach(function (p) { p.people.forEach(function (x) { if (x.spot) picks.push({ key: x.key, spot: x.spot }); }); });
      state.splitUndo = { code: st.code, spots: st.spots.slice(), need: st.need || {}, picks: picks };   // Undo puts the locations and everyone's picks back
      save(b, [], {}, nm + ' is one stand again. Everyone\'s location was cleared. Changed your mind? Tap Undo under ' + nm + '.');
    };
    var draw = function () {
      box.innerHTML = '<div style="border:1px solid #bae6fd;background:#f0f9ff;color:#1f2937;border-radius:10px;padding:8px 10px;margin:6px 0"><b>Split ' + esc(nm) + '</b>' +
        '<div class="small muted" style="margin:2px 0 6px">One time sheet for the whole stand. Optional: how many of each position each location needs, so Best fit and the lead place people right.</div>' +
        names.map(function (t, i) { return '<div style="border-top:1px solid #bae6fd;padding:6px 0"><div style="display:flex;gap:6px"><input class="spn" data-i="' + i + '" maxlength="40" value="' + esc(t) + '" placeholder="Location ' + (i + 1) + ' name, like ' + (i ? 'Portable 3' : 'Main counter') + '" style="flex:1;margin:0;font-size:16px">' +
          '<button class="btn sm spx" data-i="' + i + '" style="width:auto" title="Drop this location">✕</button></div>' +
          '<div style="margin-top:4px">' + cnt(i, 'L', 'Lead') + cnt(i, 'P', 'Permit') + cnt(i, 'N', 'Non-permit') + '</div></div>'; }).join('') +
        '<div class="small spmath" style="margin-top:6px;padding:6px 8px;border-radius:8px;background:#fff"></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button class="btn sm spadd" style="width:auto">+ Add</button><button class="btn sm primary spgo" style="width:auto">Save split</button>' + ((st.spots || []).length ? '<button class="btn sm spun" style="width:auto;color:#b91c1c">Remove split</button>' : '') + '<button class="btn sm spno" style="width:auto">Cancel</button></div>' +
        '<p class="small spm" style="margin:4px 0 0">' + ((st.spots || []).length ? 'Remove split makes it one stand again (you can Undo).' : 'Then pick a Location under each person, or leave that to the stand lead on game day. Need a lead at a location? Add or Move someone into Stand Lead (it lets you go over the count), then pick their location.') + '</p></div>';
      var grab = function () { Array.prototype.forEach.call(box.querySelectorAll('.spn'), function (x) { names[+x.getAttribute('data-i')] = x.value; });
        Array.prototype.forEach.call(box.querySelectorAll('.spc'), function (x) { need[+x.getAttribute('data-i')][x.getAttribute('data-y')] = Math.max(0, parseInt(x.value, 10) || 0); }); };
      Array.prototype.forEach.call(box.querySelectorAll('.spx'), function (x) { x.onclick = function () { grab(); var i = +x.getAttribute('data-i'); names.splice(i, 1); need.splice(i, 1); draw(); }; });
      box.querySelector('.spadd').onclick = function () { grab(); names.push(''); need.push({}); draw(); var all = box.querySelectorAll('.spn'); all[all.length - 1].focus(); };
      box.querySelector('.spno').onclick = function () { box.innerHTML = ''; };
      // Dec 19 (Nick): live math. Counts asked across the locations vs who is on the stand, per position: short or stragglers.
      var math = function () {
        grab(); var on = { L: 0, P: 0, N: 0 }, ask = { L: 0, P: 0, N: 0 }, any = false;
        st.positions.forEach(function (p) { on[bType(p)] += p.people.length; });
        need.forEach(function (n, i) { if (!String(names[i] || '').trim()) return; ['L', 'P', 'N'].forEach(function (y) { ask[y] += n[y] || 0; if (n[y]) any = true; }); });
        var el = box.querySelector('.spmath'); if (!el) return;
        if (!any) { el.innerHTML = '<span class="muted">On the stand now: ' + on.L + ' lead, ' + on.P + ' Permit, ' + on.N + ' Non-permit. Type counts to check the math.</span>'; return; }
        el.innerHTML = [['L', 'Lead'], ['P', 'Permit'], ['N', 'Non-permit']].map(function (y) {
          var a = ask[y[0]], o = on[y[0]], d = o - a;
          return '<div>' + y[1] + ': ' + a + ' asked, ' + o + ' on the stand ' + (d === 0 ? '<b style="color:#16a34a">✓</b>' : d < 0 ? '<b style="color:#b45309">(' + (-d) + ' short)</b>' : '<b style="color:#b91c1c">(' + d + ' straggler' + (d === 1 ? '' : 's') + ', no place yet)</b>') + '</div>';
        }).join('');
      };
      Array.prototype.forEach.call(box.querySelectorAll('.spc, .spn'), function (x) { x.addEventListener('input', math); });
      math();
      var un = box.querySelector('.spun'); if (un) un.onclick = function () { twoTap(un, 'Tap again to remove the split', function () { unsplit(un); }); };
      box.querySelector('.spgo').onclick = function () {
        grab(); var list = [], nd = {};
        names.forEach(function (t, i) { t = t.replace(/,/g, ' ').trim(); if (!t) return; list.push(t); nd[t] = need[i]; });
        if (list.length < 2) return unsplit(this);   // Dec 19 (Nick): one location left = not split any more
        save(this, list, nd, 'Split saved. Next: under each person in ' + nm + ', pick their Location (or tap Best fit, or leave it to the lead).');
      };
    };
    draw();
  }
  function spotSel(st, x, edit) {
    var sp = st.spots || [];
    if (!sp.length && !x.spot) return '';
    if (!edit || st.canceled) return x.spot ? '<div class="small" style="color:#0369a1;font-weight:bold">Location: ' + esc(x.spot) + '</div>' : '';
    var opts = sp.slice(); if (x.spot && opts.indexOf(x.spot) < 0) opts.push(x.spot);
    return '<div class="small" style="margin-top:2px">Location <select class="spsel" data-key="' + esc(x.key) + '" data-was="' + esc(x.spot || '') + '" style="width:auto;min-width:140px;margin:0;padding:2px 6px"><option value="">Pick a location…</option>' +
      opts.map(function (t) { return '<option' + (t === x.spot ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div>';
  }
  function rosterChair(st, p) {
    var edit = !st.canceled && adminLevel() >= 2, o = '', meta = esc(p.time) + (p.permit ? ' · permit' : '');
    var op = function (k, label, x) { return '<button class="btn sm rop" data-op="' + k + '" data-key="' + esc(x.key) + '" data-name="' + esc(x.name) + '"' + (k === 'time' ? ' data-task="' + esc(p.task) + '"' : '') + '>' + label + '</button>'; };
    p.people.forEach(function (x) {
      o += '<div' + (edit ? ' data-rdrag="' + esc(x.key) + '"' : '') + ' style="border:2px solid #F5B700;background:#FEF3C7;border-radius:12px;padding:12px 14px;margin:10px 0;display:flex;align-items:center;gap:12px;flex-wrap:wrap' + (edit ? ';cursor:grab;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none' : '') + '">' + crown_() +
        '<span style="flex:1;min-width:180px;display:flex;flex-direction:column;gap:2px"><span class="small" style="color:#b45309;font-weight:bold;letter-spacing:.06em">STAND LEAD</span>' +
        '<span style="font-size:1.35em;font-weight:bold">' + esc(x.name) + (x.minor ? ' <span class="small muted">(minor)</span>' : '') + atcBadge(x) + '</span>' +
        '<span class="small">' + (x.phone ? '<a href="' + telLink(x.phone) + '">' + esc(x.phone) + '</a> · ' : '') + meta + (x.hand ? ' · handing off to ' + esc(x.hand) : '') + '</span>' +
        (x.custom ? '<span class="small" style="color:#b45309;font-weight:bold">Custom time ' + esc(x.custom) + '</span>' : '') + spotSel(st, x, edit) + rosterReq(x, edit) + '</span>' +
        '<span style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">' +
        (x.phone ? '<a class="btn sm" href="' + telLink(x.phone) + '">Call</a><a class="btn sm" href="' + telLink(x.phone, 'sms') + '">Text</a>' : '') +
        (edit ? op('move', 'Move', x) + '<button class="btn sm rswap" data-key="' + esc(x.key) + '" data-name="' + esc(x.name) + '">Swap</button>' + op('hand', 'Hand off', x) + (p.start ? op('time', 'Time', x) : '') + op('remove', 'Remove', x) : '') + '</span></div>';
    });
    if (p.people.length < p.q && !st.canceled) {
      o += '<div style="border:2px dashed #F5B700;border-radius:12px;padding:12px 14px;margin:10px 0;display:flex;align-items:center;gap:12px;flex-wrap:wrap">' +
        '<span style="flex:1;min-width:180px;display:flex;flex-direction:column;gap:2px"><b style="color:#b45309;font-size:1.15em">' + (p.people.length ? 'Another stand lead spot is open' : 'No stand lead yet') + '</b>' +
        '<span class="small muted">Every stand needs a lead · ' + meta + '</span></span>' +
        (edit ? '<button class="btn sm rop" data-op="add" data-task="' + esc(p.task) + '" style="background:#F5B700;color:#0B1220;border-color:#F5B700;font-weight:bold">+ Add stand lead</button>' : '') + '</div>';
    }
    if (p.wait.length) o += '<div class="small muted">Stand lead waitlist: ' + p.wait.map(esc).join(', ') + '</div>';
    return o + rosterCoLead(st, edit);
  }
  // ---------- admin: Stand board (Dec 18, 2026, section 81). One game: rename, add and remove stands, move people, text who moved.
  // Built on adminHubRoster (data), adminStandRename (59/79), adminHubDo op move (37, asks before overfilling), adminBoardAdd / adminBoardRemove (81).
  var BOARD = null;   // (a function below, not a var: the router can run before this line)
  function bTy(t) { return { L: 'Stand Lead', P: 'Permit', N: 'Non-permit' }[t]; }
  function bType(p) { return p.lead ? 'L' : p.permit ? 'P' : 'N'; }
  function bName(code) { return window.hubStandName ? window.hubStandName(code) : code; }
  function bNumbered(code) { return /^S\d{4,5}$/i.test(String(code || '')); }
  function bPhone(s) { var d = String(s || '').split(/[;,\/]|\bor\b/)[0].replace(/\D/g, ''); if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1); return d.length === 10 ? d : ''; }
  function bStands() { return BOARD.r.stands.filter(function (st) { return !st.canceled; }); }
  function bOpen(st, t) { var q = 0, f = 0; st.positions.forEach(function (p) { if (bType(p) === t) { q += p.q; f += p.people.length; } }); return q - f; }
  function adminBoard(src, date, flash) {
    adminUrl({ board: src, d: date }); state.page = 'Portal admin stand board';
    spinner('Loading stands and sign-ups… This can take a few seconds for a big game.');
    // Dec 19 (Nick): this is the one screen per game. The game list (kept 2 minutes) gives its sign-up status and Manage rights.
    var gl = homeCall('adminGlance').catch(function () { return null; }), hg = homeCall('adminHubGames').catch(function () { return null; });
    Promise.all([call('adminHubRoster', adminReq({ src: src, date: date })), gl, hg]).then(function (all) {
      var r = all[0], keep = BOARD && BOARD.r.src === src && BOARD.r.date === date ? BOARD.moved : [];
      if (BOARD && (BOARD.pickSheet || BOARD.actClose)) { var sf = BOARD.pickSheet || BOARD.actClose; BOARD.pickSheet = BOARD.actClose = null; sheetDone(sf); }   // a reload closes the bar / panel's Back entry
      if (all[2]) { adminLevelSet(all[2]); state.canManage = !!all[2].manage && adminLevel() >= 3; }
      var g = all[1] && (all[1].games || []).filter(function (x) { return x.src === r.src && x.date === r.date; })[0];
      var old = BOARD && BOARD.r.src === r.src && BOARD.r.date === r.date && bQBusy(BOARD) ? BOARD : null;   // Dec 19: still saving changes to this game: keep them going, drawn on top
      if (old) { BOARD = old; old.r = r; old.g = g || old.g; old.picked = []; old.ren = ''; old.rem = ''; old.ra = {}; bQReapply(old); }
      else BOARD = { r: r, g: g || null, picked: [], ren: '', rem: '', ra: {}, moved: keep };
      ROSTER = r;   // Hand off / Time / Remove / Add use the roster's panels
      BOARD.flash = flash || ''; bDraw(flash);
      if (!old) bQLeftover(BOARD);
      if (state.sevOpen) { var sv = state.sevOpen; state.sevOpen = ''; setTimeout(function () { bSevOpen(sv); var c = document.getElementById('bactc'); if (c) c.scrollIntoView({ block: 'center' }); }, 0); }
      if (state.keepY != null) { var ky = state.keepY; state.keepY = null; setTimeout(function () { window.scrollTo(0, ky); }, 0); }
    }).catch(adminFail);
  }
  function bChip(st, p, x) {
    var on = BOARD.picked.some(function (k) { return k.key === x.key; });
    // Dec 19 (Nick): green check = ATC permit on file for game day; a green ring = has a permit but is in a non-permit spot; picked = gold ring
    var ring = on ? 'box-shadow:0 0 0 3px #fbbf24;' : x.atc && !p.permit && !p.lead ? 'box-shadow:inset 0 0 0 2px #16a34a;' : '';
    return '<button class="bpk" data-key="' + esc(x.key) + '" style="border:0;border-radius:99px;padding:6px 11px;margin:3px;font:inherit;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;' + ring +
      (on ? 'background:#0a2240;color:#fff' : 'background:#dbeafe;color:#1e3a8a') + '"' + (x.atc ? ' title="ATC permit on file"' : '') + '>' + esc(x.name) + (x.co && !p.lead ? ' <span title="Co-lead" aria-label="co-lead">☆</span>' : '') +
      (x.atc ? ' <span aria-label="permit on file" style="display:inline-block;width:17px;height:17px;line-height:17px;text-align:center;border-radius:50%;background:#16a34a;color:#fff;font-size:11px;font-weight:bold;vertical-align:1px">✓</span>' : '') +
      (x.req ? ' <span title="Asked for a different time" style="color:' + (on ? '#fcd34d' : '#b45309') + '">⏰</span>' : '') + (x.custom ? ' <span title="Custom time ' + esc(x.custom) + '" style="opacity:.8">*</span>' : '') + '</button>';
  }
  function bCard(st, can3, can2) {
    var o = '<div class="card' + (st.canceled ? '' : ' bcard') + '" id="bst-' + esc(st.code) + '" data-code="' + esc(st.code) + '">';
    if (st.canceled) return o + '<b>' + esc(st.code) + '</b> <span class="err">canceled' + (st.why ? ': ' + esc(st.why) : '') + '</span></div>';
    var cap = { L: 0, P: 0, N: 0 }, ppl = { L: [], P: [], N: [] }, wait = [];
    st.positions.forEach(function (p) { var t = bType(p); cap[t] += p.q; p.people.forEach(function (x) { ppl[t].push(chipOf(p, x)); }); wait = wait.concat(p.wait); });
    function chipOf(p, x) { return bChip(st, p, x); }
    var f = ppl.L.length + ppl.P.length + ppl.N.length, q = cap.L + cap.P + cap.N;
    if (BOARD.ren === st.code) {
      return o + '<b class="small">Rename ' + esc(st.code) + '</b><div style="display:flex;gap:6px;margin-top:6px"><input id="bren" maxlength="' + (bNumbered(st.code) ? 24 : 6) + '" value="' + esc(bName(st.code)) + '" style="flex:1;font-size:16px"' + (bNumbered(st.code) ? '' : ' autocapitalize="characters"') + '>' +
        '<button class="btn sm primary" id="brensave">Save</button><button class="btn sm" id="brenx">Cancel</button></div>' +
        '<p class="small" id="brenmsg">' + (bNumbered(st.code) ? 'Any short name: 5E, North Grill, Grab &amp; Go. ' : 'Letters and numbers, up to 6 (like 5E). ') + 'Only the name changes. Everyone keeps their spot, stand sheet links keep working, and the crew is listed below to text.</p></div>';
    }
    if (BOARD.rem === st.code) {
      var list = [];
      st.positions.forEach(function (p) { p.people.forEach(function (x) { list.push({ x: x, t: bType(p) }); }); });
      o += '<b style="color:#b91c1c">Remove ' + esc(st.code) + '?</b>';
      if (!list.length) o += '<p class="small">Nobody is on it.</p>';
      else {
        o += '<p class="small">' + list.length + ' ' + (list.length === 1 ? 'person is' : 'people are') + ' on it. Pick where each one goes, or let Best fit place them.</p><button class="btn sm" id="bbest" style="width:100%">✦ Best fit</button>';
        list.forEach(function (l) {
          o += '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 0;border-top:1px solid #f1f5f9"><span>' + esc(l.x.name) + ' <span class="small muted">' + bTy(l.t) + '</span></span>' +
            '<select class="bra" data-key="' + esc(l.x.key) + '" style="max-width:55%"><option value="">Choose…</option>' + bTargets(l.t, st.code).map(function (tg) {
              return '<option value="' + esc(tg.v) + '"' + (BOARD.ra[l.x.key] === tg.v ? ' selected' : '') + '>' + esc(tg.label) + '</option>'; }).join('') + '</select></div>';
        });
      }
      o += '<button class="btn danger" id="bremgo" style="width:100%;margin-top:8px">' + (list.length ? 'Move ' + list.length + ', then remove' : 'Remove ' + esc(st.code)) + '</button>' +
        (list.length ? '<button class="btn" id="bremcx" style="width:100%">Or cancel their spots instead (no strike, they get the usual email)</button>' : '') +
        '<button class="btn" id="bremx" style="width:100%">Keep this stand</button><p class="small" id="bremmsg"></p></div>';
      return o;
    }
    var sn = (BOARD.rc.byStand[st.code] || []).length;
    o += '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><h2 style="margin:0;flex:1">' + esc(st.code) + '</h2><span style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">' +
      (sn ? '<a class="btn sm rtxt" href="#" data-stand="' + esc(st.code) + '">Text (' + sn + ')</a>' : '') +
      (can2 ? '<button class="btn sm bsplit" data-code="' + esc(st.code) + '">' + ((st.spots || []).length ? 'Edit split' : 'Split') + '</button>' : '') +
      (can3 && (st.spots || []).length > 1 ? '<button class="btn sm bsev" data-code="' + esc(st.code) + '">Make separate stands</button>' : '') +
      (can3 ? '<button class="btn sm bren" data-code="' + esc(st.code) + '">Rename</button><button class="btn sm brem" data-code="' + esc(st.code) + '" style="color:#b91c1c">Remove</button>' : '') + '</span></div>' +
      '<div class="small muted">' + f + ' of ' + q + ' filled' + (can2 ? ' · tap or drag names to move them' : '') + (posOver(st.positions) ? ' ' + overTag(posOver(st.positions)) : '') + '</div>' + bSevLine(st, can3);
    ['L', 'P', 'N'].forEach(function (t) {
      if (!cap[t] && !ppl[t].length) return;
      var over = posOver(st.positions.filter(function (p) { return bType(p) === t; })), op = '', best = bBestPos(st, t);
      // Dec 19 (Nick): each Open pill is a drop spot for its own position; the row drops into the position of that type with the most room
      st.positions.forEach(function (p) { if (bType(p) !== t) return; for (var k = p.people.length; k < p.q; k++) op += '<span class="bopen" role="button" tabindex="0" title="Tap to add someone here" data-bdrop="1" data-code="' + esc(st.code) + '" data-task="' + esc(p.task) + '" style="display:inline-block;padding:5px 10px;margin:3px;border-radius:99px;border:1px dashed #cbd5e1;color:#6b7280;cursor:pointer">' + (can2 ? '＋ Open' : 'Open') + '</span>'; });
      // Dec 29 (Nick): a full Permit / Non-permit row gets ＋ Add (same panel; the Hub asks before overfilling). Not for Stand Lead: a stand has one.
      if (!op && can2 && t !== 'L') {
        var tp = st.positions.filter(function (p) { return bType(p) === t; });
        tp.forEach(function (p) { op += '<span class="bopen" role="button" tabindex="0" title="Full. Tap to add someone anyway" data-bdrop="1" data-code="' + esc(st.code) + '" data-task="' + esc(p.task) + '" style="display:inline-block;padding:5px 10px;margin:3px;border-radius:99px;border:1px dashed #cbd5e1;color:#6b7280;cursor:pointer">＋ Add' + (tp.length > 1 ? ' · ' + esc(p.time) : '') + '</span>'; });
      }
      o += '<div class="small" style="margin-top:8px;font-weight:bold;color:#6b7280;text-transform:uppercase">' + bTy(t) + (over ? ' <span style="background:#fee2e2;color:#b91c1c;border-radius:99px;padding:1px 7px;text-transform:none">+' + over + ' over</span>' : '') + '</div>' +
        '<div' + (t === 'L' && ppl.L.length && ppl.L.length >= cap.L ? ' data-bco="' + esc(st.code) + '"' : '') + (best ? ' data-bdrop="1" data-code="' + esc(st.code) + '" data-task="' + esc(best.task) + '" style="border-radius:12px;min-height:34px"' : '') + '>' + ppl[t].join('') + (t === 'L' && bCoOf(st) ? bCoPill(bCoOf(st)) : '') + op + '</div>';
    });
    if (wait.length) o += '<div class="small muted" style="margin-top:6px">Waitlist: ' + esc(wait.join(', ')) + '</div>';
    return o + '</div>';
  }
  /** Dec 29 (83): under a stand's header: where a split stand's people are, or "Separated from 2W · Undo". */
  function bSevLine(st, can3) {
    var o = '';
    if ((st.spots || []).length > 1) {
      var n = {}, none = 0; st.positions.forEach(function (p) { p.people.forEach(function (x) { if (x.spot) n[x.spot] = (n[x.spot] || 0) + 1; else none++; }); });
      o += '<div class="small" style="margin-top:4px;color:#0369a1"><b>Split into</b> ' + st.spots.map(function (t) { return esc(t) + ' <b>' + (n[t] || 0) + '</b>'; }).join(' · ') + (none ? ' · no location yet <b>' + none + '</b>' : '') + '</div>';
    }
    if (st.sev && bStands().some(function (s) { return s.code === st.sev.from; })) o += '<div class="small" style="margin-top:4px;color:#0369a1">Separated from ' + esc(bName(st.sev.from)) + '.' + (can3 ? ' <button class="btn sm bsevundo" data-code="' + esc(st.code) + '" style="width:auto;margin:0 0 0 4px">Undo: put them back together</button>' : '') + ' <span class="bsevmsg"></span></div>';
    return o;
  }
  /** Dec 29 (Nick): "an option for an admin to sever a split and make 2 independent stands". One location becomes its own stand with
   *  its own lead and time sheet (adminSeparate, 83). A second lead is required. The co-lead placed there becomes the lead by itself;
   *  otherwise the admin names one. Opens under the stand; Back closes it. */
  function bSevOpen(code) {
    var y = window.scrollY, had = BOARD.pickSheet, st = bStands().filter(function (s) { return s.code === code; })[0]; if (!st) return;
    if (bQBusy(BOARD)) return bErr(new Error('Still saving your last change. Try again in a few seconds.'));
    if (BOARD.actClose) { had = BOARD.actClose; }
    BOARD.pickSheet = BOARD.actClose = null; BOARD.picked = []; BOARD.dest = ''; if (had) window.__hubSheet = null;
    bDraw(); window.scrollTo(0, y);
    var card = document.getElementById('bst-' + code); if (!card) return;
    var all = []; st.positions.forEach(function (p) { p.people.forEach(function (x) { all.push({ key: x.key, name: x.name, phone: x.phone, minor: x.minor, co: x.co, lead: p.lead, spot: x.spot || '' }); }); });
    var leads = all.filter(function (x) { return x.lead; }), nm = bName(code), fn = function (x) { return x.name; };
    // the first stand has to keep a lead, so the location where its only lead works is never the one that leaves
    var locs = st.spots.filter(function (t) { return !leads.length || leads.some(function (x) { return x.spot !== t; }); });
    var S = { spot: locs.filter(function (t) { return all.some(function (x) { return x.co && !x.lead && x.spot === t; }); })[0] || locs.filter(function (t) { return t !== nm; })[0] || locs[0], lead: '' };
    card.insertAdjacentHTML('afterend', '<div class="card" id="bactc" style="border:2px solid #0284c7"></div>');
    var box = document.getElementById('bactc'), close = function () { var c = document.getElementById('bactc'); if (c) c.remove(); BOARD.actClose = null; };
    BOARD.actClose = close; sheetOpen(close);
    var draw = function () {
      var here = all.filter(function (x) { return x.spot === S.spot; }), left = st.spots.filter(function (t) { return t !== S.spot; });
      var auto = here.filter(function (x) { return x.lead; })[0] || here.filter(function (x) { return x.co && !x.minor; })[0];
      var can = all.filter(function (x) { return !x.minor && (!x.lead || leads.length > 1); }).sort(function (a, b) { return (b.spot === S.spot) - (a.spot === S.spot); });
      var L = auto || can.filter(function (x) { return x.key === S.lead; })[0] || null;
      var go = here.concat(L && here.indexOf(L) < 0 ? [L] : []), stay = all.filter(function (x) { return go.indexOf(x) < 0; }), none = stay.filter(function (x) { return !x.spot; });
      if (S.name == null || S.nameFor !== S.spot) { S.name = S.spot.slice(0, 24); S.nameFor = S.spot; S.keep = left.length === 1 ? left[0].slice(0, 24) : nm; }
      var blk = 'border:1px solid #bae6fd;background:#f0f9ff;color:#1f2937;border-radius:10px;padding:8px 10px;margin-top:8px', inp = 'width:100%;box-sizing:border-box;margin:2px 0 6px;font-size:16px';
      box.innerHTML = '<b>Make ' + esc(nm) + ' into separate stands</b><div class="small muted">Only do this when the second stand has its own lead. Each stand gets its own time sheet.</div>' +
        (locs.length > 1 ? '<label class="small" style="display:block;margin-top:8px">Which location becomes its own stand?<select id="sevspot" style="' + inp + '">' + locs.map(function (t) { return '<option' + (t === S.spot ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></label>' : '') +
        '<div class="sevblk" style="' + blk + '"><b>New stand</b><label class="small" style="display:block;margin-top:4px">Name<input id="sevname" maxlength="24" value="' + esc(S.name) + '" style="' + inp + '"></label>' +
          (auto ? '<div>Lead: <b>' + esc(auto.name) + '</b>' + (auto.lead ? '' : ' <span class="small">(co-lead now, becomes the lead)</span>') + '</div>'
            : '<label class="small" style="display:block">Lead (required)<select id="sevlead" style="' + inp + '"><option value="">Pick the lead…</option>' + can.map(function (x) { return '<option value="' + esc(x.key) + '"' + (L === x ? ' selected' : '') + '>' + esc(x.name) + (x.co ? ' (co-lead)' : '') + (x.spot === S.spot ? '' : ' · ' + (x.spot ? 'now at ' + esc(x.spot) : 'no location yet')) + '</option>'; }).join('') + '</select></label>') +
          '<div class="small" style="margin-top:4px">' + go.length + ' ' + (go.length === 1 ? 'person' : 'people') + ': ' + esc(go.map(fn).join(', ') || 'nobody yet') + '</div></div>' +
        '<div class="sevblk" style="' + blk + '"><b>Stays as it is</b><label class="small" style="display:block;margin-top:4px">Name<input id="sevkeep" maxlength="24" value="' + esc(S.keep) + '" style="' + inp + '"></label>' +
          '<div>Lead: <b>' + esc(stay.filter(function (x) { return x.lead; }).map(fn).join(', ') || 'none yet') + '</b></div><div class="small" style="margin-top:4px">' + stay.length + ' ' + (stay.length === 1 ? 'person' : 'people') + ': ' + esc(stay.map(fn).join(', ') || 'nobody') + '</div>' +
          (none.length ? '<div class="small" style="margin-top:4px;color:#b45309">' + none.length + ' with no location yet ' + (none.length === 1 ? 'stays' : 'stay') + ' here. You can drag ' + (none.length === 1 ? 'them' : 'anyone') + ' across afterward.</div>' : '') + '</div>' +
        '<button class="btn primary" id="sevgo" style="width:100%;margin-top:10px"' + (L ? '' : ' disabled') + '>' + (L ? 'Make 2 stands' : 'Pick a lead first') + '</button><button class="btn" id="sevx" style="width:100%">Cancel</button>' +
        '<p class="small" id="sevmsg" style="margin:4px 0 0">You can undo this until time is logged. Emails wait until you tap Done moving, send emails.</p>';
      var grab = function () { S.name = document.getElementById('sevname').value; S.keep = document.getElementById('sevkeep').value; };
      var sp = document.getElementById('sevspot'); if (sp) sp.onchange = function () { grab(); S.spot = sp.value; S.lead = ''; draw(); };
      var ls = document.getElementById('sevlead'); if (ls) ls.onchange = function () { grab(); S.lead = ls.value; draw(); };
      document.getElementById('sevx').onclick = function () { sheetDone(close); close(); };
      document.getElementById('sevgo').onclick = function () {
        grab(); var b = this, B = BOARD; if (!L) return;
        Array.prototype.forEach.call(box.querySelectorAll('input,select,button'), function (e) { e.disabled = true; }); b.textContent = 'Saving a backup and separating… (up to a minute)';
        call('adminSeparate', adminReq({ src: B.r.src, date: B.r.date, code: code, spot: S.spot, name: S.name, keep: S.keep, lead: L.key })).then(function (x) {
          go.forEach(function (p) { B.moved.push({ name: p.name, phone: bPhone(p.phone), to: S.name.trim() }); }); B.textedMoved = false; homeC(true);
          if (BOARD !== B || state.page !== 'Portal admin stand board') return;
          state.keepY = window.scrollY; sheetDone(close); close(); adminBoard(B.r.src, B.r.date, x.text);
        }).catch(function (e) { if (/expired|sign in with google/i.test(e.message)) return adminFail(e); if (!document.getElementById('sevgo')) return; draw(); var m = document.getElementById('sevmsg'); m.className = 'err'; m.textContent = e.message; });
      };
    };
    draw(); box.scrollIntoView({ block: 'nearest' });
  }
  /** Places someone could go, each with its open count. v = "code\u0001task". Dec 18 (Candy): any position of any type
   *  (a Permit person into a Non-permit spot, a whole crew into an all-permit grab and go); type t is listed first.
   *  notCode skips a whole stand (the one being removed); notTask skips one position (where they are now). */
  function bTargets(t, notCode, notTask) {
    var out = [];
    bStands().forEach(function (st) {
      if (st.code === notCode) return;
      st.positions.forEach(function (p) {
        if (p.task === notTask) return;
        var pt = bType(p), multi = st.positions.filter(function (z) { return bType(z) === pt; }).length > 1, open = p.q - p.people.length;
        out.push({ v: st.code + '\u0001' + p.task, code: st.code, task: p.task, open: open, same: pt === t, label: bName(st.code) + ' · ' + bTy(pt) + (multi ? ' · ' + String(p.task).replace(/^\([^)]*\)\s*/, '') + ' ' + p.time : '') + ' (' + (open > 0 ? open + ' open' : 'full') + ')' });
      });
    });
    return out.filter(function (x) { return x.same; }).concat(out.filter(function (x) { return !x.same; }));
  }
  function bDraw(flash) {
    var r = BOARD.r, can2 = adminLevel() >= 2, can3 = adminLevel() >= 3, sts = bStands(), f = 0, q = 0;
    sts.forEach(function (st) { st.positions.forEach(function (p) { q += p.q; f += p.people.length; }); });
    // Dec 19 (Nick): the one screen per game. Header: sign-up status (Auto / Lock now / Unlock now), Edit stands and times, Full, fill per type.
    var g = BOARD.g, cats = { L: [0, 0, 0], P: [0, 0, 0], N: [0, 0, 0] };
    sts.forEach(function (st) { st.positions.forEach(function (p) { var c = cats[bType(p)]; c[0] += Math.min(p.people.length, p.q); c[1] += p.q; c[2] += posOver([p]); }); });
    var fp = function (lbl, c) { if (!c[1]) return ''; var x = c[0] / c[1], col = x >= 1 ? '#1e7e34' : x >= 0.5 ? '#b45309' : '#b91c1c', bg = x >= 1 ? '#dcfce7' : x >= 0.5 ? '#fef3c7' : '#fee2e2';
      return '<span style="display:inline-block;border-radius:12px;padding:2px 9px;margin:2px 4px 2px 0;font-size:13px;font-weight:bold;color:' + col + ';background:' + bg + '">' + lbl + ' ' + overNum(c[0], c[2]) + '/' + c[1] + '</span>'; };
    var gOver = sts.reduce(function (a, st) { return a + posOver(st.positions); }, 0);
    var full = q > 0 && ['L', 'P', 'N'].every(function (k) { return cats[k][0] >= cats[k][1]; });
    var stLbl = { open: 'Open', locked: 'Closed', notyet: 'Not open yet' }[r.state] || r.state, stCol = r.state === 'open' ? '#1e7e34' : r.state === 'locked' ? '#b91c1c' : '#6b7280';
    var status = g ? g.status : '', sel = '';
    if (can3 && g) {
      var opt = function (v, t) { return '<option value="' + v + '"' + (status === v ? ' selected' : '') + '>' + t + '</option>'; };
      sel = '<select id="bsign" aria-label="Sign-up" style="width:auto;margin:0;padding:6px 8px;font-size:14px">' + opt('Auto', 'Sign-up: Auto (follows its times)') +
        (status === 'Locked' ? opt('Locked', 'Sign-up: Locked by hand') + opt('Open', 'Unlock now') : status === 'Open' ? opt('Open', 'Sign-up: Open by hand') + opt('Locked', 'Lock now') : r.state === 'locked' ? opt('Open', 'Unlock now') : opt('Locked', 'Lock now')) + '</select>';
    }
    var o = adminBar() + '<div class="card"><div class="row"><button class="btn sm" id="bback">← Back</button><b>' + esc(r.name) + ' · ' + esc(r.day) + '</b></div>' +
      '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px"><span style="font-size:12px;font-weight:bold;color:#fff;background:' + stCol + ';border-radius:10px;padding:2px 8px">' + esc(stLbl) + (r.lockLabel && r.state !== 'locked' ? ' · closes ' + esc(r.lockLabel) : '') + '</span>' +
        (full ? fullTag() : '') + (gOver ? overTag(gOver) : '') + sel + (state.canManage ? '<button class="btn sm" id="bedit" style="width:auto;margin:0">Edit stands and times</button>' : '') + '</div>' +
      '<div style="margin-top:6px">' + fp('Stand leads', cats.L) + fp('Permit', cats.P) + fp('Non-permit', cats.N) + '</div>' +
      '<p class="small muted" style="margin:6px 0 0">' + sts.length + ' stand' + (sts.length === 1 ? '' : 's') + ' · ' + (gOver ? f + ' signed up for ' + q + ' spots' + (q > f - gOver ? ', ' + (q - f + gOver) + ' still open' : '') : f + ' of ' + q + ' filled') + ' · <a href="#" id="brefresh">Refresh</a> · <a href="#" id="blist">Show as a list</a></p>' +
      (can2 ? '<p class="small" style="margin:6px 0 0">Tap a name for their options, or tap two to swap. Drag a name onto another stand to move them, or up to the stand lead to make them co-lead (on a phone, press and hold first). Tap <b>＋ Open</b> to add someone, or <b>＋ Add</b> on a full stand.</p>' : '') +
      (can3 ? '<button class="btn sm" id="baddtop" style="width:auto;margin-top:8px;border-radius:99px">+ Add stand</button>' : '') +
      (flash ? '<p style="color:#1e7e34;font-weight:bold;margin:8px 0 0">' + esc(flash) + '</p>' : '') + '<p class="err" id="bmsg"></p></div>';
    BOARD.rc = reachOf(r);
    var canAnn = can2;   // Dec 16 (78): the game's announcement, as on the list
    if (canAnn || r.announce) o += '<div class="card" style="border:1px solid #F59E0B;background:#fffbeb"><details' + (r.announce ? ' open' : '') + '><summary style="cursor:pointer"><b>📣 Announcement for everyone at this game</b>' + (r.announce ? '' : ' <span class="small muted">(none)</span>') + '</summary>' +
      (canAnn ? '<textarea class="anntxt" data-code="" maxlength="1000" rows="3" placeholder="Blank = none. Shows at the top of everyone\'s next shift, on the board, in sign-up emails and the calendar." style="width:100%;box-sizing:border-box;margin-top:6px">' + esc(r.announce || '') + '</textarea><button class="btn sm bannsave" data-code="">Save announcement</button>'
        : '<div class="small" style="white-space:pre-wrap">' + esc(r.announce) + '</div>') + '</details></div>';
    // Dec 18 (Nick): board changes email nobody until "Done moving, send emails" (one email each, from where they started to where they ended)
    var held = r.held || [];
    if (held.length) o += '<div class="card" style="background:#ecfdf5;border:1px solid #6ee7b7"><b style="color:#065f46">✉ ' + held.length + ' ' + (held.length === 1 ? 'person hasn\'t' : 'people haven\'t') + ' been emailed yet</b>' +
      '<div class="small" style="margin-top:4px">' + esc(held.map(function (x) { return String(x.name).split(' ')[0] + (x.kind === 'rename' ? ' (renamed)' : ''); }).join(', ')) + '</div>' +
      '<button class="btn primary" id="bsend" style="width:100%;margin-top:8px">Done moving, send emails</button>' +
      '<div class="small muted">Keep moving as much as you like first: each person gets one email with where they ended up, and anyone moved back to where they started gets none. If nobody taps this, they go out on their own after 2 hours with no changes.</div></div>';
    // What changed: renamed stands (on record) + people moved from this screen
    var mv = r.moves || [], bm = BOARD.moved;
    if (mv.length || bm.length) {
      o += '<div class="card" style="background:#fffbeb;border:1px solid #fcd34d"><b style="color:#92400e">Changes since sign-up: text them</b>';
      mv.forEach(function (m, mi) {
        var n = m.people.length;
        o += '<div style="margin-top:8px"><b>' + esc(m.from) + ' is now ' + esc(m.code) + '</b> · ' + (!n ? 'nobody to text' : !m.left ? '✓ crew texted' : n + ' phone' + (n === 1 ? '' : 's') + ' to text') + '</div>' +
          (n ? glChunks(m).map(function (c, ci) { return '<button class="btn sm' + (m.left ? ' primary' : '') + ' bmt" data-m="' + mi + '" data-c="' + ci + '" style="width:100%;margin-top:4px">' + (m.left ? 'Group text the ' + esc(m.code) + ' crew' : 'Text them again') + ' (' + c.length + ')</button>'; }).join('') : '') +
          (m.noPhone.length ? '<div class="small">No phone on file: ' + esc(m.noPhone.join(', ')) + '</div>' : '');
      });
      if (bm.length) {
        var by = {}; bm.forEach(function (x) { (by[x.to] = by[x.to] || []).push(x.name); });
        var ph = {}; bm.forEach(function (x) { if (x.phone) ph[x.phone] = 1; });
        var nums = Object.keys(ph);
        o += '<div style="margin-top:10px;border-top:1px solid #fde68a;padding-top:8px"><b>Moved to another stand</b> · ' + esc(Object.keys(by).map(function (k) { return by[k].join(', ') + ' → ' + k; }).join('; ')) + '</div>' +
          (nums.length ? '<button class="btn sm' + (BOARD.textedMoved ? '' : ' primary') + '" id="bmvt" style="width:100%;margin-top:4px">' + (BOARD.textedMoved ? '✓ Texted · text them again' : 'Group text the movers (' + nums.length + ')') + '</button>' : '') +
          '<div class="small muted">' + (held.length ? 'The Hub emails them too when you tap Done moving, send emails.' : 'Each one was also emailed by the Hub.') + '</div>';
      }
      o += '</div>';
    }
    o += reachCard(BOARD.rc, r);   // Dec 19: text everyone / the leads, as on the list
    sts.concat(r.stands.filter(function (st) { return st.canceled; })).forEach(function (st) { o += bCard(st, can3, can2); });
    if (can3) o += '<div class="card"><b>Add a stand</b><div style="display:flex;gap:6px;margin-top:6px"><input id="baddn" maxlength="' + (sts.some(function (s) { return bNumbered(s.code); }) ? 24 : 6) + '" placeholder="Name, like 5E or North Grill" style="flex:1;font-size:16px"></div>' +
      '<div style="display:flex;gap:6px;margin-top:6px;align-items:end;flex-wrap:wrap"><label class="small">Stand Lead<select id="baddl"><option>1</option><option>0</option></select></label>' +
      '<label class="small">Permit<input id="baddp" type="number" min="0" max="20" value="2" style="width:4em"></label><label class="small">Non-permit<input id="baddnp" type="number" min="0" max="20" value="3" style="width:4em"></label>' +
      '<button class="btn primary" id="baddgo">Add</button></div><p class="small muted" id="baddmsg">It opens for sign-up right away, at the game\'s stand times. Times and other details stay in Manage stands.</p></div>';
    o += '<div style="height:' + (BOARD.picked.length ? 240 : 0) + 'px"></div>';
    if (BOARD.picked.length) {
      var P0 = BOARD.picked, t = P0[0].t, one = P0.every(function (k) { return k.task === P0[0].task; }), tg = bTargets(t, '', one ? P0[0].task : ''), types = {};
      P0.forEach(function (k) { types[bTy(k.t)] = 1; });
      var canSwap = P0.length === 2 && P0[0].task !== P0[1].task;
      o += '<div id="bbar" style="position:fixed;left:0;right:0;bottom:0;z-index:60;background:#0a2240;color:#fff;border-top:1px solid #334155;padding:10px 12px calc(14px + env(safe-area-inset-bottom))"><div style="max-width:760px;margin:0 auto">' +
        (P0.length === 1 ? bPerson(P0[0]) : '<b>' + P0.length + ' picked: ' + esc(P0.map(function (k) { return k.name; }).join(', ')) + ' (' + esc(Object.keys(types).join(', ')) + ')</b>') +
        (canSwap ? '<button class="btn" id="bswap" style="width:100%;margin:8px 0 0;background:#fff;color:#0b2545;font-weight:bold">⇄ Swap ' + esc(String(P0[0].name).split(' ')[0]) + ' and ' + esc(String(P0[1].name).split(' ')[0]) + '</button>' : '') +
        '<div style="display:flex;gap:6px;margin-top:8px"><select id="bdest" style="flex:1 1 auto;width:auto;min-width:0;font-size:16px;margin:0"><option value="">Move to…</option>' +
          (adminLevel() >= 3 ? '<option value="__new"' + (BOARD.dest === '__new' ? ' selected' : '') + '>＋ A new stand for them…</option>' : '') +   // Dec 19 (Nick): split people off into a new stand without leaving the board
          tg.map(function (x) { return '<option value="' + esc(x.v) + '"' + (BOARD.dest === x.v ? ' selected' : '') + '>' + esc(x.label) + '</option>'; }).join('') + '</select>' +
        '<button class="btn" id="bmove" style="flex:0 0 auto;width:auto;margin:0;background:#fbbf24;color:#0b2545;border-color:#fbbf24;font-weight:bold">Move</button><button class="btn" id="bpickx" style="flex:0 0 auto;width:auto;margin:0;background:transparent;color:#fff">✕</button></div>' +
        '<div class="small" id="bwarn" style="color:#fcd34d;margin-top:6px"></div>' +
        '<input id="bnewn" maxlength="24" placeholder="New stand name, like 5E or North Grill" style="display:' + (BOARD.dest === '__new' ? 'block' : 'none') + ';width:100%;box-sizing:border-box;margin-top:6px;font-size:16px">' +
        '<input id="breason" maxlength="200" placeholder="Reason (it is logged)" style="display:' + (BOARD.rsArm ? 'block' : 'none') + ';width:100%;box-sizing:border-box;margin-top:6px;font-size:16px"></div></div>';
    }
    h(o + footer()); wireAdminBar();
    bWire(); bSheetSync();
  }
  /** Dec 19 (Nick): Back / swipe back un-picks names (closes the bottom bar) instead of leaving the game. */
  function bSheetSync() {
    if (!BOARD) return;
    if (BOARD.picked.length && !BOARD.pickSheet && !BOARD.actClose) {
      BOARD.pickSheet = function () { if (!BOARD) return; BOARD.pickSheet = null; var y = window.scrollY; BOARD.picked = []; BOARD.dest = ''; BOARD.ofArm = null; BOARD.rsArm = null; BOARD.olArm = null; BOARD.ovLead = false; BOARD.reason = ''; bDraw(); window.scrollTo(0, y); };
      sheetOpen(BOARD.pickSheet);
    } else if (!BOARD.picked.length && BOARD.pickSheet) { var f = BOARD.pickSheet; BOARD.pickSheet = null; setTimeout(function () { sheetDone(f); }, 0); }   // after the caller puts the scroll back
  }
  /** Dec 19 (Nick): one name picked = that person's card in the bottom bar: call / text, Hand off, Time, Remove, a time request.
   *  Move to… and Swap stay below it. Two or more picked = the move bar as before. */
  function bFind(key) { var o = null; BOARD.r.stands.forEach(function (st) { st.positions.forEach(function (p) { p.people.forEach(function (x) { if (x.key === key) o = { st: st, p: p, x: x }; }); }); }); return o; }
  function bPerson(k) {
    var f = bFind(k.key); if (!f) return '<b>' + esc(k.name) + '</b>';
    var x = f.x, p = f.p, ph = digitsOf(x.phone), me = (adminSess() || {}).name || '';
    var b = function (op, lbl, red) { return '<button class="btn sm bact" data-op="' + op + '" style="width:auto;margin:0;background:#fff;color:' + (red ? '#b91c1c' : '#0b2545') + '">' + lbl + '</button>'; };
    var link = function (href, lbl) { return '<a class="btn sm" href="' + href + '" style="width:auto;margin:0;background:#fff;color:#0b2545;text-decoration:none">' + lbl + '</a>'; };
    return '<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap"><b style="font-size:17px">' + esc(x.name) + (x.minor ? ' <span class="small" style="font-weight:normal">(minor)</span>' : '') + '</b>' +
        '<span class="small" style="color:#cbd5e1">' + esc(bName(f.st.code)) + ' · ' + bTy(bType(p)) + (x.co ? ' · co-lead' : '') + ' · ' + esc(x.custom || p.time || '') + '</span></div>' +
      '<div class="small" style="color:#cbd5e1;margin-top:2px">' + (ph ? esc(prettyPhone(ph)) + ' · ' : 'no phone · ') + (x.atc ? '<span style="color:#86efac;font-weight:bold">✓ ATC permit on file</span> · ' : '') + esc(x.credit || 'credit on file') +
        (x.hand ? ' · handing off to ' + esc(x.hand) : '') + (x.spot ? ' · ' + esc(x.spot) : '') + '</div>' +
      (x.req ? '<div class="small" style="margin-top:6px;padding:6px 8px;border-radius:8px;background:#fffbeb;color:#92400e">Asked for <b>' + esc(x.req) + '</b>' + (x.reqNote ? ': ' + esc(x.reqNote) : '') +
        ' <span style="display:inline-flex;gap:4px;margin-left:4px"><button class="btn sm btq" data-a="1" style="width:auto;margin:0">Approve</button><button class="btn sm btq" data-a="0" style="width:auto;margin:0">Decline</button></span></div>' : '') +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + (ph ? link(telLink(x.phone), 'Call') + link(telLink(x.phone, 'sms', hiText(x.name, me, ' with Edgewood Concessions Volunteers')), 'Text') : '') +
        b('hand', 'Hand off') + (p.start ? b('time', 'Time') : '') + (x.co && !p.lead ? '<button class="btn sm bcoset" data-on="0" style="width:auto;margin:0;background:#fff;color:#0b2545">End co-lead</button>' : !bCoNo(f, f.st.code) ? '<button class="btn sm bcoset" data-on="1" style="width:auto;margin:0;background:#fff;color:#0b2545">☆ Make co-lead</button>' : '') +
        b('remove', 'Remove', true) + '</div>' +
      '<div class="small" style="color:#cbd5e1;margin-top:6px">Or move them below, or tap a second name to swap.</div>';
  }
  /** Dec 29 (Nick): co-lead on the stand card. They keep their own spot (☆ on their pill) and also show next to the
   *  lead. Drop a name on the Stand Lead row once it has its lead (the lead stays), or tap the name and "Make co-lead". Same server op as the list's CO-LEAD pull-down (op colead: one per stand, adults only, emails right away). */
  function bCoOf(st) { var c = null; st.positions.forEach(function (p) { if (!p.lead) p.people.forEach(function (x) { if (x.co) c = x; }); }); return c; }
  function bCoPill(c) { return '<button class="bcogo" data-key="' + esc(c.key) + '" style="border:0;border-radius:99px;padding:6px 11px;margin:3px;font:inherit;cursor:pointer;background:#F5B700;color:#0B1220">☆ ' + esc(c.name) + ' (co-lead)</button>'; }
  /** Why this person can't be the co-lead of that stand; '' = they can. */
  function bCoNo(f, code) {
    var n = String(f.x.name).split(' ')[0];
    return f.st.code !== code ? 'Move ' + n + ' to ' + bName(code) + ' first, then make them co-lead' : f.p.lead ? n + ' is the stand lead already' : f.x.minor ? n + ' is under 18. A co-lead has to be an adult' : f.x.co ? n + ' is the co-lead already' : '';
  }
  /** Opens the roster's Hand off / Time / Remove / Add panel right under the stand, on this screen. Back closes it. */
  function bAct(op, key, name, task, code) {
    var y = window.scrollY, had = BOARD.pickSheet; BOARD.pickSheet = null; BOARD.picked = []; BOARD.dest = ''; BOARD.act = { op: op };
    if (had) window.__hubSheet = null;   // reuse its history entry for the panel (sheetOpen below)
    bDraw(); window.scrollTo(0, y);
    var card = document.getElementById('bst-' + code); if (!card) return;
    card.insertAdjacentHTML('afterend', '<div class="card" id="bactc" style="padding:4px 12px 10px"><div id="act"></div></div>');
    BOARD.actClose = function () { var c = document.getElementById('bactc'); if (c) c.remove(); BOARD.act = null; BOARD.actClose = null; };
    sheetOpen(BOARD.actClose);
    adminAct(op, key, name, task);
    var aq = document.getElementById('aq'); if (aq) try { aq.focus(); } catch (e) {}
  }
  function bActDone() { if (BOARD && BOARD.actClose) { var f = BOARD.actClose; f(); sheetDone(f); } }
  /** The position of type t in a stand with the most room (first one on a tie). */
  function bBestPos(st, t) { var b = null; st.positions.forEach(function (p) { if (bType(p) === t && (!b || p.q - p.people.length > b.q - b.people.length)) b = p; }); return b; }
  /** A person on the board as the picked list holds them. */
  function bHit(key) {
    var hit = null;
    BOARD.r.stands.forEach(function (st) { st.positions.forEach(function (p) { p.people.forEach(function (x) { if (x.key === key) hit = { key: key, name: x.name, phone: bPhone(x.phone), t: bType(p), code: st.code, task: p.task }; }); }); });
    return hit;
  }
  // ---------- Dec 19 (Nick): drag and drop for names, on the admin Roster and the Stand board. One engine, two modes.
  // Drag a name onto a position, a stand or an Open spot to move them, or onto another person to swap the two.
  // Mouse: press and drag. Touch: press and hold (~¼ s), then drag; a quick swipe still scrolls.
  // Roster: a drop tags the change like the Move / Swap buttons (nothing saves until Preview › Save).
  // Board: a drop runs the bottom bar's Move / Swap (dragging a picked name carries everyone picked).
  // Overfill and reason prompts, held emails and the log are unchanged. Taps still work. No popup, so Back is unaffected.
  var DRAG = null, DRAG_ON = false;   // (modes are built by functions, not vars: the router can run before these lines)
  function dragBoardMode_() { return {
    src: '.bpk',
    can: function () { return BOARD && state.page === 'Portal admin stand board' && adminLevel() >= 2 && !BOARD.ren && !BOARD.rem && document.querySelector('.bcard'); },
    list: function (el) {
      var me = bHit(el.getAttribute('data-key')); if (!me) return null;
      return BOARD.picked.some(function (k) { return k.key === me.key; }) ? BOARD.picked.slice() : [me];
    },
    target: function (D, el) {
      var cz = el.closest('[data-bco]');
      var cc = cz && cz.getAttribute('data-bco'), cf = cz && bFind(D.list[0].key), lp = el.closest('.bpk');
      if (cz && cf && cf.p.lead && cf.st.code === cc) return null;   // the lead, on their own row
      if (cz && !(lp && D.list.length === 1 && cf && cf.st.code !== cc)) {   // Dec 29: the Stand Lead row = co-lead (someone from another stand, dropped on the lead's name, still swaps)
        var cs = bStands().filter(function (s) { return s.code === cc; })[0], was = cs && bCoOf(cs);
        if (!cf || !cs) return null;
        var no = D.list.length > 1 ? 'Drag one person at a time to make a co-lead' : bCoNo(cf, cc);
        return { el: cz, co: cc, no: no, label: no || '☆ Make ' + String(cf.x.name).split(' ')[0] + ' co-lead' + (was ? ' (instead of ' + String(was.name).split(' ')[0] + ')' : '') };
      }
      var chip = el.closest('.bpk');
      if (chip && D.list.length === 1) {
        var o = bHit(chip.getAttribute('data-key'));
        if (o && o.key !== D.list[0].key && o.task !== D.list[0].task) return { el: chip, swap: o, label: '⇄ Swap with ' + String(o.name).split(' ')[0] };
      }
      var z = el.closest('[data-bdrop]'), card = el.closest('.bcard'), code, task;
      if (z) { code = z.getAttribute('data-code'); task = z.getAttribute('data-task'); }
      else if (card) {
        code = card.getAttribute('data-code');
        var p = dragBestPos(bStands().filter(function (s) { return s.code === code; })[0], D.list[0].t); if (!p) return null;
        task = p.task; z = card;
      } else return null;
      if (D.list.every(function (k) { return k.task === task; })) return null;   // already there
      var tg = bTargets(D.list[0].t).filter(function (t) { return t.code === code && t.task === task; })[0]; if (!tg) return null;
      return { el: z, v: tg.v, label: 'Move to ' + tg.label };
    },
    drop: function (D, T) {
      var y = window.scrollY;
      BOARD.ofArm = null; BOARD.rsArm = null; BOARD.olArm = null; BOARD.ovLead = false; BOARD.reason = '';
      if (T.no) { var nt = bToast(esc(T.no) + '.', 'err'); nt._h = setTimeout(function () { if (nt.parentNode) nt.remove(); }, 5000); return; }
      if (T.co) return bQueue({ kind: 'co', A: D.list[0], code: T.co, on: true });
      if (T.swap) return bQueue({ kind: 'swap', A: D.list[0], B: T.swap });   // Dec 19 (Nick): saved in the background, no bottom box
      bQueue({ kind: 'move', list: D.list.slice(), dest: T.v });
    }
  }; }
  function rHit(key) { var f = stPos(key); return f && !f.st.canceled ? { key: key, name: f.x.name, t: bType(f.p), code: f.st.code, task: f.p.task } : null; }
  function dragRosterMode_() { return {
    src: '[data-rdrag]',
    can: function () { return ROSTER && state.page === 'Portal admin roster' && adminLevel() >= 2 && ROSTER_STAGE !== false && document.querySelector('.rcard'); },
    list: function (el) { var me = rHit(el.getAttribute('data-rdrag')); return me ? [me] : null; },
    target: function (D, el) {
      var me = D.list[0], row = el.closest('[data-rdrag]');
      if (row) {
        var o = rHit(row.getAttribute('data-rdrag'));
        if (o && o.key !== me.key && o.task !== me.task) return { el: row, swap: o, label: '⇄ Swap with ' + String(o.name).split(' ')[0] };
      }
      var z = el.closest('.rpos'), card = el.closest('.rcard'), task, st, p;
      if (z) task = z.getAttribute('data-task');
      else if (card) { p = dragBestPos((ROSTER.stands || []).filter(function (s) { return s.code === card.getAttribute('data-code') && !s.canceled; })[0], me.t); if (!p) return null; task = p.task; z = card; }
      else return null;
      if (task === me.task) return null;
      (ROSTER.stands || []).forEach(function (s) { s.positions.forEach(function (q) { if (q.task === task && !s.canceled) { st = s; p = q; } }); });
      if (!p) return null;
      var open = p.q - p.people.length;
      return { el: z, task: task, label: 'Move to ' + stLabel(task) + ' (' + (open > 0 ? open + ' open' : 'full') + ')' };
    },
    drop: function (D, T) {
      var me = D.list[0];
      if (T.swap) rosterStage({ kind: 'swap', key: me.key, name: me.name, key2: T.swap.key, name2: T.swap.name });
      else rosterStage({ kind: 'move', key: me.key, name: me.name, task: T.task });
    }
  }; }
  /** The position of type t in a stand with the most room; any type if the stand has none of t. */
  function dragBestPos(st, t) {
    if (!st) return null; var b = bBestPos(st, t);
    if (!b) st.positions.forEach(function (q) { if (!b || q.q - q.people.length > b.q - b.people.length) b = q; });
    return b;
  }
  function dragTarget(x, y) { var el = document.elementFromPoint(x, y); return el && el.closest ? DRAG.mode.target(DRAG, el) : null; }
  function dragMark(T) {
    var D = DRAG, same = D.tgt && T && D.tgt.el === T.el;
    if (same) T.bg = D.tgt.bg;
    else {
      if (D.tgt) { D.tgt.el.style.outline = ''; D.tgt.el.style.background = D.tgt.bg; }
      if (T) { T.bg = T.el.style.background; T.el.style.outline = '3px dashed #fbbf24'; T.el.style.outlineOffset = '2px'; if (!T.swap) T.el.style.background = 'rgba(251,191,36,.12)'; }
    }
    D.tgt = T;
    D.ghost.firstChild.textContent = D.list.length === 1 ? D.list[0].name : D.list.length + ' people';
    D.ghost.lastChild.textContent = T ? T.label : 'Drop on a position or stand, or on a name to swap';
  }
  function dragStart() {
    var D = DRAG; D.on = true;
    try { window.getSelection().removeAllRanges(); } catch (e) {}
    var g = document.createElement('div');
    g.style.cssText = 'position:fixed;z-index:90;pointer-events:none;left:0;top:0;background:#0b2545;color:#fff;border-radius:14px;padding:6px 12px;box-shadow:0 6px 20px rgba(0,0,0,.35);font-weight:bold;max-width:80vw;transform:translate(-50%,-100%)';
    g.innerHTML = '<div></div><div class="small" style="font-weight:normal;color:#fcd34d"></div>';
    document.body.appendChild(g); D.ghost = g; D.src.style.opacity = '.4';
    if (D.touch && navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
    dragMove(D.x, D.y);
    (function scroll() {   // near the top or bottom edge: scroll the page so far stands can be reached
      if (DRAG !== D || !D.on) return;
      var e = 70, v = D.y < e ? -(e - D.y) / 4 : D.y > innerHeight - e ? (D.y - innerHeight + e) / 4 : 0;
      if (v) { window.scrollBy(0, v); dragMark(dragTarget(D.x, D.y)); }
      requestAnimationFrame(scroll);
    })();
  }
  function dragMove(x, y) {
    var D = DRAG; D.x = x; D.y = y; if (!D.on) return;
    var hw = D.ghost.offsetWidth / 2 + 6; D.ghost.style.left = Math.max(hw, Math.min(innerWidth - hw, x)) + 'px'; D.ghost.style.top = (y - (D.touch ? 34 : 12)) + 'px';   // above the finger, so it can see the target
    dragMark(dragTarget(x, y));
  }
  function dragEnd(drop) {
    var D = DRAG; if (!D) return; clearTimeout(D.timer);
    if (!D.on) { DRAG = null; return; }
    var T = D.tgt; dragMark(null); DRAG = null; D.ghost.remove(); D.src.style.opacity = '';
    window.__bDragged = Date.now();   // the click that follows a drag must not also tap
    if (drop && T && D.mode.can()) D.mode.drop(D, T);
  }
  function dragBegin(e, x, y, touch) {
    var t = e.target; if (!t || !t.closest) return;
    var rost = !t.closest('.bpk') && t.closest('[data-rdrag]'), mode = t.closest('.lpk') ? dragLeadMode_() : t.closest('.bpk') ? dragBoardMode_() : rost ? dragRosterMode_() : null; if (!mode || !mode.can()) return;
    if (rost && t.closest('a,button,select,input,textarea,summary,label,details')) return;   // the row's own buttons and links stay taps
    var el = t.closest(mode.src), list = mode.list(el); if (!list) return;
    DRAG = { mode: mode, src: el, list: list, x0: x, y0: y, x: x, y: y, touch: touch, on: false };
    if (touch) DRAG.timer = setTimeout(function () { if (DRAG) dragStart(); }, 280);
  }
  function dragInstall() {
    if (DRAG_ON) return; DRAG_ON = true;
    document.addEventListener('mousedown', function (e) { if (e.button === 0) dragBegin(e, e.clientX, e.clientY, false); });
    document.addEventListener('mousemove', function (e) {
      var D = DRAG; if (!D || D.touch) return;
      if (!D.on && Math.abs(e.clientX - D.x0) + Math.abs(e.clientY - D.y0) > 6) dragStart();
      if (D.on) { e.preventDefault(); dragMove(e.clientX, e.clientY); }
    });
    document.addEventListener('mouseup', function () { if (DRAG && !DRAG.touch) dragEnd(true); });
    document.addEventListener('touchstart', function (e) { if (DRAG) dragEnd(false); if (e.touches.length === 1) dragBegin(e, e.touches[0].clientX, e.touches[0].clientY, true); }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      var D = DRAG; if (!D || !D.touch) return; var t = e.touches[0];
      if (!D.on) { if (Math.abs(t.clientX - D.x0) + Math.abs(t.clientY - D.y0) > 10) dragEnd(false); return; }   // moved before the hold: it's a scroll
      e.preventDefault(); dragMove(t.clientX, t.clientY);
    }, { passive: false });
    document.addEventListener('touchend', function (e) { var D = DRAG; if (D && D.touch) { if (D.on) e.preventDefault(); dragEnd(true); } }, { passive: false });
    document.addEventListener('touchcancel', function () { if (DRAG) dragEnd(false); });
    document.addEventListener('contextmenu', function (e) { if (DRAG) e.preventDefault(); });   // Android long-press menu
    document.addEventListener('selectstart', function (e) { if (DRAG && DRAG.on) e.preventDefault(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && DRAG) dragEnd(false); });
    document.addEventListener('click', function (e) { if (e.isTrusted && window.__bDragged && Date.now() - window.__bDragged < 400) { e.stopPropagation(); e.preventDefault(); window.__bDragged = 0; } }, true);
  }
  function bWarn() {
    var w = document.getElementById('bwarn'), d = document.getElementById('bdest'); if (!w || !d) return;
    var nn = document.getElementById('bnewn'), mb = document.getElementById('bmove');
    if (nn) nn.style.display = d.value === '__new' ? 'block' : 'none';
    if (d.value === '__new') {
      var c = bNewSize(BOARD.picked);
      if (mb && !BOARD.ofArm && !BOARD.rsArm) mb.textContent = 'Create + move';
      w.textContent = 'Makes the stand with 1 Stand Lead, ' + c.P + ' Permit and ' + c.N + ' Non-permit spots, open for sign-up at the game\'s times, then moves ' + (BOARD.picked.length === 1 ? 'them' : 'all ' + BOARD.picked.length) + ' in.';
      return;
    }
    var tg = bTargets(BOARD.picked[0].t).filter(function (x) { return x.v === d.value; })[0], n = BOARD.picked.length;
    w.textContent = tg && tg.open < n ? 'Only ' + Math.max(tg.open, 0) + ' open there. Moving ' + (n === 2 ? 'both' : n === 1 ? 'them' : 'all ' + n) + ' overfills it by ' + (n - Math.max(tg.open, 0)) + '. It asks first.' : '';
  }
  /** Spots for a stand made for the picked people: the usual 1 / 2 / 3, grown to fit everyone picked. */
  function bNewSize(list) { var c = { L: 0, P: 0, N: 0 }; list.forEach(function (k) { c[k.t]++; }); return { L: 1, P: Math.max(c.P, 2), N: Math.max(c.N, 3) }; }
  function bErr(e, id) { if (/expired|sign in with google/i.test(e.message)) return adminFail(e); var m = document.getElementById(id || 'bmsg'); if (m) { m.className = 'err'; m.textContent = e.message; } else alert(e.message); }
  /** Dec 19 (Nick): no full reload after each change. The board redraws at once (with the change applied here when we know it),
   *  stays where you were, and quietly fetches the fresh game in the background. */
  function bReload(msg, local) {
    homeC(true); var B = BOARD; if (!B) return;
    B.picked = []; B.dest = ''; B.ofArm = null; B.rsArm = null; B.olArm = null; B.ovLead = false; B.reason = ''; B.flash = msg || '';
    if (local) try { local(B.r); } catch (e) {}
    var y = window.scrollY; bDraw(B.flash); window.scrollTo(0, y);
    bRefreshBg(B);
  }
  /** Fetches the game again quietly and redraws when nobody is in the middle of something (picks, a panel, a drag, saving). */
  function bRefreshBg(B) {
    var seq = B.seq = (B.seq || 0) + 1, m = document.getElementById('bmsg'); if (m) { m.className = 'small muted'; m.textContent = 'Updating…'; }
    call('adminHubRoster', adminReq({ src: B.r.src, date: B.r.date })).then(function (r2) {
      if (BOARD !== B || B.seq !== seq || state.page !== 'Portal admin stand board') return;
      if (B.qBusy || (B.q && B.q.length)) return;   // still saving: the refresh after the last save brings the real state
      B.r = r2; ROSTER = r2;
      if (B.picked.length || B.actClose || B.ren || B.rem || DRAG) { var m2 = document.getElementById('bmsg'); if (m2 && m2.textContent === 'Updating…') m2.textContent = ''; return; }   // busy: the next redraw uses it
      var y2 = window.scrollY; bDraw(B.flash); window.scrollTo(0, y2);
    }).catch(function (e) { if (BOARD === B) bErr(e); });
  }
  /** Dec 19 (Nick): moves and swaps happen in the background. The board shows the change at once (bottom bar closes), a small
   *  note at the top says Saving… / ✓ Saved, and the Hub calls run one after another. If the Hub says no (full spot, missing
   *  paperwork, lead rules), the board goes back to the Hub's real state and the note asks: overfill / give a reason / make lead anyway. */
  function bToast(html, kind) {
    var t = document.getElementById('btoast');
    if (!html) { if (t) t.remove(); return null; }
    if (!t) { t = document.createElement('div'); t.id = 'btoast'; document.body.appendChild(t); }
    var c = kind === 'err' ? 'background:#7f1d1d;color:#fff' : kind === 'ok' ? 'background:#14532d;color:#fff' : 'background:#0a2240;color:#fff';
    t.style.cssText = 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:95;max-width:min(560px,94vw);border-radius:12px;padding:8px 14px;box-shadow:0 6px 20px rgba(0,0,0,.3);font-size:14px;' + c;
    t.innerHTML = html; clearTimeout(t._h);
    if (kind === 'ok') t._h = setTimeout(function () { if (t.parentNode) t.remove(); }, 2500);
    return t;
  }
  function bQueue(job) {
    var B = BOARD; if (!B) return;
    job.overfill = !!job.overfill; job.ovLead = !!job.ovLead; job.reason = job.reason || '';
    var code = job.kind === 'move' ? job.dest.split('\u0001')[0] : '', task = job.kind === 'move' ? job.dest.split('\u0001')[1] : '';
    if (job.kind !== 'co') job.code = code; job.task = task;
    if (job.kind === 'co') bLocalCo(B.r, job.A.key, job.on); else if (job.kind === 'move') bLocalMove(B.r, job.list.map(function (k) { return k.key; }), code, task); else bLocalSwap(B.r, job.A, job.B);
    B.picked = []; B.dest = ''; B.ofArm = B.rsArm = B.olArm = null; B.ovLead = false; B.flash = '';
    var y = window.scrollY; bDraw(''); window.scrollTo(0, y);
    (B.q = B.q || []).push(job); bQSave(B); bQueueRun(B);
  }
  /** Dec 19 (Nick: "what happens if someone leaves the page while it is still saving?"). The waiting changes are kept on the phone
   *  (localStorage, per game) until the Hub has them. Leaving for another Hub screen: saving carries on. Reload / close: the browser
   *  asks first, and if they leave anyway, opening the game again offers to finish what didn't save. Each move gives the person a new
   *  key, so the board maps old keys to new ones (a second change to the same person before the refresh still works). */
  function bKey(B, k) { var m = B.keyMap || {}, n = 0; while (m[k] && n++ < 50) k = m[k]; return k; }
  function bRekey(B, old, nk) {
    if (!nk || nk === old) return;
    (B.keyMap = B.keyMap || {})[old] = nk;
    B.r.stands.forEach(function (st) { st.positions.forEach(function (p) { p.people.forEach(function (x) { if (x.key === old) x.key = nk; }); }); });
  }
  function bHas(r, key) { return r.stands.some(function (st) { return st.positions.some(function (p) { return p.people.some(function (x) { return x.key === key; }); }); }); }
  function bQKey(src, date) { return 'hubQ|' + src + '|' + date; }
  function bQSave(B) {
    var pk = function (x) { return { key: x.key, name: x.name, phone: x.phone, code: x.code }; };
    var all = (B.cur ? [B.cur] : []).concat(B.q || []).map(function (j) {
      return { kind: j.kind, list: j.list ? j.list.slice(j.done || 0).map(pk) : null, dest: j.dest, code: j.kind === 'co' ? j.code : undefined, on: j.on, A: j.A ? pk(j.A) : null, B: j.B ? pk(j.B) : null, overfill: j.overfill, reason: j.reason };
    });
    try { if (all.length) localStorage.setItem(bQKey(B.r.src, B.r.date), JSON.stringify({ at: Date.now(), map: B.keyMap || {}, jobs: all })); else localStorage.removeItem(bQKey(B.r.src, B.r.date)); } catch (e) {}
  }
  function bQBusy(B) { return !!(B && (B.qBusy || (B.q && B.q.length))); }
  /** A fresh copy of the game, with the changes still waiting drawn on top. */
  function bQReapply(B) {
    (B.cur ? [B.cur] : []).concat(B.q || []).forEach(function (j) {
      if (j.kind === 'co') bLocalCo(B.r, bKey(B, j.A.key), j.on); else if (j.kind === 'move') bLocalMove(B.r, j.list.slice(j.done || 0).map(function (k) { return bKey(B, k.key); }), j.dest.split('\u0001')[0], j.dest.split('\u0001')[1]);
      else bLocalSwap(B.r, { key: bKey(B, j.A.key) }, { key: bKey(B, j.B.key) });
    });
  }
  /** Opening a game: changes left over from a page that was closed mid-save. A key still on the game = that change never reached the Hub. */
  function bQLeftover(B) {
    var k = bQKey(B.r.src, B.r.date), d = null;
    try { d = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
    if (!d) return;
    if (!d.jobs || Date.now() - (d.at || 0) > 2 * 86400000) { try { localStorage.removeItem(k); } catch (e) {} return; }
    var m = d.map || {}, fix = function (key) { var n = 0; while (m[key] && n++ < 50) key = m[key]; return key; };
    var jobs = d.jobs.map(function (j) {
      if (j.kind === 'move') { j.list = (j.list || []).filter(function (x) { x.key = fix(x.key); return bHas(B.r, x.key); }); return j.list.length ? j : null; }
      if (j.kind === 'co') { j.A.key = fix(j.A.key); var cf = null; B.r.stands.forEach(function (st) { st.positions.forEach(function (p) { p.people.forEach(function (x) { if (x.key === j.A.key) cf = x; }); }); }); return cf && !!cf.co !== !!j.on ? j : null; }
      j.A.key = fix(j.A.key); j.B.key = fix(j.B.key); return bHas(B.r, j.A.key) && bHas(B.r, j.B.key) ? j : null;
    }).filter(Boolean);
    if (!jobs.length) { try { localStorage.removeItem(k); } catch (e) {} return; }
    var n = jobs.reduce(function (a, j) { return a + (j.kind === 'move' ? j.list.length : 1); }, 0);
    var t = bToast('<div>' + n + ' change' + (n === 1 ? '' : 's') + ' you made here didn\'t finish saving before the page closed.</div><div style="display:flex;gap:6px;margin-top:6px;justify-content:flex-end"><button class="btn sm" id="btgo" style="width:auto;margin:0;background:#fbbf24;color:#0b2545;border-color:#fbbf24">Save them now</button><button class="btn sm" id="btx" style="width:auto;margin:0">Drop them</button></div>', 'err');
    t.querySelector('#btx').onclick = function () { try { localStorage.removeItem(k); } catch (e) {} bToast(''); };
    t.querySelector('#btgo').onclick = function () { bToast(''); if (BOARD !== B) return; jobs.forEach(function (j) { bQueue(j); }); };
  }
  function bQueueRun(B) {
    if (B.qBusy) return;
    var job = B.q.shift();
    if (!job) { B.cur = null; bQSave(B); bToast(B.qMv ? '✓ Saved. Emails about moves wait until you tap <b>Done moving, send emails</b>.' : '✓ Saved. ' + esc(B.coMsg || ''), 'ok'); B.qMv = false; B.coMsg = ''; B.flash = ''; if (BOARD === B) bRefreshBg(B); return; }
    B.qBusy = true; B.cur = job; bToast('Saving… <span style="opacity:.8">(' + (B.q.length + 1) + ' change' + (B.q.length ? 's' : '') + ')</span>');
    var r = B.r;
    var fail = function (e, rest) {
      B.qBusy = false; B.q = []; B.cur = null; bQSave(B);   // later changes were drawn on top of this one: start again from the Hub's real state
      if (/expired|sign in with google/i.test(e.message)) return adminFail(e);
      if (BOARD !== B || state.page !== 'Portal admin stand board' || !document.getElementById('bback')) {   // they've gone to another screen: say so, and offer the game
        var t0 = bToast('<div>Not saved: ' + esc(e.message) + '</div><div style="display:flex;gap:6px;margin-top:6px;justify-content:flex-end"><button class="btn sm" id="btgo" style="width:auto;margin:0;background:#fbbf24;color:#0b2545;border-color:#fbbf24">Open the game</button><button class="btn sm" id="btx" style="width:auto;margin:0">OK</button></div>', 'err');
        t0.querySelector('#btx').onclick = function () { bToast(''); };
        t0.querySelector('#btgo').onclick = function () { bToast(''); adminBoard(B.r.src, B.r.date); };
        return;
      }
      var m = e.message, btn = '', inp = '';
      if (/anyway and overfill it\?$/.test(m)) btn = 'Yes, overfill';
      else if (/Type a reason to add them anyway/.test(m)) { btn = job.kind === 'swap' ? 'Swap with reason' : 'Move with reason'; inp = '<input id="btr" maxlength="200" placeholder="Reason (it is logged)" style="margin:6px 0 0;font-size:16px;color:#111">'; }
      var t = bToast('<div>' + esc(m) + '</div>' + inp + '<div style="display:flex;gap:6px;margin-top:6px;justify-content:flex-end">' + (btn ? '<button class="btn sm" id="btgo" style="width:auto;margin:0;background:#fbbf24;color:#0b2545;border-color:#fbbf24">' + esc(btn) + '</button>' : '') + '<button class="btn sm" id="btx" style="width:auto;margin:0">OK</button></div>', 'err');
      bReload(B.flash);   // show what really happened
      t.querySelector('#btx').onclick = function () { bToast(''); };
      var go = t.querySelector('#btgo'); if (go) go.onclick = function () {
        var j = Object.assign({}, job, { done: 0 }); if (rest) j.list = rest;
        if (btn === 'Yes, overfill') j.overfill = true; else if (inp) { var rv = (t.querySelector('#btr').value || '').trim(); if (rv.length < 5) { t.querySelector('#btr').focus(); return; } j.reason = rv; } else j.ovLead = true;
        bToast(''); bQueue(j);
      };
    };
    if (job.kind === 'co') {
      var ck = bKey(B, job.A.key);
      call('adminHubDo', adminReq({ op: 'colead', key: ck, target: job.on ? ck : '' })).then(function () {
        B.coMsg = job.A.name + (job.on ? ' is co-lead for ' : ' is no longer co-lead for ') + bName(job.code) + '.';
        B.qBusy = false; B.cur = null; bQSave(B); bQueueRun(B);
      }).catch(function (e) { fail(e); });
      return;
    }
    B.qMv = true;
    if (job.kind === 'swap') {
      call('adminHubDo', adminReq({ op: 'swap', key: bKey(B, job.A.key), key2: bKey(B, job.B.key), hold: true, reason: job.reason, ovLead: true })).then(function (res) {
        var a0 = bKey(B, job.A.key), b0 = bKey(B, job.B.key); bRekey(B, a0, res && res.key); bRekey(B, b0, res && res.key2);
        B.moved.push({ name: job.A.name, phone: job.A.phone, to: bName(job.B.code) }); B.moved.push({ name: job.B.name, phone: job.B.phone, to: bName(job.A.code) }); B.textedMoved = false;
        B.qBusy = false; B.cur = null; bQSave(B); bQueueRun(B);
      }).catch(function (e) { fail(e); });
      return;
    }
    var next = function () {
      var i = job.done || 0;
      if (i >= job.list.length) { B.textedMoved = false; B.qBusy = false; B.cur = null; bQSave(B); return bQueueRun(B); }
      var k = job.list[i], k0 = bKey(B, k.key);
      call('adminHubDo', adminReq({ op: 'move', key: k0, src: r.src, date: r.date, task: job.task, overfill: job.overfill, hold: true, reason: job.reason, ovLead: true })).then(function (res) {
        bRekey(B, k0, res && res.key);
        B.moved.push({ name: k.name, phone: k.phone, to: bName(job.code) }); job.done = i + 1; bQSave(B); next();
      }).catch(function (e) { fail(e, job.list.slice(i)); });
    };
    next();
  }
  /** Moves people in the board's copy of the game (so the redraw shows it before the Hub answers). */
  function bLocalMove(r, keys, code, task) {
    var dst = null, moved = [];
    r.stands.forEach(function (st) { st.positions.forEach(function (p) { if (st.code === code && p.task === task) dst = p; }); });
    if (!dst) return;
    r.stands.forEach(function (st) { st.positions.forEach(function (p) { p.people = p.people.filter(function (x) { if (keys.indexOf(x.key) >= 0 && p !== dst) { moved.push(x); return false; } return true; }); }); });
    moved.forEach(function (x) { x.co = false; dst.people.push(x); if (!(r.held || []).some(function (h) { return h.name === x.name; })) (r.held = r.held || []).push({ name: x.name, kind: 'move' }); });
  }
  function bLocalCo(r, key, on) {
    r.stands.forEach(function (st) { var all = [], me = null; st.positions.forEach(function (p) { p.people.forEach(function (x) { all.push(x); if (x.key === key) me = x; }); }); if (me) { all.forEach(function (x) { x.co = false; }); me.co = !!on; } });
  }
  function bLocalSwap(r, A, B) {
    var pa = null, pb = null, xa = null, xb = null;
    r.stands.forEach(function (st) { st.positions.forEach(function (p) { p.people.forEach(function (x, i) { if (x.key === A.key) { pa = p; xa = i; } if (x.key === B.key) { pb = p; xb = i; } }); }); });
    if (!pa || !pb) return;
    var a = pa.people[xa], b = pb.people[xb]; pa.people[xa] = b; pb.people[xb] = a;
    [a, b].forEach(function (x) { x.co = false; if (!(r.held || []).some(function (h) { return h.name === x.name; })) (r.held = r.held || []).push({ name: x.name, kind: 'move' }); });
  }
  function bSms(nums, body, btn) {
    body = window.hubStandName ? window.hubStandName(body) : body;
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) { location.href = smsHref(nums, body); return; }
    var m = document.getElementById('bmsg'); if (m) { m.className = 'small'; m.innerHTML = 'On a phone this opens one group text. From here, text <b>' + esc(nums.map(prettyPhone).join(', ')) + '</b>:<br><textarea rows="4" readonly style="width:100%">' + esc(body) + '</textarea>'; window.scrollTo(0, 0); }
  }
  /** Moves the picked people one by one. A full spot: ask once, then overfill. */
  function bMoveRun(list, dest, overfill, btn, prior) {
    prior = prior || 0;
    var r = BOARD.r, task = dest.split('\u0001')[1], code = dest.split('\u0001')[0], done = [], i = 0;
    btn.disabled = true; btn.textContent = 'Moving ' + list.length + '…';
    var next = function () {
      if (i >= list.length) {
        done.forEach(function (k) { BOARD.moved.push({ name: k.name, phone: k.phone, to: bName(code) }); });
        BOARD.textedMoved = false;
        BOARD.reason = ''; BOARD.ovLead = false; return bReload('Moved ' + (prior + done.length) + ' to ' + bName(code) + '. Emails wait until you tap Done moving, send emails.', function (r) { bLocalMove(r, done.map(function (k) { return k.key; }), code, task); });
      }
      var k = list[i];
      call('adminHubDo', adminReq({ op: 'move', key: k.key, src: r.src, date: r.date, task: task, overfill: !!overfill, hold: true, reason: BOARD.reason || '', ovLead: true })).then(function () { done.push(k); i++; next(); })
        .catch(function (e) {
          if (/Type a reason to add them anyway/.test(e.message)) {   // paperwork not complete: a Manager / Full admin can still move them with a reason
            btn.disabled = false; btn.textContent = 'Move with reason';
            var w2 = document.getElementById('bwarn'); if (w2) w2.textContent = e.message;
            var ri = document.getElementById('breason'); if (ri) { ri.style.display = 'block'; ri.focus(); }
            done.forEach(function (d) { BOARD.moved.push({ name: d.name, phone: d.phone, to: bName(code) }); });
            BOARD.rsArm = { list: list.slice(i), dest: dest, prior: prior + done.length, overfill: !!overfill };
            return;
          }
          if (!overfill && /anyway and overfill it\?$/.test(e.message)) {
            btn.disabled = false; btn.textContent = 'Yes, overfill';
            var w = document.getElementById('bwarn'); if (w) w.textContent = e.message;
            done.forEach(function (d) { BOARD.moved.push({ name: d.name, phone: d.phone, to: bName(code) }); });
            BOARD.ofArm = { list: list.slice(i), dest: dest, prior: prior + done.length };   // the Move button now means "Yes, overfill"
            return;
          }
          BOARD.ovLead = false;
          if (done.length) done.forEach(function (d) { BOARD.moved.push({ name: d.name, phone: d.phone, to: bName(code) }); });
          var w4 = document.getElementById('bwarn');   // Dec 19: show why right in the bar (the top of the page may be off screen)
          if (w4) { btn.disabled = false; btn.textContent = 'Move'; w4.textContent = e.message; if (done.length) bReload('Moved ' + (prior + done.length) + '. ' + list[i].name + ': ' + e.message); return; }
          bReload(); setTimeout(function () { bErr(e); }, 50);
        });
    };
    next();
  }
  function bWire() {
    var r = BOARD.r;
    on('#bback', 'click', function () { if (BOARD.pickSheet || BOARD.actClose) { BOARD.pickSheet = BOARD.actClose = null; window.__hubSheet = null; } adminSearch(); });   // Dec 19: back to the admin home
    on('#blist', 'click', function (e) { e.preventDefault(); adminRoster(r.src, r.date); });
    on('#bedit', 'click', function () { adminManage(r.src.replace(/^hub:\s*/i, ''), r.date); });
    on('#bsign', 'change', function () {   // Dec 19 (Nick): Auto (default) / Lock now / Unlock now
      var sl = this, st = sl.value; sl.disabled = true;
      call('adminGameLock', adminReq({ src: r.src, date: r.date, status: st })).then(function (x) {
        homeC(true); bReload('Sign-up is now ' + ({ open: 'open', locked: 'closed', notyet: 'not open yet' }[x.state] || x.state) + (st === 'Auto' ? ' (following its times).' : ' (set by hand; pick Auto to follow its times again).'), function (rr) { rr.state = x.state; if (BOARD.g) BOARD.g.status = st; });
      }).catch(function (e) { sl.disabled = false; bErr(e); });
    });
    wireReach(BOARD.rc, r);
    on('.bannsave', 'click', function () {
      var b = this, c = b.getAttribute('data-code'), t = document.querySelector('.anntxt[data-code="' + c + '"]'); b.disabled = true; b.textContent = 'Saving…';
      call('adminHubDo', adminReq({ op: 'announce', src: r.src, date: r.date, code: c, text: t ? t.value : '' })).then(function (x) { bReload(x.text); })
        .catch(function (e) { b.disabled = false; b.textContent = 'Save announcement'; bErr(e); });
    });
    on('.bact', 'click', function () {
      var k = BOARD.picked[0], f = k && bFind(k.key); if (!f) return;
      bAct(this.getAttribute('data-op'), f.x.key, f.x.name, f.p.task, f.st.code);
    });
    on('.bcoset', 'click', function () {
      var k = BOARD.picked[0], f = k && bFind(k.key); if (!f) return;
      bQueue({ kind: 'co', A: k, code: f.st.code, on: this.getAttribute('data-on') === '1' });
    });
    on('.bcogo', 'click', function () {   // the co-lead's name: same as tapping their pill
      var key = this.getAttribute('data-key'); Array.prototype.some.call(document.querySelectorAll('.bpk'), function (c) { if (c.getAttribute('data-key') === key) { c.click(); return true; } });
    });
    on('.btq', 'click', function () {   // time request: approve, or two taps to decline
      var b = this, yes = b.getAttribute('data-a') === '1', k = BOARD.picked[0]; if (!k) return;
      if (!yes && b.getAttribute('data-armed') !== '1') { b.setAttribute('data-armed', '1'); b.textContent = 'Tap again to decline'; b.style.background = '#b91c1c'; b.style.color = '#fff'; return; }
      b.disabled = true; b.textContent = yes ? 'Approving…' : 'Declining…';
      call('adminHubDo', adminReq({ op: 'treq', key: k.key, approve: yes })).then(function (x) { bReload(x.text); })
        .catch(function (e) { b.disabled = false; b.textContent = yes ? 'Approve' : 'Decline'; bErr(e); });
    });
    on('.bopen', 'click', function () {   // ＋ Open: add someone to that spot
      if (adminLevel() < 2 || BOARD.ren || BOARD.rem) return;
      bAct('add', '', '', this.getAttribute('data-task'), this.getAttribute('data-code'));
    });
    on('.bopen', 'keydown', function (e) { if (e.key === 'Enter') this.click(); });
    on('.bsplit', 'click', function () { state.rosterJump = this.getAttribute('data-code'); adminRoster(r.src, r.date); });   // Split lives on the list for now
    on('.bsev', 'click', function () { bSevOpen(this.getAttribute('data-code')); });
    on('.bsevundo', 'click', function () {
      var b = this, B = BOARD, code = b.getAttribute('data-code'), m = b.parentNode.querySelector('.bsevmsg');
      if (bQBusy(B)) { m.className = 'bsevmsg err'; m.textContent = 'Still saving your last change. Try again in a few seconds.'; return; }
      twoTap(b, 'Tap again to put them back together', function () {
        b.disabled = true; b.textContent = 'Putting them back… (up to a minute)';
        call('adminSeparate', adminReq({ src: r.src, date: r.date, code: code, undo: true })).then(function (x) {
          homeC(true); if (BOARD !== B || state.page !== 'Portal admin stand board') return;
          var st = r.stands.filter(function (s) { return s.code === code; })[0], gone = {}; if (st) st.positions.forEach(function (p) { p.people.forEach(function (y) { gone[y.name] = 1; }); });
          B.moved = B.moved.filter(function (y) { return !(gone[y.name] && y.to === bName(code)); });
          state.keepY = window.scrollY; adminBoard(r.src, r.date, x.text);
        }).catch(function (e) { if (/expired|sign in with google/i.test(e.message)) return adminFail(e); b.disabled = false; b.textContent = 'Undo: put them back together'; m.className = 'bsevmsg err'; m.textContent = e.message; });
      });
    });
    on('#brefresh', 'click', function (e) { e.preventDefault(); bReload(); });
    on('#baddtop', 'click', function () { var i = document.getElementById('baddn'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } });
    dragInstall();
    on('.bpk', 'click', function () {
      var key = this.getAttribute('data-key'), hit = bHit(key);
      if (!hit || adminLevel() < 2 || BOARD.ren || BOARD.rem) return;
      var j = -1; BOARD.picked.forEach(function (k, n) { if (k.key === key) j = n; });
      BOARD.ofArm = null; BOARD.rsArm = null; BOARD.olArm = null; BOARD.ovLead = false; BOARD.reason = '';
      if (j >= 0) BOARD.picked.splice(j, 1); else BOARD.picked.push(hit);   // Dec 18 (Candy): pick anyone, any type, any stand
      var y = window.scrollY; bDraw(); window.scrollTo(0, y);
    });
    on('#bpickx', 'click', function () { var y = window.scrollY; BOARD.picked = []; BOARD.dest = ''; BOARD.ofArm = null; BOARD.rsArm = null; BOARD.olArm = null; BOARD.ovLead = false; BOARD.reason = ''; bDraw(); window.scrollTo(0, y); });
    on('#bswap', 'click', function () { bQueue({ kind: 'swap', A: BOARD.picked[0], B: BOARD.picked[1] }); });
    on('#bswapOLD', 'click', function () {   // Dec 18 (Candy): one-step swap; seat counts don't change
      var b = this, A = BOARD.picked[0], B = BOARD.picked[1], ri = document.getElementById('breason'), rv = ri && ri.style.display !== 'none' ? ri.value.trim() : '';
      b.disabled = true; b.textContent = 'Swapping…';
      call('adminHubDo', adminReq({ op: 'swap', key: A.key, key2: B.key, hold: true, reason: rv })).then(function (x) {
        BOARD.moved.push({ name: A.name, phone: A.phone, to: bName(B.code) }); BOARD.moved.push({ name: B.name, phone: B.phone, to: bName(A.code) });
        BOARD.picked = []; BOARD.textedMoved = false; bReload(x.text + ' Emails wait until you tap Done moving, send emails.', function (r) { bLocalSwap(r, A, B); });
      }).catch(function (e) {
        b.disabled = false; b.textContent = '⇄ Swap them';
        if (/Type a reason to add them anyway/.test(e.message) && ri) { ri.style.display = 'block'; ri.focus(); b.textContent = '⇄ Swap with reason'; }
        var w = document.getElementById('bwarn'); if (w) w.textContent = e.message; else bErr(e);
      });
    });
    on('#bsend', 'click', function () {
      var b = this; b.disabled = true; b.textContent = 'Sending…';
      call('adminHubDo', adminReq({ op: 'boardSend', src: r.src, date: r.date })).then(function (x) { bReload(x.text); })
        .catch(function (e) { b.disabled = false; b.textContent = 'Done moving, send emails'; bErr(e); });
    });
    on('#bdest', 'change', function () { BOARD.dest = this.value; BOARD.ofArm = null; BOARD.rsArm = null; BOARD.olArm = null; BOARD.ovLead = false; var b = document.getElementById('bmove'); if (b) b.textContent = 'Move'; bWarn(); });
    bWarn();
    on('#bmove', 'click', function () {
      if (BOARD.ofArm) { var a = BOARD.ofArm; BOARD.ofArm = null; return bMoveRun(a.list, a.dest, true, this, a.prior); }
      if (BOARD.olArm) { var ol = BOARD.olArm; BOARD.olArm = null; BOARD.ovLead = true; return bMoveRun(ol.list, ol.dest, ol.overfill, this, ol.prior); }
      if (BOARD.rsArm) {
        var rv = (document.getElementById('breason') || {}).value || '';
        if (rv.trim().length < 5) return bErr(new Error('Type a short reason first (it is logged).'));
        var ra = BOARD.rsArm; BOARD.rsArm = null; BOARD.reason = rv.trim(); return bMoveRun(ra.list, ra.dest, ra.overfill, this, ra.prior);
      }
      var d = document.getElementById('bdest').value; if (!d) return bErr(new Error('Pick where they go first.'));
      if (d === '__new') {
        var b = this, nm = (document.getElementById('bnewn').value || '').trim(), list = BOARD.picked.slice(), c = bNewSize(list), w = document.getElementById('bwarn');
        if (!nm) { if (w) w.textContent = 'Give the new stand a name first.'; document.getElementById('bnewn').focus(); return; }
        if (!bStands().some(function (st) { return bNumbered(st.code); })) nm = nm.toUpperCase();
        b.disabled = true; b.textContent = 'Making ' + nm + '…';
        return call('adminBoardAdd', adminReq({ src: r.src, date: r.date, name: nm, lead: 1, permit: c.P, non: c.N })).then(function (x) {
          var i = 0, done = 0, next = function () {
            if (i >= list.length) { BOARD.picked = []; BOARD.dest = ''; BOARD.textedMoved = false; BOARD.reason = ''; return bReload(nm + ' added and ' + done + ' moved in. Emails wait until you tap Done moving, send emails.'); }
            var k = list[i];
            call('adminHubDo', adminReq({ op: 'move', key: k.key, src: r.src, date: r.date, task: '(' + x.code + ') ' + bTy(k.t), overfill: true, hold: true, reason: BOARD.reason || '' }))
              .then(function () { BOARD.moved.push({ name: k.name, phone: k.phone, to: nm }); done++; i++; next(); })
              .catch(function (e) { BOARD.picked = list.slice(i); BOARD.dest = ''; bReload(nm + ' added and ' + done + ' moved in.'); setTimeout(function () { bErr(new Error(k.name + ': ' + e.message + ' Pick them again to move them.')); }, 80); });
          };
          next();
        }).catch(function (e) { b.disabled = false; b.textContent = 'Create + move'; if (w) w.textContent = e.message; });
      }
      bQueue({ kind: 'move', list: BOARD.picked.slice(), dest: d });   // Dec 19 (Nick): saved in the background
    });
    on('.bren', 'click', function () { BOARD.ren = this.getAttribute('data-code'); BOARD.picked = []; var y = window.scrollY; bDraw(); window.scrollTo(0, y); var i = document.getElementById('bren'); if (i) { i.focus(); i.select(); } });
    on('#brenx', 'click', function () { BOARD.ren = ''; var y = window.scrollY; bDraw(); window.scrollTo(0, y); });
    on('#brensave', 'click', function () {
      var b = this, code = BOARD.ren, v = document.getElementById('bren').value.trim(), m = document.getElementById('brenmsg');
      if (!bNumbered(code)) v = v.toUpperCase();
      b.disabled = true; b.textContent = 'Saving…';
      call('adminStandRename', adminReq({ src: r.src, date: r.date, from: code, to: v, hold: true })).then(function () {
        BOARD.ren = ''; bReload('Renamed ' + bName(code) + ' to ' + v + '.');
      }).catch(function (e) { b.disabled = false; b.textContent = 'Save'; bErr(e, 'brenmsg'); });
    });
    on('.brem', 'click', function () { BOARD.rem = this.getAttribute('data-code'); BOARD.ra = {}; BOARD.picked = []; var y = window.scrollY; bDraw(); window.scrollTo(0, y); });
    on('#bremx', 'click', function () { BOARD.rem = ''; var y = window.scrollY; bDraw(); window.scrollTo(0, y); });
    on('.bra', 'change', function () { BOARD.ra[this.getAttribute('data-key')] = this.value; });
    on('#bbest', 'click', function () {
      var st = r.stands.filter(function (s) { return s.code === BOARD.rem; })[0], used = {};
      st.positions.forEach(function (p) { p.people.forEach(function (x) {
        var best = null, all = bTargets(bType(p), st.code);
        [true, false].forEach(function (same) { if (best) return; all.forEach(function (tg) { if (tg.same !== same) return; var o = tg.open - (used[tg.v] || 0); if (o > 0 && (!best || o > best.o)) best = { v: tg.v, o: o }; }); });   // same type first
        if (best) { BOARD.ra[x.key] = best.v; used[best.v] = (used[best.v] || 0) + 1; }
      }); });
      var y = window.scrollY; bDraw(); window.scrollTo(0, y);
    });
    on('#bremgo', 'click', function () {
      if (BOARD.remOf) { var f = BOARD.remOf; BOARD.remOf = null; return f(); }
      var b = this, st = r.stands.filter(function (s) { return s.code === BOARD.rem; })[0], list = [];
      BOARD.remOf = null;
      st.positions.forEach(function (p) { p.people.forEach(function (x) { list.push({ key: x.key, name: x.name, phone: bPhone(x.phone), to: BOARD.ra[x.key] }); }); });
      if (list.some(function (l) { return !l.to; })) return bErr(new Error('Pick where everyone goes (or tap Best fit).'), 'bremmsg');
      var go = function (overfill) {
        b.disabled = true; b.textContent = 'Saving a backup and moving ' + list.length + '…';
        var i = 0, next = function () {
          if (i >= list.length) {
            return call('adminBoardRemove', adminReq({ src: r.src, date: r.date, code: st.code })).then(function (x) { BOARD.rem = ''; bReload(x.text); })
              .catch(function (e) { b.disabled = false; b.textContent = 'Remove ' + bName(st.code); bErr(e, 'bremmsg'); });
          }
          var l = list[i], to = l.to.split('\u0001');
          call('adminHubDo', adminReq({ op: 'move', key: l.key, src: r.src, date: r.date, task: to[1], overfill: !!overfill, hold: true })).then(function () {
            BOARD.moved.push({ name: l.name, phone: l.phone, to: bName(to[0]) }); i++; next();
          }).catch(function (e) {
            list = list.slice(i);
            if (/anyway and overfill it\?$/.test(e.message)) { b.disabled = false; b.textContent = 'Yes, overfill and remove'; bErr(e, 'bremmsg'); BOARD.remOf = function () { go(true); }; return; }
            b.disabled = false; b.textContent = 'Try again'; bErr(e, 'bremmsg');
          });
        };
        next();
      };
      if (!list.length) { twoTap(b, 'Tap again to remove ' + bName(st.code), function () { go(false); }); return; }
      twoTap(b, 'Tap again: move ' + list.length + ' and remove ' + bName(st.code), function () { go(false); });
    });
    on('#bremcx', 'click', function () {
      var b = this, code = BOARD.rem;
      twoTap(b, 'Tap again to cancel ' + bName(code) + ' and its people', function () {
        b.disabled = true; b.textContent = 'Canceling…';
        call('adminBoardRemove', adminReq({ src: r.src, date: r.date, code: code, cancel: true })).then(function (x) { BOARD.rem = ''; bReload(x.text); })
          .catch(function (e) { b.disabled = false; bErr(e, 'bremmsg'); });
      });
    });
    on('#baddgo', 'click', function () {
      var b = this, n = document.getElementById('baddn').value.trim();
      if (!n) return bErr(new Error('Give the stand a name.'), 'baddmsg');
      if (!bStands().some(function (s) { return bNumbered(s.code); })) n = n.toUpperCase();
      b.disabled = true; b.textContent = 'Adding…';
      call('adminBoardAdd', adminReq({ src: r.src, date: r.date, name: n, lead: +document.getElementById('baddl').value, permit: +document.getElementById('baddp').value, non: +document.getElementById('baddnp').value }))
        .then(function (x) { bReload(x.text); }).catch(function (e) { b.disabled = false; b.textContent = 'Add'; bErr(e, 'baddmsg'); });
    });
    on('.bmt', 'click', function () {
      var b = this, m = r.moves[+b.getAttribute('data-m')], c = glChunks(m)[+b.getAttribute('data-c')], nums = c.map(function (p) { return p.phone; });
      call('adminStandMoveTexted', adminReq({ src: r.src, date: r.date, code: m.code, phones: nums })).catch(function () {});
      b.className = 'btn sm bmt'; b.textContent = '✓ Texted';
      bSms(nums, glMoveText(r, m, (adminSess() || {}).name));
    });
    on('#bmvt', 'click', function () {
      var bm = BOARD.moved, ph = {}, by = {};
      bm.forEach(function (x) { if (x.phone) ph[x.phone] = 1; (by[x.to] = by[x.to] || []).push(String(x.name).split(' ')[0]); });
      var me = (adminSess() || {}).name;
      var body = 'Hi all, this is ' + (me || 'the Edgewood Volunteer Hub') + ' with Edgewood Concessions Volunteers. Your stand for ' + r.name + ' ' + r.day + ' changed: ' +
        Object.keys(by).map(function (k) { return by[k].join(' & ') + ' → ' + k; }).join(', ') + '. Same shift. Your Hub Next shift card has the details. Thanks!';
      BOARD.textedMoved = true; this.textContent = '✓ Texted · text them again'; this.className = 'btn sm';
      bSms(Object.keys(ph).slice(0, groupMax()), body);
    });
  }
  var ROSTER_SWAP = null, ROSTER_PANEL = null;
  /** Dec 19 (QA): an open roster panel (Move, Add, Time, Hand off, Remove, Rename, Split, Swap) closes on phone Back. */
  function rosterPanel() {
    if (ROSTER_PANEL && window.__hubSheet === ROSTER_PANEL) return;
    var src = ROSTER.src, date = ROSTER.date;
    ROSTER_PANEL = function () { ROSTER_PANEL = null; ROSTER_SWAP = null; state.keepY = window.scrollY; adminRoster(src, date); };
    sheetOpen(ROSTER_PANEL);
  }
  /** Dec 19 (Nick): moves and swaps on the roster are tagged in place (no reload). Preview lists them; Save does them all,
   *  then sends one email per person (held like the Stand board's). */
  var ROSTER_STAGE = true, STAGED = [];
  function stPos(key) { var o = null; (ROSTER.stands || []).forEach(function (st) { st.positions.forEach(function (p) { p.people.forEach(function (x) { if (x.key === key) o = { st: st, p: p, x: x }; }); }); }); return o; }
  function stLabel(task) { var c = standOf(task); return (window.hubStandName ? window.hubStandName(c) : c) + ' · ' + String(task).replace(/^\([^)]*\)\s*/, ''); }
  function rosterStage(it) {
    var keys = [it.key, it.key2].filter(Boolean), clash = STAGED.filter(function (s) { return keys.indexOf(s.key) >= 0 || keys.indexOf(s.key2) >= 0; });
    if (it.kind === 'swap' && clash.length) { stageDraw('Someone in that swap already has a change tagged. ✕ it first.'); return; }
    var ks0 = { src: STAGED.src, date: STAGED.date, saved: STAGED.saved }; STAGED = STAGED.filter(function (s) { return clash.indexOf(s) < 0; }); Object.assign(STAGED, ks0);   // a new Move for the same person replaces the old one
    var f = stPos(it.key); if (it.kind === 'move' && f && f.p.task === it.task) { stageDraw(); return; }   // moved back where they are = nothing to do
    STAGED.push(it); stageDraw(); rosterPanelDone();
  }
  function swapBanner() {
    var old = document.getElementById('rswban'); if (old) old.remove();
    Array.prototype.forEach.call(document.querySelectorAll('.rswap'), function (b) { var on = ROSTER_SWAP && b.getAttribute('data-key') === ROSTER_SWAP.key; b.style.background = on ? '#2563eb' : ''; b.style.color = on ? '#fff' : ''; });
    if (!ROSTER_SWAP) return;
    var host = document.getElementById('rstage') || document.getElementById('act'); if (!host) return;
    host.insertAdjacentHTML('beforebegin', '<div class="card" id="rswban" style="border:2px solid #2563eb;background:#eff6ff;position:sticky;top:0;z-index:6"><b>Swapping ' + esc(ROSTER_SWAP.name) + '</b> · tap <b>Swap</b> on the person to trade places with. <button class="btn sm" id="rswx2" style="width:auto">Cancel</button></div>');
    document.getElementById('rswx2').onclick = function () { ROSTER_SWAP = null; swapBanner(); rosterPanelDone(); };
  }
  function stageDraw(warn, preview) {
    Array.prototype.forEach.call(document.querySelectorAll('.stgchip'), function (c) { c.remove(); });
    try { var sk = 'hubStage|' + STAGED.src + '|' + STAGED.date; if (STAGED.src) { if (STAGED.length) localStorage.setItem(sk, JSON.stringify(STAGED)); else localStorage.removeItem(sk); } } catch (e) {}
    window.__hubUnsaved = STAGED.length;
    var bar = document.getElementById('rstage'); if (!bar) return;
    STAGED.forEach(function (it, i) {
      [[it.key, it.kind === 'move' ? '→ ' + stLabel(it.task) : '⇄ swap with ' + it.name2], it.key2 ? [it.key2, '⇄ swap with ' + it.name] : null].forEach(function (pr) {
        if (!pr) return; var b = document.querySelector('.rop[data-key="' + pr[0] + '"], .rswap[data-key="' + pr[0] + '"]'); if (!b) return;
        var row = b.closest('.hrow') || b.parentNode.parentNode, at = row.querySelector('span') || row;
        at.insertAdjacentHTML('beforeend', '<div class="small stgchip" style="margin-top:3px;display:inline-flex;align-items:center;gap:6px;border:1px dashed #2563eb;background:#eff6ff;color:#1e3a8a;border-radius:10px;padding:2px 8px"><b>' + esc(pr[1]) + '</b> <span class="muted">(not saved)</span><button class="stgx" data-i="' + i + '" title="Undo this change" style="border:0;background:none;color:#b91c1c;font-weight:bold;cursor:pointer;padding:0 2px">✕</button></div>');
      });
    });
    if (!STAGED.length && !warn) { bar.innerHTML = ''; bar.style.display = 'none'; return; }
    bar.style.display = '';
    var n = STAGED.length, o = '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="flex:1">✎ ' + n + ' change' + (n === 1 ? '' : 's') + ' not saved yet</b>' +
      (n ? '<button class="btn sm primary" id="stgpv" style="width:auto">' + (preview ? 'Hide preview' : 'Preview') + '</button><button class="btn sm" id="stgclr" style="width:auto">Clear all</button>' : '') + '</div>' +
      (warn ? '<p class="err small" style="margin:4px 0 0">' + esc(warn) + '</p>' : '');
    if (preview && n) {
      o += '<div id="stglist" style="margin-top:6px">' + STAGED.map(function (it, i) {
        var f = stPos(it.key), g = it.key2 ? stPos(it.key2) : null;
        if (it.kind === 'remove') return '<div class="small stgline" data-i="' + i + '" style="border-top:1px solid #bfdbfe;padding:5px 0">Then <b>remove ' + esc(it.name) + '</b> (it stays listed with Undo) <button class="stgx" data-i="' + i + '" style="border:0;background:none;color:#b91c1c;font-weight:bold;cursor:pointer">✕</button><div class="stgerr"></div></div>';
        return '<div class="small stgline" data-i="' + i + '" style="border-top:1px solid #bfdbfe;padding:5px 0">' + (it.kind === 'move'
          ? '<b>' + esc(it.name) + '</b>: ' + esc(f ? stLabel(f.p.task) : '?') + ' → <b>' + esc(stLabel(it.task)) + '</b>' + (it.overfill ? ' <span style="color:#b45309">(over the count)</span>' : '')
          : '<b>' + esc(it.name) + '</b> (' + esc(f ? stLabel(f.p.task) : '?') + ') ⇄ <b>' + esc(it.name2) + '</b> (' + esc(g ? stLabel(g.p.task) : '?') + ')') +
          '<div class="stgerr"></div></div>';
      }).join('') + '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn primary sm" id="stgsave" style="width:auto">Save ' + n + ' change' + (n === 1 ? '' : 's') + ' and email them</button><button class="btn sm" id="stgback" style="width:auto">Keep editing</button></div>' +
        '<p class="small muted" style="margin:4px 0 0">Each person gets one email with where they ended up.</p></div>';
    }
    bar.innerHTML = o;
    Array.prototype.forEach.call(document.querySelectorAll('.stgx'), function (x) { x.onclick = function () { STAGED.splice(+x.getAttribute('data-i'), 1); stageDraw('', !!document.getElementById('stglist')); }; });
    var $ = function (id) { return document.getElementById(id); };
    if ($('stgpv')) $('stgpv').onclick = function () { stageDraw('', !preview); };
    if ($('stgback')) $('stgback').onclick = function () { stageDraw(); };
    if ($('stgclr')) $('stgclr').onclick = function () { var b = this; twoTap(b, 'Tap again to clear all', function () { STAGED.length = 0; stageDraw(); }); };
    if ($('stgsave')) $('stgsave').onclick = function () { stageSave(this); };
  }
  function stageSave(b) {
    var src = ROSTER.src, date = ROSTER.date, i = 0, done = 0;
    Array.prototype.forEach.call(document.querySelectorAll('#hub p.ok'), function (x) { x.remove(); });   // an old "Saved…" line would look finished
    var sv0 = STAGED.saved; STAGED.sort(function (a, c) { return (a.kind === 'remove') - (c.kind === 'remove'); }); STAGED.saved = sv0;   // removes go last
    b.disabled = true;
    var stop = function (it, idx, e) {
      var sv = STAGED.saved || 0; stageDraw(sv ? sv + ' saved so far. Fix the one below, then Save the rest.' : '', true); STAGED.saved = sv;   // redraw so lines match what's left
      b = document.getElementById('stgsave'); if (b) b.textContent = 'Save ' + STAGED.length + ' change' + (STAGED.length === 1 ? '' : 's');
      var line = document.querySelector('.stgline[data-i="' + idx + '"] .stgerr'); if (!line) return;
      var html = '<p class="err small" style="margin:2px 0">' + esc(e.message) + '</p>';
      if (/type a reason/i.test(e.message)) html += '<input class="stgrsn" maxlength="200" placeholder="Reason (logged)" style="width:100%;box-sizing:border-box;margin:2px 0;font-size:16px">';
      if (/anyway and overfill it\?$/.test(e.message)) html += '<label class="small"><input type="checkbox" class="stgovf" style="width:auto;margin:0 4px 0 0">Yes, overfill it</label>';
      line.innerHTML = html;
      var ri = line.querySelector('.stgrsn'), ov = line.querySelector('.stgovf');
      if (ri) ri.oninput = function () { it.reason = ri.value.trim(); };
      if (ov) ov.onchange = function () { it.overfill = ov.checked; };
    };
    var next = function () {
      if (i >= STAGED.length) {
        done = STAGED.saved || done; STAGED.length = 0; STAGED.saved = 0; try { localStorage.removeItem('hubStage|' + src + '|' + date); } catch (e) {} window.__hubUnsaved = 0;
        return call('adminHubDo', adminReq({ op: 'boardSend', src: src, date: date })).then(function (x) { finish(x.text); }).catch(function () { finish(''); });
      }
      var it = STAGED[i]; b.textContent = 'Saving ' + (i + 1) + ' of ' + STAGED.length + '…';
      if (it.kind === 'remove') return call('adminBoardRemove', adminReq({ src: src, date: date, code: it.code, cancel: true, reason: 'Stand removed' })).then(function () { STAGED.splice(i, 1); done++; STAGED.saved = (STAGED.saved || 0) + 1; next(); })
        .catch(function (e) { if (/expired|sign in with google/i.test(e.message)) return adminFail(e); stop(it, i, e); });
      var body = it.kind === 'move' ? { op: 'move', key: it.key, src: src, date: date, task: it.task, note: it.note || '', reason: it.reason || '', overfill: !!it.overfill, hold: true }
        : { op: 'swap', key: it.key, key2: it.key2, reason: it.reason || '', hold: true };
      call('adminHubDo', adminReq(body)).then(function () { STAGED.splice(i, 1); done++; STAGED.saved = (STAGED.saved || 0) + 1; next(); })
        .catch(function (e) { if (/expired|sign in with google/i.test(e.message)) return adminFail(e); stop(it, i, e); });
    };
    var finish = function (txt) { state.keepY = window.scrollY; homeC(true); adminRoster(src, date, 'Saved ' + done + ' change' + (done === 1 ? '' : 's') + '. ' + (txt || '')); };
    // retry after a stop: the remaining items start from the top again
    i = 0; next();
  }
  function rosterPanelDone() { if (ROSTER_PANEL && window.__hubSheet === ROSTER_PANEL && !ROSTER_SWAP) { var f = ROSTER_PANEL; ROSTER_PANEL = null; sheetDone(f); } }
  /** Dec 19 (Nick): the roster is the one screen for a game: rename, remove and add stands, and swap two people, right here. */
  function rosterStandTools(r, src, date) {
    var back = function (msg) { homeC(true); state.keepY = window.scrollY; adminRoster(src, date, msg); };
    var fail = function (e, el) { if (/expired|sign in with google/i.test(e.message)) return adminFail(e); if (el) { el.className = 'err'; el.textContent = e.message; } };
    on('.rsren', 'click', function () {
      var code = this.getAttribute('data-code'), box = document.getElementById('rsbox-' + code), numbered = /^S\d{4,5}$/i.test(code);
      if (box.innerHTML) { box.innerHTML = ''; return; }
      rosterPanel();
      box.innerHTML = '<div style="display:flex;gap:6px;margin:6px 0"><input class="rsn" maxlength="' + (numbered ? 24 : 6) + '" value="' + esc(window.hubStandName ? window.hubStandName(code) : code) + '" style="flex:1;font-size:16px;margin:0"><button class="btn sm primary rsgo" style="width:auto">Save name</button></div>' +
        '<p class="small muted rsm" style="margin:0">Only the name changes. Everyone keeps their spot and gets a short email; a text-the-crew button shows up after.</p>';
      var inp = box.querySelector('.rsn'); inp.focus(); inp.select();
      box.querySelector('.rsgo').onclick = function () {
        var b = this, v = inp.value.trim(); if (!numbered) v = v.toUpperCase();
        b.disabled = true; b.textContent = 'Saving…';
        call('adminStandRename', adminReq({ src: src, date: date, from: code, to: v })).then(function (x) { back('Renamed to ' + v + '.'); })
          .catch(function (e) { b.disabled = false; b.textContent = 'Save name'; fail(e, box.querySelector('.rsm')); });
      };
    });
    on('.rsrem', 'click', function () {
      var code = this.getAttribute('data-code'), box = document.getElementById('rsbox-' + code), nm = window.hubStandName ? window.hubStandName(code) : code, n = 0;
      r.stands.forEach(function (st) { if (st.code === code) st.positions.forEach(function (p) { n += p.people.length; }); });
      if (box.innerHTML) { box.innerHTML = ''; return; }
      rosterPanel();
      // Dec 19 (Nick): remove always leaves an undo. The stand stays in the list, marked removed, with "Undo: put it back".
      box.innerHTML = '<div style="border:1px solid #fecaca;background:#fef2f2;color:#1f2937;border-radius:10px;padding:8px;margin:6px 0">' +
        '<b>Remove ' + esc(nm) + '?</b> ' + (n ? n + ' still on it. Best fit moves them to open spots on other stands (same position first, they get one email each), or cancel their spots.' : 'Nobody is on it.') + ' You can <b>Undo</b>.' +
        '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">' + (n ? '<button class="btn sm primary rsbest" style="width:auto">✦ Best fit: move ' + n + ', then remove (Preview first)</button>' : '') + '<button class="btn sm rscx" style="width:auto;color:#b91c1c">Remove ' + esc(nm) + (n ? ' and cancel ' + n + ' spot' + (n === 1 ? '' : 's') : '') + '</button></div>' +
        '<button class="btn sm rsno" style="width:auto;margin-top:6px">Keep it</button><p class="small rsm" style="margin:4px 0 0"></p></div>';
      box.querySelector('.rsno').onclick = function () { box.innerHTML = ''; rosterPanelDone(); };
      var go = function (b, cancel, label) {
        twoTap(b, label, function () {
          b.disabled = true; b.textContent = 'Removing…';
          call('adminBoardRemove', adminReq({ src: src, date: date, code: code, cancel: cancel, reason: 'Stand removed' })).then(function (x) { back(nm + ' removed. It stays in the list: tap Undo to put it back.'); }).catch(function (e) { b.disabled = false; fail(e, box.querySelector('.rsm')); });
        });
      };
      var bb = box.querySelector('.rsbest');
      if (bb) bb.onclick = function () {
        var used = {}, plan = [], left = [], st0 = r.stands.filter(function (s) { return s.code === code; })[0];
        var tg = []; r.stands.forEach(function (s) { if (s.code === code || s.canceled) return; s.positions.forEach(function (p) { tg.push({ task: p.task, code: s.code, t: bType(p), open: p.q - p.people.length }); }); });
        st0.positions.forEach(function (p) { var t = bType(p); p.people.forEach(function (x) {
          var best = null; [true, false].forEach(function (same) { if (best) return; tg.forEach(function (g) { if ((g.t === t) !== same) return; var o = g.open - (used[g.task] || 0); if (o > 0 && (!best || o > best.o)) best = { g: g, o: o }; }); });
          var over = false;
          if (!best) tg.forEach(function (g) { if (g.t !== t) return; var o = g.open - (used[g.task] || 0); if (!best || o > best.o) { best = { g: g, o: o }; over = true; } });   // Dec 19: nowhere open: same position, over the count (shown in Preview)
          if (best) { used[best.g.task] = (used[best.g.task] || 0) + 1; plan.push({ key: x.key, name: x.name, task: best.g.task, to: best.g.code, over: over }); } else left.push(x.name);
        }); });
        var m = box.querySelector('.rsm');
        if (left.length) { m.className = 'small err rsm'; m.textContent = 'Not enough open spots on other stands for ' + left.join(', ') + '. Move them by hand first (Move lets you go over), then Remove.'; return; }
        // Dec 19 (QA): Best fit tags the moves and the remove for Preview (nothing saved halfway); Save does the moves, then the remove
        plan.forEach(function (q) { rosterStage({ kind: 'move', key: q.key, name: q.name, task: q.task, overfill: q.over }); });
        rosterStage({ kind: 'remove', key: 'rem|' + code, code: code, name: nm });
        box.innerHTML = ''; stageDraw('', true); var sb = document.getElementById('rstage'); if (sb) sb.scrollIntoView({ block: 'nearest' });
        if (false) twoTap(bb, 'Tap again: move ' + plan.length + ' and remove ' + nm, function () {
          var i = 0; bb.disabled = true;
          var next = function () {
            if (i >= plan.length) return call('adminBoardRemove', adminReq({ src: src, date: date, code: code, cancel: true, reason: 'Stand removed' })).then(function () { back('Moved ' + plan.length + ' (Best fit) and removed ' + nm + '. It stays in the list: tap Undo to put it back (people stay where they were moved).'); }).catch(function (e) { bb.disabled = false; fail(e, m); });
            bb.textContent = 'Moving ' + (i + 1) + ' of ' + plan.length + '…';
            call('adminHubDo', adminReq({ op: 'move', key: plan[i].key, src: src, date: date, task: plan[i].task })).then(function () { i++; next(); })
              .catch(function (e) { bb.disabled = false; bb.textContent = 'Try again'; plan = plan.slice(i); i = 0; fail(e, m); });
          };
          next();
        });
      };
      var c = box.querySelector('.rscx');
      c.onclick = function () { go(c, true, 'Tap again to remove ' + nm); };
    });
    on('.rsundo', 'click', function () {
      var b = this, code = b.getAttribute('data-code');
      b.disabled = true; b.textContent = 'Putting it back…';
      call('adminBoardRemove', adminReq({ src: src, date: date, code: code, restore: true })).then(function (x) { back(x.text); })
        .catch(function (e) { b.disabled = false; b.textContent = 'Undo: put it back'; if (/expired|sign in with google/i.test(e.message)) return adminFail(e); var bx = document.getElementById('rsbox-' + code); if (bx) { bx.className = 'rsbox err'; bx.textContent = e.message; } });
    });
    on('#raddgo', 'click', function () {
      var b = this, n = document.getElementById('raddn').value.trim(), m = document.getElementById('raddmsg');
      if (!n) return fail(new Error('Give the stand a name.'), m);
      if (!r.stands.some(function (st) { return /^S\d{4,5}$/i.test(st.code); })) n = n.toUpperCase();
      b.disabled = true; b.textContent = 'Adding…';
      call('adminBoardAdd', adminReq({ src: src, date: date, name: n, lead: +document.getElementById('raddl').value, permit: +document.getElementById('raddp').value, non: +document.getElementById('raddnp').value }))
        .then(function (x) { state.keepY = null; homeC(true); adminRoster(src, date, x.text + ' Next: tap Move on each person who goes there and pick ' + n + ' from the list (or use Swap).'); }).catch(function (e) { b.disabled = false; b.textContent = 'Add stand'; fail(e, m); });
    });
    on('#rswx', 'click', function () { ROSTER_SWAP = null; swapBanner(); });
    on('.rswap', 'click', function () {
      var key = this.getAttribute('data-key'), name = this.getAttribute('data-name');
      if (!ROSTER_SWAP || ROSTER_SWAP.src !== src || ROSTER_SWAP.date !== date || ROSTER_SWAP.key === key) {
        ROSTER_SWAP = ROSTER_SWAP && ROSTER_SWAP.key === key ? null : { key: key, name: name, src: src, date: date };
        if (ROSTER_SWAP) rosterPanel();
        swapBanner(); return;   // Dec 19 (Nick): no reload, just the banner
      }
      if (ROSTER_STAGE !== false) { var a0 = ROSTER_SWAP; ROSTER_SWAP = null; swapBanner(); rosterStage({ kind: 'swap', key: a0.key, name: a0.name, key2: key, name2: name }); return; }
      var a = ROSTER_SWAP, b = this; b.disabled = true; b.textContent = 'Swapping…';
      var doSwap = function (reason, btn, label) {
        call('adminHubDo', adminReq({ op: 'swap', key: a.key, key2: key, reason: reason || '' })).then(function (x) { ROSTER_SWAP = null; back(x.text + ' Each gets a short email.'); })
          .catch(function (e) {
            btn.disabled = false; btn.textContent = label; fail(e, document.getElementById('rswmsg')); var m = document.getElementById('rswmsg'); if (m) m.scrollIntoView({ block: 'center' });
            if (/type a reason/i.test(e.message)) {   // Dec 19 (QA): paperwork missing: same reason box as Move, then retry the swap
              document.getElementById('rswr').style.display = ''; var ri = document.getElementById('rswreason'); ri.focus();
              document.getElementById('rswgo').onclick = function () { var g = this, v = ri.value.trim(); if (v.length < 3) { ri.focus(); return; } g.disabled = true; g.textContent = 'Swapping…'; doSwap(v, g, 'Swap anyway'); };
            }
          });
      };
      doSwap('', b, 'Swap');
    });
  }
  function adminRoster(src, date, flash) {
    adminUrl({ hub: src, d: date });
    state.page = 'Portal admin roster'; spinner('Loading roster…');
    memoCall('adminHubRoster', adminReq({ src: src, date: date }), src + '|' + date).then(function (r) {
      ROSTER = r; rosterPanelDone();   // a fresh roster = any panel is closed; drop its Back entry
      var o = adminBar() + '<div class="card"><div class="row"><button class="btn sm" id="rback">← Back</button><b>' + esc(r.name) + ' · ' + esc(r.day) + ' · list</b><span class="small muted">' +
        ({ open: 'Open', locked: 'Locked', notyet: 'Not open yet' }[r.state] || r.state) + '</span></div>' + (r.lockLabel ? '<p class="small muted">Sign-up closes ' + esc(r.lockLabel) + '</p>' : '') + '<p class="small muted" style="margin:6px 0 0">Kept 2 minutes. <a href="#" class="memore">Refresh now</a></p>' +
        (adminLevel() >= 2 ? '<p class="small muted" style="margin:6px 0 0">Tip: drag a name onto another position or stand to move them, or onto another person to swap (on a phone, press and hold the name first).</p>' : '') +
        (flash ? '<p class="ok" style="color:#1e7e34;font-weight:bold">' + esc(flash) + '</p>' : '') + '<div id="act"></div></div>' +
        '<div class="card stgbar" id="rstage" style="display:none;border:2px dashed #2563eb;background:#eff6ff;color:#1f2937;position:sticky;top:0;z-index:5"></div>';
      var rc = reachOf(r), canAnn = adminLevel() >= 2;
      // Dec 16 (78): special announcement for everyone at this game (blank = none)
      if (canAnn || r.announce) o += '<div class="card" style="border:1px solid #F59E0B;background:#fffbeb"><b>📣 Announcement for everyone at this game</b>' +
        (canAnn ? '<textarea class="anntxt" data-code="" maxlength="1000" rows="3" placeholder="Blank = none. Shows at the top of everyone\'s next shift, on the board, in sign-up emails and the calendar." style="width:100%;box-sizing:border-box;margin-top:6px">' + esc(r.announce || '') + '</textarea><button class="btn sm annsave" data-code="">Save announcement</button>'
          : '<div class="small" style="white-space:pre-wrap">' + esc(r.announce) + '</div>') + '</div>';
      o += reachCard(rc, r);
      if (adminLevel() >= 3) o += '<div class="card"><b>Add a stand</b><div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;align-items:end"><input id="raddn" maxlength="24" placeholder="Name, like 5E or North Grill" style="flex:1;min-width:160px;font-size:16px;margin:0">' +
        '<label class="small">Lead<select id="raddl"><option>1</option><option>0</option></select></label><label class="small">Permit<input id="raddp" type="number" min="0" max="20" value="2" style="width:4em"></label>' +
        '<label class="small">Non-permit<input id="raddnp" type="number" min="0" max="20" value="3" style="width:4em"></label><button class="btn sm primary" id="raddgo" style="width:auto">Add stand</button></div>' +
        '<p class="small muted" id="raddmsg" style="margin:4px 0 0">Opens for sign-up right away. Then Move people in.</p></div>';
      // Dec 19: the swap banner is drawn by swapBanner() (no reload)
      r.stands.forEach(function (st) {
        var sn = rc.byStand[st.code] || [];
        o += '<div class="card' + (st.canceled ? '' : ' rcard') + '" data-code="' + esc(st.code) + '"><h2 style="display:flex;justify-content:space-between;align-items:center;gap:8px">' + esc(st.code) + (st.canceled ? ' <span class="err">canceled' + (st.why ? ': ' + esc(st.why) : '') + '</span>' : '') +
          '<span style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">' + (!st.canceled && sn.length ? '<a class="btn sm rtxt" href="#" data-stand="' + esc(st.code) + '">Text this stand (' + sn.length + ')</a>' : '') +
          (!st.canceled && adminLevel() >= 2 ? '<button class="btn sm rsplit" data-code="' + esc(st.code) + '">' + ((st.spots || []).length ? 'Edit split' : 'Split') + '</button>' : '') +
          (!st.canceled && adminLevel() >= 3 && (st.spots || []).length > 1 ? '<button class="btn sm rsev" data-code="' + esc(st.code) + '">Make separate stands</button>' : '') +
          (!st.canceled && adminLevel() >= 3 ? '<button class="btn sm rsren" data-code="' + esc(st.code) + '">Rename</button><button class="btn sm rsrem" data-code="' + esc(st.code) + '" style="color:#b91c1c">Remove</button>' : '') +
          (st.canceled && adminLevel() >= 3 ? '<button class="btn sm primary rsundo" data-code="' + esc(st.code) + '" style="width:auto">Undo: put it back</button>' : '') + '</span></h2>' +
          '<div class="rsbox" id="rsbox-' + esc(st.code) + '"></div>' +
          (!st.canceled && adminLevel() >= 2 && !st.positions.some(function (p) { return p.people.length; }) ? '<div style="margin:6px 0;padding:8px 10px;border-radius:8px;background:#fffbeb;border:1px solid #fcd34d;color:#92400e"><b>Empty.</b> Tap <b>Move</b> on someone and pick ' + esc(window.hubStandName ? window.hubStandName(st.code) : st.code) + '.</div>' : '');   // Dec 19 (Nick): one screen per game: rename / remove / add stands right on the roster
        o += '<div class="rspw" data-code="' + esc(st.code) + '">' + rosterSpots(st, adminLevel() >= 2, rc) + '</div>';   // Dec 10 (75); Dec 19: wrapper so a Location pick redraws it in place
        var sa = (r.standAnn || {})[st.code] || '';   // Dec 16 (78): the stand's announcement (the lead's, or set here)
        if (!st.canceled && (canAnn || sa)) o += '<details style="margin:6px 0"' + (sa ? ' open' : '') + '><summary class="small" style="cursor:pointer;color:#b45309;font-weight:bold">📣 Stand announcement' + (sa ? '' : ' (none)') + '</summary>' +
          (canAnn ? '<textarea class="anntxt" data-code="' + esc(st.code) + '" maxlength="1000" rows="2" placeholder="Blank = none. Only this stand\'s crew sees it." style="width:100%;box-sizing:border-box;margin-top:4px">' + esc(sa) + '</textarea><button class="btn sm annsave" data-code="' + esc(st.code) + '">Save</button>'
            : '<div class="small" style="white-space:pre-wrap">' + esc(sa) + '</div>') + '</details>';
        // Dec 2 (Nick picked "Chair banner"): Chair first and in its own gold card; then Permit, then Non-permit.
        var rk = function (p) { return p.lead ? 0 : p.permit ? 1 : /non-?permit|no permit/i.test(p.task) ? 2 : 3; };
        st.positions.slice().sort(function (a, b) { return rk(a) - rk(b); }).forEach(function (p) {
          var dz = !st.canceled && adminLevel() >= 2, dg = dz ? ' data-rdrag="' : '';   // Dec 19 (Nick): drag names between positions and stands
          if (dz) o += '<div class="rpos" data-task="' + esc(p.task) + '" style="border-radius:12px">';
          if (p.lead) { o += (!st.canceled && posOver([p]) ? '<div style="margin:10px 0 0">' + overTag(posOver([p])) + '</div>' : '') + rosterChair(st, p) + (dz ? '</div>' : ''); return; }
          var np = !p.permit, natc = np ? p.people.filter(function (x) { return x.atc; }).length : 0;
          o += '<div style="margin:10px 0 4px"><b>' + esc(p.task.replace(/^\([^)]*\)\s*/, '')) + '</b> <span class="small muted">' + esc(p.time) + ' · ' + p.people.length + ' of ' + p.q +
            (p.permit ? ' · permit' : '') + (p.lead ? ' · lead' : '') + '</span>' + (!st.canceled && posOver([p]) ? ' ' + overTag(posOver([p])) : '') +
            (natc ? ' <span class="small" style="color:#16a34a;font-weight:bold">· ' + natc + ' with ATC</span>' : '') + '</div>';
          p.people.forEach(function (x) {
            var flag = np && x.atc;
            o += '<div class="hrow"' + (dz ? dg + esc(x.key) + '"' : '') + ' style="' + (flag ? 'border-left:4px solid #16a34a;padding-left:8px;' : '') + (dz ? 'cursor:grab;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none' : '') + '"><span>' + esc(x.name) + (x.minor ? ' <span class="small muted">(minor)</span>' : '') + atcBadge(x) +
              (flag ? '<div class="small" style="color:#16a34a;font-weight:bold">Has a permit · could move to a Permit spot</div>' : '') +
              '<div class="small muted">' + (x.phone ? '<a href="' + telLink(x.phone) + '">' + esc(x.phone) + '</a> · ' : '') + esc(x.credit || 'credit on file') + (x.program ? ' · ' + esc(x.program) : '') +
              (x.hand ? ' · handing off to ' + esc(x.hand) : '') + (x.by ? ' · by ' + esc(x.by) : '') + '</div>' +
              (x.co ? '<div class="small" style="color:#b45309;font-weight:bold">CO-LEAD</div>' : '') +
              (x.custom ? '<div class="small" style="color:#b45309;font-weight:bold">Custom time ' + esc(x.custom) + '</div>' : '') + spotSel(st, x, adminLevel() >= 2) + rosterReq(x, !st.canceled && adminLevel() >= 2) + '</span>' +
              (st.canceled || adminLevel() < 2 ? '' : '<span style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end"><button class="btn sm rop" data-op="move" data-key="' + esc(x.key) + '" data-name="' + esc(x.name) + '">Move</button>' +
              '<button class="btn sm rswap" data-key="' + esc(x.key) + '" data-name="' + esc(x.name) + '"' + (ROSTER_SWAP && ROSTER_SWAP.key === x.key ? ' style="background:#2563eb;color:#fff"' : '') + '>Swap</button>' +
              '<button class="btn sm rop" data-op="hand" data-key="' + esc(x.key) + '" data-name="' + esc(x.name) + '">Hand off</button>' +
              (p.start ? '<button class="btn sm rop" data-op="time" data-key="' + esc(x.key) + '" data-name="' + esc(x.name) + '" data-task="' + esc(p.task) + '">Time</button>' : '') +
              '<button class="btn sm rop" data-op="remove" data-key="' + esc(x.key) + '" data-name="' + esc(x.name) + '">Remove</button></span>') + '</div>';
          });
          if (p.wait.length) o += '<div class="small muted">Waitlist: ' + p.wait.map(esc).join(', ') + '</div>';
          if (!st.canceled && adminLevel() >= 2) o += '<button class="btn sm rop" data-op="add" data-task="' + esc(p.task) + '" style="margin-top:4px">' + (p.start !== undefined ? '+ Add people' : '+ Add someone') + '</button>';
          if (dz) o += '</div>';
        });
        o += '</div>';
      });
      h(o + footer()); wireAdminBar();
      if (state.keepY != null) { var ky = state.keepY; state.keepY = null; setTimeout(function () { window.scrollTo(0, ky); }, 0); }   // Dec 19: stay where you were after a change
      on('#rback', 'click', function () { adminBoard(src, date); });   // Dec 19 (Nick): the list is reached from the game's pill screen; Back returns there
      if (state.rosterJump) { var jc = document.querySelector('.card[data-code="' + state.rosterJump + '"]'); state.rosterJump = ''; if (jc) setTimeout(function () { jc.scrollIntoView({ block: 'start' }); }, 0); }
      dragInstall();   // Dec 19 (Nick): drag names to move / swap (tagged like the buttons)
      if (state.canManage) {
        document.getElementById('act').insertAdjacentHTML('beforebegin', '<button class="btn sm" id="redit" style="margin-bottom:6px">Edit stands and times</button>');
        on('#redit', 'click', function () { adminManage(src.replace(/^hub:\s*/i, ''), date); });
      }
      wireReach(rc, r);
      on('.rop', 'click', function () {
        // Dec 19 (Nick): the panel opens right under this person (not at the top), so you stay in place; Back closes it.
        var act = document.getElementById('act'), row = this.closest('.hrow') || (this.closest('.rsrow') || this.parentNode);
        if (act && row && row.parentNode) row.parentNode.insertBefore(act, row.nextSibling);
        rosterPanel();
        adminAct(this.getAttribute('data-op'), this.getAttribute('data-key'), this.getAttribute('data-name'), this.getAttribute('data-task')); });
      rosterStandTools(r, src, date);
      if (!STAGED) STAGED = [];   // (declared further down the file than the first roster render)
      var restored = false;
      if (STAGED.src !== src || STAGED.date !== date) {   // tags belong to one game; Dec 19 (QA): kept on this device until saved or cleared
        STAGED = []; try { STAGED = JSON.parse(localStorage.getItem('hubStage|' + src + '|' + date) || '[]') || []; } catch (e) { STAGED = []; }
        STAGED = STAGED.filter(function (it) { return it.kind === 'remove' || stPos(it.key); });   // someone who left since: drop their tag
        restored = STAGED.length > 0;
      }
      STAGED.src = src; STAGED.date = date; stageDraw(restored ? 'Your tagged changes from before are still here (not saved). Preview to save them, or Clear all.' : ''); swapBanner();
      var rdo = function (b, body, busy, say) {   // Dec 2: co-lead + time requests. say = the message to show instead of the server's
        b.disabled = true; var t0 = b.textContent; if (busy) b.textContent = busy;
        call('adminHubDo', adminReq(body)).then(function (x) { state.keepY = window.scrollY; adminRoster(ROSTER.src, ROSTER.date, say || x.text); })
          .catch(function (e) { b.disabled = false; if (busy) b.textContent = t0; if (/expired|sign in with google/i.test(e.message)) return adminFail(e); alertBox(e.message); });
      };
      var alertBox = function (m) { var a = document.getElementById('act'); a.innerHTML = '<p class="err">' + esc(m) + '</p>'; a.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      on('.annsave', 'click', function () { var c = this.getAttribute('data-code'), t = document.querySelector('.anntxt[data-code="' + c + '"]'); rdo(this, { op: 'announce', src: ROSTER.src, date: ROSTER.date, code: c, text: t ? t.value : '' }, 'Saving…'); });   // Dec 16 (78)
      on('.spsel', 'change', function () {   // Dec 10 (75). Dec 19 (Nick): saves in place, no reload, so you can set a whole crew in a row
        var sel = this, v = sel.value, was = sel.getAttribute('data-was'); if (v === was) return;
        var tag = sel.parentNode.querySelector('.spok'); if (!tag) { tag = document.createElement('span'); tag.className = 'spok small'; tag.style.marginLeft = '6px'; sel.parentNode.appendChild(tag); }
        sel.disabled = true; tag.style.color = '#6b7280'; tag.textContent = 'Saving…';
        call('adminHubDo', adminReq({ op: 'spot', key: sel.getAttribute('data-key'), spot: v })).then(function () {
          sel.disabled = false; sel.setAttribute('data-was', v); tag.style.color = '#16a34a'; tag.textContent = '✓ Saved'; homeC(true);
          // Dec 19 (QA): redraw the SPLIT INTO line (counts, lead, Best fit) in place
          var f = stPos(sel.getAttribute('data-key')); if (f) { f.x.spot = v; var w = document.querySelector('.rspw[data-code="' + f.st.code + '"]');
            if (w) { var ed = w.querySelector('.spedit'), tmp = document.createElement('div'); tmp.innerHTML = rosterSpots(f.st, adminLevel() >= 2, reachOf(ROSTER));
              var ned = tmp.querySelector('.spedit'); if (ed && ned) ned.parentNode.replaceChild(ed, ned); w.innerHTML = ''; while (tmp.firstChild) w.appendChild(tmp.firstChild);
              Array.prototype.forEach.call(w.querySelectorAll('.spbest'), function (bb) { bb.addEventListener('click', spBest); }); } }
        }).catch(function (e) { sel.disabled = false; sel.value = was; tag.style.color = '#b91c1c'; tag.textContent = e.message; if (/expired|sign in with google/i.test(e.message)) adminFail(e); });
      });
      on('.spundo', 'click', function () {
        var b = this, u = state.splitUndo; if (!u) return; b.disabled = true; b.textContent = 'Putting it back…';
        call('adminHubDo', adminReq({ op: 'spots', src: ROSTER.src, date: ROSTER.date, code: u.code, spots: u.spots, need: u.need })).then(function () {
          var i = 0, next = function () {
            if (i >= u.picks.length) { state.splitUndo = null; state.keepY = window.scrollY; homeC(true); return adminRoster(ROSTER.src, ROSTER.date, 'Split is back, with everyone\'s location.'); }
            call('adminHubDo', adminReq({ op: 'spot', key: u.picks[i].key, spot: u.picks[i].spot })).then(function () { i++; next(); }).catch(function () { i++; next(); });   // someone who left the stand since: skip them
          };
          next();
        }).catch(function (e) { b.disabled = false; b.textContent = 'Undo: split it again'; if (/expired|sign in with google/i.test(e.message)) adminFail(e); else b.insertAdjacentHTML('afterend', '<p class="err small">' + esc(e.message) + '</p>'); });
      });
      var spBest = function () {
        var b = this, c = b.getAttribute('data-code'), st = r.stands.filter(function (x) { return x.code === c; })[0]; if (!st) return;
        var ppl = []; st.positions.forEach(function (p) { p.people.forEach(function (x) { ppl.push({ key: x.key, t: bType(p), spot: x.spot || '' }); }); });
        var plan = locBestFit(st.spots || [], st.need || {}, ppl), i = 0; if (!plan.length) return;
        b.disabled = true;
        var next = function () {
          if (i >= plan.length) { state.keepY = window.scrollY; homeC(true); return adminRoster(ROSTER.src, ROSTER.date, 'Best fit placed ' + plan.length + '. Change anyone with the Location under their name.'); }
          b.textContent = 'Placing ' + (i + 1) + ' of ' + plan.length + '…';
          call('adminHubDo', adminReq({ op: 'spot', key: plan[i].key, spot: plan[i].spot })).then(function () { i++; next(); })
            .catch(function (e) { b.disabled = false; b.textContent = '✦ Best fit (try again)'; if (/expired|sign in with google/i.test(e.message)) adminFail(e); else b.insertAdjacentHTML('afterend', '<p class="err small">' + esc(e.message) + '</p>'); });
        };
        next();
      };
      on('.spbest', 'click', spBest);
      on('.rsev', 'click', function () { state.sevOpen = this.getAttribute('data-code'); adminBoard(ROSTER.src, ROSTER.date); });   // Dec 29 (83): the panel lives on the game screen
      on('.rsplit', 'click', function () {
        var c = this.getAttribute('data-code'), st = r.stands.filter(function (x) { return x.code === c; })[0]; if (!st) return;
        rosterPanel();
        rosterSplit(st, function (b, spots, need, say) { rdo(b, { op: 'spots', src: ROSTER.src, date: ROSTER.date, code: c, spots: spots, need: need }, 'Saving…', say); });
        var bx = document.getElementById('sped-' + c); if (bx && bx.innerHTML) { var f = bx.querySelector('.spn'); if (f) f.focus(); }
      });
      on('.cosel', 'change', function () { var v = this.value, was = this.getAttribute('data-was'); if (v === was) return; rdo(this, { op: 'colead', key: v || was || this.getAttribute('data-ref'), target: v }); });
      on('.rtq', 'click', function () {
        var b = this, yes = b.getAttribute('data-a') === '1';
        if (!yes && b.getAttribute('data-armed') !== '1') { b.setAttribute('data-armed', '1'); b.textContent = 'Tap again to decline'; b.style.background = '#b91c1c'; b.style.color = '#fff'; return; }
        rdo(b, { op: 'treq', key: b.getAttribute('data-key'), approve: yes }, yes ? 'Approving…' : 'Declining…');
      });
    }).catch(adminFail);
  }
  /** Custom time for one worker (Nov 29): a later start and/or an earlier end, inside the position time. */
  function to24(t) { var m = String(t || '').match(/(\d{1,2}):(\d{2})\s*([AP])/i); if (!m) return ''; var h = +m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0); return (h < 10 ? '0' : '') + h + ':' + m[2]; }
  function adminTime(key, name, task) {
    var box = document.getElementById('act'), p = null, x = null;
    ROSTER.stands.forEach(function (st) { st.positions.forEach(function (q) { if (q.task === task) { p = q; q.people.forEach(function (y) { if (y.key === key) x = y; }); } }); });
    if (!p || !x) return;
    box.innerHTML = '<div style="border:1px solid #fcd34d;background:#fffbeb;color:#1f2937;border-radius:10px;padding:10px;margin-top:8px"><b>Custom time for ' + esc(name) + '</b>' +
      '<p class="small" style="margin:4px 0;color:#4b5563">Position time ' + esc(p.time) + '. They can start later or leave earlier (approved ahead of time). Their stand sheet, time sheet and calendar use this time.</p>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label class="small">Start <input type="time" id="tst" value="' + esc(to24(x.start)) + '" style="width:auto"></label>' +
      '<label class="small">End <input type="time" id="ten" value="' + esc(to24(x.end)) + '" style="width:auto"></label></div>' +
      '<input id="trsn" placeholder="Why (e.g. can\'t get there until 5:30, OK\'d by Nick). Logged.">' +
      '<div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap"><button class="btn primary sm" id="tgo">Save time</button>' + (x.custom ? '<button class="btn sm" id="tclr">Back to ' + esc(p.time) + '</button>' : '') + '<button class="btn sm" id="tno">Cancel</button></div>' +
      '<p class="err" id="tmsg" style="color:#b91c1c"></p><p class="small" style="color:#4b5563">Stamped "Admin – ' + esc((adminSess() || {}).name || 'you') + '", logged, and emailed to ' + esc(name.split(' ')[0]) + '.</p></div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    var $ = function (id) { return document.getElementById(id); };
    $('tno').onclick = function () { box.innerHTML = ''; bActDone(); };
    var send = function (b, body) {
      b.disabled = true; var t0 = b.textContent; b.textContent = 'Saving…'; $('tmsg').textContent = '';
      call('adminHubDo', adminReq(Object.assign({ op: 'time', key: key }, body))).then(function (r) { gameDone(r.text); })
        .catch(function (e) { b.disabled = false; b.textContent = t0; if (/expired|sign in with google/i.test(e.message)) return adminFail(e); $('tmsg').textContent = e.message; });
    };
    $('tgo').onclick = function () { send(this, { start: $('tst').value, end: $('ten').value, reason: $('trsn').value }); };
    if ($('tclr')) $('tclr').onclick = function () { send(this, { clear: true, reason: $('trsn').value }); };
  }
  /** Dec 19 (Nick): after a Hand off / Time / Remove / Add, go back to the screen it was done from (the game's pills or its list). */
  function gameDone(msg) {
    state.keepY = window.scrollY; homeC(true);
    if (state.page === 'Portal admin stand board' && BOARD && BOARD.r.src === ROSTER.src && BOARD.r.date === ROSTER.date) {   // Dec 19: redraw in place, no full reload
      state.keepY = null; var f = BOARD.actClose; BOARD.act = null; BOARD.actClose = null; if (f) sheetDone(f); return bReload(msg);
    }
    adminRoster(ROSTER.src, ROSTER.date, msg);
  }
  /** The action panel at the top of the roster. */
  function adminAct(op, key, name, task) {
    var box = document.getElementById('act'), pick = { pid: '', label: '' }, picks = [], targets = [];
    var OVERFILL_RE = /anyway and overfill it\?$/;   // Dec 16: the Hub's "position is full" question for admins
    if (op === 'time') return adminTime(key, name, task);
    var posN = null; if (op === 'add') ROSTER.stands.forEach(function (st) { st.positions.forEach(function (p) { if (p.task === task) posN = p; }); });
    var multi = op === 'add' && !!posN && posN.start !== undefined;   // a Hub that sends position times also takes several adds (Nov 29); older Hubs: one at a time
    var openN = posN ? Math.max(0, posN.q - posN.people.length) : 0;
    var title = { remove: 'Remove ' + name, move: 'Move ' + name, hand: 'Hand off ' + name + '\'s spot', add: (multi ? 'Add people to ' : 'Add someone to ') + (task || '').replace(/^\([^)]*\)\s*/, '') + ' (' + standOf(task) + ')' + (posN ? ' · ' + openN + ' open' : '') }[op];
    var needPerson = op === 'add' || op === 'hand', needSpot = op === 'move', overrides = op !== 'remove';
    var html = '<div style="border:1px solid #c7d2fe;background:#eef2ff;color:#1f2937;border-radius:10px;padding:10px;margin-top:8px"><b>' + esc(title) + '</b>';
    if (needPerson) html += '<input id="aq" placeholder="Search name, email or phone"><div id="ares"></div><div id="apick" class="small"></div>' + (multi ? '<p class="small muted" style="margin:2px 0">Search and tap each person; add as many as you need, then Add.</p>' : '');
    if (needSpot) html += '<select id="aspot" style="width:100%;padding:8px;margin:6px 0"><option value="">Loading positions…</option></select>';
    if (op === 'add' || op === 'hand') html += '<select id="acr" style="width:100%;padding:8px;margin:6px 0"><option value="">Credit: their student on file</option><option value="General fund">Credit: General fund</option></select>';
    if (overrides) html += '<input id="arsn" placeholder="Paperwork reason (only if their paperwork is missing; logged)" style="display:none">';
    if (op === 'remove') html += '<label class="small" style="display:flex;align-items:center;gap:6px;margin:6px 0;cursor:pointer"><input type="checkbox" style="width:auto;margin:0;flex:none" id="alate"> Count as a late drop (otherwise excused)</label>';
    html += '<input id="anote" placeholder="Note (optional, goes in the log' + (op === 'remove' ? ' and their email' : '') + ')">' +
      (multi ? '<p class="small" id="aowarn" style="display:none;margin:6px 0 0;font-weight:bold;color:#b45309"></p>' : '') +
      '<div style="display:flex;gap:8px;margin-top:6px"><button class="btn primary sm" id="ago">' + esc({ remove: 'Remove', move: 'Move', hand: 'Hand off', add: 'Add' }[op]) + '</button><button class="btn sm" id="ano">Cancel</button></div>' +
      '<p class="err" id="amsg"></p><p class="small muted">Stamped "Admin – ' + esc((adminSess() || {}).name || 'you') + '", logged, and emailed to the people affected.</p></div>';
    box.innerHTML = html; box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    var $ = function (id) { return document.getElementById(id); };
    $('ano').onclick = function () { box.innerHTML = ''; bActDone(); };
    if (needPerson) {
      var search = function () {
        var q = $('aq').value.trim(); if (q.length < 3) return;
        $('ares').innerHTML = '<div class="spin"></div>';
        call('adminSearch', adminReq({ q: q })).then(function (r) {
          $('ares').innerHTML = r.hits.slice(0, 8).map(function (x) {
            return '<button class="hit ahit" data-id="' + esc(x.personId) + '" data-n="' + esc(x.name) + '"><b>' + esc(x.name) + '</b>' + (x.minor ? ' <span class="small muted">(minor)</span>' : '') + '<div class="small muted">' + esc(x.email) + ' · ' + esc(x.status) + '</div></button>';
          }).join('') || '<p class="muted small">No matches.</p>';
          Array.prototype.forEach.call(box.querySelectorAll('.ahit'), function (b) { b.onclick = function () {
            pick = { pid: b.getAttribute('data-id'), label: b.getAttribute('data-n') }; $('ares').innerHTML = '';
            if (!multi) { $('apick').innerHTML = 'Picked: <b>' + esc(pick.label) + '</b>'; return; }
            if (!picks.some(function (q) { return q.pid === pick.pid; })) picks.push(pick);
            $('aq').value = ''; $('aq').focus(); drawPicks();
          }; });
        }).catch(function (e) { $('ares').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
      };
      var drawPicks = function () {
        $('apick').innerHTML = picks.length ? 'Adding: ' + picks.map(function (q, i) { return '<span style="display:inline-flex;align-items:center;gap:2px;border:1px solid #c7d2fe;background:#fff;border-radius:12px;padding:2px 4px 2px 8px;margin:2px">' + esc(q.label) + ' <button class="aunpick" data-i="' + i + '" style="border:0;background:none;cursor:pointer;font-size:15px;padding:0 4px" aria-label="Remove">×</button></span>'; }).join('') +
          (posN && picks.length > openN ? ' <span class="err">' + picks.length + ' picked, ' + openN + ' open</span>' : '') : '';
        Array.prototype.forEach.call(box.querySelectorAll('.aunpick'), function (u) { u.onclick = function () { picks.splice(+u.getAttribute('data-i'), 1); drawPicks(); }; });
        overWarn();
      };
      // Dec 29 (Nick): no second "Yes, overfill" tap. The Add button itself warns when the picks don't fit, and adds them.
      var overWarn = function () {
        var n = posN ? Math.max(picks.length, 1) - openN : 0, on = multi && n > 0, w = $('aowarn'), g = $('ago');
        if (w) { w.style.display = on ? '' : 'none'; w.textContent = openN ? 'Only ' + openN + ' open here. Adding ' + picks.length + ' overfills it by ' + n + '.' : 'This spot is full. Anyone you add goes over the count.'; }
        g.textContent = on ? 'Add and overfill' + (picks.length ? ' by ' + n : '') : 'Add';
        g.style.background = on ? '#b45309' : ''; g.style.borderColor = on ? '#b45309' : ''; g.style.color = on ? '#fff' : '';
      };
      if (multi) overWarn();
      $('aq').addEventListener('keydown', function (e) { if (e.key === 'Enter') search(); });
      $('aq').addEventListener('change', search);
    }
    if (needSpot) {
      var spotOpts = function (r) {
        var s = '<optgroup label="' + esc(r.name + ' · ' + r.day) + '">';
        r.stands.forEach(function (st) { if (st.canceled) return; st.positions.forEach(function (p) {
          var open = p.q - p.people.length;
          s += '<option value="' + esc(r.src + '\u0001' + r.date + '\u0001' + p.task) + '">' + esc((p.lead ? p.task.replace(/\)\s.*$/, ') Stand Lead') : p.task) + ' · ' + (open > 0 ? open + ' open' : 'full (you can overfill)')) + '</option>';   // Dec 16: admins may overfill
        }); });
        return s + '</optgroup>';
      };
      $('aspot').innerHTML = '<option value="">Move to…</option>' + spotOpts(ROSTER);   // this game: no extra calls
      $('aspot').insertAdjacentHTML('afterend', '<button class="btn sm" id="aother" style="margin-bottom:6px">Show other Hub games</button>');
      $('aother').onclick = function () {
        var ob = this; ob.disabled = true; ob.textContent = 'Loading other games…';
        call('adminHubGames', adminReq({})).then(function (g) {
          var games = g.games.filter(function (x) { return x.state !== 'past' && !(x.src === ROSTER.src && x.date === ROSTER.date); });
          return Promise.all(games.map(function (x) { return call('adminHubRoster', adminReq({ src: x.src, date: x.date })); }));
        }).then(function (rs) {
          var keep = $('aspot').value;
          $('aspot').insertAdjacentHTML('beforeend', rs.map(spotOpts).join(''));
          $('aspot').value = keep; ob.remove();
        }).catch(function (e) { ob.disabled = false; ob.textContent = 'Show other Hub games'; $('amsg').textContent = e.message; });
      };
    }
    $('ago').onclick = function () {
      var b = this, body = { op: op, note: $('anote').value };
      if (key) body.key = key;
      if (multi) { if (!picks.length) { $('amsg').textContent = 'Search for and tap at least one volunteer.'; return; } }
      else if (needPerson) { if (!pick.pid) { $('amsg').textContent = 'Search for and pick a volunteer.'; return; } body.pid = pick.pid; }
      if (op === 'add') { body.src = ROSTER.src; body.date = ROSTER.date; body.task = task; }
      if (needSpot) { var v = $('aspot').value; if (!v) { $('amsg').textContent = 'Pick where to move them.'; return; } v = v.split('\u0001'); body.src = v[0]; body.date = v[1]; body.task = v[2];
        if (v[0] === ROSTER.src && v[1] === ROSTER.date) {   // Dec 19 (Nick): moves on this game are tagged, not saved; Preview saves them all at once
          rosterStage({ kind: 'move', key: key, name: name, task: v[2], note: body.note, reason: $('arsn') ? $('arsn').value : '' });
          box.innerHTML = ''; rosterPanelDone(); return;
        } }
      if ($('acr')) body.credit = $('acr').value;
      body.ovLead = true;   // Dec 19 (Nick): admins skip the lead rule (the Hub logs it)
      if ($('arsn')) body.reason = $('arsn').value;
      if ($('alate')) body.late = $('alate').checked;
      b.disabled = true; b.textContent = 'Saving…'; $('amsg').textContent = '';
      if (multi) {   // one at a time, so each person gets their own checks; whoever fails stays picked with the reason
        var done = [], fails = [], i = 0;
        var next = function () {
          if (i >= picks.length) {
            if (!fails.length) return gameDone(done.join(' '));
            openN = Math.max(0, openN - done.length);   // the ones just added took these spots
            picks = fails.map(function (f) { return f.p; }); b.disabled = false; drawPicks(); homeC(true);
            $('amsg').innerHTML = (done.length ? '<span style="color:#1e7e34">' + esc(done.join(' ')) + '</span><br>' : '') + fails.map(function (f) { return esc(f.p.label + ': ' + f.e); }).join('<br>');
            if (fails.some(function (f) { return /Type a reason/.test(f.e); }) && $('arsn')) { $('arsn').style.display = ''; $('arsn').focus(); }
            var fulls = fails.filter(function (f) { return OVERFILL_RE.test(f.e); });   // Dec 16: full position -> ask to overfill
            if (fulls.length) askOverfill(fulls.length === 1 ? 'Yes, add ' + fulls[0].p.label + ' anyway' : 'Yes, overfill with these ' + fulls.length, function () {
              body.overfill = true; done = []; fails = []; i = 0; b.disabled = true; b.textContent = 'Saving…'; $('amsg').textContent = ''; next();
            });
            return;
          }
          var q = picks[i++], bq = Object.assign({}, body, { pid: q.pid });
          if (posN && done.length >= openN) bq.overfill = true;   // Dec 29: the button already said so; anyone who still fits is added normally
          b.textContent = 'Adding ' + i + ' of ' + picks.length + '…';
          call('adminHubDo', adminReq(bq)).then(function (r) { done.push(r.text); next(); })
            .catch(function (e) { if (/expired|sign in with google/i.test(e.message)) return adminFail(e); fails.push({ p: q, e: e.message }); next(); });
        };
        return next();
      }
      var send = function () {
        call('adminHubDo', adminReq(body)).then(function (r) { gameDone(r.text); })
          .catch(function (e) {
            b.disabled = false; b.textContent = { remove: 'Remove', move: 'Move', hand: 'Hand off', add: 'Add' }[op];
            if (/expired|sign in with google/i.test(e.message)) return adminFail(e);
            $('amsg').textContent = e.message;
            if (/Type a reason/.test(e.message) && $('arsn')) { $('arsn').style.display = ''; $('arsn').focus(); }
            if (OVERFILL_RE.test(e.message)) askOverfill('Yes, overfill', function () { body.overfill = true; b.disabled = true; b.textContent = 'Saving…'; $('amsg').textContent = ''; send(); });   // Dec 16
          });
      };
      send();
    };
    /** Dec 16: a full position. Shows the Hub's question with a confirm button under it; Cancel closes the panel as usual. */
    var askOverfill = function (label, go) {
      var m = $('amsg'); m.insertAdjacentHTML('beforeend', '<div style="margin-top:6px;padding:8px;border:1px solid #f59e0b;background:#fffbeb;color:#92400e;border-radius:8px">' +
        '<b>This spot is full.</b> Overfilling adds them on top of the spot count (it\'s logged).' +
        '<div style="margin-top:6px"><button class="btn sm" id="aover" style="background:#b45309;color:#fff;border-color:#b45309">' + esc(label) + '</button></div></div>');
      $('aover').onclick = function () { this.disabled = true; go(); };
    };
  }
  // ---------- admin: reach out to a game or a stand (Nov 12). Same group text as the stand lead's "Text everyone working",
  // opened on the admin's own phone. Nothing is sent by the Hub and nothing costs email budget.
  // Bigger group texts fail on many Android phones (MMS limit) and turn into reply-all storms. A function, not a var: the router above returns before a var here would be set.
  function groupMax() { return 20; }
  // digitsOf: the first number when several are on file ("812...; 317...").
  function digitsOf(p) { var d = String(p || '').split(/[;,\/]|\bor\b/)[0].replace(/\D/g, ''); if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1); return d.length >= 10 ? d : ''; }
  function smsHref(nums, body) {
    if (window.hubStandName) body = window.hubStandName(body);   // Dec 18 (79): stand numbers -> names in the text
    var ios = /iPhone|iPad|iPod/i.test(navigator.userAgent), list = nums.join(','), b = encodeURIComponent(body);
    if (nums.length > 1) return ios ? 'sms:/open?addresses=' + list + '&body=' + b : 'sms:' + list + '?body=' + b;
    return 'sms:' + list + (ios ? '&' : '?') + 'body=' + b;
  }
  function prettyPhone(d) { return '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6); }
  /** Unique numbers per stand, for the whole game, and for the leads. Canceled stands are left out. One number shared by a household is texted once. */
  function reachOf(r) {
    var out = { all: [], leads: [], byStand: {}, bySpot: {}, stands: [], noPhone: [] };
    r.stands.forEach(function (st) {
      if (st.canceled) return;
      var mine = [];
      st.positions.forEach(function (p) { p.people.forEach(function (x) {
        var n = digitsOf(x.phone);
        if (!n) { out.noPhone.push(x.name + ' (' + st.code + ')'); return; }
        if (mine.indexOf(n) < 0) mine.push(n);
        if (x.spot) { var sk = st.code + '|' + x.spot, sl = out.bySpot[sk] || (out.bySpot[sk] = []); if (sl.indexOf(n) < 0) sl.push(n); }   // Dec 10 (75)
        if (out.all.indexOf(n) < 0) out.all.push(n);
        if (p.lead && out.leads.indexOf(n) < 0) out.leads.push(n);
      }); });
      out.byStand[st.code] = mine;
      if (mine.length) out.stands.push(st.code);
    });
    // Whole game too big for one group text: groups of whole stands, each at most groupMax() numbers (a bigger stand goes alone).
    out.batches = [];
    var cur = null;
    out.stands.forEach(function (c) {
      var add = out.byStand[c].filter(function (n) { return !cur || cur.nums.indexOf(n) < 0; });
      if (!cur || cur.nums.length + add.length > groupMax()) { cur = { stands: [], nums: [] }; out.batches.push(cur); add = out.byStand[c].slice(); }
      cur.stands.push(c); add.forEach(function (n) { if (cur.nums.indexOf(n) < 0) cur.nums.push(n); });
    });
    return out;
  }
  function reachIntro(r, stand) {
    var me = String((adminSess() || {}).name || '').trim();   // Nov 20: full name, so replies from unsaved numbers say who
    return 'Hi, this is ' + (me || 'the IU concessions team') + ' with the Edgewood volunteers, about ' + r.name + ' on ' + r.day + (stand ? ' (stand ' + stand + ')' : '') + '. ';
  }
  function reachCard(rc, r, scope) {
    scope = scope || 'this game';
    if (!rc.all.length) return '<div class="card"><h2>Reach out</h2><p class="muted small">No phone numbers on this game yet.</p></div>';
    var o = '<div class="card"><h2>Reach out</h2><div style="display:flex;gap:6px;flex-wrap:wrap">';
    if (rc.all.length <= groupMax()) o += '<a class="btn primary sm rtxt" href="#" data-all="1">Text everyone at ' + scope + ' (' + rc.all.length + ')</a>';
    else rc.batches.forEach(function (b, i) {
      o += '<a class="btn primary sm rtxt" href="#" data-batch="' + i + '">Text group ' + (i + 1) + ' of ' + rc.batches.length + ': ' + esc(b.stands.join(', ')) + ' (' + b.nums.length + ')</a>';
    });
    if (rc.leads.length) o += '<a class="btn sm rtxt" href="#" data-leads="1">Text the stand leads (' + rc.leads.length + ')</a>';
    o += '<button class="btn sm" id="rcopy">Copy all ' + rc.all.length + ' numbers</button></div>';
    o += '<p class="small muted">Opens a group text on this phone with a short intro; type the rest. Everyone in a group text sees each other\'s numbers.' +
      (rc.all.length > groupMax() ? ' Over ' + groupMax() + ' people, it is split into groups of whole stands, because big group texts fail on many phones.' : '') + '</p>';
    if (rc.noPhone.length) o += '<p class="small err">No phone on file: ' + rc.noPhone.map(esc).join(', ') + '</p>';
    return o + '<p class="small" id="rcmsg"></p></div>';
  }
  function wireReach(rc, r) {
    Array.prototype.forEach.call(root.querySelectorAll('.rtxt'), function (a) {
      a.addEventListener('click', function () {
        var st = a.getAttribute('data-stand'), b = a.getAttribute('data-batch'), nums, intro;
        var spt = a.getAttribute('data-spot');
        if (st && spt) { nums = rc.bySpot[st + '|' + spt] || []; intro = reachIntro(r, st) + 'Your spot: ' + spt + '. '; }   // Dec 10 (75)
        else if (st) { nums = rc.byStand[st]; intro = reachIntro(r, st); }
        else if (b != null) { nums = rc.batches[+b].nums; intro = reachIntro(r, ''); }
        else if (a.getAttribute('data-leads')) { nums = rc.leads; intro = reachIntro(r, '').replace(/\. $/, '. To the stand leads: '); }
        else { nums = rc.all; intro = reachIntro(r, ''); }
        a.href = smsHref(nums, intro);   // set on tap, like the stand page, so the intro uses the signed-in admin
      });
    });
    var cb = document.getElementById('rcopy');
    if (cb) cb.onclick = function () {
      var txt = rc.all.map(prettyPhone).join(', '), m = document.getElementById('rcmsg');
      var done = function () { m.textContent = 'Copied ' + rc.all.length + ' numbers.'; m.style.color = '#1e7e34'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { m.textContent = txt; });
      else m.textContent = txt;
    };
  }
  function standOf(task) { var m = String(task || '').match(/^\(([^)]+)\)/); return m ? m[1] : ''; }
  // ---------- volunteer directory (section 26 on the Hub). Admins, plus Lists › Directory access. Google sign-in only. Read only.
  function dirSess() { var a = adminSess(); if (a) return a; var x = store(DIR); return x && x.session && x.expires > Date.now() ? x : null; }
  function dirStart(note) {
    state.page = 'Directory';
    if (dirSess()) return dirView();
    var cid = window.HUB_GOOGLE_CLIENT_ID;
    h(header('', false) + '<div class="card"><h2>Volunteer directory</h2><p class="muted">For chairs and admins. Sign in with the Google account on the Directory access list.</p>' +
      (note ? '<p class="err">' + esc(note) + '</p>' : '') + (cid ? '<div id="gbtn"></div>' : '<p class="err">Sign-in is not set up yet.</p>') +
      '<p class="err" id="msg"></p><button class="btn" id="cancelDir">Cancel</button></div>' + footer());
    wireHeader();
    on('#cancelDir', 'click', function () { history.replaceState(null, '', location.pathname); state.data ? renderHome(state.data, false) : home(); });
    if (!cid) return;
    gsi('gbtn', function (cred) {
      spinner('Signing you in with Google…');
      call('dirGoogle', { credential: cred }).then(function (a) { store(DIR, a); dirView(); }).catch(function (e) { dirStart(e.message); });
    });
  }
  function dirView() {
    var s = dirSess(); if (!s) return dirStart();
    state.page = 'Directory'; spinner('Loading the directory…');
    memoCall('directory', { adminSession: s.session }, '', 30 * 60000).then(function (r) { state.dir = r; state.dirF = state.dirF || {}; dirRender(); })
      .catch(function (e) {
        if (/expired|sign in with google/i.test(e.message)) { try { localStorage.removeItem(DIR); } catch (x) {} if (!adminSess()) return dirStart('Your sign-in expired. Sign in again.'); return adminFail(e); }
        h(dirBar() + '<div class="card"><p class="err">' + esc(e.message) + '</p></div>' + footer()); wireDirBar();
      });
  }
  function dirBar() {
    if (adminSess()) { state.admin = true; return adminBar(); }
    var a = dirSess() || {};
    return '<header class="adminhdr"><div><div class="title">Volunteer directory</div><div class="sub">' + esc(a.name || '') + ' · every open is logged</div></div>' +
      '<div class="pills"><a class="pill" href="' + location.pathname + '" style="text-decoration:none">My dashboard</a><button class="pill" id="diro">Sign out</button></div></header>';
  }
  function wireDirBar() {
    if (adminSess()) return wireAdminBar();
    on('#diro', 'click', function () {
      var a = store(DIR); try { localStorage.removeItem(DIR); } catch (x) {}
      if (a && a.session) call('adminSignOut', { adminSession: a.session }).catch(function () {});
      history.replaceState(null, '', location.pathname); state.data ? renderHome(state.data, false) : home();
    });
  }
  function dirProgs(x) { return String(x.programs || '').split(/\s*[;,]\s*/).filter(String); }
  function dirRender() {
    var r = state.dir, f = state.dirF, progs = {};
    r.people.forEach(function (x) { dirProgs(x).forEach(function (g) { progs[g] = 1; }); });
    var opt = function (v, t, cur) { return '<option value="' + esc(v) + '"' + (cur === v ? ' selected' : '') + '>' + esc(t) + '</option>'; };
    var sel = 'style="width:auto;display:inline-block;margin:4px 6px 4px 0;padding:8px"';
    h(dirBar() + '<div class="card wide"><h2>Volunteer directory</h2>' +
      '<p class="small muted">Active volunteers only. Minors show their parent or guardian contact. Every open is logged.</p>' +
      '<input id="dq" placeholder="Search name, email, phone, student or parent" value="' + esc(f.q || '') + '">' +
      '<div><select id="dprog" ' + sel + '>' + opt('', 'All programs', f.prog || '') + Object.keys(progs).sort().map(function (g) { return opt(g, g, f.prog || ''); }).join('') + '</select>' +
      '<select id="dminor" ' + sel + '>' + opt('', 'Adults and minors', f.minor || '') + opt('adult', 'Adults only', f.minor || '') + opt('minor', 'Minors only', f.minor || '') + '</select>' +
      '<select id="dpw" ' + sel + '>' + opt('', 'Any paperwork', f.pw || '') + opt('ready', 'Paperwork ready', f.pw || '') + opt('missing', 'Paperwork missing', f.pw || '') + opt('permit', 'Permit missing', f.pw || '') + '</select>' +
      '<select id="dshift" ' + sel + '>' + opt('', 'Any shifts', f.shift || '') + opt('yes', 'Has an upcoming shift', f.shift || '') + opt('no', 'No upcoming shift', f.shift || '') + '</select>' +
      '<label class="small" style="white-space:nowrap"><input type="checkbox" id="dgaps" style="width:auto;margin-right:4px"' + (f.gaps ? ' checked' : '') + '>Missing contact info</label></div>' +
      '<p class="small muted" id="dcount"></p><div id="dlist" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:10px"></div></div>' + footer());
    wireDirBar();
    var upd = function () {
      f.q = document.getElementById('dq').value; f.prog = document.getElementById('dprog').value; f.minor = document.getElementById('dminor').value;
      f.pw = document.getElementById('dpw').value; f.shift = document.getElementById('dshift').value; f.gaps = document.getElementById('dgaps').checked;
      dirList();
    };
    on('#dq', 'input', upd); on('#dprog,#dminor,#dpw,#dshift,#dgaps', 'change', upd);
    dirList();
  }
  function dirList() {
    var r = state.dir, f = state.dirF, q = String(f.q || '').toLowerCase().trim(), qd = q.replace(/\D/g, '');
    var list = r.people.filter(function (x) {
      if (f.prog && dirProgs(x).indexOf(f.prog) < 0) return false;
      if (f.minor === 'adult' && x.minor) return false;
      if (f.minor === 'minor' && !x.minor) return false;
      if (f.pw === 'ready' && x.missing.length) return false;
      if (f.pw === 'missing' && !x.missing.length) return false;
      if (f.pw === 'permit' && !x.permit.length) return false;
      if (f.shift === 'yes' && !x.next) return false;
      if (f.shift === 'no' && x.next) return false;
      if (f.gaps && !x.gaps.length) return false;
      if (!q) return true;
      var hay = [x.first, x.last, x.email, x.parent, x.students, x.programs].join(' ').toLowerCase();
      if (q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; })) return true;
      return qd.length >= 4 && String((x.phone || '') + ' ' + (x.parentPhone || '')).replace(/\D/g, '').indexOf(qd) >= 0;
    });
    document.getElementById('dcount').textContent = list.length + ' of ' + r.people.length + ' active volunteers';
    // Call / Text buttons like the call tree: Call solid navy, Text outlined, greyed out when there's no number
    var dme = (dirSess() || {}).name || '';
    var acts = function (p, email, body) {
      var t = telLink(p), m = telLink(p, 'sms', body);
      return '<div class="dacts"><a href="' + (t || '#') + '"' + (t ? '' : ' class="off"') + '>Call</a>' +
        '<a href="' + (m || '#') + '" class="light' + (m ? '' : ' off') + '">Text</a>' +
        (email ? '<a href="mailto:' + esc(email) + '" class="light">Email</a>' : '') + '</div>';
    };
    document.getElementById('dlist').innerHTML = list.length ? list.map(function (x) {
      var contact = x.minor
        ? '<div class="small"><b>Parent:</b> ' + (x.parent ? esc(x.parent) : '<span class="muted">not on file</span>') + (x.parentPhone ? ' · ' + esc(x.parentPhone) : ' · <span class="muted">no phone</span>') + '</div>'
        : '<div class="small">' + (x.phone ? esc(x.phone) : '<span class="muted">No phone</span>') + (x.email ? ' · ' + esc(x.email) : '') + '</div>';
      var buttons = x.minor ? acts(x.parentPhone, '', hiText(x.parent, dme, ' with the Edgewood volunteers, about ' + x.first + ' ' + x.last))
        : acts(x.phone, x.email, hiText(x.first + ' ' + x.last, dme, ' with the Edgewood volunteers'));
      var pw = x.missing.length ? '<div class="small" style="color:#b45309">⚠ Missing: ' + esc(x.missing.join(', ')) + '</div>' : '<div class="small" style="color:#15803d">✓ Paperwork ready</div>';
      var permit = x.permit.length ? '<div class="small muted">Permit spots: missing ' + esc(x.permit.join(', ')) + '</div>' : '';
      var nx = x.next ? '<div class="small"><b>Next:</b> ' + esc(x.next.date) + ' · ' + esc(x.next.event) + (x.next.task ? ' · ' + esc(x.next.task) : '') + '</div>' : '<div class="small muted">No upcoming shift</div>';
      var gaps = x.gaps.length ? '<div class="small muted">Needs: ' + esc(x.gaps.join(', ')) + '</div>' : '';
      return '<div style="border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px;background:#fff">' +
        '<div><b>' + esc(x.first + ' ' + x.last) + '</b>' + (x.minor ? ' <span style="background:#fef3c7;color:#92400e;font-size:11px;font-weight:700;padding:1px 6px;border-radius:6px">MINOR</span>' : '') + '</div>' +
        '<div class="small muted">' + (x.programs ? esc(x.programs) : 'No program') + (x.students ? ' · Student: ' + esc(x.students) : '') + '</div>' +
        contact + pw + permit + nx + gaps + buttons +
        (r.admin && adminSess() ? '<button class="btn sm dopen" data-id="' + esc(x.id) + '" style="margin-top:6px">Open in admin</button>' : '') + '</div>';
    }).join('') : '<p class="muted">Nobody matches these filters.</p>';
    on('.dopen', 'click', function () { state.admin = true; adminView(this.getAttribute('data-id')); });
  }

  function adminView(pid) {
    adminUrl({ p: pid });
    spinner('Loading volunteer…');
    var tools = TOOLS ? Promise.resolve(TOOLS) : call('adminTools', adminReq({})).then(function (r) { TOOLS = r; adminLevelSet(r); return r; }).catch(function () { return null; });
    Promise.all([memoCall('adminView', adminReq({ personId: pid }), pid), tools]).then(function (x) { var d = x[0]; state.adminData = d; renderHome(d, true); }).catch(adminFail);
  }
  function adminCard(d) {
    var a = d.adminView || {};
    return '<div class="card admincard wide"><div class="big">' + esc(a.name) + ' <a href="#" class="memore small" style="font-size:12px;font-weight:400">Refresh</a></div>' +
      '<div class="small">' + esc(a.email) + '</div>' +
      '<div class="small">' + (a.phone ? '<a href="' + telLink(a.phone) + '">' + esc(a.phone) + '</a>' : '<span class="muted">no phone</span>') + (a.parentPhone ? ' · parent ' + esc(a.parentPhone) : '') + '</div>' +
      '<div class="small">Status: <b>' + esc(a.status) + '</b>' + (a.inactiveReason ? ' — ' + esc(a.inactiveReason) : '') + '</div>' +
      '<div class="small muted">Shirt ' + esc(a.shirt || '—') + ' · Groups ' + esc(a.groups || '—') + ' · Students ' + esc(a.students || '—') + '</div>' +
      (a.actInfo ? '<a class="btn" href="' + esc(toSite(a.actInfo)) + '">Update their info / paperwork (as admin)</a>' : '') +
      '<div class="small muted">Admin links work while you\'re signed in. Anything you submit is stamped "Admin – your name".</div></div>' + toolPersonCard(a);
  }
})();
