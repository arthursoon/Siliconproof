// "Test lots" view: replays the batch in flow-data.js on a loop. Lots are staggered so the flow
// never stops; each lot's own steps stay in order. The globe (globe.js) reads SPFlow.
(function () {
  "use strict";
  var F = window.FLOW;
  var $ = function (q) { return document.querySelector(q); };
  if (!F || !F.txs.length) { $("[data-mode-switch]").hidden = true; return; }

  // One city per test wallet. The batch gave lot n: distributor n%5, lab n%2, broker (n*3)%5, buyer n%3.
  var hub = function (city, role, lat, lon) { return { city: city, role: role, lat: lat, lon: lon, count: 0 }; };
  var D = [hub("Singapore", "Distributor", 1.35, 103.8), hub("Manila", "Distributor", 14.6, 121), hub("Ho Chi Minh City", "Distributor", 10.8, 106.7), hub("Jakarta", "Distributor", -6.2, 106.85), hub("Penang", "Distributor", 5.4, 100.3)];
  var L = [hub("Kuala Lumpur", "Lab", 3.14, 101.7), hub("Bangkok", "Lab", 13.75, 100.5)];
  var B = [hub("Hanoi", "Broker", 21.03, 105.85), hub("Cebu", "Broker", 10.3, 123.9), hub("Surabaya", "Broker", -7.25, 112.75), hub("Phnom Penh", "Broker", 11.55, 104.9), hub("Kota Kinabalu", "Broker", 5.98, 116.07)];
  var U = [hub("Yangon", "Buyer", 16.8, 96.15), hub("Davao", "Buyer", 7.07, 125.6), hub("Vientiane", "Buyer", 17.97, 102.6)];
  var HUBS = D.concat(L, B, U);

  var ORDER = { register: 0, test: 1, reject: 1, transfer: 2, split: 3, check: 4, blocked: 5 };
  // What happened, and the name of the result. Blocked sales carry the contract's own error name.
  var TEXT = { register: "New lot", test: "Lab test", reject: "Lab test", transfer: "To broker", split: "One chip out", check: "Seal checked", blocked: "Sale blocked" };
  var TAG = { register: "Registered", test: "Verified", reject: "Rejected by lab", transfer: "Transferred", split: "Split", check: "Buyer verified" };
  var ERR = { holder: "NotCurrentHolder", seal: "SealMismatch", rejected: "LotNotVerified" };
  var GAP = 1.2, STEP = 3.2;

  var byLot = new Map();
  F.txs.forEach(function (t) {
    var tx = { kind: t[0], lot: t[1], hash: t[2], block: t[3], why: t[4] };
    tx.text = TEXT[tx.kind];
    tx.tag = tx.kind === "blocked" ? ERR[tx.why] : TAG[tx.kind];
    tx.tone = tx.kind === "blocked" || tx.kind === "reject" ? "bad" : tx.kind === "register" ? "wait" : "ok";
    tx.url = "https://sepolia.etherscan.io/tx/" + tx.hash;
    if (!byLot.has(tx.lot)) byLot.set(tx.lot, []);
    byLot.get(tx.lot).push(tx);
  });
  var lots = Array.from(byLot.keys()).sort().map(function (name, i) {
    var n = Number(name.slice(2)), txs = byLot.get(name).sort(function (a, b) { return ORDER[a.kind] - ORDER[b.kind]; });
    var at = { d: D[n % 5], lab: L[n % 2], b: B[(n * 3) % 5], u: U[n % 3] };
    var has = {}; txs.forEach(function (t) { has[t.kind] = t; });
    at.d.count++;
    txs.forEach(function (tx) {
      // Which cities take part in this transaction.
      var holder = tx.why === "seal" ? at.b : at.d;
      tx.hubs = { register: [at.d], test: [at.lab, at.d], reject: [at.lab, at.d], transfer: [at.d, at.b], split: [at.b], check: [at.u, at.b], blocked: [holder, at.u] }[tx.kind];
    });
    if (has.transfer) { at.d.count--; at.b.count++; }
    return { name: name, i: i, start: i * GAP, txs: txs, life: (txs.length - 1) * STEP + 4.5, at: at, holder: has.transfer ? at.b : at.d, rejected: !!has.reject };
  });
  var duration = Math.max(lots.length * GAP, 30);
  var events = [];
  lots.forEach(function (l) { l.txs.forEach(function (tx, k) { events.push({ at: (l.start + k * STEP) % duration, tx: tx }); }); });
  events.sort(function (a, b) { return a.at - b.at; });

  var time = 24, speed = 1, playing = !matchMedia("(prefers-reduced-motion: reduce)").matches, last = 0, shown = -1;
  var picked = null, pool = events;
  window.SPFlow = { lots: lots, hubs: HUBS, duration: duration, step: STEP, time: function () { return time; }, on: false,
    picked: function () { return picked; }, select: select, mode: mode };

  var n = function (v) { return v.toLocaleString("en-US"); };
  $("[data-total]").textContent = n(events.length);
  $("[data-lots]").textContent = n(lots.length);
  document.querySelectorAll("[data-count-tag]").forEach(function (el) { el.textContent = n(events.filter(function (e) { return e.tx.tag === el.dataset.countTag; }).length); });
  $("[data-contract]").href = "https://sepolia.etherscan.io/address/" + F.contract;

  // Choosing a city shows only its transactions.
  function select(h) {
    picked = h === picked ? null : h;
    pool = picked ? events.filter(function (e) { return e.tx.hubs.indexOf(picked) > -1; }) : events;
    var chip = $("[data-picked]");
    chip.hidden = !picked;
    if (picked) chip.querySelector("span").textContent = picked.city + " · " + picked.role + " · " + n(pool.length) + " transactions";
    shown = -1; $("[data-feed]").textContent = ""; feed();
  }
  $("[data-picked]").addEventListener("click", function () { select(picked); });

  function row(tx) {
    var li = document.createElement("li"), a = document.createElement("a"), lot = document.createElement("code"), what = document.createElement("span"), tag = document.createElement("em");
    a.href = tx.url; a.target = "_blank"; a.rel = "noopener";
    li.className = "is-" + tx.tone;
    lot.textContent = tx.lot; what.textContent = tx.text; tag.textContent = tx.tag;
    a.setAttribute("aria-label", tx.lot + ", " + tx.text + ", " + tx.tag + ". Open on Etherscan");
    a.append(lot, what, tag); li.append(a); return li;
  }
  // The newest six events at the current replay time, newest first.
  function feed() {
    var lo = 0, hi = pool.length, now = time % duration;
    $("[data-progress]").style.transform = "scaleX(" + now / duration + ")";
    while (lo < hi) { var mid = (lo + hi) >> 1; if (pool[mid].at <= now) lo = mid + 1; else hi = mid; }
    var list = $("[data-feed]");
    // Never move a link out from under the pointer or the keyboard.
    if (lo === shown || (list.childElementCount && (list.matches(":hover") || list.contains(document.activeElement)))) return;
    shown = lo;
    list.textContent = "";
    for (var i = 1; i <= Math.min(4, pool.length); i++) list.append(row(pool[(lo - i + pool.length) % pool.length].tx));
  }
  function tick(now) {
    if (!window.SPFlow.on) return;
    if (last && playing) time += Math.min(.1, (now - last) / 1000) * speed;
    last = now; feed();
    requestAnimationFrame(tick);
  }

  var play = $("[data-flow-play]");
  function paint() { play.classList.toggle("is-playing", playing); play.setAttribute("aria-label", playing ? "Pause the flow" : "Play the flow"); }
  play.addEventListener("click", function () { playing = !playing; paint(); });
  document.querySelectorAll("[data-speed]").forEach(function (b) {
    b.addEventListener("click", function () {
      speed = Number(b.dataset.speed);
      document.querySelectorAll("[data-speed]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    });
  });

  function mode(flow) {
    var was = window.SPFlow.on;
    window.SPFlow.on = flow;
    document.body.dataset.mode = flow ? "flow" : "lot";
    document.querySelectorAll("[data-view-set]").forEach(function (b) { b.setAttribute("aria-pressed", String((b.dataset.viewSet === "flow") === flow)); });
    if (flow && !was) { last = 0; shown = -1; paint(); feed(); requestAnimationFrame(tick); }
    document.dispatchEvent(new CustomEvent("sp-mode"));
  }
  document.querySelectorAll("[data-view-set]").forEach(function (b) {
    b.addEventListener("click", function () {
      history.replaceState(null, "", b.dataset.viewSet === "flow" ? "#test-lots" : location.pathname);
      mode(b.dataset.viewSet === "flow");
    });
  });
  if (location.hash === "#test-lots") mode(true);
})();
