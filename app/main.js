// SiliconProof app: Check, Lots, Activity and Account, all from js/poc-data.js.
// The recorded answer shows at once, then Sepolia is asked. Link values only ever reach the page as text.
(function () {
  "use strict";
  var UI = window.SPUI, S = window.SPSepolia, RPC = window.SPRpc, d = window.POC_DATA;
  function $(s) { return document.querySelector(s); }
  function text(s, v) { $(s).textContent = v; }
  var screen = $("[data-screen]");

  if (!UI || !S || !d) {
    var p = document.createElement("p");
    p.className = "pad"; p.textContent = "The records did not load. Close the app and open it again.";
    screen.appendChild(p);
    return;
  }

  var lots = S.lots(d), recordedOn = d.deployedAt.slice(0, 10), run = 0, current = null;
  var has = function (id) { return Object.prototype.hasOwnProperty.call(lots, id); };
  function clean(v) { return (v || "").trim().toUpperCase().slice(0, 40); }
  function lotId(v) { var id = clean(v).replace(/\s+/g, ""); return !id || /^LOT-/.test(id) ? id : "LOT-" + id.replace(/^LOT-?/, ""); }
  function holderText(address) {
    var role = Object.keys(d.roles).filter(function (k) { return d.roles[k].toLowerCase() === address.toLowerCase(); })[0];
    return (role ? role[0].toUpperCase() + role.slice(1) + " " : "") + UI.short(address, 6, 4);
  }
  function badge(s) { return '<span class="badge ' + (s === "Verified" || s === "Confirmed" ? "badge-verified" : "badge-blocked") + '">' + s + "</span>"; }
  function trail(lot) {
    return lot.trail.map(function (t) {
      return "<li" + (t[2] || t[1].status === "reverted" ? ' class="is-bad"' : "") + "><span>" + t[0] + "</span>" + S.txLink(t[1]) + "</li>";
    }).join("");
  }

  /* ---- Check ------------------------------------------------------------------- */
  function showForm(title, message) {
    run++; current = null;
    $("[data-check-result]").hidden = true;
    $("[data-check-form]").hidden = false;
    $("[data-message]").hidden = !title;
    text("[data-message-title]", title || "");
    text("[data-message-text]", message || "");
  }
  function verdict(kind, title, reason) {
    $("[data-verdict]").className = "verdict" + (kind ? " is-" + kind : "");
    text("[data-title]", title);
    text("[data-reason]", reason);
  }
  function result(id, seal, label) {
    if (!id) return showForm("No lot in this link", "Type the lot ID from the box.");
    if (!has(id)) return showForm("Lot not found", id + " is not in our records. Check the lot ID.");
    var lot = lots[id], me = ++run, rejected = lot.status !== "Verified";
    current = id;
    // error: null for a pass, otherwise the contract's error name.
    function answer(error) {
      if (!error) verdict("", "Pass: evidence matches", "Valid lab evidence and unbroken custody. Not a guarantee that every chip is authentic.");
      else if (error === "LotNotVerified") verdict("bad", "Blocked", "The lab rejected this lot. Every transfer is refused.");
      else if (error === "SealMismatch") verdict("bad", "Blocked", "The seal does not match. " + seal + " is not the current seal for " + id + ".");
      else verdict("bad", "Blocked", "The contract refused this lot.");
    }
    $("[data-check-form]").hidden = true;
    $("[data-check-result]").hidden = false;
    text("[data-lot-id]", id);
    text("[data-seal-label]", label || "Seal");
    text("[data-seal]", seal || "None");
    text("[data-units]", lot.qty);
    text("[data-holder]", holderText(lot.holder));
    text("[data-hash]", lot.report || "Not in our records");
    $("[data-trail]").innerHTML = trail(lot);
    screen.scrollTop = 0;
    // Without a seal there is nothing to pass, unless the lot is rejected anyway.
    if (!seal && !rejected) {
      verdict("wait", "Seal needed", "Type the seal number printed on the box.");
      text("[data-source]", "Not checked yet");
      return;
    }
    var recorded = rejected ? "LotNotVerified" : seal !== lot.seal ? "SealMismatch" : null;
    answer(recorded);
    text("[data-source]", "Showing the record of " + recordedOn + ". Checking live…");
    Promise.all([RPC.verifyLot(id, seal), RPC.getLot(id)]).then(function (r) {
      if (me !== run) return;
      var now = r[1];
      answer(r[0].ok ? null : r[0].error);
      text("[data-units]", now.quantity === lot.units ? lot.qty : UI.num(now.quantity) + " units");
      text("[data-holder]", holderText(now.holder));
      text("[data-source]", "Showing the live result from Sepolia");
    }, function () {
      if (me === run) text("[data-source]", "Showing the record of " + recordedOn + ". Sepolia is unreachable.");
    });
  }

  document.addEventListener("submit", function (e) {
    var form = e.target, kind = form.getAttribute("data-form");
    if (!kind) return;
    e.preventDefault();
    var seal = clean(form.elements.seal.value);
    if (document.activeElement) document.activeElement.blur();
    if (kind === "check") result(lotId(form.elements.lot.value), seal);
    else if (seal && current) { form.reset(); result(current, seal, "Seal typed"); }
    var title = $("[data-title]");
    if (!$("[data-check-result]").hidden) title.focus({ preventScroll: true });
  });
  function newCheck() {
    document.querySelectorAll("form").forEach(function (f) { f.reset(); });
    showForm();
    screen.scrollTop = 0;
  }
  $("[data-new]").addEventListener("click", newCheck);

  /* ---- Lots -------------------------------------------------------------------- */
  // No seals in this list: the box label is what the buyer has to match.
  $("[data-lots]").innerHTML = Object.keys(lots).map(function (id) {
    var l = lots[id];
    return '<li><a class="row" href="#lots/' + id + '"><span><strong class="mono">' + id + "</strong><small>" + UI.num(l.units) + (l.units === 1 ? " unit" : " units") + " · " + holderText(l.holder) + "</small></span>" + badge(l.status) + "</a></li>";
  }).join("");

  function lotDetail(id) {
    var l = lots[id], box = $("[data-lot-detail]");
    function row(k, v) { return "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>"; }
    box.innerHTML = '<div class="detail-head"><h1 class="mono">' + id + "</h1>" + badge(l.status) + "</div>" +
      '<dl class="facts">' + row("Status", l.status) + row("Units", l.qty) + row("Holder", holderText(l.holder)) + row("Seal", '<span class="mono">' + l.seal + "</span>") + "</dl>" +
      "<h2>Lab report hash</h2>" + '<p class="pad hash mono">' + (l.report || "Not in our records") + "</p>" +
      '<h2>Timeline</h2><ol class="trail">' + trail(l) + "</ol>" +
      '<span class="live-check detail-source" data-live-check>Recorded ' + recordedOn + "</span>";
    S.liveCheck(box, id, l);
  }

  /* ---- Activity ---------------------------------------------------------------- */
  $("[data-activity]").innerHTML = d.scenarios.slice().sort(function (a, b) { return b.blockNumber - a.blockNumber; }).map(function (s) {
    var id = s.inputs.lotId || s.inputs.parentLotId, title = s.key === "rejected" ? "Resale of a rejected lot" : s.title;
    return '<li><a class="row" href="' + UI.esc(s.etherscanUrl) + '" target="_blank" rel="noopener"><span><strong>' + UI.esc(title) + '</strong><small class="mono">' + id + " · block " + UI.num(s.blockNumber) + "</small></span>" +
      badge(s.status === "reverted" ? "Blocked" : "Confirmed") + "</a></li>";
  }).join("");

  /* ---- Account ----------------------------------------------------------------- */
  var FEES = {
    buyer: [["First 10 checks each month", "Free"], ["Each check after that", "US$30"], ["SiliconProof share per check", "US$24"], ["Lab share per check", "US$6"], ["Or unlimited checks", "US$299 a month"]],
    distributor: [["Subscription", "US$499 a month"], ["Each lot listed", "US$15"]],
    lab: [["To join", "Free"], ["Your share of each check on your report", "US$6 (20%)"]]
  };
  function account(role) {
    document.querySelectorAll("[data-role]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-role") === role); });
    $("[data-wallet]").innerHTML = "Wallet " + S.addr(d, d.roles[role]);
    $("[data-fees]").innerHTML = FEES[role].map(function (f) { return '<li><div class="row"><span>' + f[0] + "</span><span>" + f[1] + "</span></div></li>"; }).join("");
  }
  document.querySelectorAll("[data-role]").forEach(function (b) { b.addEventListener("click", function () { account(b.getAttribute("data-role")); }); });
  account("buyer");

  /* ---- Tabs: the address holds the tab, so the phone's back button works -------- */
  function route() {
    var parts = location.hash.slice(1).split("/"), view = parts[0], id = clean(parts[1]);
    if (view === "lots" && has(id)) { lotDetail(id); view = "lot"; }
    else if (!/^(lots|activity|account)$/.test(view)) view = "check";
    document.querySelectorAll("[data-view]").forEach(function (v) { v.hidden = v.getAttribute("data-view") !== view; });
    document.querySelectorAll("[data-tab]").forEach(function (a) {
      if (a.getAttribute("data-tab") === (view === "lot" ? "lots" : view)) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    screen.scrollTop = 0;
  }
  window.addEventListener("hashchange", route);
  $('[data-tab="check"]').addEventListener("click", function () {   // tapping Check again starts over
    if (!$('[data-view="check"]').hidden) newCheck();
  });

  var params = new URLSearchParams(location.search);
  if (params.has("lot") || params.has("seal")) result(lotId(params.get("lot")), clean(params.get("seal")));
  route();
})();
