// SiliconProof: real Sepolia records. The only data source is src/data/poc-results.json,
// written by poc/scripts/run-poc.mjs. Nothing here is simulated.
(function () {
  "use strict";
  var UI = window.SPUI, esc = UI.esc, num = UI.num;
  var loading = null;
  var FAIL = '<p class="record-empty">The Sepolia records did not load. Refresh the page to try again.</p>';

  function load() {
    loading = loading || fetch("src/data/poc-results.json").then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (d) {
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
      "LOT-A7": { status: "Verified", qty: num(sp.outputs.parentRemaining) + " of " + num(sp.outputs.total) + " chips", holder: s.transfer.outputs.holder, lab: s.attest.from, report: a.reportSha256, seal: sp.inputs.newParentSealId,
        trail: start.concat([["One chip split off", sp], ["Repeat sale blocked", s.unauthorized], ["Broken seal blocked", s.seal]]) },
      "LOT-A7-1": { status: "Verified", qty: "1 chip, split from LOT-A7", holder: sp.from, lab: s.attest.from, report: a.reportSha256, seal: sp.inputs.childSealId,
        trail: start.concat([["Split from LOT-A7", sp], ["Checked by buyer", s.verify]]) },
      "LOT-C2": { status: "Rejected", qty: num(s.rejected.inputs.quantity) + " chips", holder: s.rejected.from, lab: d.roles.lab, report: null, seal: s.rejected.inputs.presentedSealId,
        trail: [["Registered", setup(2)], ["Rejected by lab", setup(1), true], ["Resale blocked", s.rejected]] }
    };
  }
  var NOTE = {
    Verified: "Valid accredited-lab evidence and an unbroken chain of custody. This does not guarantee that every chip is authentic.",
    Rejected: "The lab rejected this lot. The contract refuses every transfer."
  };
  function recordHTML(d, id, lot) {
    function row(k, v) { return "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>"; }
    return '<article class="record"><header class="record-head"><span class="mono">' + esc(id) + '</span><span class="badge ' + (lot.status === "Verified" ? "badge-verified" : "badge-blocked") + '">' + lot.status + "</span></header>" +
      '<p class="record-note">' + NOTE[lot.status] + "</p><dl>" +
      row("Quantity", lot.qty) + row("Holder", holder(d, lot.holder)) + row("Lab", addr(d, lot.lab)) +
      (lot.report ? row("SHA-256", '<span class="mono">' + UI.short(lot.report, 14, 10) + "</span>") : "") +
      row("Seal", '<span class="mono">' + esc(lot.seal) + "</span>") + '</dl><ol class="trail" aria-label="Custody history">' +
      lot.trail.map(function (t) { return "<li" + (t[2] || t[1].status === "reverted" ? ' class="is-bad"' : "") + "><span>" + t[0] + "</span>" + txLink(t[1]) + "</li>"; }).join("") +
      '</ol><p class="record-foot">Ethereum Sepolia test network, recorded ' + utc(d.deployedAt).slice(0, 10) + ". Sample lots and companies are fictional.</p></article>";
  }
  function renderRecord(box, q) {
    return load().then(function (d) {
      var id = q.trim().toUpperCase().replace(/\s+/g, ""), all = lots(d);
      if (!/^LOT-/.test(id)) id = "LOT-" + id.replace(/^LOT/, "");
      box.innerHTML = all[id] ? recordHTML(d, id, all[id])
        : '<div class="record"><p class="record-empty"><strong class="mono">' + esc(q) + "</strong> is not registered on our Sepolia contract. Try LOT-A7, LOT-A7-1 or LOT-C2.</p></div>";
      return id;
    }, function () { box.innerHTML = FAIL; });
  }

  /* ---- Platform: inline verification bar ----------------------------------- */
  var hero = document.querySelector("[data-hero-verify]");
  if (hero) {
    var field = hero.querySelector("input"), box = document.getElementById("hero-result"), samples = document.querySelectorAll("[data-hero-lot]");
    var look = function (q) {
      if (!q.trim()) return;
      renderRecord(box, q).then(function (id) {
        samples.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-hero-lot") === id ? "true" : "false"); });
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

    view.innerHTML = '<div class="tx-row tx-head" aria-hidden="true"><span>Scenario</span><span>Result</span><span>Transaction</span><span>Block</span><span>Time (UTC)</span></div>' +
      d.scenarios.map(function (s) {
        var bad = s.type === "blocked";
        return '<article class="tx" data-type="' + s.type + '"><div class="tx-row">' +
          '<h3><button type="button" class="tx-title" aria-expanded="false" aria-controls="tx-' + s.id + '">' + esc(s.title) + "<small>" + esc(s.actor) + "</small></button></h3>" +
          '<span><span class="badge ' + (bad ? "badge-blocked" : "badge-done") + '">' + (bad ? "Blocked" : "Confirmed") + "</span></span>" +
          '<span class="tx-hash">' + ext(s.etherscanUrl, UI.short(s.txHash, 12, 8), "Open transaction " + s.txHash + " on Etherscan") + UI.copyBtn(s.txHash) + "</span>" +
          '<span class="mono opt">' + s.blockNumber + '</span><time class="opt">' + s.timestamp.slice(11, 19) + "</time></div>" +
          '<div class="tx-body" id="tx-' + s.id + '" hidden><p>' + esc(s.summary) + '</p><div class="tx-io"><div><h4>Input: <span class="mono">' + esc(s.function) + "()</span></h4>" + list(s.inputs) +
          "</div><div><h4>Outcome</h4>" + list(s.outputs) + '<dl><div><dt>Gas used</dt><dd class="mono">' + num(s.gasUsed) + "</dd></div></dl></div></div></div></article>";
      }).join("");
    view.addEventListener("click", function (e) {
      var b = e.target.closest(".tx-title");
      if (!b) return;
      var open = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", open);
      document.getElementById(b.getAttribute("aria-controls")).hidden = !open;
    });
    var filters = document.querySelectorAll("[data-filter]");
    filters.forEach(function (f) {
      f.addEventListener("click", function () {
        filters.forEach(function (x) { x.setAttribute("aria-pressed", x === f); });
        var want = f.getAttribute("data-filter");
        view.querySelectorAll(".tx").forEach(function (t) { t.hidden = want !== "all" && t.getAttribute("data-type") !== want; });
      });
    });
    view.querySelector(".tx-title").click();
  }, function () { view.innerHTML = FAIL; });

  window.SPSepolia = { load: load, renderRecord: renderRecord, txLink: txLink };
})();
