// SiliconProof: real Sepolia records. Uses the embedded copy in js/poc-data.js, and falls back
// to src/data/poc-results.json. Both are written by poc/scripts/run-poc.mjs.
(function () {
  "use strict";
  var UI = window.SPUI, RPC = window.SPRpc, esc = UI.esc, num = UI.num;
  var loading = null;
  var FAIL = '<p class="record-empty">The Sepolia records did not load. Refresh the page to try again.</p>';

  function load() {
    var source = window.POC_DATA ? Promise.resolve(window.POC_DATA) : fetch("src/data/poc-results.json").then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
    loading = loading || source.then(function (d) {
      d.by = {};
      d.scenarios.forEach(function (s) { d.by[s.key] = s; });
      return d;
    });
    return loading;
  }
  function utc(t) { return t.replace("T", " ").slice(0, 16) + " UTC"; }
  function ext(url, text, label) {
    return '<a class="mono" href="' + esc(url) + '" target="_blank" rel="noopener"' + (label ? ' aria-label="' + esc(label) + '"' : "") + ">" + esc(text) + "</a>";
  }
  function txLink(tx) { return ext(tx.etherscanUrl, UI.short(tx.txHash, 8, 4), "Open transaction " + tx.txHash + " on Etherscan"); }
  function addr(d, a, full) { return ext(d.explorer + "/address/" + a, full ? a : UI.short(a, 8, 6)); }
  function holder(d, a) {
    var name = Object.keys(d.roles).filter(function (k) { return d.roles[k] === a; })[0];
    return (name ? name[0].toUpperCase() + name.slice(1) + " " : "") + addr(d, a);
  }

  /* ---- Lot records, derived from the mined transactions ------------------ */
  function lots(d) {
    var s = d.by, a = s.attest.inputs, sp = s.split;
    var start = [["Registered", s.register], ["Lab report anchored", s.attest], ["Transferred to broker", s.transfer]];
    var setup = function (i) { return d.setup[d.setup.length - i]; };
    return {
      "LOT-A7": { status: "Verified", units: sp.outputs.parentRemaining, qty: num(sp.outputs.parentRemaining) + " of " + num(sp.outputs.total) + " chips", holder: s.transfer.outputs.holder, lab: s.attest.from, report: a.reportSha256, seal: sp.inputs.newParentSealId,
        trail: start.concat([["One chip split off", sp], ["Repeat sale blocked", s.unauthorized], ["Broken seal blocked", s.seal]]) },
      "LOT-A7-1": { status: "Verified", units: 1, qty: "1 chip, split from LOT-A7", holder: sp.from, lab: s.attest.from, report: a.reportSha256, seal: sp.inputs.childSealId,
        trail: start.concat([["Split from LOT-A7", sp], ["Checked by buyer", s.verify]]) },
      "LOT-C2": { status: "Rejected", units: s.rejected.inputs.quantity, qty: num(s.rejected.inputs.quantity) + " chips", holder: s.rejected.from, lab: d.roles.lab, report: null, seal: s.rejected.inputs.presentedSealId,
        trail: [["Registered", setup(2)], ["Rejected by lab", setup(1), true], ["Resale blocked", s.rejected]] }
    };
  }
  var NOTE = {
    Verified: "Valid lab evidence and unbroken custody. Not a guarantee that every chip is authentic.",
    Rejected: "Rejected by the lab. Every transfer is refused."
  };
  function recordHTML(d, id, lot) {
    function row(k, v) { return "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>"; }
    return '<article class="record"><header class="record-head"><span class="mono">' + esc(id) + '</span><span class="badge ' + (lot.status === "Verified" ? "badge-verified" : "badge-blocked") + '">' + lot.status + "</span>" +
      '<span class="live-check" data-live-check>Recorded ' + utc(d.deployedAt).slice(0, 10) + "</span></header>" +
      '<div class="record-body"><div class="record-main"><p class="record-note">' + NOTE[lot.status] + "</p><dl>" +
      row("Quantity", lot.qty) + row("Holder", holder(d, lot.holder)) + row("Lab", addr(d, lot.lab)) +
      (lot.report ? row("SHA-256", '<span class="mono">' + UI.short(lot.report, 14, 10) + "</span>") : "") +
      row("Seal", '<span class="mono">' + esc(lot.seal) + "</span>") + '</dl></div><ol class="trail" aria-label="Custody history">' +
      lot.trail.map(function (t) { return "<li" + (t[2] || t[1].status === "reverted" ? ' class="is-bad"' : "") + "><span>" + t[0] + "</span>" + txLink(t[1]) + "</li>"; }).join("") +
      "</ol></div></article>";
  }
  // Read the lot from the contract now, and compare it with the recorded result.
  function matches(lot, now) {
    return now.status === lot.status && now.quantity === lot.units && now.holder === lot.holder.toLowerCase() && now.sealHash === RPC.keccak(lot.seal);
  }
  function liveCheck(box, id, lot) {
    var el = box.querySelector("[data-live-check]");
    return RPC.getLot(id).then(function (now) {
      if (!el.isConnected) return;
      var ok = matches(lot, now);
      el.className = "live-check " + (ok ? "is-live" : "is-off");
      el.textContent = ok ? "Live eth_call matches" : "Changed since recording";
    }, function () { el.textContent += " · RPC offline"; });
  }
  function renderRecord(box, q) {
    return load().then(function (d) {
      var id = q.trim().toUpperCase().replace(/\s+/g, ""), all = lots(d);
      if (!/^LOT-/.test(id)) id = "LOT-" + id.replace(/^LOT-?/, "");
      if (all[id]) {
        box.innerHTML = recordHTML(d, id, all[id]);
        liveCheck(box, id, all[id]);
        return { id: id, status: all[id].status, qty: all[id].qty };
      }
      box.innerHTML = '<div class="record"><p class="record-empty"><strong class="mono">' + esc(id) + '</strong> <span data-answer>is not in our recorded lots. Checking the contract.</span></p></div>';
      var answer = box.querySelector("[data-answer]");
      RPC.getLot(id).then(function (now) { answer.textContent = "is on the contract: " + now.status + ", " + num(now.quantity) + " units."; },
        function (e) { answer.textContent = e.revert === "UnknownLot" ? "is not registered on our Sepolia contract. Try LOT-A7." : "is not in our recorded lots. The live check is offline."; });
      return { id: id, status: "Unknown", qty: "Not on record" };
    }, function () { box.innerHTML = FAIL; });
  }

  /* ---- Platform: lot selector, record and 3D stage ----------------------------- */
  var hero = document.querySelector("[data-hero-verify]");
  if (hero) {
    var field = hero.querySelector("input"), box = document.getElementById("hero-result"), samples = document.querySelectorAll("[data-hero-lot]");
    var stage = document.querySelector("[data-stage]"), hud = document.querySelector("[data-hud]");
    var look = function (q) {
      if (!q.trim()) return;
      renderRecord(box, q).then(function (lot) {
        if (!lot) return;
        samples.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-hero-lot") === lot.id); });
        stage.dataset.lotStatus = lot.status;
        hud.innerHTML = '<strong class="mono">' + esc(lot.id) + '</strong><span class="badge ' + ({ Verified: "badge-verified", Rejected: "badge-blocked" }[lot.status] || "badge-flagged") + '">' + lot.status + "</span><small>" + esc(lot.qty) + "</small>";
        window.SP_LOT = lot;
        document.dispatchEvent(new CustomEvent("sp-lot", { detail: lot }));
      });
    };
    hero.addEventListener("submit", function (e) { e.preventDefault(); look(field.value); });
    samples.forEach(function (b) { b.addEventListener("click", function () { field.value = b.getAttribute("data-hero-lot"); look(field.value); }); });
    look(field.value);
  }

  /* ---- Transaction links inside prose: <span data-tx="split"> ----------------- */
  var proofs = document.querySelectorAll("[data-tx]");
  if (proofs.length) load().then(function (d) {
    proofs.forEach(function (p) { p.innerHTML = txLink(d.by[p.getAttribute("data-tx")]); });
  }, function () {});

  /* ---- Explorer ---------------------------------------------------------------- */
  var view = document.getElementById("sepolia-view");
  if (view) load().then(function (d) {
    document.getElementById("contract").innerHTML =
      '<div class="wide"><dt>SiliconProofRegistry contract</dt><dd><span class="break">' + addr(d, d.contractAddress, true) + "</span>" + UI.copyBtn(d.contractAddress) + "</dd></div>" +
      "<div><dt>Network</dt><dd>" + esc(d.network) + "</dd></div>" +
      "<div><dt>Deployed</dt><dd><time>" + utc(d.deployedAt) + "</time></dd></div>" +
      "<div><dt>Deployment</dt><dd>" + ext(d.explorer + "/tx/" + d.deployTxHash, UI.short(d.deployTxHash, 8, 4)) + "</dd></div>" +
      "<div><dt>Deployer</dt><dd>" + addr(d, d.deployer) + "</dd></div>";

    var LABEL = { lotId: "Lot", part: "Part", quantity: "Quantity", sealId: "Seal", reportSha256: "Report SHA-256", newSealId: "New seal", to: "To", presentedSealId: "Presented seal",
      parentLotId: "Parent lot", childLotId: "Child lot", childQuantity: "Child quantity", childSealId: "Child seal", newParentSealId: "New parent seal", status: "Lot status", holder: "Holder",
      parentRemaining: "Parent remaining", total: "Total", childStatus: "Child status", lab: "Lab", reportMatches: "Report matches", custodyEvents: "Custody events", revertedWith: "Reverted with", registeredQuantity: "Recorded quantity" };
    var STATE = { verified: "Verified", verification_required: "Verification required", "true": "Yes" };
    function val(v) {
      if (/^0x[0-9a-fA-F]{40}$/.test(v)) return holder(d, v);
      if (typeof v === "number") return '<span class="mono">' + num(v) + "</span>";
      if (v === "verified") return '<span class="badge badge-verified">Verified</span>';
      return STATE[v] || '<span class="mono break">' + esc(v) + "</span>";
    }
    function list(o) { return "<dl>" + Object.keys(o).map(function (k) { return "<div><dt>" + (LABEL[k] || esc(k)) + "</dt><dd>" + val(o[k]) + "</dd></div>"; }).join("") + "</dl>"; }

    var ROLE = { register: "Distributor", attest: "Lab", transfer: "Distributor", split: "Broker", verify: "Buyer", unauthorized: "Distributor", rejected: "Distributor", seal: "Broker" };
    function result(s) { return s.type === "blocked" ? '<span class="badge badge-blocked">Blocked</span>' : '<span class="badge badge-done">Confirmed</span>'; }
    function role(s) { return '<span class="badge badge-role">' + ROLE[s.key] + "</span>"; }
    view.innerHTML = '<div class="tx-row tx-head" aria-hidden="true"><span>Scenario</span><span>Role</span><span>Result</span><span>Transaction</span><span>Block</span><span>Time (UTC)</span></div>' +
      d.scenarios.map(function (s, i) {
        return '<article class="tx" data-type="' + s.type + '"><div class="tx-row">' +
          '<h3><button type="button" class="tx-title" aria-haspopup="dialog" data-open-tx="' + i + '">' + esc(s.title) + "</button></h3>" +
          "<span>" + role(s) + "</span><span>" + result(s) + "</span>" +
          '<span class="tx-hash">' + ext(s.etherscanUrl, UI.short(s.txHash, 10, 6), "Open transaction " + s.txHash + " on Etherscan") + UI.copyBtn(s.txHash) + "</span>" +
          '<span class="mono opt">' + num(s.blockNumber) + '</span><time class="opt">' + s.timestamp.slice(11, 19) + "</time></div></article>";
      }).join("");

    /* Transaction inspector: a slide-over dialog with a live receipt check */
    var drawer = document.createElement("dialog");
    drawer.className = "drawer"; drawer.setAttribute("aria-labelledby", "drawer-title");
    document.body.appendChild(drawer);
    function open(i) {
      var s = d.scenarios[i];
      drawer.innerHTML = '<div class="drawer-inner"><header class="dialog-head"><h2 id="drawer-title">' + esc(s.title) + '</h2><button class="dialog-close" type="button" aria-label="Close">&times;</button></header>' +
        '<p class="drawer-badges">' + result(s) + role(s) + '<span class="live-check" data-receipt>Checking live receipt</span></p><p class="drawer-sum">' + esc(s.summary) + "</p>" +
        '<div class="hash-box"><small>Transaction hash</small><span class="mono break">' + s.txHash + "</span>" + UI.copyBtn(s.txHash) + "</div>" +
        '<h3>Input <span class="mono">' + esc(s.function) + "()</span></h3>" + list(s.inputs) + "<h3>Outcome</h3>" + list(s.outputs) +
        '<h3>Block</h3><dl><div><dt>Number</dt><dd class="mono">' + num(s.blockNumber) + '</dd></div><div><dt>Time</dt><dd class="mono">' + s.timestamp.slice(0, 19).replace("T", " ") + ' UTC</dd></div><div><dt>Gas used</dt><dd class="mono">' + num(s.gasUsed) + "</dd></div></dl>" +
        '<div class="drawer-foot"><a class="btn btn-primary" href="' + s.etherscanUrl + '" target="_blank" rel="noopener">Open on Etherscan</a><button type="button" class="btn btn-ghost" data-open-tx="' + (i + 1) % d.scenarios.length + '">Next transaction</button></div></div>';
      if (!drawer.open) drawer.showModal();
      drawer.scrollTop = 0;
      var el = drawer.querySelector("[data-receipt]");
      RPC.receipt(s.txHash).then(function (r) {
        var ok = r && (r.status === "0x1") === (s.type === "valid") && parseInt(r.blockNumber, 16) === s.blockNumber;
        el.className = "live-check " + (ok ? "is-live" : "is-off");
        el.textContent = ok ? "Live receipt matches" : "Live receipt differs";
      }, function () { el.textContent = "Recorded · RPC offline"; });
    }
    view.addEventListener("click", function (e) {
      var row = e.target.closest(".tx");
      if (row && !e.target.closest("a, .scan-copy")) open(+row.querySelector("[data-open-tx]").getAttribute("data-open-tx"));
    });
    drawer.addEventListener("click", function (e) {
      var next = e.target.closest("[data-open-tx]");
      if (next) { open(+next.getAttribute("data-open-tx")); drawer.querySelector(".dialog-close").focus(); }
      else if (e.target === drawer || e.target.closest(".dialog-close")) drawer.close();
    });
    var filters = document.querySelectorAll("[data-filter]");
    filters.forEach(function (f) {
      f.addEventListener("click", function () {
        filters.forEach(function (x) { x.setAttribute("aria-pressed", x === f); });
        var want = f.getAttribute("data-filter");
        view.querySelectorAll(".tx").forEach(function (t) { t.hidden = want !== "all" && t.getAttribute("data-type") !== want; });
      });
    });

    /* Telemetry cards */
    function put(k, v) { document.querySelector('[data-tele="' + k + '"]').textContent = v; }
    document.addEventListener("sp-rpc", function (e) {
      put("block", e.detail.live ? num(e.detail.block) : "Offline"); put("ms", e.detail.live ? num(e.detail.ms) + " ms" : "Offline");
    });
    var all = lots(d), ids = Object.keys(all);
    Promise.all(ids.map(function (id) { return RPC.getLot(id).then(function (now) { return matches(all[id], now); }); }))
      .then(function (r) { put("lots", r.filter(Boolean).length + " of " + ids.length); }, function () { put("lots", "Offline"); });
  }, function () { view.innerHTML = FAIL; });

  /* ---- Explorer: warehouse seal scanner ------------------------------------------- */
  var phone = document.querySelector("[data-scanner]");
  if (phone) load().then(function (d) {
    var SCANS = {
      a7: ["LOT-A7", d.by.split.inputs.newParentSealId, null], chip: ["LOT-A7-1", d.by.split.inputs.childSealId, null],
      old: ["LOT-A7", d.by.split.inputs.presentedSealId, "SealMismatch"], c2: ["LOT-C2", d.by.rejected.inputs.presentedSealId, "LotNotVerified"]
    };
    var WHY = { SealMismatch: "This seal was replaced when the lot was split.", LotNotVerified: "The lab rejected this lot. Do not accept it.", UnknownLot: "This lot is not registered." };
    var out = phone.querySelector("[data-scan-result]"), label = phone.querySelector("[data-scan-label]"), buttons = document.querySelectorAll("[data-scan]"), run = 0;
    function scan(key) {
      var s = SCANS[key], me = ++run, wait = UI.reducedMotion() ? 0 : 750;
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-scan") === key); });
      label.innerHTML = "<strong>" + s[0] + "</strong><span>" + s[1] + "</span>";
      phone.dataset.state = "scanning";
      out.innerHTML = "<strong>Reading seal</strong><span>eth_call verifyLot()</span>";
      Promise.all([RPC.verifyLot(s[0], s[1]).then(function (r) { r.live = true; return r; }, function () { return { ok: !s[2], error: s[2], live: false }; }),
        new Promise(function (r) { setTimeout(r, wait); })]).then(function (x) {
        if (me !== run) return;
        var r = x[0];
        phone.dataset.state = r.ok ? "pass" : "fail";
        out.innerHTML = "<strong>" + (r.ok ? "Verified pass" : "Blocked") + "</strong><span>" + (r.ok ? "Lab report, seal and status match." : (WHY[r.error] || "The contract refused this lot.")) + "</span>" +
          '<small class="mono">' + (r.ok ? "" : esc(r.error) + " · ") + (r.live ? "Live Sepolia" + (RPC.state.block ? " #" + num(RPC.state.block) : "") : "Recorded result, RPC offline") + "</small>";
      });
    }
    buttons.forEach(function (b) { b.addEventListener("click", function () { scan(b.getAttribute("data-scan")); }); });
    scan("a7");
  }, function () {});

  window.SPSepolia = { load: load, renderRecord: renderRecord, txLink: txLink };
})();
