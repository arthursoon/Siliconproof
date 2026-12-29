// SiliconProof: the product console on the Platform page.
// Every record comes from js/poc-data.js. index.html holds the same first screen (buyer, LOT-A7),
// so the lot record reads without scripts. Fees are a preview: no payment happened on Sepolia.
(function () {
  "use strict";
  var UI = window.SPUI, S = window.SPSepolia, app = document.querySelector("[data-console]");
  var d = window.POC_DATA;
  if (!UI || !S || !app || !d) return;              // the written record stays

  var RPC = window.SPRpc, esc = UI.esc, num = UI.num;
  var VIEWS = { lots: "Lots", transfers: "Transfers", reports: "Reports", billing: "Billing" };
  var ROLES = { distributor: "Distributor", buyer: "Buyer", lab: "Lab" };
  var lots = S.lots(d), tx = d.by, state = { role: "buyer", view: "lots", sel: "LOT-A7", allTx: false };
  var main = app.querySelector("[data-app-main]"), panel = app.querySelector("[data-app-panel]");
  var title = app.querySelector("[data-app-title]"), account = app.querySelector("[data-app-account]");

  function who(a) {
    var k = Object.keys(d.roles).filter(function (n) { return d.roles[n] === a; })[0];
    return k ? k[0].toUpperCase() + k.slice(1) : UI.short(a, 8, 6);
  }
  function badge(s) { return '<span class="badge ' + (s === "Verified" || s === "Confirmed" ? "badge-verified" : "badge-blocked") + '">' + s + "</span>"; }
  function mono(s) { return '<span class="mono">' + esc(s) + "</span>"; }
  function lotLink(id) { return '<a class="app-lot mono" href="#lot-record" data-open="' + id + '"' + (id === state.sel ? ' aria-current="true"' : "") + ">" + id + "</a>"; }
  function lastBlock(l) { return Math.max.apply(null, l.trail.map(function (t) { return t[1].blockNumber; })); }
  function table(label, heads, rows) {
    return '<table class="app-table" aria-label="' + label + '"><thead><tr>' + heads.map(function (h) { return '<th scope="col">' + h + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) {
        return "<tr" + (r.id ? ' data-row="' + r.id + '"' : "") + ">" + r.cells.map(function (c, i) {
          return i ? '<td data-l="' + heads[i] + '">' + c + "</td>" : '<th scope="row">' + c + "</th>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table>";
  }
  function block(name, body) { return '<section class="app-block"><h3>' + name + "</h3>" + body + "</section>"; }

  /* ---- Main area ------------------------------------------------------------- */
  function lotTable() {
    return table("Lots", ["Lot", "Units", "Status", "Held by", "Seal", "Last block"], Object.keys(lots).map(function (id) {
      var l = lots[id];
      return { id: id, cells: [lotLink(id), mono(num(l.units)), badge(l.status), who(l.holder), mono(l.seal), mono(num(lastBlock(l)))] };
    }));
  }
  function txTable(label, list) {
    return table(label, ["Lot", "Action", "Wallet", "Result", "Transaction"], list.map(function (s) {
      var id = s.inputs.lotId || s.inputs.parentLotId;
      var action = s.key === "rejected" ? "Resale of a rejected lot" : s.title;
      return { cells: [lotLink(id), esc(action), who(s.from), badge(s.status === "reverted" ? "Blocked" : "Confirmed"), S.txLink(s)] };
    }));
  }
  function splitHistory() {
    var s = tx.split;
    return block("Split history", table("Split history", ["Parent", "Child", "Units moved", "Parent left", "By", "Transaction"], [
      { cells: [lotLink(s.inputs.parentLotId), lotLink(s.inputs.childLotId), mono(num(s.inputs.childQuantity)), mono(num(s.outputs.parentRemaining)), who(s.from), S.txLink(s)] }
    ]));
  }
  function newest(list) { return list.slice().sort(function (a, b) { return b.blockNumber - a.blockNumber; }); }
  function reports() {
    var no = d.setup[d.setup.length - 1], hash = mono(UI.short(d.reportSha256, 10, 8));
    return table("Reports signed", ["Lot", "Decision", "Report SHA-256", "Seal applied", "Transaction"], [
      { cells: [lotLink("LOT-A7"), badge("Verified"), hash, mono(tx.attest.inputs.newSealId), S.txLink(tx.attest)] },
      { cells: [lotLink("LOT-C2"), badge("Rejected"), "Not in our records", "None", S.txLink(no)] }
    ]) + '<p class="app-note">LOT-A7-1 carries the report signed for LOT-A7.</p>';
  }
  function billing() {
    var rows = {
      buyer: [["Lot checks", "10 free each month"], ["Each check after that", "US$30"], ["Split per check", "US$24 SiliconProof, US$6 lab"]],
      distributor: [["Subscription", "US$499 per month"], ["Each lot listed", "US$15"]],
      lab: [["To join", "Free"], ["Share of each check on your report", "US$6 (20%)"]]
    }[state.role];
    return table("Fee preview", ["Item", "Preview fee"], rows.map(function (r) { return { cells: [r[0], r[1]] }; })) +
      '<p class="app-note">Preview only. No payment was made on Sepolia.</p>';
  }
  function mainHTML() {
    if (state.view === "transfers") return txTable("Transfers", [tx.register, tx.transfer, tx.split, tx.unauthorized, tx.rejected, tx.seal]);
    if (state.view === "reports") return reports() + (state.role === "lab" ? block("Fee preview", billing()) : "");
    if (state.view === "billing") return billing();
    if (state.role === "distributor") return lotTable() + splitHistory() + block("Blocked attempts", txTable("Blocked attempts", newest([tx.unauthorized, tx.rejected, tx.seal])));
    var all = newest(d.scenarios);                            // on phones, 3 rows until the visitor asks for all
    return lotTable() + block("All transactions", '<div class="app-tx' + (state.allTx ? "" : " is-short") + '">' + txTable("All transactions", all) + "</div>" +
      '<button type="button" class="btn btn-ghost app-more" data-more aria-expanded="' + state.allTx + '">' + (state.allTx ? "Show fewer" : "Show all " + all.length + " transactions") + "</button>");
  }

  /* ---- Side panel ------------------------------------------------------------ */
  function panelHTML(id) {
    var l = lots[id];
    function row(k, v) { return "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>"; }
    return '<header class="record-head"><h3 class="mono" tabindex="-1" data-panel-title>' + id + "</h3>" + badge(l.status) +
      '<button type="button" class="dialog-close needs-js" data-close aria-label="Close lot panel">&times;</button>' +
      '<span class="live-check" data-live-check>Recorded ' + d.deployedAt.slice(0, 10) + "</span></header>" +
      (state.role === "buyer" ? '<div class="app-check needs-js"><form data-check><label for="app-seal">Seal on the box</label><input id="app-seal" class="mono" type="text" value="' + esc(l.seal) + '" autocomplete="off" spellcheck="false" autocapitalize="characters"><button type="submit" class="btn btn-primary">Check this lot</button></form><div data-check-out aria-live="polite"></div></div>' : "") +
      "<dl>" + row("Status", l.status) + row("Units", l.qty) + row("Holder", S.holder(d, l.holder)) + row("Lab", S.addr(d, l.lab)) + row("Seal", mono(l.seal)) +
      row("Report hash", l.report ? mono(UI.short(l.report, 8, 6)) + UI.copyBtn(l.report) : "Not in our records") + "</dl>" +
      '<ol class="trail" aria-label="Timeline">' + l.trail.map(function (t) {
        return "<li" + (t[2] || t[1].status === "reverted" ? ' class="is-bad"' : "") + "><span>" + t[0] + "<small>Block " + num(t[1].blockNumber) + "</small></span>" + S.txLink(t[1]) + "</li>";
      }).join("") + "</ol>";
  }
  // The buyer types the seal printed on the box. The contract decides; the record stands in offline.
  var run = 0;
  function check(form) {
    var id = state.sel, l = lots[id], field = form.querySelector("input"), out = form.parentNode.querySelector("[data-check-out]"), me = ++run;
    var seal = field.value.trim().toUpperCase();
    field.value = seal;
    if (!seal) { field.focus(); return; }
    function show(error, source) {
      var text = !error ? ["Pass: evidence matches", "Valid lab evidence and unbroken custody. Not a guarantee that every chip is authentic."]
        : error === "SealMismatch" ? ["Blocked: seal does not match", esc(seal) + " is not the current seal for " + id + "."]
        : error === "LotNotVerified" ? ["Blocked: do not accept", "Rejected by the lab. Every transfer is refused."]
        : ["Blocked: do not accept", "The contract refused this lot."];
      out.innerHTML = '<div class="app-result ' + (error ? "is-bad" : "is-ok") + '"><strong>' + text[0] + "</strong><span>" + text[1] + "</span><small>" + source + "</small></div>" +
        '<div class="app-fee"><p><span class="badge badge-pending">Preview</span> <strong>US$30</strong> after 10 free checks</p><dl><div><dt>SiliconProof</dt><dd>US$24</dd></div><div><dt>Lab</dt><dd>US$6</dd></div></dl><small>No payment was made.</small></div>';
    }
    var recorded = l.status !== "Verified" ? "LotNotVerified" : seal !== l.seal ? "SealMismatch" : null;
    function current() { return me === run && out.isConnected && field.value === seal; }
    show(recorded, "Recorded on Sepolia. Checking live.");
    RPC.verifyLot(id, seal).then(function (r) {
      if (current()) show(r.ok ? null : r.error, "Checked live on Sepolia");
    }, function () { if (current()) show(recorded, "Recorded on Sepolia. RPC offline."); });
  }

  /* ---- State ----------------------------------------------------------------- */
  function mark() {
    app.querySelectorAll("[data-view]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-view") === state.view); });
    app.querySelectorAll("[data-role-set]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-role-set") === state.role); });
    app.querySelectorAll("[data-open]").forEach(function (a) {
      if (a.getAttribute("data-open") === state.sel) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }
  function paintMain() {
    title.textContent = state.view === "lots" && state.role === "distributor" ? "Lots held" : state.view === "reports" ? "Reports signed" : VIEWS[state.view];
    account.innerHTML = state.role === "distributor" ? "Distributor and Broker wallets" : ROLES[state.role] + " " + S.addr(d, d.roles[state.role]);
    main.innerHTML = mainHTML();
    mark();
  }
  function announce(lot) {
    var stage = document.querySelector("[data-stage]");
    if (stage) stage.dataset.lotStatus = lot.status;
    window.SP_LOT = lot;
    document.dispatchEvent(new CustomEvent("sp-lot", { detail: lot }));
  }
  /* On phones the panel opens as a full-screen sheet; on wider screens it sits beside the table. */
  var phone = window.matchMedia("(max-width: 760px)");
  var sheet = document.createElement("dialog");
  sheet.className = "app-sheet"; sheet.setAttribute("aria-label", "Lot record");
  sheet.innerHTML = '<button type="button" class="dialog-close app-sheet-close" data-close aria-label="Close lot panel">&times;</button>';
  document.body.appendChild(sheet);
  function reveal() {
    panel.hidden = false; app.classList.remove("is-closed");
    if (phone.matches && !sheet.open) { sheet.appendChild(panel); sheet.showModal(); sheet.scrollTop = 0; }
  }
  function dock() {                                            // put the panel back in the app
    if (sheet.open) sheet.close();
    app.appendChild(panel);
  }
  function open(id, focus) {
    state.sel = id;
    panel.innerHTML = panelHTML(id);
    reveal();
    mark();
    S.liveCheck(panel, id, lots[id]);
    if (focus) panel.querySelector("[data-panel-title]").focus({ preventScroll: true });
  }
  function select(id, focus) {                                 // a choice the visitor made
    open(id, focus);
    announce({ id: id, status: lots[id].status, qty: lots[id].qty });
  }
  function close(quiet) {                                       // quiet: on load, so the page stays at the hero
    var back = main.querySelector('[data-open="' + state.sel + '"]');
    dock();
    panel.hidden = true; app.classList.add("is-closed");
    state.sel = null; mark();
    if (back && quiet !== true) back.focus();
  }

  function onClick(e) {
    var el = e.target.closest("[data-view], [data-role-set], [data-open], [data-close], [data-more]");
    if (el && el.hasAttribute("data-view")) { state.view = el.getAttribute("data-view"); paintMain(); }
    else if (el && el.hasAttribute("data-role-set")) {
      state.role = el.getAttribute("data-role-set");
      state.view = state.role === "lab" ? "reports" : "lots";
      paintMain();
      if (state.sel) open(state.sel);
    }
    else if (el && el.hasAttribute("data-more")) {
      state.allTx = !state.allTx;
      paintMain();
      var more = main.querySelector("[data-more]");
      if (more) more.focus({ preventScroll: true });
    }
    else if (el && el.hasAttribute("data-open")) { e.preventDefault(); select(el.getAttribute("data-open"), true); }
    else if (el) close();
    else if (!e.target.closest("a, button, input, label")) {   // anywhere on a lot row
      var row = e.target.closest("[data-row]");
      if (row) select(row.getAttribute("data-row"), true);
    }
  }
  [app, sheet].forEach(function (box) {
    box.addEventListener("click", onClick);
    box.addEventListener("submit", function (e) { e.preventDefault(); check(e.target); });
    box.addEventListener("input", function (e) {               // an edited seal clears the old answer
      var out = e.target.closest(".app-check");
      if (out) out.querySelector("[data-check-out]").innerHTML = "";
    });
  });
  app.addEventListener("keydown", function (e) { if (e.key === "Escape" && state.sel) close(); });
  sheet.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
  sheet.addEventListener("close", function () { if (panel.parentNode === sheet) close(); });
  var widthChanged = function () { if (!phone.matches && sheet.open) { dock(); } else if (phone.matches && !sheet.open && state.sel) close(); };
  if (phone.addEventListener) phone.addEventListener("change", widthChanged);

  /* ---- The hero's lot check opens the same panel ----------------------------- */
  var hero = document.querySelector("[data-hero-verify]");
  if (hero) hero.addEventListener("submit", function (e) {
    e.preventDefault();
    var id = hero.querySelector("input").value.trim().toUpperCase().replace(/\s+/g, "");
    if (!id) return;
    if (!/^LOT-/.test(id)) id = "LOT-" + id.replace(/^LOT-?/, "");
    state.role = "buyer"; state.view = "lots";
    paintMain();
    document.getElementById("try").scrollIntoView();
    if (lots[id]) { select(id); return; }
    state.sel = null; mark();                                  // unknown ID: ask the contract
    S.renderRecord(panel, id).then(function (lot) { if (lot) announce(lot); });
    reveal();
  });

  paintMain();
  if (phone.matches) close(true); else open(state.sel);
})();
