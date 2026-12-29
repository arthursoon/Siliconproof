// SiliconProof: shared site script (every page).
// Menu, term tooltips, the "Verify a Lot" modal, copy buttons, card effects and small helpers.
(function () {
  "use strict";

  // Closed tab panels wait in a <template>, so the page never shows all of them stacked.
  document.querySelectorAll("template[data-panel]").forEach(function (t) { t.replaceWith(t.content); });

  // Films: one large play button, then the browser's own controls.
  document.querySelectorAll("[data-film]").forEach(function (film) {
    var video = film.querySelector("video");
    video.controls = false;
    film.querySelector("[data-film-play]").addEventListener("click", function () {
      video.focus();
      var started = video.play();
      if (started) started.catch(function () {});
    });
    video.addEventListener("play", function () { video.controls = true; film.classList.add("is-started"); });
  });

  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function reducedMotion() { return !!(reduceQuery && reduceQuery.matches); }

  /* ---- Helpers shared with the demos and explorer ---------------------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(n) { return Number(n).toLocaleString("en-US"); }
  function short(h, a, b) { a = a || 8; b = b || 6; return h && h.length > a + b + 1 ? h.slice(0, a) + "…" + h.slice(-b) : h; }
  function ago(t) {
    var s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 60) return s + (s === 1 ? " sec ago" : " secs ago");
    var m = Math.floor(s / 60);
    if (m < 60) return m + (m === 1 ? " min ago" : " mins ago");
    var h = Math.floor(m / 60);
    if (h < 24) return h + (h === 1 ? " hr ago" : " hrs ago");
    var d = Math.floor(h / 24);
    return d + (d === 1 ? " day ago" : " days ago");
  }
  var STATUS_CLASS = {
    "Verified": "badge-verified", "Flagged": "badge-flagged", "Blocked": "badge-blocked",
    "Scrapped": "badge-blocked", "Awaiting test": "badge-pending"
  };
  function statusBadge(s) { return '<span class="badge ' + (STATUS_CLASS[s] || "badge-planned") + '">' + esc(s) + "</span>"; }
  function qtyText(q) { return num(q) + (q === 1 ? " chip" : " pcs"); }

  function copyBtn(text) { return '<button type="button" class="scan-copy" data-copy="' + esc(text) + '" aria-label="Copy to clipboard"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path class="i-copy" d="M5.500 5.500V3A1 1 0 0 1 6.500 2H13a1 1 0 0 1 1 1v6.500a1 1 0 0 1-1 1h-2.500M3 5.500h6.500a1 1 0 0 1 1 1V13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6.500a1 1 0 0 1 1-1z"/><path class="i-done" d="M3 8.500l3.200 3.200L13 4.800"/></svg></button>'; }

  // Build the simulated network on first use (it takes a moment), then run cb.
  function withChain(cb) {
    var C = window.SPChain;
    if (!C) return;
    if (C.isBooted()) { cb(C); return; }
    setTimeout(function () { C.boot(); cb(C); }, 30);
  }

  /* ---- Nav toggle ------------------------------------------------------ */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ---- Count-up numbers (simulated network) ------------------------ */
  function countUp(el, target, opts) {
    opts = opts || {};
    var prefix = el.getAttribute("data-prefix") || "";
    var suffix = el.getAttribute("data-suffix") || "";
    var fmt = function (v) { return prefix + num(Math.round(v)) + suffix; };
    if (reducedMotion() || opts.instant) { el.textContent = fmt(target); return; }
    var from = opts.from || 0, t0 = performance.now(), dur = opts.duration || 1200;
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      el.textContent = fmt(from + (target - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---- Term tooltips ---------------------------------------------------- */
  var GLOSSARY = {
    "hash": "A short fingerprint of a file. Change one character and the fingerprint changes completely.",
    "sha-256": "The fingerprint method we use for lab reports. Only the fingerprint goes on-chain, never the report.",
    "smart contract": "Code on the blockchain that applies the rules to every lot, the same way every time.",
    "sub-lot": "A smaller lot split off a parent lot. It keeps the parent's full history.",
    "permissioned blockchain": "A shared ledger that only vetted companies can write to. Nobody can quietly edit old records.",
    "api": "A connection that lets your own software talk to SiliconProof, with no manual typing.",
    "as6081": "SAE standard that distributors follow to avoid buying and selling counterfeit parts.",
    "as6171": "SAE standard listing the test methods labs use to detect suspect counterfeit parts.",
    "chain of custody": "The unbroken record of who held a lot, from registration to today.",
    "seal": "A numbered tamper-evident seal on the lot's packaging. A different seal at handover means it was opened.",
    "accredited lab": "An independent test lab certified to run counterfeit-detection tests."
  };
  var tip = document.createElement("div");
  tip.id = "sp-tip";
  tip.className = "tip";
  tip.setAttribute("role", "tooltip");
  tip.hidden = true;
  document.body.appendChild(tip);
  var tipFor = null;

  function tipText(el) {
    return el.getAttribute("data-tip") || GLOSSARY[(el.getAttribute("data-term") || el.textContent).trim().toLowerCase()] || "";
  }
  function showTip(el) {
    var text = tipText(el);
    if (!text) return;
    tipFor = el;
    tip.innerHTML = "<strong>" + esc(el.getAttribute("data-term") ? el.textContent.trim() : "") + "</strong>" + esc(text);
    if (!el.getAttribute("data-term")) tip.innerHTML = esc(text);
    // A modal dialog sits in the top layer, so the tooltip must live inside it.
    var host = el.closest("dialog[open]") || document.body;
    if (tip.parentNode !== host) host.appendChild(tip);
    tip.hidden = false;
    el.setAttribute("aria-describedby", "sp-tip");
    el.setAttribute("aria-expanded", "true");
    var r = el.getBoundingClientRect();
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var x = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    var below = r.bottom + h + 12 < window.innerHeight;
    tip.style.left = x + "px";
    tip.style.top = (below ? r.bottom + 8 : r.top - h - 8) + "px";
    tip.classList.toggle("above", !below);
  }
  function hideTip() {
    if (!tipFor) return;
    tipFor.removeAttribute("aria-describedby");
    tipFor.setAttribute("aria-expanded", "false");
    tipFor = null;
    tip.hidden = true;
  }
  document.addEventListener("mouseover", function (e) {
    var t = e.target.closest && e.target.closest(".term");
    if (t && t !== tipFor) showTip(t);
  });
  document.addEventListener("mouseout", function (e) {
    var t = e.target.closest && e.target.closest(".term");
    if (t && t === tipFor && !t.contains(e.relatedTarget)) hideTip();
  });
  document.addEventListener("focusin", function (e) { if (e.target.classList && e.target.classList.contains("term")) showTip(e.target); });
  document.addEventListener("focusout", function (e) { if (e.target === tipFor) hideTip(); });
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".term");
    if (t) { e.preventDefault(); showTip(t); return; }
    if (tipFor && !tip.contains(e.target)) hideTip();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hideTip(); });
  window.addEventListener("scroll", function () { if (tipFor) showTip(tipFor); }, { passive: true });

  /* ---- "Verify a Lot" modal (Sepolia records, js/sepolia.js) --------------- */
  var dialog = document.getElementById("verify-dialog");
  if (dialog) {
    var field = dialog.querySelector("input"), result = dialog.querySelector(".verify-result");
    var lookUp = function (q) {
      q = q.trim();
      if (!q) return;
      field.value = q.toUpperCase();
      if (window.SPSepolia) window.SPSepolia.renderRecord(result, q);
    };
    document.addEventListener("click", function (e) {
      if (e.target.closest("[data-verify]")) { dialog.showModal(); field.focus(); }
    });
    dialog.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); lookUp(field.value); });
    dialog.addEventListener("click", function (e) {
      var sample = e.target.closest("[data-lot]");
      if (sample) lookUp(sample.getAttribute("data-lot"));
      if (e.target === dialog || e.target.closest(".dialog-close") || e.target.closest("a[href]:not([target])")) dialog.close();
    });
  }

  /* ---- Copy buttons ------------------------------------------------------- */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".scan-copy");
    if (!btn || !navigator.clipboard) return;
    navigator.clipboard.writeText(btn.getAttribute("data-copy")).then(function () {
      btn.classList.add("is-done"); btn.setAttribute("aria-label", "Copied");
      setTimeout(function () { btn.classList.remove("is-done"); btn.setAttribute("aria-label", "Copy to clipboard"); }, 1500);
    }, function () {});
  });

  /* ---- Cards: pointer glow and scroll reveal -------------------------------- */
  document.addEventListener("pointermove", function (e) {
    var card = e.pointerType === "mouse" && e.target.closest && e.target.closest(".card");
    if (!card) return;
    var r = card.getBoundingClientRect();
    card.style.setProperty("--mx", e.clientX - r.left + "px");
    card.style.setProperty("--my", e.clientY - r.top + "px");
  }, { passive: true });
  // Sections only slide into place. They are never hidden, so a slow script or a
  // full-page capture cannot leave a blank gap.
  var waiting = reducedMotion() ? [] : Array.prototype.filter.call(document.querySelectorAll("[data-reveal]"), function (el) {
    return el.getBoundingClientRect().top > window.innerHeight && el.classList.add("will-reveal") === undefined;
  });
  function reveal(all) {
    waiting = waiting.filter(function (el) {
      if (all !== true && el.getBoundingClientRect().top > window.innerHeight * .94) return true;
      el.classList.remove("will-reveal");
      return false;
    });
  }
  window.addEventListener("scroll", reveal, { passive: true });
  window.addEventListener("resize", reveal);
  window.addEventListener("beforeprint", function () { reveal(true); });

  /* ---- Architecture wires: one pulse along each wire when it comes into view ---- */
  try {
    if (!reducedMotion() && "IntersectionObserver" in window) {
      document.querySelectorAll(".stack-wire").forEach(function (w) {
        new IntersectionObserver(function (e, o) {
          if (e[0].isIntersecting) { w.classList.add("is-flowing"); o.disconnect(); }
        }, { rootMargin: "0px 0px -10% 0px" }).observe(w);
      });
    }
  } catch (err) {}

  /* ---- Alert inbox storage (simulated network) ------------------------ */
  var KEY = "sp-demo-alerts";
  function loadAlerts() { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function saveAlerts(list) { try { sessionStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} document.dispatchEvent(new CustomEvent("sp-alerts")); }
  function addAlerts(items) { saveAlerts(loadAlerts().concat(items.map(function (a) { a.time = a.time || Date.now(); return a; })).slice(-30)); }
  function clearAlerts() { saveAlerts([]); }

  window.SPUI = {
    esc: esc, num: num, short: short, ago: ago, qtyText: qtyText,
    statusBadge: statusBadge, reducedMotion: reducedMotion,
    withChain: withChain,
    countUp: countUp, addAlerts: addAlerts, clearAlerts: clearAlerts, loadAlerts: loadAlerts,
    copyBtn: copyBtn
  };
})();
