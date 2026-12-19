/* Edgewood Volunteer Hub – stand names (Dec 17, 2026).
 * Copyright (c) 2026 NE Prints & Design, LLC. All rights reserved.
 * Stands have permanent numbers (S1042) inside the Hub; people see their names (1W, Grab & Go). Every Hub answer carries
 * _sl { S1042: '1W' } for the numbers in it. This script keeps that map and swaps the numbers for names in what's SHOWN:
 * text, and the title / placeholder / aria-label / sms: and mailto: links. Never data-* attributes, input values or anything
 * sent back to the Hub, so every key the pages use stays the real number. Loaded by index.html and by Hub-built pages. */
(function () {
  'use strict';
  var W = window, M = W.HUB_SL_MAP || (W.HUB_SL_MAP = {});
  var RE = /\bS\d{4,5}\b/g, TEST = /\bS\d{4,5}\b/;
  function add(m) { var n = 0; if (m && typeof m === 'object') for (var k in m) if (Object.prototype.hasOwnProperty.call(m, k) && /^S\d{4,5}$/.test(k) && M[k] !== String(m[k])) { M[k] = String(m[k]); n++; } return n; }
  function fix(s) { return s.replace(RE, function (id) { return Object.prototype.hasOwnProperty.call(M, id) ? M[id] : id; }); }
  var ATTRS = ['title', 'placeholder', 'aria-label'];
  function skip(el) { var t = el && el.nodeName; return t === 'SCRIPT' || t === 'STYLE' || t === 'TEXTAREA' || (el && el.isContentEditable); }
  function fixEl(el) {
    for (var i = 0; i < ATTRS.length; i++) { var v = el.getAttribute(ATTRS[i]); if (v && TEST.test(v)) { var f = fix(v); if (f !== v) el.setAttribute(ATTRS[i], f); } }
    if (el.nodeName === 'A') { var h = el.getAttribute('href'); if (h && /^(sms|mailto):/i.test(h)) {
      var d = h; try { d = decodeURIComponent(h); } catch (e) {}
      if (TEST.test(d)) { var f2 = fix(d); if (f2 !== d) { var q = f2.indexOf('?'); el.setAttribute('href', q < 0 ? f2 : f2.slice(0, q + 1) + f2.slice(q + 1).replace(/(body|subject)=([^&]*)/gi, function (m, k, v) { return k + '=' + encodeURIComponent(v); })); } }
    } }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!skip(root.parentNode) && TEST.test(root.nodeValue)) { var f = fix(root.nodeValue); if (f !== root.nodeValue) root.nodeValue = f; } return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (skip(root)) return; fixEl(root); }
    var tw = document.createTreeWalker(root, 5 /* elements + text */, null), n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) { if (!skip(n.parentNode) && TEST.test(n.nodeValue)) { var f3 = fix(n.nodeValue); if (f3 !== n.nodeValue) n.nodeValue = f3; } }
      else if (!skip(n)) fixEl(n);
    }
  }
  function all() { walk(document.body || document.documentElement); try { if (TEST.test(document.title)) document.title = fix(document.title); } catch (e) {} }
  W.hubStandLabels = function (m) { if (add(m)) all(); };   // pages may call this with a map
  W.hubStandName = function (s) { return fix(String(s == null ? '' : s)); };

  // Every Hub answer: merge its _sl before the page reads it (so the page draws once, already with names).
  if (!W.__hubSLFetch && W.fetch) {
    W.__hubSLFetch = true;
    var f0 = W.fetch;
    W.fetch = function () {
      return f0.apply(this, arguments).then(function (r) {
        try {
          return r.clone().text().then(function (t) {
            if (t && t.charAt(0) === '{' && t.indexOf('"_sl"') > 0) { try { var j = JSON.parse(t); if (j && j._sl && add(j._sl)) setTimeout(all, 0); } catch (e) {} }
            return r;
          }, function () { return r; });
        } catch (e) { return r; }
      });
    };
  }
  function observe() {
    var root = document.documentElement; if (!root || root.__hubSL) return;   // a Hub page drawn with document.open() gets a new root: watch that one
    root.__hubSL = true;
    new MutationObserver(function (list) {
      if (!Object.keys(M).length) return;
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'characterData') walk(m.target);
        else if (m.type === 'attributes') { if (m.target.nodeType === 1 && !skip(m.target)) fixEl(m.target); }
        else for (var k = 0; k < m.addedNodes.length; k++) walk(m.addedNodes[k]);
      }
    }).observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label', 'href'] });
  }
  add(W.HUB_SL);
  observe();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
})();
