// The seven LOT-A7 transactions: the card, the step bar, play, and the live check.
// The 3D view (scene.js) only listens; everything here works without it.
(function () {
  "use strict";
  var D = window.POC_DATA, RPC = window.SPRpc;
  if (!D) return;
  var by = {};
  D.scenarios.forEach(function (s) { by[s.key] = s; });
  function code(c) { return c.slice(0, 10) + "…" + c.slice(-4); }      // long seal codes, shortened for the card
  var LABSEAL = code(by.attest.inputs.newSealId), OPEN = code(by.register.inputs.sealId),
      PARENT = code(by.split.inputs.newParentSealId), CHIPSEAL = code(by.split.inputs.childSealId), BAD = code(by.seal.inputs.presentedSealId),
      REPORT = D.reportSha256.slice(0, 8) + "…" + D.reportSha256.slice(-6);

  var STEPS = [
    { key: "register", title: "Listed, not yet tested", line: "A distributor registers 1,400 chips. They cannot move yet.",
      facts: [["Lot", "LOT-A7", "mono"], ["Status", "Awaiting test", "is-wait"], ["Held by", "Distributor"], ["Chips", "1,400"], ["Seal", OPEN, "mono"], ["Lab report", "None yet"]] },
    { key: "attest", title: "A lab signs the evidence", line: "The report’s fingerprint goes on-chain. The lot is now verified.",
      facts: [["Lot", "LOT-A7", "mono"], ["Status", "Verified", "is-ok"], ["Held by", "Distributor"], ["Chips", "1,400"], ["Seal", LABSEAL, "mono"], ["Report hash", REPORT, "mono"]] },
    { key: "transfer", title: "Custody moves with the seal", line: "The seal and full count match, so the broker receives it.",
      facts: [["Lot", "LOT-A7", "mono"], ["Status", "Verified", "is-ok"], ["Held by", "Broker"], ["Chips", "1,400"], ["Seal", LABSEAL, "mono"], ["Sent by", "Distributor"]] },
    { key: "split", title: "Opened box, new check", line: "Splitting breaks the seal. Both wait for a lab.",
      facts: [["Lot", "LOT-A7", "mono"], ["Status", "Re-check needed", "is-wait"], ["Held by", "Broker"], ["Chips", "1,399"], ["Seal", PARENT, "mono"], ["LOT-A7-1", "1 chip · also waiting", "mono"]] },
    { key: "verify", title: "The buyer checks one chip", line: "A lab checked the reseal. Report and seal match.",
      facts: [["Lot", "LOT-A7-1", "mono"], ["Status", "Verified", "is-ok"], ["Held by", "Broker"], ["Chips", "1"], ["Seal", CHIPSEAL, "mono"], ["Checked by", "Buyer"]] },
    { key: "unauthorized", title: "A second sale is blocked", line: "The distributor no longer holds it. The contract refuses.",
      facts: [["Lot", "LOT-A7", "mono"], ["Status", "Verified", "is-ok"], ["Held by", "Broker"], ["Chips", "1,399"], ["Seal", PARENT, "mono"], ["Tried by", "Distributor", "is-bad"]] },
    { key: "seal", title: "Broken seal. Sale stopped.", line: "Wrong seal and 200 chips short. Nothing moves.",
      facts: [["Lot", "LOT-A7", "mono"], ["Status", "Verified", "is-ok"], ["Held by", "Broker"], ["Chips", "1,399"], ["Seal", PARENT, "mono"], ["Seal shown", BAD, "mono is-bad"]] }
  ];
  STEPS.forEach(function (s) { s.tx = by[s.key]; s.blocked = s.tx.status === "reverted"; });

  var $ = function (q) { return document.querySelector(q); };
  var links = Array.prototype.slice.call(document.querySelectorAll("[data-step]"));
  var play = $("[data-play]"), reduced = matchMedia("(prefers-reduced-motion: reduce)");
  var HOLD = 7000, index = 0, playing = false, started = 0, raf = 0, receipts = {};
  document.documentElement.classList.add("has-js");

  function proof(i) {
    var el = $("[data-proof]"), r = receipts[i];
    el.classList.toggle("is-live", !!r);
    el.textContent = r === true ? (STEPS[i].blocked ? "Checked on Sepolia just now: reverted" : "Checked on Sepolia just now: succeeded")
      : "Recorded on 30 Dec 2026";
  }
  function check(i) {
    if (!RPC || receipts[i] !== undefined) return;
    receipts[i] = null;
    RPC.receipt(STEPS[i].tx.txHash).then(function (r) {
      // Only claim a live match when the chain agrees with the recorded result.
      receipts[i] = !!r && (r.status === "0x1") !== STEPS[i].blocked;
      if (!receipts[i]) receipts[i] = null;
      if (i === index) proof(i);
    }, function () { delete receipts[i]; });
  }

  function show(i) {
    index = (i + STEPS.length) % STEPS.length;
    var s = STEPS[index];
    $("[data-count]").textContent = "Step " + (index + 1) + " of " + STEPS.length;
    var result = $("[data-result]");
    result.textContent = s.blocked ? "Blocked" : "Confirmed";
    result.classList.toggle("is-bad", s.blocked);
    $("[data-title]").textContent = s.title;
    $("[data-line]").textContent = s.line;
    var dl = $("[data-facts]");
    dl.textContent = "";
    s.facts.forEach(function (f) {
      var row = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
      dt.textContent = f[0]; dd.textContent = f[1]; dd.className = f[2] || "";
      row.append(dt, dd); dl.append(row);
    });
    $("[data-tx]").href = s.tx.etherscanUrl;
    $("[data-hash]").textContent = s.tx.txHash.slice(0, 10) + "…" + s.tx.txHash.slice(-4);
    links.forEach(function (a, n) { if (n === index) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current"); a.style.removeProperty("--p"); });
    proof(index); check(index);
    window.SP_STEP = index;
    document.dispatchEvent(new CustomEvent("sp-step", { detail: index }));
  }

  function tick(now) {
    if (!playing) return;
    if (!started) started = now;
    var p = (now - started) / HOLD;
    links[index].style.setProperty("--p", Math.min(1, p));
    if (p >= 1) {
      if (index === STEPS.length - 1) return stop();
      show(index + 1); started = now;
    }
    raf = requestAnimationFrame(tick);
  }
  function start() {
    if (index === STEPS.length - 1) show(0);
    playing = true; started = 0; play.classList.add("is-playing"); play.setAttribute("aria-label", "Pause the journey");
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    playing = false; cancelAnimationFrame(raf); play.classList.remove("is-playing"); play.setAttribute("aria-label", "Play the journey");
    links[index].style.removeProperty("--p");
  }

  play.addEventListener("click", function () { if (playing) stop(); else start(); });
  links.forEach(function (a, n) {
    a.setAttribute("aria-label", "Step " + (n + 1) + ": " + a.textContent + (STEPS[n].blocked ? " (blocked)" : ""));
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); stop(); show(n);
    });
  });
  document.addEventListener("keydown", function (e) {
    if (document.body.dataset.mode === "flow" || e.target.tagName === "CANVAS" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowRight") { stop(); show(index + 1); }
    if (e.key === "ArrowLeft") { stop(); show(index - 1); }
  });
  // Touching the 3D view or the card means the visitor wants to look, so stop advancing.
  [".stage", ".card"].forEach(function (q) { $(q).addEventListener("pointerdown", stop); });

  document.addEventListener("sp-mode", function () { stop(); });
  show(0);
  if (!reduced.matches && location.hash !== "#test-lots") start();
})();
