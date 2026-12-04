// SiliconProofScan: a simulated SiliconProof network and its block explorer.
// Everything here is fake. The chain is generated in the browser from a fixed
// seed, so the same history appears on every visit, then a new block is made
// every 4 seconds. Nothing is sent anywhere.
(function () {
  "use strict";

  /* =====================================================================
     1. Simulated network
     ===================================================================== */

  var BLOCK_MS = 4000;                       // one block every 4 seconds
  var DAY_BLOCKS = 86400000 / BLOCK_MS;      // 21,600 blocks in 24 hours
  var GENESIS_MS = Date.UTC(2026, 10, 1);    // demo network "launched" 1 Nov 2026
  var SEED = 20270127;                       // pitch day

  // Seeded random numbers (mulberry32) so the history is the same every time.
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rng = mulberry32(SEED);
  function rand(n) { return Math.floor(rng() * n); }
  function pick(arr) { return arr[rand(arr.length)]; }
  function chance(p) { return rng() < p; }
  function hex(n) {
    var s = "";
    while (s.length < n) s += ("00000000" + (Math.floor(rng() * 4294967296) >>> 0).toString(16)).slice(-8);
    return s.slice(0, n);
  }
  function newHash() { return "0x" + hex(64); }

  // Fixed fake address for a name (FNV-1a hash, stretched to 20 bytes).
  function addrFor(name) {
    var out = "";
    for (var r = 0; r < 5; r++) {
      var h = 0x811c9dc5 ^ (r * 0x9e3779b1);
      var s = name + "#" + r;
      for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
      out += ("00000000" + (h >>> 0).toString(16)).slice(-8);
    }
    return "0x" + out;
  }

  // ---- Fictional participants -------------------------------------------
  var ROLE_LABEL = {
    seller: "Verified seller",
    lab: "Accredited lab",
    buyer: "Buyer",
    contract: "Smart contract",
    validator: "Validator node"
  };

  function entity(name, role, place, about) {
    return { name: name, role: role, place: place, about: about, addr: addrFor(name) };
  }

  var SELLERS = [
    entity("Orion Components, Shenzhen", "seller", "Shenzhen, China", "Independent distributor of microcontrollers and memory."),
    entity("Strait Electronics, Singapore", "seller", "Singapore", "Independent distributor serving EMS customers across ASEAN."),
    entity("Kowloon Parts Trading", "seller", "Hong Kong", "Broker specialising in hard-to-find and end-of-life parts."),
    entity("Peninsula Semi Supply, Kuala Lumpur", "seller", "Kuala Lumpur, Malaysia", "Distributor of power and analog components.")
  ];
  var LABS = [
    entity("AsiaTest Labs, Penang", "lab", "Penang, Malaysia", "Accredited counterfeit-detection and reliability test lab."),
    entity("Hsinchu Reliability Lab", "lab", "Hsinchu, Taiwan", "Accredited component test and failure-analysis lab.")
  ];
  var BUYERS = [
    entity("Larkspur EMS, Johor Bahru", "buyer", "Johor Bahru, Malaysia", "Contract electronics manufacturer."),
    entity("Tanjong Automotive Systems, Singapore", "buyer", "Singapore", "Maker of automotive control modules."),
    entity("Mekong Line Controls, Ho Chi Minh City", "buyer", "Ho Chi Minh City, Vietnam", "Maker of industrial control boards.")
  ];
  var CONTRACT = entity("SiliconProof Registry", "contract", "Demo network",
    "The smart contract that records lots, lab attestations, transfers, splits, scraps and flags.");
  var VALIDATORS = [
    entity("Validator node SG-1", "validator", "Singapore", "Consortium node that seals blocks."),
    entity("Validator node MY-1", "validator", "Penang, Malaysia", "Consortium node that seals blocks."),
    entity("Validator node HK-1", "validator", "Hong Kong", "Consortium node that seals blocks.")
  ];
  var TRADERS = SELLERS.concat(BUYERS);

  var entities = {};
  SELLERS.concat(LABS, BUYERS, [CONTRACT], VALIDATORS).forEach(function (e) { entities[e.addr] = e; });

  // ---- Fictional parts ------------------------------------------------------
  var PARTS = [
    ["SPX-M32F4", "32-bit MCU, LQFP-64", [960, 1500, 2400]],
    ["SPX-D4G8", "DDR4 8 Gb DRAM, FBGA-78", [1000, 2000, 4000]],
    ["SPX-FG50K", "FPGA 50k LE, BGA-256", [90, 160, 320]],
    ["SPX-PM60", "Power MOSFET 60 V, TO-220", [500, 1000, 2500]],
    ["SPX-LDO33", "3.3 V LDO regulator, SOT-223", [2500, 3000, 5000]],
    ["SPX-CANT1", "CAN transceiver, SOIC-8", [2500, 5000]],
    ["SPX-GPHY1", "Gigabit Ethernet PHY, QFN-48", [490, 980, 2450]],
    ["SPX-AD16", "16-bit ADC, TSSOP-20", [250, 500, 1000]]
  ];

  var FN = {
    RegisterLot: "registerLot(string lotId, string partNo, uint32 qty, string sealId)",
    LabAttest: "attestLot(string lotId, bytes32 reportHash, bool pass)",
    Transfer: "transferLot(string lotId, address to, uint32 qty, string sealId)",
    Split: "splitLot(string lotId, uint32[] quantities)",
    Scrap: "scrapLot(string lotId, string reason)",
    Flag: "flagLot(string lotId, string reason)"
  };
  var ERR_NOT_OWNER = "Seller does not own this lot";
  var ERR_SCRAPPED = "Lot scrapped – cannot be resold";
  var ERR_MISMATCH = "Seal or count mismatch – re-test required";

  // ---- Chain state ---------------------------------------------------------
  var blocks = [];          // oldest first
  var firstBlock = 0;       // number of blocks[0]
  var blockByHash = {};
  var txs = {};             // hash -> tx
  var txSeq = 0;
  var lots = {};            // id -> lot
  var lotCount = 0;
  var lotSeq = 0;
  var active = [];          // lot ids that can still change
  var scrapped = [];
  var addrTxs = {};         // address -> [tx hash]
  var statusCount = {};
  var labReports = {};      // lab address -> count of attestations
  var listeners = [];

  function series(n) { // 0 -> A, 25 -> Z, 26 -> AA
    var s = "";
    n += 1;
    while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function nextLotId() {
    var id = "LOT-" + series(Math.floor(lotSeq / 99)) + ((lotSeq % 99) + 1);
    lotSeq++;
    return id;
  }
  function sealId() { return "SEAL-" + (100000 + rand(900000)); }

  function setStatus(lot, s) {
    if (lot.status) statusCount[lot.status]--;
    lot.status = s;
    statusCount[s] = (statusCount[s] || 0) + 1;
  }
  function addActive(lot) { lot.ai = active.length; active.push(lot.id); }
  function removeActive(lot) {
    if (lot.ai < 0) return;
    var last = active.pop();
    if (last !== lot.id) { active[lot.ai] = last; lots[last].ai = lot.ai; }
    lot.ai = -1;
  }

  function newLot(id, part, qty, owner, registrant, blockNum) {
    var lot = {
      id: id, partNo: part[0], desc: part[1], qty: qty,
      dateCode: "DC " + (2330 + rand(20)), seal: sealId(),
      owner: owner, registrant: registrant, lab: null, report: null,
      status: null, parent: null, children: [], txs: [], created: blockNum,
      createdTx: null, ai: -1, flagReason: null
    };
    setStatus(lot, "Awaiting test");
    lots[id] = lot;
    lotCount++;
    return lot;
  }

  function index(addr, hash) {
    if (!addr) return;
    (addrTxs[addr] = addrTxs[addr] || []).push(hash);
  }

  function addTx(block, t) {
    t.hash = newHash();
    t.seq = txSeq++;
    t.block = block.number;
    t.time = block.time;
    t.gas = 38000 + rand(64000);
    if (!t.ok) t.gas = 21000 + rand(9000);
    block.txs.push(t.hash);
    txs[t.hash] = t;
    index(t.from, t.hash);
    if (t.to && t.to !== t.from) index(t.to, t.hash);
    if (t.lot) lots[t.lot].txs.push(t.hash);
    return t;
  }

  // ---- Actions (one transaction each) -------------------------------------
  function actRegister(b) {
    var seller = pick(SELLERS);
    var part = pick(PARTS);
    var lot = newLot(nextLotId(), part, pick(part[2]), seller.addr, seller.addr, b.number);
    addActive(lot);
    var t = addTx(b, {
      type: "RegisterLot", from: seller.addr, to: null, lot: lot.id, ok: true,
      args: [["lotId", lot.id], ["partNo", lot.partNo], ["qty", lot.qty], ["sealId", lot.seal]]
    });
    lot.createdTx = t.hash;
    return true;
  }

  function actAttest(b, lot) {
    var lab = chance(0.65) ? LABS[0] : LABS[1];
    var retest = lot.status === "Flagged";
    var pass = retest ? chance(0.75) : chance(0.94);
    var report = newHash();
    lot.lab = lab.addr;
    lot.report = report;
    labReports[lab.addr] = (labReports[lab.addr] || 0) + 1;
    if (retest && pass) lot.seal = sealId();
    setStatus(lot, pass ? "Verified" : "Blocked");
    if (!pass) removeActive(lot);
    lot.flagReason = null;
    addTx(b, {
      type: "LabAttest", from: lab.addr, to: lot.owner, lot: lot.id, ok: true, retest: retest,
      args: [["lotId", lot.id], ["reportHash", report], ["pass", pass]]
    });
    return true;
  }

  function transferArgs(lot, to, qty, seal) {
    return [["lotId", lot.id], ["to", to], ["qty", qty], ["sealId", seal]];
  }

  function actTransfer(b, lot) {
    var others = TRADERS.filter(function (e) { return e.addr !== lot.owner; });
    var to = pick(others).addr;
    if (chance(0.05)) {
      // Receiver's count or seal check fails: the contract rejects it and the receiver flags the lot.
      addTx(b, {
        type: "Transfer", from: lot.owner, to: to, lot: lot.id, ok: false, reason: ERR_MISMATCH,
        args: transferArgs(lot, to, lot.qty - 1 - rand(Math.max(1, Math.floor(lot.qty / 20))), sealId())
      });
      setStatus(lot, "Flagged");
      lot.flagReason = "Seal or count mismatch at handover";
      addTx(b, {
        type: "Flag", from: to, to: lot.owner, lot: lot.id, ok: true,
        args: [["lotId", lot.id], ["reason", lot.flagReason]]
      });
      return true;
    }
    addTx(b, {
      type: "Transfer", from: lot.owner, to: to, lot: lot.id, ok: true,
      args: transferArgs(lot, to, lot.qty, lot.seal)
    });
    lot.owner = to;
    return true;
  }

  function actSplit(b, lot) {
    if (lot.qty < 2) return false;
    var qtys;
    if (lot.qty <= 12 || chance(0.25)) {
      // Peel off a single chip (for a sample, a repair, or a small order).
      qtys = [1, lot.qty - 1];
    } else {
      var k = 2 + rand(3);
      var cuts = [];
      while (cuts.length < k - 1) {
        var c = 1 + rand(lot.qty - 1);
        if (cuts.indexOf(c) < 0) cuts.push(c);
      }
      cuts.sort(function (x, y) { return x - y; });
      qtys = [];
      var prev = 0;
      cuts.concat([lot.qty]).forEach(function (c) { qtys.push(c - prev); prev = c; });
    }
    var part = [lot.partNo, lot.desc];
    var t = addTx(b, {
      type: "Split", from: lot.owner, to: null, lot: lot.id, ok: true, children: [],
      args: [["lotId", lot.id], ["quantities", "[" + qtys.join(", ") + "]"]]
    });
    qtys.forEach(function (q, i) {
      var child = newLot(lot.id + "-" + (i + 1), part, q, lot.owner, lot.registrant, b.number);
      child.dateCode = lot.dateCode;
      child.lab = lot.lab;
      child.report = lot.report;
      child.parent = lot.id;
      child.createdTx = t.hash;
      child.txs.push(t.hash);
      setStatus(child, "Verified");
      addActive(child);
      lot.children.push(child.id);
      t.children.push(child.id);
    });
    setStatus(lot, "Split");
    removeActive(lot);
    return true;
  }

  var SCRAP_REASONS = ["Damaged in handling", "Moisture exposure beyond limit", "Failed incoming inspection", "End of product life"];
  function actScrap(b, lot) {
    var reason = pick(SCRAP_REASONS);
    addTx(b, {
      type: "Scrap", from: lot.owner, to: null, lot: lot.id, ok: true,
      args: [["lotId", lot.id], ["reason", reason]]
    });
    setStatus(lot, "Scrapped");
    removeActive(lot);
    scrapped.push(lot.id);
    return true;
  }

  function actLabFlag(b, lot) {
    if (!lot.lab) return false;
    setStatus(lot, "Flagged");
    lot.flagReason = "Report under review by lab";
    addTx(b, {
      type: "Flag", from: lot.lab, to: lot.owner, lot: lot.id, ok: true,
      args: [["lotId", lot.id], ["reason", lot.flagReason]]
    });
    return true;
  }

  // Failed transactions the contract rejects.
  function failNotOwner(b, lot) {
    var cands = SELLERS.filter(function (e) { return e.addr !== lot.owner; });
    var from = pick(cands).addr;
    var to = pick(BUYERS).addr;
    addTx(b, {
      type: "Transfer", from: from, to: to, lot: lot.id, ok: false, reason: ERR_NOT_OWNER,
      args: transferArgs(lot, to, lot.qty, lot.seal)
    });
    return true;
  }
  function failScrapped(b) {
    if (!scrapped.length) return false;
    var lot = lots[pick(scrapped)];
    var to = pick(TRADERS.filter(function (e) { return e.addr !== lot.owner; })).addr;
    addTx(b, {
      type: "Transfer", from: lot.owner, to: to, lot: lot.id, ok: false, reason: ERR_SCRAPPED,
      args: transferArgs(lot, to, lot.qty, lot.seal)
    });
    return true;
  }
  function failFlagged(b, lot) {
    var to = pick(TRADERS.filter(function (e) { return e.addr !== lot.owner; })).addr;
    addTx(b, {
      type: "Transfer", from: lot.owner, to: to, lot: lot.id, ok: false, reason: ERR_MISMATCH,
      args: transferArgs(lot, to, lot.qty, lot.seal)
    });
    return true;
  }

  function isBuyer(addr) { return entities[addr] && entities[addr].role === "buyer"; }

  function doAction(b) {
    var r = rng();
    if (active.length < 40 || r < 0.2) return actRegister(b);
    if (r < 0.215) return failScrapped(b) || actRegister(b);
    var lot = lots[active[rand(active.length)]];
    if (r < 0.235 && lot.status === "Verified") return failNotOwner(b, lot);
    if (r < 0.245 && lot.status === "Verified") return actLabFlag(b, lot) || actRegister(b);

    for (var tries = 0; tries < 4; tries++) {
      if (tries) lot = lots[active[rand(active.length)]];
      var x = rng();
      switch (lot.status) {
        case "Awaiting test":
          return actAttest(b, lot);
        case "Flagged":
          return x < 0.65 ? actAttest(b, lot) : failFlagged(b, lot);
        case "Verified":
          if (isBuyer(lot.owner)) {
            // Most stock sits with the buyer until it is used; try another lot.
            if (x < 0.12) return actSplit(b, lot) || actScrap(b, lot);
            if (x < 0.18) return actScrap(b, lot);
            if (x < 0.3) return actTransfer(b, lot);
            break;
          }
          if (x < 0.86) return actTransfer(b, lot);
          if (x < 0.96) return actSplit(b, lot) || actTransfer(b, lot);
          return actScrap(b, lot);
      }
    }
    return actRegister(b);
  }

  function txCountDraw() {
    var r = rng();
    return r < 0.58 ? 0 : r < 0.85 ? 1 : r < 0.95 ? 2 : r < 0.99 ? 3 : 4;
  }

  function produceBlock(number) {
    var prev = blocks.length ? blocks[blocks.length - 1].hash : "0x" + "0".repeat(64);
    var b = {
      number: number, hash: newHash(), parentHash: prev,
      time: GENESIS_MS + number * BLOCK_MS,
      validator: VALIDATORS[number % VALIDATORS.length].addr,
      txs: []
    };
    var n = txCountDraw();
    for (var i = 0; i < n; i++) doAction(b);
    b.size = 540 + b.txs.length * (260 + rand(120));
    blocks.push(b);
    blockByHash[b.hash] = b;
    return b;
  }

  function blockAt(n) {
    var i = n - firstBlock;
    return i >= 0 && i < blocks.length ? blocks[i] : null;
  }
  function headNumber() { return blocks[blocks.length - 1].number; }

  // Rolling 24-hour transaction count.
  var tx24 = 0;
  function addTo24(b) {
    tx24 += b.txs.length;
    var old = blockAt(b.number - DAY_BLOCKS);
    if (old) tx24 -= old.txs.length;
  }

  // Build history: start on a fixed 6-hour boundary so the chain stays the
  // same for anyone who opens the page within the same 6 hours.
  function wallHead() { return Math.floor((Date.now() - GENESIS_MS) / BLOCK_MS); }
  function init() {
    var head = wallHead();
    var anchor = Math.floor(head / (DAY_BLOCKS / 4)) * (DAY_BLOCKS / 4);
    firstBlock = anchor - DAY_BLOCKS;
    for (var n = firstBlock; n <= head; n++) produceBlock(n);
    var from = head - DAY_BLOCKS + 1;
    tx24 = 0;
    for (var m = Math.max(from, firstBlock); m <= head; m++) tx24 += blockAt(m).txs.length;
  }

  var timer = null;
  function tick() {
    var target = wallHead();
    var fresh = [];
    while (headNumber() < target) {
      var b = produceBlock(headNumber() + 1);
      addTo24(b);
      fresh.push(b);
    }
    if (fresh.length) listeners.forEach(function (fn) { fn(fresh); });
    var next = GENESIS_MS + (headNumber() + 1) * BLOCK_MS;
    timer = setTimeout(tick, Math.max(50, next - Date.now() + 30));
  }
  function start() { if (!timer) tick(); }

  // Full custody history for a lot, including what it inherited from its parents.
  function lotHistory(lot) {
    var own = lot.txs.map(function (h) { return txs[h]; });
    if (!lot.parent) return own;
    var created = txs[lot.createdTx];
    var inherited = lotHistory(lots[lot.parent]).filter(function (t) { return t.seq <= created.seq; });
    return inherited.concat(own.filter(function (t) { return t.hash !== lot.createdTx; }));
  }

  function latestTxs(n) {
    var out = [];
    for (var i = blocks.length - 1; i >= 0 && out.length < n; i--) {
      var bt = blocks[i].txs;
      for (var j = bt.length - 1; j >= 0 && out.length < n; j--) out.push(txs[bt[j]]);
    }
    return out;
  }

  init();

  var SPChain = {
    BLOCK_MS: BLOCK_MS,
    ROLE_LABEL: ROLE_LABEL,
    FN: FN,
    CONTRACT: CONTRACT,
    entities: entities,
    lots: lots,
    txs: txs,
    blocks: blocks,
    blockAt: blockAt,
    blockByHash: blockByHash,
    head: function () { return blocks[blocks.length - 1]; },
    firstBlock: function () { return firstBlock; },
    latestBlocks: function (n) { return blocks.slice(-n).reverse(); },
    latestTxs: latestTxs,
    txsFor: function (addr) { return addrTxs[addr] || []; },
    lotHistory: lotHistory,
    labReports: function (addr) { return labReports[addr] || 0; },
    stats: function () {
      return {
        head: headNumber(),
        lots: lotCount,
        verified: statusCount["Verified"] || 0,
        flagged: statusCount["Flagged"] || 0,
        tx24: tx24
      };
    },
    onBlock: function (fn) { listeners.push(fn); },
    start: start
  };
  window.SPChain = SPChain;

  /* =====================================================================
     2. Explorer UI
     ===================================================================== */

  var view = document.getElementById("scan-view");
  if (!view) return;
  var form = document.getElementById("scan-search");
  var input = document.getElementById("scan-q");
  var C = SPChain;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function short(h, a, b) { a = a || 8; b = b || 6; return h.length > a + b + 1 ? h.slice(0, a) + "…" + h.slice(-b) : h; }
  function num(n) { return Number(n).toLocaleString("en-US"); }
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
  function utc(t) { return new Date(t).toISOString().replace("T", " ").slice(0, 19) + " UTC"; }
  function age(t) { return '<span class="age" data-t="' + t + '">' + ago(t) + "</span>"; }

  function nameOf(addr) { return C.entities[addr] ? C.entities[addr].name : short(addr, 10, 6); }
  function addrLink(addr, withAddr) {
    if (!addr) return '<span class="muted">—</span>';
    var html = '<a href="#addr/' + addr + '">' + esc(nameOf(addr)) + "</a>";
    if (withAddr) html += '<span class="scan-addr mono">' + short(addr, 10, 8) + "</span>";
    return html;
  }
  function lotLink(id) { return '<a class="mono" href="#lot/' + esc(id) + '">' + esc(id) + "</a>"; }
  function txLink(h, a, b) { return '<a class="mono" href="#tx/' + h + '">' + short(h, a || 10, b || 4) + "</a>"; }
  function blockLink(n) { return '<a class="mono" href="#block/' + n + '">' + num(n) + "</a>"; }
  function copyBtn(text) { return '<button type="button" class="scan-copy" data-copy="' + esc(text) + '" aria-label="Copy to clipboard">Copy</button>'; }

  var STATUS_CLASS = {
    "Verified": "badge-verified", "Flagged": "badge-flagged", "Blocked": "badge-blocked",
    "Scrapped": "badge-blocked", "Split": "badge-planned", "Awaiting test": "badge-pending"
  };
  function statusBadge(s) { return '<span class="badge ' + (STATUS_CLASS[s] || "badge-planned") + '">' + esc(s) + "</span>"; }
  function resultBadge(t) {
    return t.ok ? '<span class="badge badge-verified">Success</span>' : '<span class="badge badge-blocked">Failed</span>';
  }
  function method(type) { return '<span class="scan-method">' + esc(type) + "</span>"; }
  function roleBadge(role) { return '<span class="badge badge-role">' + esc(C.ROLE_LABEL[role] || role) + "</span>"; }

  function row(label, value) {
    return '<div class="scan-row"><dt>' + label + "</dt><dd>" + value + "</dd></div>";
  }
  function backLink() { return '<p class="scan-back"><a href="#">← Explorer home</a></p>'; }

  // ---- Home ----------------------------------------------------------------
  function blockRow(b, fresh) {
    return '<tr' + (fresh ? ' class="scan-new"' : "") + ">" +
      '<td><span class="scan-icon" aria-hidden="true">Bk</span>' + blockLink(b.number) + '<span class="scan-sub">' + age(b.time) + "</span></td>" +
      '<td class="opt">' + addrLink(b.validator) + "</td>" +
      '<td class="num"><a href="#block/' + b.number + '">' + b.txs.length + (b.txs.length === 1 ? " txn" : " txns") + "</a></td>" +
      "</tr>";
  }
  function txRow(t, fresh) {
    return '<tr' + (fresh ? ' class="scan-new"' : "") + ">" +
      '<td><span class="scan-icon" aria-hidden="true">Tx</span>' + txLink(t.hash) + '<span class="scan-sub">' + age(t.time) + "</span></td>" +
      "<td>" + method(t.type) + '<span class="scan-sub">' + lotLink(t.lot) + "</span></td>" +
      '<td class="opt"><span class="scan-sub-label">From</span> ' + addrLink(t.from) +
      (t.to ? '<br><span class="scan-sub-label">To</span> ' + addrLink(t.to) : "") + "</td>" +
      "<td>" + resultBadge(t) + "</td>" +
      "</tr>";
  }

  function statTiles() {
    var s = C.stats();
    function tile(label, value, id, cls) {
      return '<div class="scan-stat"><div class="scan-stat-label">' + label + '</div><div class="scan-stat-value ' + (cls || "") + '" id="' + id + '">' + value + "</div></div>";
    }
    return tile("Latest block", num(s.head), "st-head") +
      tile("Total lots", num(s.lots), "st-lots") +
      tile("Verified", num(s.verified), "st-verified", "is-verified") +
      tile("Flagged", num(s.flagged), "st-flagged", "is-flagged") +
      tile("Transactions (24h)", num(s.tx24), "st-tx24");
  }
  function updateStats() {
    var s = C.stats();
    [["st-head", s.head], ["st-lots", s.lots], ["st-verified", s.verified], ["st-flagged", s.flagged], ["st-tx24", s.tx24]]
      .forEach(function (p) { var el = document.getElementById(p[0]); if (el) el.textContent = num(p[1]); });
  }

  var LIST_ROWS = 10;
  function renderHome() {
    document.title = "SiliconProofScan — SiliconProof";
    view.innerHTML =
      '<h2 class="sr-only">Network overview</h2>' +
      '<div class="scan-stats">' + statTiles() + "</div>" +
      '<div class="scan-panels">' +
      '<section class="scan-panel" aria-labelledby="lb-h"><h2 id="lb-h">Latest Blocks</h2>' +
      '<table class="scan-table"><thead><tr><th scope="col">Block</th><th scope="col" class="opt">Sealed by</th><th scope="col" class="num">Txns</th></tr></thead>' +
      '<tbody id="lb-body">' + C.latestBlocks(LIST_ROWS).map(function (b) { return blockRow(b); }).join("") + "</tbody></table></section>" +
      '<section class="scan-panel" aria-labelledby="lt-h"><h2 id="lt-h">Latest Transactions</h2>' +
      '<table class="scan-table"><thead><tr><th scope="col">Tx hash</th><th scope="col">Method / lot</th><th scope="col" class="opt">From / to</th><th scope="col">Status</th></tr></thead>' +
      '<tbody id="lt-body">' + C.latestTxs(LIST_ROWS).map(function (t) { return txRow(t); }).join("") + "</tbody></table></section>" +
      "</div>";
  }

  function homeAddBlocks(fresh) {
    updateStats();
    var lb = document.getElementById("lb-body");
    var lt = document.getElementById("lt-body");
    if (!lb || !lt) return;
    var newTx = [];
    fresh.forEach(function (b) {
      lb.insertAdjacentHTML("afterbegin", blockRow(b, true));
      b.txs.forEach(function (h) { newTx.push(C.txs[h]); });
    });
    newTx.forEach(function (t) { lt.insertAdjacentHTML("afterbegin", txRow(t, true)); });
    while (lb.rows.length > LIST_ROWS) lb.deleteRow(-1);
    while (lt.rows.length > LIST_ROWS) lt.deleteRow(-1);
  }

  // ---- Lot -----------------------------------------------------------------
  function eventText(t, lot) {
    var a = {};
    t.args.forEach(function (p) { a[p[0]] = p[1]; });
    switch (t.type) {
      case "RegisterLot":
        return "Registered by " + addrLink(t.from) + " · " + num(a.qty) + " pcs · <span class=\"mono\">" + esc(a.sealId) + "</span>";
      case "LabAttest":
        return (t.retest ? "Re-test " : "Lab test ") + (a.pass ? '<span class="ok">PASS</span>' : '<span class="bad">FAIL</span>') +
          " by " + addrLink(t.from) + ' · report <span class="mono">' + short(a.reportHash, 8, 6) + "</span>";
      case "Transfer":
        return t.ok ? "Transferred " + addrLink(t.from) + " → " + addrLink(t.to)
          : 'Transfer rejected (' + addrLink(t.from) + " → " + addrLink(t.to) + '): <span class="bad">' + esc(t.reason) + "</span>";
      case "Split":
        return "Split by " + addrLink(t.from) + " into " + t.children.map(function (c) {
          return lotLink(c) + " (" + num(C.lots[c].qty) + ")";
        }).join(", ");
      case "Scrap":
        return "Scrapped by " + addrLink(t.from) + " · " + esc(a.reason);
      case "Flag":
        return '<span class="warn">Flagged</span> by ' + addrLink(t.from) + " · " + esc(a.reason);
    }
    return esc(t.type);
  }

  var STATUS_NOTE = {
    "Verified": "This lot has valid accredited-lab evidence and an unbroken chain of custody on the network. It is not a guarantee that every chip is authentic.",
    "Flagged": "Something didn't match at a handover or the lab is reviewing its report. A fresh accredited-lab re-test is needed before the lot can be transferred.",
    "Blocked": "The lab test failed. The contract will not accept transfers of this lot.",
    "Scrapped": "The owner scrapped this lot. The contract rejects any attempt to resell it.",
    "Split": "This lot was split into smaller lots. Each child lot carries this lot's history.",
    "Awaiting test": "Registered by the seller. Waiting for an accredited lab to attest a test report."
  };

  function renderLot(id) {
    var lot = C.lots[id];
    if (!lot) return renderNotFound(id);
    document.title = lot.id + " — SiliconProofScan";
    var hist = C.lotHistory(lot);
    var timeline = hist.map(function (t) {
      var inherited = t.lot !== lot.id;
      return '<li class="scan-ev ' + (t.ok ? "" : "is-failed") + (inherited ? " is-inherited" : "") + '">' +
        '<div class="scan-ev-head">' + method(t.type) + " " + txLink(t.hash) +
        ' <span class="muted">· block ' + blockLink(t.block) + " · " + age(t.time) + "</span>" +
        (inherited ? ' <span class="scan-inherited">from ' + lotLink(t.lot) + "</span>" : "") + "</div>" +
        '<div class="scan-ev-body">' + eventText(t, lot) + "</div></li>";
    }).join("");

    view.innerHTML = backLink() +
      '<h2 class="scan-title">Lot <span class="mono">' + esc(lot.id) + "</span> " + statusBadge(lot.status) + "</h2>" +
      '<div class="scan-card"><dl class="scan-dl">' +
      row("Status", statusBadge(lot.status) + '<p class="scan-note">' + STATUS_NOTE[lot.status] + "</p>" +
        (lot.flagReason && lot.status === "Flagged" ? '<p class="scan-note warn">Reason: ' + esc(lot.flagReason) + "</p>" : "")) +
      row("Part", '<span class="mono">' + esc(lot.partNo) + "</span> · " + esc(lot.desc)) +
      row("Date code", '<span class="mono">' + esc(lot.dateCode) + "</span>") +
      row("Quantity", num(lot.qty) + (lot.qty === 1 ? " chip" : " pcs")) +
      row("Seal", '<span class="mono">' + esc(lot.seal) + "</span>") +
      row("Owner", addrLink(lot.owner, true)) +
      row("Registered by", addrLink(lot.registrant)) +
      row("Lab", lot.lab ? addrLink(lot.lab) : '<span class="muted">Not tested yet</span>') +
      row("Report hash", lot.report
        ? '<span class="mono scan-break">' + lot.report + "</span> " + copyBtn(lot.report) +
          '<p class="scan-note">SHA-256 hash of the lab report. The report itself stays private; anyone holding a copy can hash it and compare.</p>'
        : '<span class="muted">—</span>') +
      (lot.parent ? row("Split from", lotLink(lot.parent)) : "") +
      (lot.children.length ? row("Split into", lot.children.map(lotLink).join(", ")) : "") +
      "</dl></div>" +
      '<h3 class="scan-h3">Custody timeline</h3>' +
      '<ol class="scan-timeline">' + timeline + "</ol>";
  }

  // ---- Transaction ---------------------------------------------------------
  function renderTx(hash) {
    var t = C.txs[hash.toLowerCase()];
    if (!t) return renderNotFound(hash);
    document.title = "Tx " + short(t.hash) + " — SiliconProofScan";
    var input = t.args.map(function (p) {
      var v = p[1];
      var shown;
      if (p[0] === "to") shown = addrLink(v) + ' <span class="scan-addr mono">' + short(v, 10, 8) + "</span>";
      else if (p[0] === "lotId") shown = lotLink(v);
      else shown = '<span class="mono scan-break">' + esc(v) + "</span>";
      return "<tr><td class=\"mono\">" + esc(p[0]) + "</td><td>" + shown + "</td></tr>";
    }).join("");

    view.innerHTML = backLink() +
      '<h2 class="scan-title">Transaction details</h2>' +
      '<div class="scan-card"><dl class="scan-dl">' +
      row("Transaction hash", '<span class="mono scan-break">' + t.hash + "</span> " + copyBtn(t.hash)) +
      row("Status", resultBadge(t) + (t.ok ? "" : '<p class="scan-error">Reverted: ' + esc(t.reason) + "</p>")) +
      row("Block", blockLink(t.block)) +
      row("Timestamp", age(t.time) + ' <span class="muted">(' + utc(t.time) + ")</span>") +
      row("From", addrLink(t.from, true)) +
      row("To", t.to ? addrLink(t.to, true) : '<span class="muted">—</span>') +
      row("Contract", addrLink(C.CONTRACT.addr, true)) +
      row("Function", method(t.type) + '<div class="mono scan-fn scan-break">' + esc(C.FN[t.type]) + "</div>") +
      row("Lot", lotLink(t.lot)) +
      (t.type === "Split" ? row("New lots", t.children.map(lotLink).join(", ")) : "") +
      row("Input data", '<table class="scan-input"><thead><tr><th scope="col">Name</th><th scope="col">Value</th></tr></thead><tbody>' + input + "</tbody></table>") +
      row("Gas used", num(t.gas)) +
      "</dl></div>";
  }

  // ---- Address / company ---------------------------------------------------
  var MAX_ROWS = 25;
  function txTable(list) {
    if (!list.length) return '<p class="muted">No transactions yet.</p>';
    return '<div class="scan-scroll"><table class="scan-table"><thead><tr><th scope="col">Tx hash</th><th scope="col">Method / lot</th><th scope="col" class="opt">From / to</th><th scope="col">Status</th></tr></thead><tbody>' +
      list.map(function (t) { return txRow(t); }).join("") + "</tbody></table></div>";
  }
  function lotTable(list) {
    if (!list.length) return '<p class="muted">None right now.</p>';
    return '<div class="scan-scroll"><table class="scan-table"><thead><tr><th scope="col">Lot</th><th scope="col" class="opt">Part</th><th scope="col" class="num">Qty</th><th scope="col">Status</th></tr></thead><tbody>' +
      list.map(function (l) {
        return "<tr><td>" + lotLink(l.id) + '</td><td class="opt">' + esc(l.desc) + '</td><td class="num">' + num(l.qty) + "</td><td>" + statusBadge(l.status) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  function shown(n, total) { return total > n ? '<p class="scan-note">Showing the latest ' + n + " of " + num(total) + ".</p>" : ""; }

  function renderAddr(addr) {
    addr = addr.toLowerCase();
    var e = C.entities[addr];
    if (!e) return renderNotFound(addr);
    document.title = e.name + " — SiliconProofScan";
    var rows = row("Name", esc(e.name)) +
      row("Role", roleBadge(e.role)) +
      row("Location", esc(e.place)) +
      row("Address", '<span class="mono scan-break">' + e.addr + "</span> " + copyBtn(e.addr)) +
      row("About", esc(e.about));
    var body = "";

    if (e.role === "contract") {
      var s = C.stats();
      rows += row("Lots recorded", num(s.lots)) + row("Transactions (24h)", num(s.tx24));
      body = '<h3 class="scan-h3">Recent transactions</h3>' + txTable(C.latestTxs(MAX_ROWS));
    } else if (e.role === "validator") {
      var sealed = [];
      for (var i = C.blocks.length - 1; i >= 0 && sealed.length < MAX_ROWS; i--) if (C.blocks[i].validator === addr) sealed.push(C.blocks[i]);
      body = '<h3 class="scan-h3">Recent blocks sealed</h3><div class="scan-scroll"><table class="scan-table"><thead><tr><th scope="col">Block</th><th scope="col" class="num">Txns</th></tr></thead><tbody>' +
        sealed.map(function (b) { return "<tr><td>" + blockLink(b.number) + '<span class="scan-sub">' + age(b.time) + '</span></td><td class="num">' + b.txs.length + "</td></tr>"; }).join("") +
        "</tbody></table></div>";
    } else {
      var hashes = C.txsFor(addr);
      var recent = hashes.slice(-MAX_ROWS).reverse().map(function (h) { return C.txs[h]; });
      var held = [];
      var tested = [];
      Object.keys(C.lots).forEach(function (id) {
        var l = C.lots[id];
        if (l.owner === addr && (l.status === "Verified" || l.status === "Flagged" || l.status === "Awaiting test")) held.push(l);
        if (e.role === "lab" && l.lab === addr && !l.parent) tested.push(l);
      });
      held.reverse();
      tested.reverse();
      rows += row("Transactions", num(hashes.length));
      if (e.role === "lab") {
        rows += row("Reports attested", num(C.labReports(addr)));
        body = '<h3 class="scan-h3">Lots tested</h3>' + lotTable(tested.slice(0, MAX_ROWS)) + shown(MAX_ROWS, tested.length);
      } else {
        rows += row("Lots held", num(held.length));
        body = '<h3 class="scan-h3">Lots held</h3>' + lotTable(held.slice(0, MAX_ROWS)) + shown(MAX_ROWS, held.length);
      }
      body += '<h3 class="scan-h3">Recent transactions</h3>' + txTable(recent) + shown(MAX_ROWS, hashes.length);
    }

    view.innerHTML = backLink() +
      '<h2 class="scan-title">' + esc(e.name) + " " + roleBadge(e.role) + "</h2>" +
      '<div class="scan-card"><dl class="scan-dl">' + rows + "</dl></div>" + body;
  }

  // ---- Block ---------------------------------------------------------------
  function renderBlock(n) {
    var b = C.blockAt(parseInt(n, 10));
    if (!b) return renderNotFound(n, parseInt(n, 10) < C.firstBlock() ? "The demo explorer only keeps about the last 24 hours of blocks." : "");
    document.title = "Block " + num(b.number) + " — SiliconProofScan";
    var list = b.txs.map(function (h) { return C.txs[h]; });
    var prev = C.blockAt(b.number - 1), next = C.blockAt(b.number + 1);
    view.innerHTML = backLink() +
      '<h2 class="scan-title">Block <span class="mono">#' + num(b.number) + "</span></h2>" +
      '<p class="scan-pager">' + (prev ? '<a href="#block/' + prev.number + '">← Previous</a>' : "") +
      (next ? '<a href="#block/' + next.number + '">Next →</a>' : "") + "</p>" +
      '<div class="scan-card"><dl class="scan-dl">' +
      row("Block height", '<span class="mono">' + num(b.number) + "</span>") +
      row("Timestamp", age(b.time) + ' <span class="muted">(' + utc(b.time) + ")</span>") +
      row("Transactions", b.txs.length + (b.txs.length === 1 ? " transaction" : " transactions")) +
      row("Sealed by", addrLink(b.validator, true)) +
      row("Block hash", '<span class="mono scan-break">' + b.hash + "</span>") +
      row("Parent hash", C.blockByHash[b.parentHash]
        ? '<a class="mono scan-break" href="#block/' + (b.number - 1) + '">' + b.parentHash + "</a>"
        : '<span class="mono scan-break">' + b.parentHash + "</span>") +
      row("Size", num(b.size) + " bytes") +
      "</dl></div>" +
      '<h3 class="scan-h3">Transactions</h3>' + txTable(list);
  }

  // ---- Not found / search --------------------------------------------------
  function renderNotFound(q, extra) {
    document.title = "Not found — SiliconProofScan";
    view.innerHTML = backLink() +
      '<div class="scan-card scan-empty"><h2 class="scan-title">No results</h2>' +
      "<p>Nothing on the demo network matches <span class=\"mono scan-break\">" + esc(q) + "</span>.</p>" +
      (extra ? "<p class=\"muted\">" + esc(extra) + "</p>" : "") +
      '<p class="muted">Search by lot ID (for example <span class="mono">LOT-A7</span>), a transaction hash (0x + 64 characters), a company address (0x + 40 characters), a block number or a company name.</p></div>';
  }

  function resolve(q) {
    q = q.trim();
    if (!q) return "";
    var lower = q.toLowerCase();
    if (/^0x[0-9a-f]{64}$/.test(lower)) {
      if (C.txs[lower]) return "#tx/" + lower;
      if (C.blockByHash[lower]) return "#block/" + C.blockByHash[lower].number;
      return "#search/" + encodeURIComponent(q);
    }
    if (/^0x[0-9a-f]{40}$/.test(lower)) return "#addr/" + lower;
    if (/^#?[\d,]+$/.test(q)) return "#block/" + q.replace(/[#,]/g, "");
    var lotId = q.toUpperCase().replace(/\s+/g, "");
    if (!/^LOT-/.test(lotId)) lotId = "LOT-" + lotId.replace(/^LOT/, "");
    if (C.lots[lotId]) return "#lot/" + lotId;
    var match = Object.keys(C.entities).filter(function (a) { return C.entities[a].name.toLowerCase().indexOf(lower) >= 0; });
    if (match.length) return "#addr/" + match[0];
    return "#search/" + encodeURIComponent(q);
  }

  // ---- Router --------------------------------------------------------------
  var current = { name: "home", arg: "" };
  var fromSearch = false;
  function route() {
    if (!fromSearch && input) input.value = "";
    fromSearch = false;
    var h = decodeURIComponent(location.hash.replace(/^#/, ""));
    var slash = h.indexOf("/");
    var name = slash < 0 ? h : h.slice(0, slash);
    var arg = slash < 0 ? "" : h.slice(slash + 1);
    var wasHome = current.name === "home";
    current = { name: name || "home", arg: arg };
    switch (name) {
      case "lot": renderLot(arg.toUpperCase()); break;
      case "tx": renderTx(arg); break;
      case "addr": renderAddr(arg); break;
      case "block": renderBlock(arg); break;
      case "search": renderNotFound(arg); break;
      default: current.name = "home"; renderHome();
    }
    if (current.name !== "home" || !wasHome) {
      var top = document.getElementById("scan-top");
      if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView();
      view.focus({ preventScroll: true });
    }
  }

  // Refresh a detail view when a new block touches what it shows.
  function touches(fresh) {
    var c = current;
    if (c.name === "addr" && C.entities[c.arg.toLowerCase()] && C.entities[c.arg.toLowerCase()].role !== "validator") {
      if (C.entities[c.arg.toLowerCase()].role === "contract") return fresh.some(function (b) { return b.txs.length; });
      var a = c.arg.toLowerCase();
      return fresh.some(function (b) { return b.txs.some(function (h) { var t = C.txs[h]; return t.from === a || t.to === a; }); });
    }
    if (c.name === "lot") {
      var id = c.arg.toUpperCase();
      return fresh.some(function (b) {
        return b.txs.some(function (h) { var t = C.txs[h]; return t.lot === id || (id.indexOf(t.lot + "-") === 0); });
      });
    }
    if (c.name === "block") return fresh.some(function (b) { return b.number === parseInt(c.arg, 10) + 1; });
    return false;
  }

  C.onBlock(function (fresh) {
    if (current.name === "home") homeAddBlocks(fresh);
    else if (touches(fresh)) {
      var y = window.scrollY;
      route();
      window.scrollTo(0, y);
    }
  });

  // Ages tick every second.
  setInterval(function () {
    var els = document.querySelectorAll(".age[data-t]");
    for (var i = 0; i < els.length; i++) els[i].textContent = ago(+els[i].getAttribute("data-t"));
  }, 1000);

  // Copy buttons.
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest && ev.target.closest(".scan-copy");
    if (!btn) return;
    var text = btn.getAttribute("data-copy");
    function done() { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy"; }, 1500); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
  });

  // Search.
  if (form && input) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var target = resolve(input.value);
      if (!target) return;
      fromSearch = true;
      if (location.hash === target) route(); else location.hash = target;
    });
  }

  // Example searches that always exist.
  var ex = document.getElementById("scan-examples");
  if (ex) {
    // Show off a top-level lot with a long custody history.
    var exLot = "LOT-A7";
    Object.keys(C.lots).forEach(function (id) {
      var l = C.lots[id];
      if (!l.parent && l.status !== "Blocked" && l.txs.length > C.lots[exLot].txs.length) exLot = id;
    });
    var failed = C.latestTxs(400).filter(function (t) { return !t.ok; })[0] || C.latestTxs(1)[0];
    ex.innerHTML = "Try: " + lotLink(exLot) + " · " +
      '<a href="#tx/' + failed.hash + '">a failed transaction</a> · ' +
      addrLink(SELLERS[0].addr);
  }

  window.addEventListener("hashchange", route);
  route();
  C.start();
})();
