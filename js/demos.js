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

  demos.forEach(function (d) {
    Array.prototype.forEach.call(document.querySelectorAll(d[0]), function (el) { d[1](el); });
  });
})();
