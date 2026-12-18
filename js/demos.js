// SiliconProof page centrepieces (Home, Problem, Solution, How it works,
// Pricing, Team). Each demo starts only if its root element is on the page.
// Simulated data comes from window.SPChain (js/chain.js); shared helpers from
// window.SPUI (js/main.js).
(function () {
  "use strict";
  var UI = window.SPUI;
  if (!UI) return;
  var demos = [];
  function demo(selector, init) { demos.push([selector, init]); }

  function $(root, sel) { return root.querySelector(sel); }
  function $$(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function onVisible(el, cb, opts) {
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    new IntersectionObserver(function (entries) { entries.forEach(function (e) { cb(e.isIntersecting); }); }, opts || {}).observe(el);
  }

  /* ===== Home: hero "Verify a lot" ======================================= */
  demo("[data-hero-verify]", function (form) {
    var box = document.getElementById("hero-result");
    var input = $(form, "input");
    function go(q) { if (q) UI.renderVerify(box, q, { explorerHref: "explorer.html" }); }
    form.addEventListener("submit", function (e) { e.preventDefault(); go(input.value.trim()); });
    $$(document, "[data-hero-lot]").forEach(function (b) {
      b.addEventListener("click", function () { input.value = b.getAttribute("data-hero-lot"); go(input.value); });
    });
  });

  /* ===== Home: scroll story ================================================ */
  var STORY = [
    "A memory stick arrives from a broker.",
    "A closer look: some chips are plastic fakes.",
    "Chips flow into the open market.",
    "Some turn bad, and nobody can tell which.",
    "SiliconProof. Test once. Verify at every transfer."
  ];
  demo("[data-story]", function (el) {
    var stage = $(el, ".story-stage");
    var cap = $(el, ".story-cap");
    var buttons = $$(el, "[data-goto]");
    // Where each chip lands in the open market box (SVG units).
    $$(el, ".ic").forEach(function (r, i) {
      var x = +r.getAttribute("x") + 26, y = +r.getAttribute("y") + 32;
      var tx = 585 + i * 25, ty = 352 + (i % 2) * 22;
      r.style.setProperty("--mx", (tx - x) + "px");
      r.style.setProperty("--my", (ty - y) + "px");
    });
    function show(step) {
      if (stage.getAttribute("data-step") === String(step)) return;
      stage.setAttribute("data-step", step);
      cap.textContent = step ? STORY[step - 1] : STORY[0];
      buttons.forEach(function (b) { b.setAttribute("aria-current", +b.getAttribute("data-goto") === step ? "step" : "false"); });
    }
    if (UI.reducedMotion()) {
      // No scroll-driven motion: the scene buttons switch scenes instead.
      el.classList.add("is-static");
      show(1);
      buttons.forEach(function (b) { b.addEventListener("click", function () { show(+b.getAttribute("data-goto")); }); });
      return;
    }
    el.classList.add("is-scrolly");
    function onScroll() {
      var r = el.getBoundingClientRect();
      var total = el.offsetHeight - window.innerHeight;
      var p = -r.top / total;
      show(p < -0.02 ? 0 : Math.min(5, 1 + Math.floor(Math.max(0, p) * 5)));
    }
    var queued = false;
    window.addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; onScroll(); }); } }, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        var n = +b.getAttribute("data-goto");
        var total = el.offsetHeight - window.innerHeight;
        var top = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top + total * ((n - 1) / 5 + 0.1), behavior: "smooth" });
      });
    });
  });

  /* ===== Home: live demo-network stats ====================================== */
  demo("[data-home-stat]", function (el) {
    if (el !== document.querySelector("[data-home-stat]")) return;   // set up once for all tiles
    var tiles = $$(document, "[data-home-stat]");
    window.addEventListener("load", function () {
      UI.withChain(function (C) {
        var counted = false;
        onVisible(tiles[0], function (vis) {
          if (!vis || counted) return;
          counted = true;
          var s = C.stats();
          tiles.forEach(function (t) { UI.countUp(t, s[t.getAttribute("data-home-stat")]); });
          C.onBlock(function () {
            var s2 = C.stats();
            tiles.forEach(function (t) { t.textContent = UI.num(s2[t.getAttribute("data-home-stat")]); });
          });
        });
      });
    });
  });

  /* ===== Problem: the leak ================================================== */
  // Drawn by script so it can be horizontal on wide screens and vertical on phones.
  var LEAK_GEO = {
    h: { vb: [900, 380], maker: [90, 120], dist: [330, 120], gate: [560, 120], buyer: [810, 120],
      market: [470, 255, 180, 96], label: [0, 64, "middle"], gateLabel: [560, 40, "middle"], rotate: 0,
      marketPath: "M330 120 C380 120 390 290 470 290 H650 C730 290 740 120 810 120" },
    v: { vb: [380, 700], maker: [110, 60], dist: [110, 230], gate: [110, 400], buyer: [110, 620],
      market: [234, 330, 140, 140], label: [48, 8, "start"], gateLabel: [146, 372, "start"], rotate: -90,
      marketPath: "M110 230 C110 300 262 280 262 330 V470 C262 530 110 540 110 620" }
  };
  demo("[data-leak]", function (el) {
    var svg = $(el, "[data-leak-svg]");
    var btn = $(el, "[data-gate-toggle]");
    var NS = "http://www.w3.org/2000/svg";
    var closed = false, touched = false, chips = [], last = 0, spawned = 0, running = false, visible = false, raf = null;
    var roads, len, chipsG, gate, geoKey;

    function mk(name, attrs, parent, text) {
      var n = document.createElementNS(NS, name);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      if (text) n.textContent = text;
      (parent || svg).appendChild(n);
      return n;
    }
    function draw() {
      var key = window.innerWidth < 640 ? "v" : "h";
      if (key === geoKey) return;
      geoKey = key;
      var g = LEAK_GEO[key];
      svg.innerHTML = "";
      svg.setAttribute("viewBox", "0 0 " + g.vb[0] + " " + g.vb[1]);
      svg.classList.toggle("is-vertical", key === "v");
      function seg(a, b) { return "M" + a.join(" ") + " L" + b.join(" "); }
      roads = [
        mk("path", { d: seg(g.maker, g.dist), "class": "leak-road" }),
        mk("path", { d: seg(g.dist, g.gate), "class": "leak-road" }),
        mk("path", { d: seg(g.gate, g.buyer), "class": "leak-road" }),
        mk("path", { d: g.marketPath, "class": "leak-road market" })
      ];
      len = roads.map(function (r) { return r.getTotalLength(); });
      [["Manufacturer", g.maker, ""], ["Distributor", g.dist, ""], ["Buyer", g.buyer, " buyer"]].forEach(function (n) {
        var grp = mk("g", { "class": "leak-node" + n[2] });
        mk("circle", { cx: n[1][0], cy: n[1][1], r: 34 }, grp);
        mk("text", { x: n[1][0] + g.label[0], y: n[1][1] + g.label[1], "text-anchor": g.label[2] }, grp, n[0]);
      });
      var m = g.market;
      var mg = mk("g", { "class": "leak-market" });
      mk("rect", { x: m[0], y: m[1], width: m[2], height: m[3], rx: 12 }, mg);
      // Labels sit beside the chips' path, not on it.
      if (key === "v") {
        mk("text", { x: m[0] + m[2] * 0.66, y: m[1] + m[3] / 2 - 4 }, mg, "OPEN");
        mk("text", { x: m[0] + m[2] * 0.66, y: m[1] + m[3] / 2 + 20 }, mg, "MARKET");
      } else {
        mk("text", { x: m[0] + m[2] / 2, y: m[1] + m[3] - 14 }, mg, "OPEN MARKET");
      }
      gate = mk("g", { "class": "leak-gate" + (closed ? " closed" : ""), transform: "rotate(" + g.rotate + " " + g.gate[0] + " " + g.gate[1] + ")" });
      mk("rect", { x: g.gate[0] - 20, y: g.gate[1] - 58, width: 40, height: 18, rx: 4, "class": "gate-post" }, gate);
      mk("rect", { x: g.gate[0] - 4, y: g.gate[1] - 40, width: 8, height: 78, rx: 3, "class": "gate-bar" }, gate);
      gateLabel = mk("text", { x: g.gateLabel[0], y: g.gateLabel[1], "text-anchor": g.gateLabel[2], "class": "gate-label" + (closed ? " closed" : "") }, svg, "AUTHORISED");
      chipsG = mk("g", { "class": "leak-chips" });
      chips = [];
      if (UI.reducedMotion()) drawStatic();
    }
    var gateLabel;

    function setGate(c) {
      closed = c;
      gate.classList.toggle("closed", c);
      gateLabel.classList.toggle("closed", c);
      el.classList.toggle("gate-closed", c);
      btn.textContent = c ? "Open the gate" : "Close the gate";
      btn.setAttribute("aria-pressed", c ? "true" : "false");
      if (UI.reducedMotion()) drawStatic();
    }
    btn.addEventListener("click", function () { touched = true; setGate(!closed); });

    function route(viaMarket) { return viaMarket ? [0, 3] : [0, 1, 2]; }
    function pointOn(chip) {
      var d = chip.dist;
      for (var i = 0; i < chip.route.length; i++) {
        var L = len[chip.route[i]];
        if (d <= L) return roads[chip.route[i]].getPointAtLength(d);
        d -= L;
      }
      return null;
    }
    function routeLen(r) { return r.reduce(function (a, i) { return a + len[i]; }, 0); }
    function makeChip(viaMarket, bad) {
      var c = mk("rect", { width: 18, height: 18, rx: 3, "class": "leak-chip" }, chipsG);
      return { el: c, route: route(viaMarket), dist: 0, bad: bad, market: viaMarket };
    }
    function place(chip, p) { chip.el.setAttribute("x", (p.x - 9).toFixed(1)); chip.el.setAttribute("y", (p.y - 9).toFixed(1)); }

    function frame(now) {
      raf = null;
      if (!running) return;
      if (now - last > 420) {
        last = now;
        spawned++;
        chips.push(makeChip(false, spawned % 3 === 1));   // every third open-market chip is relabelled or recycled
      }
      chips = chips.filter(function (c) {
        var prev = c.dist;
        c.dist += 3.2;
        if (prev < len[0] && c.dist >= len[0]) {             // route decided at the distributor
          c.route = route(closed); c.market = closed;
          if (closed) c.el.classList.add("via-market");
        }
        if (c.market && !c.turned && c.dist > len[0] + len[3] * 0.5) {
          c.turned = true;
          if (c.bad) c.el.classList.add("bad");
        }
        var p = pointOn(c);
        if (!p) { if (c.el.parentNode) c.el.parentNode.removeChild(c.el); return false; }
        place(c, p);
        return true;
      });
      raf = requestAnimationFrame(frame);
    }
    function play() { if (!running && visible) { running = true; raf = requestAnimationFrame(frame); } }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = null; }

    // Reduced motion: chips sit still along the current route.
    function drawStatic() {
      chipsG.innerHTML = "";
      var r = route(closed), L = routeLen(r);
      for (var i = 0; i < 9; i++) {
        var c = makeChip(closed, closed && (i % 3 === 1));
        c.dist = L * (i + 0.5) / 9;
        if (c.dist < len[0]) c.route = [0];
        else if (closed) c.el.classList.add("via-market");
        place(c, pointOn(c));
        if (c.bad && c.dist > len[0] + len[3] * 0.5) c.el.classList.add("bad");
      }
    }
    draw();
    setGate(false);
    window.addEventListener("resize", function () { draw(); });
    if (UI.reducedMotion()) return;
    onVisible(el, function (vis) {
      visible = vis;
      if (vis) {
        play();
        if (!touched) setTimeout(function () { if (!touched) setGate(true); }, 2500);
      } else stop();
    });
  });

  /* ===== Problem: next buyer re-tests ======================================= */
  demo("[data-retest]", function (el) {
    var list = $(el, ".retest-buyers");
    var total = $(el, "[data-retest-total]");
    var count = $(el, "[data-retest-count]");
    var n = 0;
    var BUYERS = ["Larkspur EMS", "Tanjong Automotive", "Kanto Line Controls", "Strait Electronics", "Seoul Semi Brokers", "Kowloon Parts", "Orion Components"];
    function render(prev) {
      UI.countUp(total, n * 1000, { from: prev * 1000, duration: 600 });
      count.textContent = n === 1 ? "Tested once" : "Tested " + n + " times";
    }
    total.setAttribute("data-prefix", "US$");
    $(el, "[data-retest-add]").addEventListener("click", function () {
      var prev = n++;
      var li = document.createElement("li");
      li.className = "retest-buyer";
      li.innerHTML = '<span class="retest-flask" aria-hidden="true">⚗</span><span>' + UI.esc(BUYERS[prev % BUYERS.length]) + "</span><span class=\"mono\">+US$1,000</span>";
      list.appendChild(li);
      while (list.children.length > 6) list.removeChild(list.firstChild);
      render(prev);
    });
    $(el, "[data-retest-reset]").addEventListener("click", function () { var prev = n; n = 0; list.innerHTML = ""; render(prev); });
  });

  /* ===== Solution: the handover gap ========================================= */
  demo("[data-gap]", function (el) {
    var status = $(el, "[data-gap-status]");
    var links = $$(el, "[data-link]");
    $$(el, ".tool-card").forEach(function (card) {
      card.addEventListener("click", function () {
        var on = card.getAttribute("aria-pressed") !== "true";
        card.setAttribute("aria-pressed", on ? "true" : "false");
        var covers = card.getAttribute("data-covers");
        if (covers === "gap") {
          el.classList.toggle("gap-filled", on);
          links.forEach(function (l, i) {
            l.style.transitionDelay = on && !UI.reducedMotion() ? (i * 0.18) + "s" : "0s";
            l.classList.toggle("filled", on);
          });
          status.innerHTML = on ? "Handover gap: <strong class=\"ok\">covered ✓</strong>" : "Handover gap: <strong>not covered</strong>";
        } else {
          var node = $(el, '[data-node="' + covers + '"]');
          if (node) node.classList.toggle("on", on);
        }
      });
    });
  });

  /* ===== Solution: buyer industries ========================================== */
  demo("[data-industries]", function (el) {
    var chips = $$(el, ".ind-chip");
    var why = $(el, ".ind-why"), fig = $(el, ".ind-fig");
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        chips.forEach(function (o) { o.setAttribute("aria-pressed", o === c ? "true" : "false"); });
        why.textContent = c.getAttribute("data-why");
        why.classList.toggle("muted", false);
        fig.hidden = false;
        el.classList.toggle("ind-shown", false); void el.offsetWidth; el.classList.toggle("ind-shown", true);
      });
    });
  });

  /* ===== Tabs (accessible tablist) ============================================ */
  demo("[data-tabs]", function (el) {
    var tabs = $$(el, '[role="tab"]');
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        var j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null;
        if (j === null) return;
        e.preventDefault();
        select(tabs[(j + tabs.length) % tabs.length], true);
      });
    });
  });

  /* ===== How it works: step-through simulator ================================= */
  // Shared by the How it works page and Pitch mode on the home page.
  function initSim(el) {
    var token = $(el, "[data-token]"), sub = $(el, "[data-subtoken]"), checkEl = $(el, "[data-check]");
    var cap = $(el, "[data-sim-cap]"), nEl = $(el, "[data-sim-n]"), badgeEl = $(el, "[data-sim-badge]");
    var ledger = $(el, "[data-ledger]");
    var back = $(el, "[data-sim-back]"), next = $(el, "[data-sim-next]");
    var step = 0, steps = [];
    function term(t, label) { return '<button type="button" class="term" data-term="' + t + '">' + (label || t) + "</button>"; }
    UI.withChain(function (C) {
      var K = C.COMPANIES;
      var a7 = C.lots["LOT-A7"];
      var own = a7.txs.map(function (h) { return C.txs[h]; });
      function find(type, okOnly) { return own.filter(function (t) { return t.type === type && (!okOnly || t.ok); })[0]; }
      [K.orion, K.asiatest, K.seoulsemi, K.kanto].forEach(function (c, i) { $(el, '[data-co="' + i + '"]').textContent = c.name.split(",")[0]; });
      steps = [
        { lane: 0, tone: "flagged", badge: "Needs lab test", tx: find("RegisterLot"),
          cap: "Orion Components registers LOT-A7: 1,400 chips." },
        { lane: 1, tone: "verified", badge: "Verified", tx: find("LabAttest"),
          cap: "AsiaTest Labs tests it; only the report " + term("hash") + " goes on-chain." },
        { lane: 2, tone: "verified", badge: "Verified", tx: find("Transfer", true), seal: true,
          cap: "Sealed transfer to Seoul Semi Brokers." },
        { lane: 2, tone: "verified", badge: "Verified", tx: find("Split"), sub: true,
          cap: "Split off 1 chip as " + term("sub-lot") + " LOT-A7-1." },
        { lane: 3, tone: "verified", badge: "✓ Check passed", tx: null, sub: true, check: true,
          cap: "Kanto Line Controls checks LOT-A7-1: valid evidence, custody unbroken." }
      ];
      render(true);
    });
    function blockHtml(s, i, fresh) {
      var t = s.tx;
      return '<li class="sim-block' + (fresh ? " drop" : "") + (t ? "" : " read") + '">' +
        '<span class="sim-block-n mono">' + (t ? "#" + UI.num(t.block) : "read") + "</span>" +
        "<strong>" + (t ? t.type : "Check") + "</strong>" +
        '<span class="mono sim-block-h">' + (t ? UI.short(t.hash, 6, 4) : "no transaction") + "</span></li>";
    }
    function render(fresh) {
      var s = steps[step];
      el.style.setProperty("--lane", s.lane);
      token.className = "sim-token tone-" + (step === 0 ? "flagged" : "verified") + (s.seal ? " sealed" : "");
      sub.classList.toggle("show", !!s.sub);
      sub.classList.toggle("at-buyer", !!s.check);
      checkEl.classList.toggle("show", !!s.check);
      cap.innerHTML = s.cap;
      nEl.textContent = "Step " + (step + 1) + " of " + steps.length;
      badgeEl.innerHTML = '<span class="badge ' + (s.tone === "flagged" ? "badge-flagged" : "badge-verified") + '">' + s.badge + "</span>";
      ledger.innerHTML = steps.slice(0, step + 1).map(function (x, i) { return blockHtml(x, i, fresh && i === step); }).join("");
      back.disabled = step === 0;
      next.disabled = step === steps.length - 1;
      $$(el, ".sim-lane").forEach(function (l, i) { l.classList.toggle("here", i === s.lane); });
    }
    next.addEventListener("click", function () { if (step < steps.length - 1) { step++; render(true); } });
    back.addEventListener("click", function () { if (step > 0) { step--; render(false); } });
  }
  demo("[data-sim]", initSim);

  /* ===== Home: Pitch mode (60 sec) ============================================== */
  // Opens the LOT-A7 simulator in a dialog. Read-only demo: it never asks for a
  // wallet, transaction or signature. The simulator starts on first open.
  demo("[data-pitch-open]", function (btn) {
    var dlg = document.getElementById("pitch-dialog");
    if (!dlg) return;
    var sim = $(dlg, "[data-sim-pitch]");
    var started = false;
    btn.addEventListener("click", function () {
      if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
      if (!started) { started = true; initSim(sim); }
      var next = $(sim, "[data-sim-next]");
      if (next) next.focus();
    });
    $(dlg, "[data-pitch-close]").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });   // backdrop
    // Arrow keys step through while the dialog is open. When a step button becomes
    // disabled at either end, keep focus inside the dialog on the other one.
    document.addEventListener("keydown", function (e) {
      if (!dlg.open || (e.target.closest && e.target.closest("input, textarea"))) return;
      if (e.key === "ArrowRight") { $(sim, "[data-sim-next]").click(); e.preventDefault(); }
      if (e.key === "ArrowLeft") { $(sim, "[data-sim-back]").click(); e.preventDefault(); }
      keepFocus();
    });
    function keepFocus() {
      var nextBtn = $(sim, "[data-sim-next]"), backBtn = $(sim, "[data-sim-back]");
      if (document.activeElement === nextBtn && nextBtn.disabled) backBtn.focus();
      if (document.activeElement === backBtn && backBtn.disabled) nextBtn.focus();
      if (!dlg.contains(document.activeElement)) (nextBtn.disabled ? backBtn : nextBtn).focus();
    }
    sim.addEventListener("click", function (e) { if (e.target.closest("[data-sim-next], [data-sim-back]")) setTimeout(keepFocus, 0); });
  });


  /* ===== How it works: real-time API sync ===================================== */
  demo("[data-sync]", function (el) {
    var stockEl = $(el, "[data-stock]"), ledgerEl = $(el, "[data-sync-ledger]");
    var codeEl = $(el, "[data-sync-code]"), statusEl = $(el, "[data-sync-status]"), packet = $(el, "[data-packet]");
    UI.withChain(function (C) {
      var K = C.COMPANIES, E = C.ERRORS;
      var buyers = [K.larkspur, K.tanjong, K.kanto];
      var sold = 0, seq = 0, busy = false, block = C.head().number;
      var stock = Object.keys(C.lots).map(function (id) { return C.lots[id]; })
        .filter(function (l) { return l.owner === K.strait.addr && l.status === "Verified"; })
        .sort(function (a, b) { return b.created - a.created; }).slice(0, 4)
        .map(function (l) { return { id: l.id, desc: l.desc, qty: l.qty, seal: l.seal, next: l.children.length + 1 }; });

      function renderStock() {
        stockEl.innerHTML = stock.length ? stock.map(function (s, i) {
          return '<li class="sync-row' + (s.fresh ? " fresh" : "") + '"><span class="mono sync-id">' + UI.esc(s.id) + "</span>" +
            '<span class="sync-desc">' + UI.esc(s.desc) + "</span>" +
            '<span class="mono sync-qty">' + UI.qtyText(s.qty) + "</span>" +
            '<span class="sync-btns"><button type="button" class="btn btn-small btn-primary" data-sell="' + i + '">Sell</button>' +
            '<button type="button" class="btn btn-small btn-ghost" data-split="' + i + '">Split</button></span></li>';
        }).join("") : '<li class="muted">All stock sold.</li>';
        stock.forEach(function (s) { s.fresh = false; });
      }
      function json(o) { return JSON.stringify(o, null, 2); }
      function send(method, path, body, respond) {
        if (busy) return;
        busy = true;
        codeEl.textContent = method + " " + path + "\n" + json(body);
        statusEl.textContent = "sending…";
        statusEl.className = "sync-status";
        el.classList.remove("sending"); void el.offsetWidth; el.classList.add("sending");
        setTimeout(function () {
          var r = respond();
          codeEl.textContent = method + " " + path + "\n" + json(body) + "\n\n← " + r.code + "\n" + json(r.body);
          statusEl.textContent = r.code;
          statusEl.className = "sync-status " + (r.ok ? "ok" : "bad");
          el.classList.remove("sending");
          busy = false;
          renderStock();
        }, UI.reducedMotion() ? 50 : 900);
      }
      function record(type, lotId, detail) {
        seq++; block += 1 + (seq % 2);
        var hash = C.demoHash("sync:" + seq + ":" + lotId);
        var empty = $(ledgerEl, ".sync-empty");
        if (empty) empty.remove();
        var li = document.createElement("li");
        li.className = "sync-tx";
        li.innerHTML = '<span class="scan-method">' + type + '</span> <span class="mono">' + UI.esc(lotId) + "</span> " + detail +
          '<span class="sync-hash mono">' + UI.short(hash, 8, 4) + " · block #" + UI.num(block) + "</span>";
        ledgerEl.insertBefore(li, ledgerEl.firstChild);
        while (ledgerEl.children.length > 6) ledgerEl.removeChild(ledgerEl.lastChild);
        return { txHash: hash, block: block };
      }
      stockEl.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b || busy) return;
        if (b.hasAttribute("data-sell")) {
          var s = stock[+b.getAttribute("data-sell")];
          var to = buyers[sold++ % buyers.length];
          var body = { lotId: s.id, to: to.addr, qty: s.qty, sealId: s.seal };
          send("POST", "/v1/transfers", body, function () {
            stock.splice(stock.indexOf(s), 1);
            var r = record("Transfer", s.id, "→ " + UI.esc(to.name.split(",")[0]));
            return { ok: true, code: "201 Created", body: r };
          });
        } else if (b.hasAttribute("data-split")) {
          var p = stock[+b.getAttribute("data-split")];
          var q = Math.max(1, Math.floor(p.qty / 10));
          send("POST", "/v1/splits", { lotId: p.id, quantities: [q] }, function () {
            if (q >= p.qty) return { ok: false, code: "409 Conflict", body: { error: E.splitQty } };
            var child = { id: p.id + "-" + p.next++, desc: p.desc, qty: q, seal: "SEAL-" + (100000 + (seq * 7919 + p.qty) % 900000), next: 1, fresh: true };
            p.qty -= q;
            stock.splice(stock.indexOf(p) + 1, 0, child);
            var r = record("Split", p.id, "→ " + UI.esc(child.id) + " (" + UI.qtyText(q) + ")");
            r.newLot = child.id;
            return { ok: true, code: "201 Created", body: r };
          });
        }
      });
      renderStock();
    });
  });

  /* ===== How it works: hash tamper demo ======================================== */
  demo("[data-tamper]", function (el) {
    var ta = $(el, "textarea"), verdict = $(el, "[data-tamper-verdict]");
    var chainEl = $(el, "[data-tamper-chain]"), liveEl = $(el, "[data-tamper-live]");
    UI.withChain(function (C) {
      var original = C.REPORT_A7, onChain = C.lots["LOT-A7"].report;
      ta.value = original;
      chainEl.textContent = onChain;
      if (!(window.crypto && crypto.subtle && window.TextEncoder)) {
        verdict.innerHTML = '<span class="badge badge-flagged">Needs a secure (https) page</span>';
        return;
      }
      var pending = 0;
      function check() {
        var id = ++pending;
        crypto.subtle.digest("SHA-256", new TextEncoder().encode(ta.value)).then(function (buf) {
          if (id !== pending) return;
          var hex = "0x" + Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
          var match = hex === onChain;
          liveEl.innerHTML = hex.split("").map(function (ch, i) { return ch === onChain[i] ? ch : '<span class="diff">' + ch + "</span>"; }).join("");
          verdict.innerHTML = match ? '<span class="badge badge-verified big">MATCH</span>' : '<span class="badge badge-blocked big">TAMPERED</span>';
          el.classList.toggle("is-tampered", !match);
        });
      }
      var timer;
      ta.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(check, 80); });
      $(el, "[data-tamper-reset]").addEventListener("click", function () { ta.value = original; check(); });
      check();
    });
  });

  /* ===== Pricing: savings calculator ============================================ */
  demo("[data-calc]", function (el) {
    var CHECK = 30, LAB_SHARE = 0.2;
    var inputs = { cost: $(el, '[data-in="cost"]'), buyers: $(el, '[data-in="buyers"]') };
    var prev = {};
    function money(v) { return "US$" + UI.num(Math.round(v)); }
    function setVal(key, v) {
      var node = $(el, '[data-res="' + key + '"]');
      node.setAttribute("data-prefix", "US$");
      UI.countUp(node, v, { from: prev[key] || 0, duration: 400 });
      prev[key] = v;
    }
    function update() {
      var cost = +inputs.cost.value, n = +inputs.buyers.value;
      var oldCost = cost * (1 + n);                    // the first buyer and every later buyer test it
      var newCost = cost + CHECK * n;                  // one test, then a check per later buyer
      $(el, '[data-out="cost"]').textContent = money(cost);
      $(el, '[data-out="buyers"]').textContent = n;
      setVal("old", oldCost);
      setVal("new", newCost);
      setVal("saved", oldCost - newCost);
      setVal("perBuyer", cost - CHECK);
      setVal("lab", CHECK * n * LAB_SHARE);
      $(el, '[data-bar="old"]').style.width = "100%";
      $(el, '[data-bar="new"]').style.width = Math.max(2, newCost / oldCost * 100) + "%";
    }
    inputs.cost.addEventListener("input", update);
    inputs.buyers.addEventListener("input", update);
    update();
  });

  /* ===== Flip cards (Pricing, Team) ============================================== */
  demo("[data-flip]", function (card) {
    var front = $(card, ".flip-front"), backFace = $(card, ".flip-back");
    function set(flipped, focus) {
      card.classList.toggle("flipped", flipped);
      front.inert = flipped;
      backFace.inert = !flipped;
      front.setAttribute("aria-hidden", flipped ? "true" : "false");
      backFace.setAttribute("aria-hidden", flipped ? "false" : "true");
      if (focus) (flipped ? $(backFace, ".flip-btn") : $(front, ".flip-btn")).focus({ preventScroll: true });
    }
    set(false);
    $$(card, ".flip-btn").forEach(function (b) {
      b.addEventListener("click", function (e) { e.stopPropagation(); set(!card.classList.contains("flipped"), true); });
    });
    card.addEventListener("click", function (e) {
      if (e.target.closest("button, a")) return;
      set(!card.classList.contains("flipped"), false);
    });
  });

  demos.forEach(function (d) {
    Array.prototype.forEach.call(document.querySelectorAll(d[0]), function (el) { d[1](el); });
  });
})();
