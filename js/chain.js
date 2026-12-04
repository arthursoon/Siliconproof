// The simulated SiliconProof demo network: the single source of data for the
// explorer (js/explorer.js) and the chip journey map (js/journey.js).
// Everything here is fake. The chain is generated in the browser from a fixed
// seed, so the same history appears on every visit, then a new block is made
// every 4 seconds. Nothing is sent anywhere. Call SPChain.boot() before use.
(function () {
  "use strict";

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

  // Cities on the chip journey map (real coordinates; the map is stylised).
  var CITIES = {
    shenzhen: { name: "Shenzhen", lat: 22.54, lon: 114.06 },
    hongkong: { name: "Hong Kong", lat: 22.32, lon: 114.17 },
    taipei: { name: "Taipei", lat: 25.03, lon: 121.56 },
    penang: { name: "Penang", lat: 5.41, lon: 100.33 },
    singapore: { name: "Singapore", lat: 1.35, lon: 103.82 },
    seoul: { name: "Seoul", lat: 37.57, lon: 126.98 },
    tokyo: { name: "Tokyo", lat: 35.68, lon: 139.69 }
  };

  function entity(name, role, city, place, about) {
    return { name: name, role: role, city: city, place: place, about: about, addr: addrFor(name) };
  }

  var SELLERS = [
    entity("Orion Components, Shenzhen", "seller", "shenzhen", "Shenzhen, China", "Independent distributor of microcontrollers and memory."),
    entity("Strait Electronics, Singapore", "seller", "singapore", "Singapore", "Independent distributor serving EMS customers across ASEAN."),
    entity("Kowloon Parts Trading", "seller", "hongkong", "Hong Kong", "Broker specialising in hard-to-find and end-of-life parts."),
    entity("Han River Components, Seoul", "seller", "seoul", "Seoul, South Korea", "Distributor of memory and power components.")
  ];
  var LABS = [
    entity("AsiaTest Labs, Penang", "lab", "penang", "Penang, Malaysia", "Accredited counterfeit-detection and reliability test lab."),
    entity("Formosa Reliability Lab, Taipei", "lab", "taipei", "Taipei, Taiwan", "Accredited component test and failure-analysis lab.")
  ];
  var BUYERS = [
    entity("Larkspur EMS, Penang", "buyer", "penang", "Penang, Malaysia", "Contract electronics manufacturer."),
    entity("Tanjong Automotive Systems, Singapore", "buyer", "singapore", "Singapore", "Maker of automotive control modules."),
    entity("Kanto Line Controls, Tokyo", "buyer", "tokyo", "Tokyo, Japan", "Maker of industrial control boards.")
  ];
  var CONTRACT = entity("SiliconProof Registry", "contract", null, "Demo network",
    "The smart contract that records lots, lab attestations, transfers, splits, scraps and flags.");
  var VALIDATORS = [
    entity("Validator node SG-1", "validator", "singapore", "Singapore", "Consortium node that seals blocks."),
    entity("Validator node MY-1", "validator", "penang", "Penang, Malaysia", "Consortium node that seals blocks."),
    entity("Validator node HK-1", "validator", "hongkong", "Hong Kong", "Consortium node that seals blocks.")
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
  // Contract error messages (revert reasons).
  var ERR_NOT_OWNER = "Seller does not own this lot";
  var ERR_SCRAPPED = "Lot scrapped – cannot be resold";
  var ERR_MISMATCH = "Seal or count mismatch – re-test required";
  var ERR_SPLIT_QTY = "Split quantity exceeds available quantity";
  var ERR_SPLIT_MIN = "Split quantity must be at least 1";
  var ERR_REJECTED = "Lot rejected by lab – transfers and splits blocked";
  var ERR_NOT_VERIFIED = "Lot not verified – lab test required";
  var ERR_ALREADY_SPLIT = "Lot already split – use a sub-lot";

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

  // ---- Split rules (the same checks the contract runs) -----------------------
  // Carving `qty` chips off `lot` makes two sub-lots: [qty, lot.qty - qty].
  function checkSplit(lot, qty) {
    if (!lot) return "Lot not found";
    if (lot.status === "Scrapped") return ERR_SCRAPPED;
    if (lot.status === "Blocked") return ERR_REJECTED;
    if (lot.status === "Flagged") return ERR_MISMATCH;
    if (lot.status === "Awaiting test") return ERR_NOT_VERIFIED;
    if (lot.status === "Split") return ERR_ALREADY_SPLIT;
    if (!(qty >= 1) || Math.floor(qty) !== qty) return ERR_SPLIT_MIN;
    if (qty >= lot.qty) return ERR_SPLIT_QTY;
    return null;
  }
  // Fixed fake seal for a preview sub-lot (does not touch the chain's random sequence).
  function previewSeal(key) {
    var h = 0x811c9dc5;
    for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    return "SEAL-" + (100000 + ((h >>> 0) % 900000));
  }
  // Dry run of splitLot(lotId, [qty, rest]): nothing is written to the chain.
  function previewSplit(lotId, qty) {
    var lot = lots[lotId];
    var reason = checkSplit(lot, qty);
    if (reason) return { ok: false, reason: reason, lot: lotId };
    var base = lot.children.length;
    var quantities = [qty, lot.qty - qty];
    return {
      ok: true, lot: lotId, quantities: quantities,
      call: 'splitLot("' + lotId + '", [' + quantities.join(", ") + "])",
      children: quantities.map(function (q, i) {
        var id = lotId + "-" + (base + i + 1);
        return { id: id, qty: q, seal: previewSeal(id + ":" + q), status: "Verified" };
      })
    };
  }

  // ---- Lot families ----------------------------------------------------------
  function familyRoot(lot) { while (lot.parent) lot = lots[lot.parent]; return lot; }
  function familyMembers(lot) {
    var out = [];
    (function walk(l) { out.push(l); l.children.forEach(function (c) { walk(lots[c]); }); })(familyRoot(lot));
    return out;
  }
  // Do a split lot's sub-lots add up to its quantity?
  function splitSum(lot) {
    var sum = 0;
    lot.children.forEach(function (c) { sum += lots[c].qty; });
    return { sum: sum, ok: sum === lot.qty };
  }
  function entityCity(addr) { var e = entities[addr]; return e && e.city ? e.city : null; }

  var booted = false;
  function boot() { if (!booted) { booted = true; init(); } }

  var SPChain = {
    BLOCK_MS: BLOCK_MS,
    ROLE_LABEL: ROLE_LABEL,
    FN: FN,
    CONTRACT: CONTRACT,
    CITIES: CITIES,
    ERRORS: {
      notOwner: ERR_NOT_OWNER, scrapped: ERR_SCRAPPED, mismatch: ERR_MISMATCH,
      splitQty: ERR_SPLIT_QTY, splitMin: ERR_SPLIT_MIN, rejected: ERR_REJECTED,
      notVerified: ERR_NOT_VERIFIED, alreadySplit: ERR_ALREADY_SPLIT
    },
    boot: boot,
    entities: entities,
    entityCity: entityCity,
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
    checkSplit: function (lotId, qty) { return checkSplit(lots[lotId], qty); },
    previewSplit: previewSplit,
    familyRoot: familyRoot,
    familyMembers: familyMembers,
    splitSum: splitSum,
    onBlock: function (fn) { listeners.push(fn); },
    offBlock: function (fn) { var i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); },
    start: function () { boot(); start(); }
  };
  window.SPChain = SPChain;
})();
