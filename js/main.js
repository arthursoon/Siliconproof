// SiliconProof: shared site script (every page).
// Scroll progress bar, fade-in sections, count-up numbers, term tooltips,
// the "Verify a lot" modal, the alerts bell and smooth page transitions.
// Lot data comes from window.SPChain (js/chain.js), built only when needed.
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.remove("no-js");
  doc.classList.add("js");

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
  function demoTag() { return '<span class="demo-tag">Demo – simulated data</span>'; }
  function qtyText(q) { return num(q) + (q === 1 ? " chip" : " pcs"); }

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

  /* ---- Scroll progress bar --------------------------------------------- */
  var bar = document.querySelector(".scroll-progress span");
  if (bar) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var max = doc.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ")";
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---- Fade-in sections and count-up numbers --------------------------- */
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

  var revealEls = Array.prototype.slice.call(document.querySelectorAll("main > section, .reveal"));
  var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));
  revealEls.forEach(function (el) { el.classList.add("reveal"); });
  function seen(el) {
    if (el.hasAttribute("data-count") && !el.dataset.counted) {
      el.dataset.counted = "1";
      countUp(el, parseFloat(el.getAttribute("data-count")));
    } else {
      el.classList.add("in");
    }
  }
  if ("IntersectionObserver" in window && !reducedMotion()) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { seen(e.target); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    revealEls.concat(counters).forEach(function (el) { io.observe(el); });
  } else {
    revealEls.concat(counters).forEach(seen);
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

  /* ---- Lot result card (Verify a lot) ---------------------------------- */
  function nameOf(C, addr) { return C.entities[addr] ? C.entities[addr].name : short(addr, 10, 6); }
  function eventLine(C, t) {
    var a = {};
    t.args.forEach(function (p) { a[p[0]] = p[1]; });
    var from = esc(nameOf(C, t.from)), to = t.to ? esc(nameOf(C, t.to)) : "";
    switch (t.type) {
      case "RegisterLot": return ["reg", "Registered by " + from + ", " + qtyText(a.qty)];
      case "LabAttest": return [a.pass ? "ok" : "bad", (a.pass ? "Lab test passed" : "Lab test failed") + " · " + from];
      case "Transfer": return t.ok ? ["move", "Sealed transfer: " + from + " → " + to] : ["bad", "Rejected: " + esc(t.reason)];
      case "Split": return ["split", "Split off " + t.children.map(function (c) { return c + " (" + qtyText(C.lots[c].regQty) + ")"; }).join(", ")];
      case "Scrap": return ["bad", "Scrapped by " + from];
      case "Flag": return ["warn", "Flagged by " + from + ": " + esc(a.reason)];
    }
    return ["reg", esc(t.type)];
  }
  var STATUS_LINE = {
    "Verified": "Valid accredited-lab evidence and an unbroken chain of custody.",
    "Flagged": "Something didn’t match. A lab re-test is needed before it can move.",
    "Blocked": "Failed its lab test. Transfers are blocked.",
    "Scrapped": "Scrapped by its owner. Resale is blocked.",
    "Awaiting test": "Registered. Waiting for an accredited lab test."
  };
  function lotCard(C, lot, opts) {
    opts = opts || {};
    var href = (opts.explorerHref || "explorer.html") + "#lot/" + lot.id;
    var hist = C.lotHistory(lot);
    return '<article class="lot-card">' +
      '<header class="lot-card-head"><span class="mono lot-card-id">' + esc(lot.id) + "</span>" + statusBadge(lot.status) + demoTag() + "</header>" +
      '<p class="lot-card-line">' + STATUS_LINE[lot.status] + "</p>" +
      '<dl class="lot-card-grid">' +
      "<div><dt>Owner</dt><dd>" + esc(nameOf(C, lot.owner)) + "</dd></div>" +
      "<div><dt>Quantity</dt><dd>" + qtyText(lot.qty) + "</dd></div>" +
      "<div><dt>Lab</dt><dd>" + (lot.lab ? esc(nameOf(C, lot.lab)) : "Not tested yet") + "</dd></div>" +
      '<div><dt>Report <button type="button" class="term" data-term="hash">hash</button></dt><dd class="mono">' + (lot.report ? short(lot.report, 10, 6) : "—") + "</dd></div>" +
      "</dl>" +
      '<ol class="mini-timeline" aria-label="Custody timeline">' + hist.map(function (t) {
        var ev = eventLine(C, t);
        return '<li class="ev-' + ev[0] + '"><span>' + ev[1] + '</span><time>' + ago(t.time) + "</time></li>";
      }).join("") + "</ol>" +
      '<a class="lot-card-link" href="' + href + '">Open in Explorer →</a>' +
      "</article>";
  }
  function notFound(q) {
    return '<p class="lot-card-empty">No lot called <span class="mono">' + esc(q) + "</span> on the demo network. Try LOT-A7.</p>";
  }
  function renderVerify(box, q, opts) {
    box.innerHTML = '<p class="muted">Checking the demo network…</p>';
    withChain(function (C) {
      var lot = C.findLot(q);
      box.innerHTML = lot ? lotCard(C, lot, opts) : notFound(q);
    });
  }

  /* ---- "Verify a lot" modal ---------------------------------------------- */
  var dialog = document.getElementById("verify-dialog");
  function openVerify(q) {
    if (!dialog) return;
    if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
    var input = dialog.querySelector("input");
    if (q) { input.value = q; renderVerify(dialog.querySelector(".verify-result"), q, verifyOpts()); }
    input.focus();
  }
  function verifyOpts() { return { explorerHref: document.body.getAttribute("data-page") === "explorer" ? "" : "explorer.html" }; }
  if (dialog) {
    document.addEventListener("click", function (e) {
      var o = e.target.closest && e.target.closest("[data-verify]");
      if (o) { e.preventDefault(); openVerify(o.getAttribute("data-verify") || ""); }
    });
    dialog.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var q = dialog.querySelector("input").value.trim();
      if (q) renderVerify(dialog.querySelector(".verify-result"), q, verifyOpts());
    });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();                // backdrop click
      var chip = e.target.closest && e.target.closest("[data-lot]");
      if (chip) {
        dialog.querySelector("input").value = chip.getAttribute("data-lot");
        renderVerify(dialog.querySelector(".verify-result"), chip.getAttribute("data-lot"), verifyOpts());
      }
      if (e.target.closest && e.target.closest(".lot-card-link")) dialog.close();
    });
    var closeBtn = dialog.querySelector(".dialog-close");
    if (closeBtn) closeBtn.addEventListener("click", function () { dialog.close(); });
  }

  /* ---- Alerts bell ------------------------------------------------------- */
  var KEY = "sp-demo-alerts";
  function loadAlerts() { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function saveAlerts(list) { try { sessionStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
  var bell = document.querySelector(".bell");
  var bellPanel = document.getElementById("bell-panel");
  function renderBell(ring) {
    if (!bell) return;
    var list = loadAlerts();
    var unread = list.filter(function (a) { return !a.read; }).length;
    var count = bell.querySelector(".bell-count");
    count.textContent = unread;
    count.hidden = !unread;
    bell.classList.toggle("has-alerts", unread > 0);
    bell.setAttribute("aria-label", unread ? "Alerts, " + unread + " new" : "Alerts");
    if (ring && !reducedMotion()) { bell.classList.remove("ring"); void bell.offsetWidth; bell.classList.add("ring"); }
    var ul = bellPanel.querySelector("ul");
    ul.innerHTML = list.length ? list.slice().reverse().map(function (a) {
      return '<li class="' + (a.read ? "" : "unread") + '"><a href="' + a.href + '"><strong class="mono">' + esc(a.lot) + "</strong> " + esc(a.text) +
        '</a><span class="bell-meta">' + esc(a.company) + " · " + ago(a.time) + "</span></li>";
    }).join("") : '<li class="bell-empty">No alerts yet. Try “Lab flags LOT-A7” in the Explorer.</li>';
  }
  function addAlerts(items) {
    var list = loadAlerts().concat(items.map(function (a) { a.time = a.time || Date.now(); a.read = false; return a; }));
    saveAlerts(list.slice(-30));
    renderBell(true);
    document.dispatchEvent(new CustomEvent("sp-alerts"));
  }
  function clearAlerts() { saveAlerts([]); renderBell(); document.dispatchEvent(new CustomEvent("sp-alerts")); }
  if (bell && bellPanel) {
    var pageHref = document.body.getAttribute("data-page") === "explorer" ? "" : "explorer.html";
    bell.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = bellPanel.hidden;
      bellPanel.hidden = !open;
      bell.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        var list = loadAlerts();
        renderBell();
        list.forEach(function (a) { a.read = true; });
        saveAlerts(list);
        setTimeout(function () { renderBell(); }, 1500);
      }
    });
    bellPanel.querySelector(".bell-clear").addEventListener("click", clearAlerts);
    document.addEventListener("click", function (e) {
      if (!bellPanel.hidden && !bellPanel.contains(e.target) && e.target !== bell) { bellPanel.hidden = true; bell.setAttribute("aria-expanded", "false"); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !bellPanel.hidden) { bellPanel.hidden = true; bell.setAttribute("aria-expanded", "false"); bell.focus(); }
    });
    bellPanel.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a");
      if (a && pageHref === "") { bellPanel.hidden = true; }
    });
    // Alert links point at the explorer; fix them up for the current page.
    var origRender = renderBell;
    renderBell = function (ring) {
      origRender(ring);
      Array.prototype.forEach.call(bellPanel.querySelectorAll("a"), function (a) {
        a.setAttribute("href", pageHref + a.getAttribute("href").replace(/^explorer\.html/, ""));
      });
    };
    renderBell();
  }

  /* ---- Images not uploaded yet: show a labelled placeholder ------------------- */
  function showPlaceholder(img) {
    var box = document.createElement("div");
    box.className = "placeholder";
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", img.alt + " (image coming soon)");
    box.innerHTML = "<strong>Image coming soon</strong><span></span><code></code>";
    box.querySelector("span").textContent = img.alt;
    box.querySelector("code").textContent = img.getAttribute("src");
    img.replaceWith(box);
  }
  Array.prototype.forEach.call(document.querySelectorAll("img[data-placeholder]"), function (img) {
    if (img.complete && img.naturalWidth === 0) showPlaceholder(img);
    else img.addEventListener("error", function () { showPlaceholder(img); });
  });

  /* ---- Smooth page transitions --------------------------------------------- */
  // Browsers with cross-document view transitions use the CSS rule in style.css;
  // others get a short fade-out before leaving the page.
  var nativeVT = "onpagereveal" in window;
  document.addEventListener("click", function (e) {
    if (nativeVT || reducedMotion() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target || a.hasAttribute("download")) return;
    var href = a.getAttribute("href");
    if (!/^[\w-]+\.html(#.*)?$/.test(href)) return;               // only our own pages
    if (href.split("#")[0] === location.pathname.split("/").pop()) return;
    e.preventDefault();
    document.body.classList.add("leaving");
    setTimeout(function () { location.href = href; }, 160);
  });
  window.addEventListener("pageshow", function () { document.body.classList.remove("leaving"); });

  window.SPUI = {
    esc: esc, num: num, short: short, ago: ago, qtyText: qtyText,
    statusBadge: statusBadge, demoTag: demoTag, reducedMotion: reducedMotion,
    withChain: withChain, lotCard: lotCard, renderVerify: renderVerify, openVerify: openVerify,
    countUp: countUp, addAlerts: addAlerts, clearAlerts: clearAlerts, loadAlerts: loadAlerts,
    glossary: GLOSSARY
  };
})();
