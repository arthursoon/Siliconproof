// Live chip journey map: a stylised SVG of East and Southeast Asia where lot
// tokens travel between the companies in js/chain.js. Used on explorer.html
// (full size) and index.html (compact). All data comes from window.SPChain.
(function () {
  "use strict";
  var C = window.SPChain;
  if (!C) return;

  var NS = "http://www.w3.org/2000/svg";
  var K = 20;                                   // SVG units per degree
  var B = { lonMin: 96, lonMax: 144, latMin: -1, latMax: 41 };
  var W = (B.lonMax - B.lonMin) * K;
  var H = (B.latMax - B.latMin) * K;
  var TRAVEL_MS = 3000;
  var HOLD_MS = 5000;
  var MAX_TOKENS = 14;

  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function reduced() { return !!(reduceQuery && reduceQuery.matches); }

  function proj(lon, lat) { return [(lon - B.lonMin) * K, (B.latMax - lat) * K]; }

  // Shenzhen and Hong Kong are 30 km apart; nudge them apart on the map.
  var NUDGE = { shenzhen: [-0.9, 0.9], hongkong: [0.8, -0.7] };
  var LABEL = {
    shenzhen: ["end", -16, -12], hongkong: ["start", 16, 26], taipei: ["start", 18, 8],
    penang: ["start", 18, -8], singapore: ["start", 18, 22], seoul: ["start", 18, 8], tokyo: ["middle", 0, 40]
  };
  function cityXY(key) {
    var c = C.CITIES[key];
    var n = NUDGE[key] || [0, 0];
    return proj(c.lon + n[0], c.lat + n[1]);
  }

  // Simplified coastlines as [lon, lat] pairs. Stylised, not to scale.
  var LAND = [
    // Mainland: Korea, China coast, Indochina, Malay Peninsula, Myanmar
    [95, 41.5, 124.4, 41.5, 129.6, 41.5, 129.7, 40.6, 128.6, 38.6, 129.4, 36, 129.3, 35.2, 127.5, 34.6, 126.3, 34.4,
      126.5, 35.5, 126.6, 37, 126.1, 37.7, 125.1, 38, 124.7, 39.6, 121.2, 38.8, 122.2, 40.5, 121.5, 40.9, 119.5, 39.8,
      118, 39, 117.7, 38.5, 118.9, 37.5, 119.5, 37.1, 120.7, 37.8, 122.6, 37.4, 120.3, 36, 119.3, 35, 120.3, 34.3,
      121, 32.5, 121.9, 31.7, 121.9, 30.8, 121.9, 29.5, 121.5, 28.3, 120.5, 27.2, 119.6, 26, 119, 25.3, 118, 24.5,
      117, 23.6, 116, 22.9, 114.9, 22.6, 114.2, 22.3, 113.6, 22.2, 112, 21.7, 110.5, 21.2, 110.3, 20.3, 109.7, 21.5,
      108.5, 21.6, 107, 21, 106.5, 20.2, 105.9, 19, 106.5, 17.5, 107.5, 16.3, 108.8, 15, 109.3, 13, 109.2, 11.7,
      108, 10.8, 106.8, 10.4, 106.4, 9.5, 105, 8.6, 105, 9.9, 104.5, 10.4, 103, 11, 102.5, 12.2, 100.9, 13.4, 100, 13.2,
      99.2, 10.5, 99.9, 9.2, 100.4, 7.3, 101, 6.8, 102.1, 6.2, 103.4, 4.7, 103.5, 2.8, 104.3, 1.4, 103.4, 1.3,
      101.3, 2.9, 100.4, 4.2, 100.3, 5.4, 100, 6.5, 98.3, 8, 98.5, 10, 98.6, 12, 97.8, 14.8, 97.6, 16.5, 96.2, 16.6,
      95, 15.8],
    [108.6, 19.2, 109.5, 18.2, 110.5, 18.7, 111, 19.7, 110.6, 20.1, 109.5, 20, 108.7, 19.6],                  // Hainan
    [121.5, 25.3, 122, 25, 121.9, 24, 121.3, 22.8, 120.8, 21.9, 120.2, 22.7, 120.1, 23.6, 120.7, 24.6, 121, 25.1], // Taiwan
    [129.7, 33.2, 130.9, 34, 131.9, 33.5, 131.4, 31.4, 130.6, 31, 130.2, 31.4, 129.8, 32.7],                  // Kyushu
    [132.5, 33.3, 133.5, 33.9, 134.6, 34.2, 134.7, 33.8, 134, 33.4, 133, 32.8],                                // Shikoku
    [130.9, 34.1, 133, 34.4, 134.5, 34.7, 135.2, 34.4, 135.8, 33.5, 136.8, 34.3, 137, 34.7, 138.2, 34.6, 138.8, 35.1,
      139.2, 34.9, 139.8, 35, 140.4, 35.2, 140.9, 35.8, 140.7, 36.9, 141, 38.3, 141.7, 39, 141.9, 40.4, 141.4, 41.4,
      140.3, 41.2, 140, 40.3, 139.8, 39.2, 139.5, 38, 138.8, 37.7, 137.3, 36.8, 136.8, 37.4, 136, 35.9, 135.5, 35.6,
      134.2, 35.5, 132.6, 35.4, 131.5, 34.6],                                                                     // Honshu
    [140, 41.4, 140.6, 41.8, 141.3, 41.6, 141.6, 42.2, 140, 42.2],                              // Hokkaido tip
    [120.6, 18.5, 122.2, 18.5, 122.1, 17, 121.6, 15.8, 121.6, 14.2, 122.5, 14, 124, 13, 124.1, 12.5, 123.3, 13, 122, 13.8,
      121, 13.6, 120.6, 14.3, 120, 14.9, 119.8, 16.2, 120.4, 16.6],                                              // Luzon
    [124.3, 12.5, 125.7, 11.2, 125.2, 10, 124.3, 10.2, 123.3, 9.4, 122.4, 10.5, 121.9, 11.8, 123.2, 12.1],          // Visayas
    [122, 7, 122.2, 8, 123.6, 8.6, 124.8, 9, 125.5, 9.8, 126.6, 7.3, 126.2, 6.3, 125.4, 5.6, 124.2, 6.3, 123.9, 7.6,
      123.2, 7.5],                                                                                                // Mindanao
    [117.2, 8.4, 119.6, 10.5, 119.7, 11.2, 118.8, 10.1],                                                           // Palawan
    [109, 1.8, 109.6, 2, 111, 2.6, 113, 3.2, 114, 4.6, 115.4, 5.3, 116.1, 6.1, 117, 7, 117.6, 6.4, 119.2, 5.2, 118.2, 4.4,
      117.6, 3.5, 118, 1.2, 119, 0.8, 118.5, -1.5, 109.5, -1.5, 109.2, 0],                                         // Borneo
    [95.3, 5.6, 97.5, 5.2, 98.7, 3.8, 100.3, 2.2, 101.5, 1.6, 103.4, 0.8, 104, -1.5, 99.5, -1.5, 98.8, 1.7, 97.5, 2.5,
      96.4, 3.7, 95.3, 4.9]                                                                                         // Sumatra
  ];

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) if (attrs.hasOwnProperty(k)) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function landPath(pts) {
    var d = "";
    for (var i = 0; i < pts.length; i += 2) {
      var p = proj(pts[i], pts[i + 1]);
      d += (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1);
    }
    return d + "Z";
  }

  // Curved route between two points: quadratic Bezier bowed to the left of travel.
  function route(a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1];
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var bow = Math.min(140, len * 0.22);
    return { a: a, b: b, c: [(a[0] + b[0]) / 2 - (dy / len) * bow, (a[1] + b[1]) / 2 + (dx / len) * bow] };
  }
  function at(r, t) {
    var u = 1 - t;
    return [u * u * r.a[0] + 2 * u * t * r.c[0] + t * t * r.b[0], u * u * r.a[1] + 2 * u * t * r.c[1] + t * t * r.b[1]];
  }
  function routeD(r) { return "M" + r.a.join(" ") + "Q" + r.c.join(" ") + " " + r.b.join(" "); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // Status colour groups.
  var TONE = { verified: "Verified", flagged: "Flagged / needs test", blocked: "Blocked / rejected" };
  function toneOfStatus(s) {
    if (s === "Verified" || s === "Split") return "verified";
    if (s === "Flagged" || s === "Awaiting test") return "flagged";
    return "blocked";
  }
  function argOf(tx, name) {
    for (var i = 0; i < tx.args.length; i++) if (tx.args[i][0] === name) return tx.args[i][1];
    return null;
  }

  // Describe how a transaction moves on the map.
  function plan(tx) {
    var city = C.entityCity;
    switch (tx.type) {
      case "Transfer":
        if (!tx.ok) {
          return { kind: "bounce", from: city(tx.from), to: city(tx.to),
            tone: tx.reason === C.ERRORS.mismatch ? "flagged" : "blocked", start: "verified",
            text: "Rejected: " + tx.reason };
        }
        return { kind: "travel", from: city(tx.from), to: city(tx.to), tone: "verified", start: "verified", text: "Transferred" };
      case "LabAttest":
        // Samples go from the owner to the lab; the colour changes with the result.
        return { kind: "travel", from: city(tx.to), to: city(tx.from), start: "flagged",
          tone: argOf(tx, "pass") ? "verified" : "blocked", text: argOf(tx, "pass") ? "Lab test passed" : "Lab test failed",
          movingText: "Sample on its way to the lab" };
      case "RegisterLot":
        return { kind: "pulse", to: city(tx.from), tone: "flagged", text: "Registered, needs test" };
      case "Split":
        return { kind: "pulse", to: city(tx.from), tone: "verified", text: "Split into " + tx.children.length + " sub-lots" };
      case "Scrap":
        return { kind: "pulse", to: city(tx.from), tone: "blocked", text: "Scrapped" };
      case "Flag":
        return { kind: "pulse", to: city(tx.from), tone: "flagged", text: "Flagged" };
    }
    return { kind: "pulse", to: city(tx.from), tone: toneOfStatus(C.lots[tx.lot].status), text: tx.type };
  }

  function nameOf(addr) { return C.entities[addr] ? C.entities[addr].name.split(",")[0] : "?"; }

  /* ---------------------------------------------------------------------- */

  function mount(container, opts) {
    opts = opts || {};
    var prefix = opts.linkPrefix || "";
    var compact = !!opts.compact;
    var maxItems = compact ? 4 : 6;

    container.classList.add("journey");
    if (compact) container.classList.add("journey-compact");
    container.innerHTML =
      '<div class="journey-map"></div>' +
      '<div class="journey-side">' +
      '<ul class="journey-legend" aria-label="Token colours">' +
      '<li><span class="dot tone-verified"></span>' + TONE.verified + "</li>" +
      '<li><span class="dot tone-flagged"></span>' + TONE.flagged + "</li>" +
      '<li><span class="dot tone-blocked"></span>' + TONE.blocked + "</li></ul>" +
      '<h3 class="journey-h">Journeys</h3>' +
      '<ol class="journey-list" aria-label="Latest lot journeys"><li class="muted">Waiting for the next block…</li></ol>' +
      "</div>";
    var mapBox = container.querySelector(".journey-map");
    var list = container.querySelector(".journey-list");

    var svg = el("svg", {
      viewBox: "0 0 " + W + " " + H, role: "group",
      "aria-label": "Stylised map of East and Southeast Asia showing lots moving between companies. Select a token to open its lot."
    }, mapBox);
    var defs = el("defs", {}, svg);
    var pat = el("pattern", { id: "jm-dots", width: 12, height: 12, patternUnits: "userSpaceOnUse" }, defs);
    el("circle", { cx: 6, cy: 6, r: 2.1, fill: "#2A3D60" }, pat);
    var glow = el("filter", { id: "jm-glow", x: "-150%", y: "-150%", width: "400%", height: "400%" }, defs);
    el("feGaussianBlur", { stdDeviation: 7 }, glow);

    // Graticule
    var grid = el("g", { "class": "jm-grid", "aria-hidden": "true" }, svg);
    for (var lon = 100; lon < B.lonMax; lon += 10) { var x = proj(lon, 0)[0]; el("line", { x1: x, y1: 0, x2: x, y2: H }, grid); }
    for (var lat = 0; lat < B.latMax; lat += 10) { var y = proj(0, lat)[1]; el("line", { x1: 0, y1: y, x2: W, y2: y }, grid); }

    var land = el("g", { "class": "jm-land", "aria-hidden": "true" }, svg);
    LAND.forEach(function (pts) { el("path", { d: landPath(pts) }, land); });

    // Faint routes used recently (from chain history).
    var routesG = el("g", { "class": "jm-routes", "aria-hidden": "true" }, svg);
    var seen = {};
    C.latestTxs(400).forEach(function (t) {
      var p = plan(t);
      if (p.kind === "pulse" || !p.from || !p.to || p.from === p.to) return;
      var key = [p.from, p.to].sort().join("|");
      if (seen[key]) return;
      seen[key] = true;
      el("path", { d: routeD(route(cityXY(p.from), cityXY(p.to))) }, routesG);
    });
    var activeG = el("g", { "class": "jm-active", "aria-hidden": "true" }, svg);

    // City nodes
    var cityG = el("g", { "class": "jm-cities" }, svg);
    Object.keys(C.CITIES).forEach(function (key) {
      var p = cityXY(key);
      var here = Object.keys(C.entities).map(function (a) { return C.entities[a]; })
        .filter(function (e) { return e.city === key && e.role !== "validator"; });
      var g = el("g", { "class": "jm-city" }, cityG);
      var title = el("title", {}, g);
      title.textContent = C.CITIES[key].name + ": " + here.map(function (e) { return e.name; }).join("; ");
      el("circle", { cx: p[0], cy: p[1], r: 17, "class": "jm-halo" }, g);
      el("circle", { cx: p[0], cy: p[1], r: 8, "class": "jm-node" }, g);
      var lab = LABEL[key];
      var tx = el("text", { x: p[0] + lab[1], y: p[1] + lab[2], "text-anchor": lab[0] }, g);
      tx.textContent = C.CITIES[key].name;
    });
    var fxG = el("g", { "class": "jm-fx", "aria-hidden": "true" }, svg);
    var tokenG = el("g", { "class": "jm-tokens" }, svg);

    /* ---- tokens ------------------------------------------------------- */
    var tokens = [];
    var queue = [];
    var raf = null;
    var dead = false;
    var occupancy = {};
    var items = [];   // side list entries, newest first

    function setTone(tok, tone) {
      tok.tone = tone;
      tok.g.setAttribute("class", "jm-token tone-" + tone);
    }

    function renderList() {
      if (!items.length) return;
      list.innerHTML = items.map(function (it) {
        var state = it.state === "moving" ? "In transit" : it.state === "rejected" ? "Rejected" : "Arrived";
        return '<li class="tone-' + it.tone + '"><span class="dot tone-' + it.tone + '"></span>' +
          '<a class="mono" href="' + prefix + "#lot/" + it.lot + '">' + it.lot + "</a> " +
          '<span class="journey-what">' + it.route + "</span>" +
          '<span class="journey-state">' + state + " · " + (it.state === "moving" && it.movingText ? it.movingText : it.text) +
          (it.state !== "moving" ? ' · <a href="' + prefix + "#tx/" + it.hash + '">tx</a>' : "") + "</span></li>";
      }).join("");
    }

    function holdSpot(cityKey) {
      var n = occupancy[cityKey] = (occupancy[cityKey] || 0) + 1;
      var p = cityXY(cityKey);
      var ang = (n * 137.5) * Math.PI / 180;
      var rad = 26 + 8 * Math.floor((n - 1) / 6);
      return [p[0] + Math.cos(ang) * rad, p[1] + Math.sin(ang) * rad];
    }

    function makeToken(tx, p) {
      var lot = tx.lot;
      var a = el("a", { href: prefix + "#lot/" + lot, "class": "jm-token-link",
        "aria-label": lot + ": " + p.text + (p.from && p.to && p.from !== p.to ? ", " + C.CITIES[p.from].name + " to " + C.CITIES[p.to].name : "") }, tokenG);
      var g = el("g", {}, a);
      var t = el("title", {}, g);
      t.textContent = lot + " · " + p.text;
      el("circle", { r: 22, "class": "jm-hit" }, g);
      el("circle", { r: 13, "class": "jm-glow", filter: "url(#jm-glow)" }, g);
      el("circle", { r: 8, "class": "jm-core" }, g);
      if (!compact) {
        var label = el("text", { x: 14, y: -12, "class": "jm-label" }, g);
        label.textContent = lot;
      }
      return { a: a, g: g };
    }
    function place(tok, xy) { tok.g.setAttribute("transform", "translate(" + xy[0].toFixed(1) + " " + xy[1].toFixed(1) + ")"); }

    function pulse(cityKey, tone) {
      if (reduced()) return;
      var p = cityXY(cityKey);
      var c = el("circle", { cx: p[0], cy: p[1], r: 10, "class": "jm-pulse tone-" + tone }, fxG);
      setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 1400);
    }

    function start(job) {
      var tx = job.tx, p = plan(tx);
      if (!p.to) { job.done(tx); return; }
      var moving = p.kind !== "pulse" && !!p.from && p.from !== p.to;
      var item = {
        lot: tx.lot, hash: tx.hash, tone: p.start || p.tone, text: p.text, movingText: p.movingText, state: "moving",
        route: !p.from ? nameOf(tx.from) + ", " + C.CITIES[p.to].name
          : tx.type === "LabAttest" ? nameOf(tx.to) + " → " + nameOf(tx.from)
          : nameOf(tx.from) + " → " + nameOf(tx.to)
      };
      items.unshift(item);
      if (items.length > maxItems) items.length = maxItems;
      var tok = makeToken(tx, p);
      var now = performance.now();
      var obj = { tok: tok, job: job, plan: p, item: item, t0: now, arrived: false, fadeAt: 0 };
      setTone(tok, p.start || p.tone);

      if (reduced() || !moving) {
        // No travel: show the token where it ends up and report the tx straight away.
        var endCity = p.kind === "bounce" ? p.from : p.to;
        place(tok, holdSpot(endCity));
        obj.city = endCity;
        setTone(tok, p.tone);
        obj.arrived = true;
        item.tone = p.tone;
        item.state = p.kind === "bounce" ? "rejected" : "arrived";
        pulse(endCity, p.tone);
        job.done(tx);
        obj.fadeAt = now + HOLD_MS;
      } else {
        obj.route = route(cityXY(p.from), cityXY(p.to));
        obj.path = el("path", { d: routeD(obj.route), "class": "jm-active-route tone-" + (p.start || p.tone) }, activeG);
        place(tok, obj.route.a);
        pulse(p.from, p.start || p.tone);
      }
      tokens.push(obj);
      renderList();
      loop();
    }

    function finish(obj, now) {
      var p = obj.plan;
      obj.arrived = true;
      setTone(obj.tok, p.tone);
      obj.item.tone = p.tone;
      obj.item.state = p.kind === "bounce" ? "rejected" : "arrived";
      var endCity = p.kind === "bounce" ? p.from : p.to;
      obj.city = endCity;
      place(obj.tok, holdSpot(endCity));
      pulse(endCity, p.tone);
      if (obj.path) { obj.path.setAttribute("class", "jm-active-route is-done tone-" + p.tone); }
      obj.job.done(obj.job.tx);
      obj.fadeAt = now + HOLD_MS;
      renderList();
    }

    function remove(obj) {
      if (obj.tok.a.parentNode) obj.tok.a.parentNode.removeChild(obj.tok.a);
      if (obj.path && obj.path.parentNode) obj.path.parentNode.removeChild(obj.path);
      if (obj.city) occupancy[obj.city] = Math.max(0, (occupancy[obj.city] || 1) - 1);
    }

    function frame(now) {
      raf = null;
      if (dead) return;
      while (queue.length && queue[0].at <= now) start(queue.shift());
      tokens = tokens.filter(function (obj) {
        if (!obj.arrived) {
          var p = obj.plan;
          var e = (now - obj.t0) / TRAVEL_MS;
          if (p.kind === "bounce") {
            // Out to just past half way, rejected, then back home.
            if (e < 0.55) place(obj.tok, at(obj.route, ease(e / 0.55) * 0.55));
            else {
              if (obj.tok.tone !== p.tone) setTone(obj.tok, p.tone);
              place(obj.tok, at(obj.route, 0.55 * (1 - ease(Math.min(1, (e - 0.55) / 0.45)))));
            }
            if (e >= 1) finish(obj, now);
          } else {
            place(obj.tok, at(obj.route, ease(Math.min(1, e))));
            if (e >= 1) finish(obj, now);
          }
          return true;
        }
        if (now >= obj.fadeAt + 600) { remove(obj); return false; }
        if (now >= obj.fadeAt) obj.tok.a.style.opacity = String(Math.max(0, 1 - (now - obj.fadeAt) / 600));
        return true;
      });
      if (tokens.length || queue.length) loop();
    }
    function loop() { if (!raf && !dead) raf = requestAnimationFrame(frame); }

    // Show a transaction on the map; call done(tx) when it "arrives".
    function play(tx, done) {
      done = done || function () {};
      if (dead || document.hidden || tokens.length + queue.length >= MAX_TOKENS) { done(tx); return; }
      var now = performance.now();
      var last = queue.length ? queue[queue.length - 1].at : now - 1000;
      queue.push({ tx: tx, done: done, at: Math.max(now, last + 450) });
      loop();
    }

    function onBlock(fresh) {
      fresh.forEach(function (b) { b.txs.forEach(function (h) { play(C.txs[h], opts.onArrive); }); });
    }
    if (opts.subscribe) C.onBlock(onBlock);

    function destroy() {
      if (dead) return;
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      if (opts.subscribe) C.offBlock(onBlock);
      queue.forEach(function (j) { j.done(j.tx); });
      tokens.forEach(function (o) { if (!o.arrived) o.job.done(o.job.tx); });
      queue = [];
      tokens = [];
    }

    return { play: play, destroy: destroy };
  }

  window.SPJourney = { mount: mount };

  // Compact maps (index.html): <div data-journey="explorer.html">. Build the
  // chain after the page has loaded so the first paint is not held up.
  function autoMount() {
    var boxes = document.querySelectorAll("[data-journey]");
    if (!boxes.length) return;
    C.boot();
    Array.prototype.forEach.call(boxes, function (b) {
      mount(b, { compact: true, subscribe: true, linkPrefix: b.getAttribute("data-journey") });
    });
    C.start();
  }
  if (document.readyState === "complete") setTimeout(autoMount, 0);
  else window.addEventListener("load", function () { setTimeout(autoMount, 0); });
})();
