// The simulated SiliconProof network: the source of data for every
// simulated view (network section of the Explorer, inventory demo).
// Everything here is generated, not real. The chain is generated in
// the browser from a fixed seed, so the same history appears on every visit,
// then a new block is made every 4 seconds. Nothing is sent anywhere.
// Call SPChain.boot() before reading data; SPChain.start() adds live blocks.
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

  // Fixed fake hex string for any text (FNV-1a, stretched). Used for addresses
  // and for demo-only hashes that must not disturb the chain's random sequence.
  function hashText(text, nHex) {
    var out = "";
    for (var r = 0; out.length < nHex; r++) {
      var h = 0x811c9dc5 ^ Math.imul(r + 1, 0x9e3779b1);
      var s = text + "#" + r;
      for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
      out += ("00000000" + (h >>> 0).toString(16)).slice(-8);
    }
    return out.slice(0, nHex);
  }
  function addrFor(name) { return "0x" + hashText(name, 40); }
  function demoHash(text) { return "0x" + hashText("demo:" + text, 64); }

  // ---- Cities where the simulated companies are based --
  var CITIES = {
    shenzhen: { name: "Shenzhen", lat: 22.54, lon: 114.06 },
    hongkong: { name: "Hong Kong", lat: 22.32, lon: 114.17 },
    taipei: { name: "Taipei", lat: 25.03, lon: 121.56 },
    penang: { name: "Penang", lat: 5.41, lon: 100.33 },
    singapore: { name: "Singapore", lat: 1.35, lon: 103.82 },
    seoul: { name: "Seoul", lat: 37.57, lon: 126.98 },
    tokyo: { name: "Tokyo", lat: 35.68, lon: 139.69 }
  };

  // ---- Fictional participants -------------------------------------------
  var ROLE_LABEL = {
    seller: "Verified seller",
    lab: "Accredited lab",
    buyer: "Buyer",
    contract: "Smart contract",
    validator: "Validator node"
  };
  function entity(name, role, kind, city, place, about) {
    return { name: name, role: role, kind: kind, city: city, place: place, about: about, addr: addrFor(name) };
  }

  var ORION = entity("Orion Components, Shenzhen", "seller", "Distributor", "shenzhen", "Shenzhen, China", "Independent distributor of microcontrollers and memory.");
  var STRAIT = entity("Strait Electronics, Singapore", "seller", "Distributor", "singapore", "Singapore", "Independent distributor serving manufacturers across ASEAN.");
  var KOWLOON = entity("Kowloon Parts Trading", "seller", "Broker", "hongkong", "Hong Kong", "Broker for hard-to-find and end-of-life parts.");
  var SEOULSEMI = entity("Seoul Semi Brokers", "seller", "Broker", "seoul", "Seoul, South Korea", "Broker for memory, FPGAs and power parts.");
  var ASIATEST = entity("AsiaTest Labs, Penang", "lab", "Lab", "penang", "Penang, Malaysia", "Accredited counterfeit-detection test lab.");
  var FORMOSA = entity("Formosa Reliability Lab, Taipei", "lab", "Lab", "taipei", "Taipei, Taiwan", "Accredited component test and failure-analysis lab.");
  var LARKSPUR = entity("Larkspur EMS, Penang", "buyer", "Buyer", "penang", "Penang, Malaysia", "Contract electronics manufacturer.");
  var TANJONG = entity("Tanjong Industrial Systems, Singapore", "buyer", "Buyer", "singapore", "Singapore", "Maker of automotive control modules.");
  var KANTO = entity("Kanto Line Controls, Tokyo", "buyer", "Buyer", "tokyo", "Tokyo, Japan", "Maker of industrial control boards.");

  var SELLERS = [ORION, STRAIT, KOWLOON, SEOULSEMI];
  var LABS = [ASIATEST, FORMOSA];
  var BUYERS = [LARKSPUR, TANJONG, KANTO];
  var CONTRACT = entity("SiliconProof Registry", "contract", "Contract", null, "Simulated network",
    "The smart contract that records lots, lab attestations, transfers, splits, scraps and flags.");
  var VALIDATORS = [
    entity("Validator node SG-1", "validator", "Validator", "singapore", "Singapore", "Consortium node that seals blocks."),
    entity("Validator node MY-1", "validator", "Validator", "penang", "Penang, Malaysia", "Consortium node that seals blocks."),
    entity("Validator node HK-1", "validator", "Validator", "hongkong", "Hong Kong", "Consortium node that seals blocks.")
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

  // The LOT-A9 lab report. Its real SHA-256 is the report hash recorded on-chain,
  // so the hash tamper demo can check it in the browser with Web Crypto.
  var REPORT_A7 = [
    "TEST REPORT AT-2611-0417",
    "Lab: AsiaTest Labs, Penang (accredited)",
    "Lot: LOT-A9",
    "Part: SPX-M32F4 32-bit MCU, LQFP-64",
    "Quantity: 1,400 pcs, date code DC 2338",
    "Seal: SEAL-417007",
    "Method: AS6171 test plan, 116-piece sample",
    "External visual: PASS",
    "X-ray: PASS",
    "XRF lead finish: PASS",
    "Decapsulation and die marking: PASS",
    "Electrical test at 25 C: PASS",
    "Result: PASS"
  ].join("\n");
  var REPORT_A7_HASH = "0x9fc4f419acccdb0bc085e1e59b7e7f29cf5c182c8966afce9ba31410040de0d2";

  // ---- Chain state ---------------------------------------------------------
  var blocks = [];          // oldest first
  var firstBlock = 0;       // number of blocks[0]
  var blockByHash = {};
  var txs = {};             // hash -> tx
  var txSeq = 0;
  var lots = {};            // id -> lot
  var lotCount = 0;
  var lotSeq = 0;
  var active = [];          // generated lot ids that can still change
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
  // Generated lots start at series D; A, B and C are kept for the sample lots.
  function nextLotId() {
    var id = "LOT-" + series(3 + Math.floor(lotSeq / 99)) + ((lotSeq % 99) + 1);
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

  function newLot(id, part, qty, owner, registrant, blockNum, seal) {
    var lot = {
      id: id, partNo: part[0], desc: part[1], qty: qty, regQty: qty,
      dateCode: "DC " + (2330 + rand(20)), seal: seal || sealId(),
      owner: owner, registrant: registrant, lab: null, report: null,
      status: null, parent: null, children: [], txs: [], created: blockNum,
      createdTx: null, ai: -1, flagReason: null, sample: false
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
    t.gas = t.ok ? 38000 + rand(64000) : 21000 + rand(9000);
    block.txs.push(t.hash);
    txs[t.hash] = t;
    index(t.from, t.hash);
    if (t.to && t.to !== t.from) index(t.to, t.hash);
    if (t.lot) lots[t.lot].txs.push(t.hash);
    return t;
  }

  function transferArgs(lot, to, qty, seal) {
    return [["lotId", lot.id], ["to", to], ["qty", qty], ["sealId", seal]];
  }

  // ---- Rules (the checks the smart contract runs) ----------------------------
  // Each check: { label, pass, reason, outcome }. Evaluation stops at the first failure.
  // Outcomes: REJECTED (not allowed), BLOCKED (lot cannot move), FLAGGED (needs re-test), OK.
  function evaluate(action) {
    var lot = lots[action.lotId];
    var checks = [];
    function check(label, pass, reason, outcome) {
      checks.push({ label: label, pass: pass, reason: pass ? null : reason, outcome: pass ? null : outcome });
      return pass;
    }
    function done() {
      var fail = checks.filter(function (c) { return !c.pass; })[0];
      return { ok: !fail, outcome: fail ? fail.outcome : "OK", reason: fail ? fail.reason : null, checks: checks, lot: lot };
    }
    if (!check("Lot exists on the network", !!lot, "Lot not found", "REJECTED")) return done();
    if (!check("Lot is not scrapped", lot.status !== "Scrapped", ERR_SCRAPPED, "BLOCKED")) return done();
    if (!check("Lot passed its lab test", lot.status !== "Blocked", ERR_REJECTED, "BLOCKED")) return done();
    if (!check("Caller owns the lot", action.from === lot.owner, ERR_NOT_OWNER, "REJECTED")) return done();
    if (!check("Lot is not flagged", lot.status !== "Flagged", ERR_MISMATCH, "FLAGGED")) return done();
    if (!check("Lot has a lab attestation", lot.status !== "Awaiting test", ERR_NOT_VERIFIED, "REJECTED")) return done();
    if (!check("A lab has checked the reseal", lot.status !== "Re-check needed", ERR_NOT_VERIFIED, "REJECTED")) return done();
    if (action.type === "split") {
      var q = action.qty;
      if (!check("Split quantity is at least 1", q >= 1 && Math.floor(q) === q, ERR_SPLIT_MIN, "REJECTED")) return done();
      check("Enough chips left in the lot", q < lot.qty, ERR_SPLIT_QTY, "REJECTED");
      return done();
    }
    var seal = action.seal == null ? lot.seal : action.seal;
    var qty = action.qty == null ? lot.qty : action.qty;
    check("Seal and count match the record", seal === lot.seal && qty === lot.qty, ERR_MISMATCH, "FLAGGED");
    return done();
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

  function attest(b, lot, lab, pass, report) {
    var retest = lot.status === "Flagged";
    lot.lab = lab.addr;
    lot.report = report;
    labReports[lab.addr] = (labReports[lab.addr] || 0) + 1;
    if (retest && pass) lot.seal = sealId();
    setStatus(lot, pass ? "Verified" : "Blocked");
    if (!pass) removeActive(lot);
    lot.flagReason = null;
    return addTx(b, {
      type: "LabAttest", from: lab.addr, to: lot.owner, lot: lot.id, ok: true, retest: retest,
      args: [["lotId", lot.id], ["reportHash", report], ["pass", pass]]
    });
  }
  function actAttest(b, lot) {
    var lab = chance(0.65) ? ASIATEST : FORMOSA;
    var pass = lot.status === "Flagged" ? chance(0.75) : chance(0.94);
    attest(b, lot, lab, pass, newHash());
    return true;
  }

  function transferOk(b, lot, to) {
    addTx(b, { type: "Transfer", from: lot.owner, to: to, lot: lot.id, ok: true, args: transferArgs(lot, to, lot.qty, lot.seal) });
    lot.owner = to;
  }
  function flag(b, lot, by, reason) {
    setStatus(lot, "Flagged");
    lot.flagReason = reason;
    addTx(b, { type: "Flag", from: by, to: lot.owner, lot: lot.id, ok: true, args: [["lotId", lot.id], ["reason", reason]] });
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
      flag(b, lot, to, "Seal or count mismatch at handover");
      return true;
    }
    transferOk(b, lot, to);
    return true;
  }

  // A split carves sub-lots off a lot; the lot keeps the rest.
  function split(b, lot, quantities) {
    var t = addTx(b, {
      type: "Split", from: lot.owner, to: null, lot: lot.id, ok: true, children: [],
      args: [["lotId", lot.id], ["quantities", "[" + quantities.join(", ") + "]"]]
    });
    quantities.forEach(function (q) {
      var id = lot.id + "-" + (lot.children.length + 1);
      var child = newLot(id, [lot.partNo, lot.desc], q, lot.owner, lot.registrant, b.number);
      child.dateCode = lot.dateCode;
      child.lab = lot.lab;
      child.report = lot.report;
      child.parent = lot.id;
      child.createdTx = t.hash;
      child.sample = lot.sample;
      child.txs.push(t.hash);
      setStatus(child, "Re-check needed");
      if (!lot.sample) addActive(child);
      lot.children.push(child.id);
      t.children.push(child.id);
      lot.qty -= q;
    });
    setStatus(lot, "Re-check needed");
    return t;
  }
  function actSplit(b, lot) {
    if (lot.qty < 2 || lot.id.split("-").length > 4) return false;
    var qtys;
    if (lot.qty <= 12 || chance(0.35)) qtys = [1];        // peel off a single chip
    else {
      var a = 1 + rand(Math.floor(lot.qty / 3));
      qtys = chance(0.5) || lot.qty - a < 4 ? [a] : [a, 1 + rand(Math.floor((lot.qty - a) / 3))];
    }
    split(b, lot, qtys);
    return true;
  }

  var SCRAP_REASONS = ["Damaged in handling", "Moisture exposure beyond limit", "Failed incoming inspection", "End of product life"];
  function actScrap(b, lot) {
    addTx(b, {
      type: "Scrap", from: lot.owner, to: null, lot: lot.id, ok: true,
      args: [["lotId", lot.id], ["reason", pick(SCRAP_REASONS)]]
    });
    setStatus(lot, "Scrapped");
    removeActive(lot);
    scrapped.push(lot.id);
    return true;
  }

  function actLabFlag(b, lot) {
    if (!lot.lab) return false;
    flag(b, lot, lot.lab, "Report under review by lab");
    return true;
  }

  // Failed transactions the contract rejects.
  function failNotOwner(b, lot) {
    var from = pick(SELLERS.filter(function (e) { return e.addr !== lot.owner; })).addr;
    var to = pick(BUYERS).addr;
    addTx(b, { type: "Transfer", from: from, to: to, lot: lot.id, ok: false, reason: ERR_NOT_OWNER, args: transferArgs(lot, to, lot.qty, lot.seal) });
    return true;
  }
  function failScrapped(b) {
    if (!scrapped.length) return false;
    var lot = lots[pick(scrapped)];
    var to = pick(TRADERS.filter(function (e) { return e.addr !== lot.owner; })).addr;
    addTx(b, { type: "Transfer", from: lot.owner, to: to, lot: lot.id, ok: false, reason: ERR_SCRAPPED, args: transferArgs(lot, to, lot.qty, lot.seal) });
    return true;
  }
  function failFlagged(b, lot) {
    var to = pick(TRADERS.filter(function (e) { return e.addr !== lot.owner; })).addr;
    addTx(b, { type: "Transfer", from: lot.owner, to: to, lot: lot.id, ok: false, reason: ERR_MISMATCH, args: transferArgs(lot, to, lot.qty, lot.seal) });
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
        case "Re-check needed":
          attest(b, lot, chance(0.65) ? ASIATEST : FORMOSA, true, lot.report);
          return true;
        case "Flagged":
          return x < 0.65 ? actAttest(b, lot) : failFlagged(b, lot);
        case "Verified":
          if (isBuyer(lot.owner)) {
            // Most stock sits with the buyer until it is used; try another lot.
            if (x < 0.08) return actSplit(b, lot) || actScrap(b, lot);
            if (x < 0.15) return actScrap(b, lot);
            if (x < 0.27) return actTransfer(b, lot);
            break;
          }
          if (x < 0.88) return actTransfer(b, lot);
          if (x < 0.96) return actSplit(b, lot) || actTransfer(b, lot);
          return actScrap(b, lot);
      }
    }
    return actRegister(b);
  }

  // ---- Sample lots (scripted, never touched by the random generator) ---------
  // LOT-A9: 1,400 registered; LOT-A9-1 (1 chip) and LOT-A9-2 (400) split off; 999 left.
  // LOT-B5: flagged after a seal mismatch at handover. LOT-C9: scrapped; resale blocked.
  function sampleLot(b, id, part, qty, owner, seal, dateCode) {
    var lot = newLot(id, part, qty, owner.addr, owner.addr, b.number, seal);
    lot.dateCode = dateCode;
    lot.sample = true;
    var t = addTx(b, {
      type: "RegisterLot", from: owner.addr, to: null, lot: id, ok: true,
      args: [["lotId", id], ["partNo", lot.partNo], ["qty", qty], ["sealId", seal]]
    });
    lot.createdTx = t.hash;
  }
  function recheck(b, id) { attest(b, lots[id], ASIATEST, true, lots[id].report); }
  var SCRIPT = [
    [600, function (b) { sampleLot(b, "LOT-A9", PARTS[0], 1400, ORION, "SEAL-417007", "DC 2338"); }],
    [900, function (b) { sampleLot(b, "LOT-C9", PARTS[2], 160, SEOULSEMI, "SEAL-552190", "DC 2341"); }],
    [1500, function (b) { sampleLot(b, "LOT-B5", PARTS[1], 2000, KOWLOON, "SEAL-830644", "DC 2345"); }],
    [2400, function (b) { attest(b, lots["LOT-A9"], ASIATEST, true, REPORT_A7_HASH); }],
    [2900, function (b) { attest(b, lots["LOT-C9"], ASIATEST, true, newHash()); }],
    [3600, function (b) { attest(b, lots["LOT-B5"], FORMOSA, true, newHash()); }],
    [4800, function (b) { transferOk(b, lots["LOT-A9"], SEOULSEMI.addr); }],
    [6000, function (b) {
      var lot = lots["LOT-C9"];
      addTx(b, { type: "Scrap", from: lot.owner, to: null, lot: lot.id, ok: true, args: [["lotId", lot.id], ["reason", "Moisture exposure beyond limit"]] });
      setStatus(lot, "Scrapped");
    }],
    [7000, function (b) {
      var lot = lots["LOT-A9"];
      addTx(b, { type: "Transfer", from: KOWLOON.addr, to: TANJONG.addr, lot: lot.id, ok: false, reason: ERR_NOT_OWNER, args: transferArgs(lot, TANJONG.addr, 1400, lot.seal) });
    }],
    [8000, function (b) {
      var lot = lots["LOT-B5"];
      addTx(b, { type: "Transfer", from: lot.owner, to: STRAIT.addr, lot: lot.id, ok: false, reason: ERR_MISMATCH, args: transferArgs(lot, STRAIT.addr, 1996, "SEAL-830611") });
      flag(b, lot, STRAIT.addr, "Seal or count mismatch at handover");
    }],
    [9000, function (b) { split(b, lots["LOT-A9"], [1]); }],
    [10000, function (b) {
      var lot = lots["LOT-C9"];
      addTx(b, { type: "Transfer", from: lot.owner, to: STRAIT.addr, lot: lot.id, ok: false, reason: ERR_SCRAPPED, args: transferArgs(lot, STRAIT.addr, lot.qty, lot.seal) });
    }],
    [9500, function (b) { recheck(b, "LOT-A9"); recheck(b, "LOT-A9-1"); }],
    [11000, function (b) { split(b, lots["LOT-A9"], [400]); }],
    [11500, function (b) { recheck(b, "LOT-A9"); recheck(b, "LOT-A9-2"); }],
    [12500, function (b) { transferOk(b, lots["LOT-A9-2"], KANTO.addr); }]
  ];
  var scriptAt = {};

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
    if (scriptAt[number]) scriptAt[number](b);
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
  // same for anyone who opens the site within the same 6 hours.
  function wallHead() { return Math.floor((Date.now() - GENESIS_MS) / BLOCK_MS); }
  function init() {
    var head = wallHead();
    var anchor = Math.floor(head / (DAY_BLOCKS / 4)) * (DAY_BLOCKS / 4);
    firstBlock = anchor - DAY_BLOCKS;
    SCRIPT.forEach(function (s) { scriptAt[firstBlock + s[0]] = s[1]; });
    for (var n = firstBlock; n <= head; n++) produceBlock(n);
    tx24 = 0;
    for (var m = Math.max(head - DAY_BLOCKS + 1, firstBlock); m <= head; m++) tx24 += blockAt(m).txs.length;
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

  // ---- Split preview (dry run of splitLot; nothing is written) ---------------
  function previewSplit(lotId, qty) {
    var lot = lots[lotId];
    var res = evaluate({ type: "split", lotId: lotId, from: lot ? lot.owner : null, qty: qty });
    if (!res.ok) return { ok: false, reason: res.reason, lot: lotId, checks: res.checks };
    var id = lotId + "-" + (lot.children.length + 1);
    return {
      ok: true, lot: lotId, checks: res.checks, keep: lot.qty - qty,
      call: 'splitLot("' + lotId + '", [' + qty + "])",
      child: { id: id, qty: qty, seal: "SEAL-" + (100000 + parseInt(hashText(id + ":" + qty, 6), 16) % 900000), status: "Re-check needed" }
    };
  }

  // ---- Lot families ----------------------------------------------------------
  function familyRoot(lot) { while (lot.parent) lot = lots[lot.parent]; return lot; }
  function familyMembers(lot) {
    var out = [];
    (function walk(l) { out.push(l); l.children.forEach(function (c) { walk(lots[c]); }); })(familyRoot(lot));
    return out;
  }
  // Registered quantity = chips still in the lot + chips carved into its sub-lots.
  function splitSum(lot) {
    var carved = lot.children.map(function (c) { return lots[c].regQty; });
    var sum = lot.qty + carved.reduce(function (a, b) { return a + b; }, 0);
    return { kept: lot.qty, carved: carved, sum: sum, total: lot.regQty, ok: sum === lot.regQty };
  }
  function entityCity(addr) { var e = entities[addr]; return e && e.city ? e.city : null; }

  // Plain-language lab report for any lot (off-chain document; LOT-A9 uses the real one).
  function labReport(lot) {
    if (lot.id === "LOT-A9" || lot.id.indexOf("LOT-A9-") === 0) return REPORT_A7;
    if (!lot.lab) return null;
    var root = familyRoot(lot);
    var pass = lot.status !== "Blocked";
    return [
      "TEST REPORT AT-" + hashText(root.id, 6).toUpperCase() + "",
      "Lab: " + entities[lot.lab].name + " (accredited)",
      "Lot: " + root.id,
      "Part: " + lot.partNo + " " + lot.desc,
      "Quantity: " + root.regQty.toLocaleString("en-US") + " pcs, date code " + lot.dateCode,
      "Method: AS6171 test plan",
      "External visual: PASS",
      "X-ray: " + (pass ? "PASS" : "FAIL"),
      "Result: " + (pass ? "PASS" : "FAIL")
    ].join("\n");
  }

  function findLot(q) {
    var id = String(q || "").toUpperCase().replace(/\s+/g, "");
    if (!id) return null;
    if (!/^LOT-/.test(id)) id = "LOT-" + id.replace(/^LOT/, "");
    return lots[id] || null;
  }

  var booted = false;
  function boot() { if (!booted) { booted = true; init(); } }

  window.SPChain = {
    BLOCK_MS: BLOCK_MS,
    ROLE_LABEL: ROLE_LABEL,
    FN: FN,
    CONTRACT: CONTRACT,
    CITIES: CITIES,
    REPORT_A7: REPORT_A7,
    ERRORS: {
      notOwner: ERR_NOT_OWNER, scrapped: ERR_SCRAPPED, mismatch: ERR_MISMATCH,
      splitQty: ERR_SPLIT_QTY, splitMin: ERR_SPLIT_MIN, rejected: ERR_REJECTED, notVerified: ERR_NOT_VERIFIED
    },
    COMPANIES: { orion: ORION, strait: STRAIT, kowloon: KOWLOON, seoulsemi: SEOULSEMI, asiatest: ASIATEST, formosa: FORMOSA, larkspur: LARKSPUR, tanjong: TANJONG, kanto: KANTO },
    boot: boot,
    isBooted: function () { return booted; },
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
    labReport: labReport,
    labReports: function (addr) { return labReports[addr] || 0; },
    findLot: findLot,
    demoHash: demoHash,
    stats: function () {
      return {
        head: headNumber(), lots: lotCount,
        verified: statusCount["Verified"] || 0, flagged: statusCount["Flagged"] || 0, tx24: tx24
      };
    },
    evaluate: evaluate,
    checkSplit: function (lotId, qty) { var l = lots[lotId]; return evaluate({ type: "split", lotId: lotId, from: l ? l.owner : null, qty: qty }).reason; },
    previewSplit: previewSplit,
    familyRoot: familyRoot,
    familyMembers: familyMembers,
    splitSum: splitSum,
    onBlock: function (fn) { listeners.push(fn); },
    offBlock: function (fn) { var i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); },
    start: function () { boot(); if (!timer) tick(); }
  };
})();
