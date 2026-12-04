// SiliconProofScan explorer UI. All data comes from window.SPChain (js/chain.js).
(function () {
  "use strict";
  var view = document.getElementById("scan-view");
  if (!view || !window.SPChain) return;
  var C = window.SPChain;
  C.boot();
  var form = document.getElementById("scan-search");
  var input = document.getElementById("scan-q");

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
  var journey = null;   // live map instance while the home view is shown
  function renderHome() {
    document.title = "SiliconProofScan — SiliconProof";
    view.innerHTML =
      '<h2 class="sr-only">Network overview</h2>' +
      '<div class="scan-stats">' + statTiles() + "</div>" +
      '<section class="scan-map" aria-labelledby="jm-h"><div class="scan-map-head"><h2 id="jm-h">Live chip journeys</h2>' +
      '<p class="scan-note">Lots moving between companies on the demo network. Each transaction joins the feed below when its token arrives. Select a token to open its lot.</p></div>' +
      '<div id="journey-box"></div></section>' +
      '<div class="scan-panels">' +
      '<section class="scan-panel" aria-labelledby="lb-h"><h2 id="lb-h">Latest Blocks</h2>' +
      '<table class="scan-table"><thead><tr><th scope="col">Block</th><th scope="col" class="opt">Sealed by</th><th scope="col" class="num">Txns</th></tr></thead>' +
      '<tbody id="lb-body">' + C.latestBlocks(LIST_ROWS).map(function (b) { return blockRow(b); }).join("") + "</tbody></table></section>" +
      '<section class="scan-panel" aria-labelledby="lt-h"><h2 id="lt-h">Latest Transactions</h2>' +
      '<table class="scan-table"><thead><tr><th scope="col">Tx hash</th><th scope="col">Method / lot</th><th scope="col" class="opt">From / to</th><th scope="col">Status</th></tr></thead>' +
      '<tbody id="lt-body">' + C.latestTxs(LIST_ROWS).map(function (t) { return txRow(t); }).join("") + "</tbody></table></section>" +
      "</div>";
    var box = document.getElementById("journey-box");
    if (box && window.SPJourney) journey = window.SPJourney.mount(box, { linkPrefix: "" });
  }

  function homeAddBlocks(fresh) {
    updateStats();
    var lb = document.getElementById("lb-body");
    var lt = document.getElementById("lt-body");
    if (!lb || !lt) return;
    fresh.forEach(function (b) {
      lb.insertAdjacentHTML("afterbegin", blockRow(b, true));
      b.txs.forEach(function (h) {
        var t = C.txs[h];
        if (journey) journey.play(t, addTxRow); else addTxRow(t);
      });
    });
    while (lb.rows.length > LIST_ROWS) lb.deleteRow(-1);
  }
  function addTxRow(t) {
    var lt = document.getElementById("lt-body");
    if (!lt) return;
    lt.insertAdjacentHTML("afterbegin", txRow(t, true));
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
      familySection(lot) +
      '<h3 class="scan-h3">Custody timeline</h3>' +
      '<ol class="scan-timeline">' + timeline + "</ol>";
    wireTrySplit(lot);
  }

  // ---- Lot family tree and "Try a split" -------------------------------------
  function qtyText(q) { return num(q) + (q === 1 ? " chip" : " pcs"); }
  function sumLine(qtys, total, label) {
    var sum = qtys.reduce(function (a, b) { return a + b; }, 0);
    var ok = sum === total;
    return '<span class="ft-sum-label">' + label + '</span> <span class="mono">' + qtys.map(num).join(" + ") +
      (ok ? " = " : " \u2260 ") + num(total) + '</span> <span class="ft-check ' + (ok ? "ok" : "bad") + '">' +
      (ok ? "\u2713 adds up" : "\u2715 does not add up") + "</span>";
  }
  function famNode(l, currentId, open) {
    var isCur = l.id === currentId;
    var html = '<li class="ft-item" data-lot="' + esc(l.id) + '">' +
      '<div class="ft-card' + (isCur ? " is-current" : "") + '"' + (isCur ? ' aria-current="true"' : "") + ">" +
      '<div class="ft-id">' + (isCur ? '<span class="mono">' + esc(l.id) + '</span> <span class="ft-here">this lot</span>' : lotLink(l.id)) + "</div>" +
      '<div class="ft-meta"><span>' + qtyText(l.qty) + '</span><span class="mono">' + esc(l.seal) + "</span>" + statusBadge(l.status) + "</div></div>";
    if (l.children.length) {
      var qtys = l.children.map(function (c) { return C.lots[c].qty; });
      html += '<details class="ft-branch"' + (open[l.id] ? " open" : "") + "><summary>" +
        sumLine(qtys, l.qty, "Split into " + l.children.length + " sub-lots:") + "</summary>" +
        '<ul class="ft">' + l.children.map(function (c) { return famNode(C.lots[c], currentId, open); }).join("") + "</ul></details>";
    }
    return html + '<ul class="ft ft-preview" hidden></ul></li>';
  }
  function familySection(lot) {
    var root = C.familyRoot(lot);
    var members = C.familyMembers(lot);
    var leaves = members.filter(function (m) { return !m.children.length; });
    var leafSum = leaves.reduce(function (a, m) { return a + m.qty; }, 0);
    var open = {};
    for (var l = lot; l; l = l.parent ? C.lots[l.parent] : null) open[l.id] = true;
    var ok = leafSum === root.qty;
    var options = members.map(function (m) {
      return '<option value="' + esc(m.id) + '"' + (m.id === lot.id ? " selected" : "") + ">" +
        esc(m.id) + " \u00b7 " + qtyText(m.qty) + " \u00b7 " + esc(m.status) + "</option>";
    }).join("");
    var startQty = lot.qty > 1 ? Math.floor(lot.qty / 2) : 1;
    return '<h3 class="scan-h3">Lot family</h3>' +
      '<div class="scan-card ft-wrap">' +
      '<p class="ft-summary">' + (members.length === 1 ? "This lot has not been split." :
        num(members.length) + " lots descend from " + (root.id === lot.id ? "this lot" : lotLink(root.id)) + ". ") +
      (members.length > 1 ? "The " + num(leaves.length) + " lots at the ends of the branches hold " + num(leafSum) + " of " + qtyText(root.qty) + ' <span class="ft-check ' + (ok ? "ok" : "bad") + '">' +
        (ok ? "\u2713 adds up" : "\u2715 does not add up") + "</span>" : "") + "</p>" +
      '<ul class="ft ft-root">' + famNode(root, lot.id, open) + "</ul>" +
      '<form class="ft-try" id="ft-try" novalidate>' +
      '<h4>Try a split</h4>' +
      '<p class="scan-note">Runs the contract\u2019s split checks in your browser. Preview only: nothing is written to the demo network.</p>' +
      '<div class="ft-fields">' +
      '<label>Lot <select id="ft-lot">' + options + "</select></label>" +
      '<label>Chips to split off <input id="ft-qty" type="number" inputmode="numeric" min="1" step="1" value="' + startQty + '"></label>' +
      '<button class="btn btn-primary" type="submit">Try split</button></div>' +
      '<p class="scan-note" id="ft-avail"></p>' +
      '<div id="ft-result" class="ft-result" role="status" aria-live="polite"></div>' +
      "</form></div>";
  }

  var lastTry = null;   // {page, lot, qty} so a refresh keeps the preview
  function wireTrySplit(lot) {
    var form = document.getElementById("ft-try");
    if (!form) return;
    var sel = document.getElementById("ft-lot");
    var qty = document.getElementById("ft-qty");
    var avail = document.getElementById("ft-avail");
    function showAvail() {
      var l = C.lots[sel.value];
      avail.textContent = l.id + " holds " + qtyText(l.qty) + " (" + l.status + "). A valid split leaves at least 1 chip in each sub-lot.";
    }
    sel.addEventListener("change", showAvail);
    showAvail();
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var q = qty.value.trim() === "" ? NaN : Number(qty.value);
      lastTry = { page: lot.id, lot: sel.value, qty: q };
      applyTry(sel.value, q, true);
    });
    if (lastTry && lastTry.page === lot.id && C.lots[lastTry.lot]) {
      sel.value = lastTry.lot;
      qty.value = isNaN(lastTry.qty) ? "" : lastTry.qty;
      showAvail();
      applyTry(lastTry.lot, lastTry.qty, false);
    } else {
      lastTry = null;
    }
  }

  function reducedMotion() { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }

  function applyTry(lotId, qty, animate) {
    var lot = C.lots[lotId];
    Array.prototype.forEach.call(view.querySelectorAll(".ft-preview"), function (u) { u.innerHTML = ""; u.hidden = true; });
    Array.prototype.forEach.call(view.querySelectorAll(".ft-card.is-rejected, .ft-card.is-target"), function (c) { c.classList.remove("is-rejected", "is-target"); });
    var li = view.querySelector('.ft-item[data-lot="' + lotId + '"]');
    var box = document.getElementById("ft-result");
    if (!li || !box) return;
    for (var d = li.parentElement; d && d !== view; d = d.parentElement) if (d.tagName === "DETAILS") d.open = true;
    var card = li.querySelector(".ft-card");
    var res = C.previewSplit(lotId, qty);
    if (res.ok) {
      var ul = li.querySelector(".ft-preview");
      ul.innerHTML = '<li class="ft-sum">' + sumLine(res.quantities, lot.qty, "Preview split:") + "</li>" +
        res.children.map(function (c, i) {
          return '<li class="ft-item ft-new' + (animate ? " is-anim" : "") + '" style="--i:' + i + '">' +
            '<div class="ft-card is-preview"><div class="ft-id"><span class="mono">' + esc(c.id) + '</span> <span class="badge badge-pending">Preview</span></div>' +
            '<div class="ft-meta"><span>' + qtyText(c.qty) + '</span><span class="mono">' + esc(c.seal) + "</span>" + statusBadge(c.status) + "</div></div></li>";
        }).join("");
      ul.hidden = false;
      if (animate) ul.classList.add("is-anim"); else ul.classList.remove("is-anim");
      card.classList.add("is-target");
      box.className = "ft-result is-ok";
      box.innerHTML = '<strong>Split accepted (preview).</strong> <code class="scan-break">' + esc(res.call) + "</code>" +
        "<br>Creates " + res.children.map(function (c) { return '<span class="mono">' + esc(c.id) + "</span> (" + qtyText(c.qty) + ")"; }).join(" and ") +
        ". Quantities add up to " + qtyText(lot.qty) + ".";
    } else {
      void card.offsetWidth;   // restart the shake animation
      card.classList.add("is-rejected");
      box.className = "ft-result is-bad";
      box.innerHTML = "<strong>Reverted:</strong> " + esc(res.reason) +
        '<br><code class="scan-break">splitLot("' + esc(lotId) + '", [' + (isNaN(qty) ? "?" : esc(qty)) + ", \u2026])</code>";
    }
    if (animate) card.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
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
    if (journey) { journey.destroy(); journey = null; }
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
      // Re-render when anything in this lot's family changes (the family tree shows them all).
      var lot = C.lots[c.arg.toUpperCase()];
      if (!lot) return false;
      var root = C.familyRoot(lot).id;
      return fresh.some(function (b) {
        return b.txs.some(function (h) { var t = C.txs[h]; return t.lot === root || t.lot.indexOf(root + "-") === 0; });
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
      addrLink(Object.keys(C.entities).filter(function (a) { return C.entities[a].role === "seller"; })[0]);
  }

  window.addEventListener("hashchange", route);
  route();
  C.start();
})();
