// The buyer's story: the region, a bad purchase, then the same buyer with SiliconProof (LOT-A7).
(function () {
  "use strict";
  var $ = function (q) { return document.querySelector(q); };
  var F = window.SPFlow, links = document.querySelectorAll("[data-step]");
  if (!F || links.length < 7) { $("[data-story-open]").hidden = true; return; }

  // view: "globe" | "tray" (story3d.js) | "lot" (the LOT-A7 card and film)
  var BEATS = [
    { view: "globe", hold: 10, title: "Many hands, one chip.", line: "Chips pass through many hands across Southeast Asia." },
    { view: "tray", scene: "arrive", hold: 6, title: "Picture a buyer.", line: "A lot arrives. The chips look brand new." },
    { view: "tray", scene: "fail", hold: 6, title: "Then the boards fail.", line: "Nobody tested the chips before paying." },
    { view: "tray", scene: "reveal", hold: 7, title: "Used chips, sold as new.", line: "Sanded, remarked and resold. The money is gone." },
    { view: "tray", scene: "reject", hold: 8, title: "Now add SiliconProof.", line: "If the lab rejects a lot, the contract blocks its sale." },
    { view: "lot", step: 0, hold: 7, line: "Before paying, the buyer can see it is untested." },
    { view: "lot", step: 1, hold: 7, line: "An accredited lab tests before anything moves." },
    { view: "lot", step: 2, hold: 7, line: "Only a sealed, full lot can move on." },
    { view: "lot", step: 3, hold: 7, line: "The box is opened to take one chip." },
    { view: "lot", step: 3, hold: 8, line: "It cannot be sold again until a lab checks the reseal." },
    { view: "lot", step: 4, hold: 7, line: "The lab has checked. The buyer verifies before paying." },
    { view: "lot", step: 5, hold: 7, line: "Someone who no longer holds it cannot sell it." },
    { view: "lot", step: 6, hold: 7, line: "An opened, short lot does not get through." },
    { view: "end", scene: "end", hold: 0, title: "Lower risk, not zero.", line: "Lab evidence and custody, checked before you pay." }
  ];
  var CHAPTERS = [["The region", 0], ["The problem", 1], ["With SiliconProof", 4], ["Result", 13]];

  var cap = $("[data-cap]"), say = $("[data-buyer]"), bar = $("[data-storybar]"), play = $("[data-story-play]");
  var chapters = $("[data-chapters]"), reduced = matchMedia("(prefers-reduced-motion: reduce)");
  var open = false, i = 0, playing = false, elapsed = 0, last = 0, raf = 0;

  CHAPTERS.forEach(function (c, n) {
    var b = document.createElement("button"), t = document.createElement("span"), fill = document.createElement("i");
    b.type = "button"; t.textContent = c[0]; b.append(t, fill);
    b.addEventListener("click", function () { go(c[1]); });
    chapters.append(b);
    c.push(b, fill, n + 1 < CHAPTERS.length ? CHAPTERS[n + 1][1] : BEATS.length);
  });

  function progress() {
    CHAPTERS.forEach(function (c) {
      var start = c[1], fill = c[3], end = c[4], hold = BEATS[i].hold;
      var p = i >= end ? 1 : i < start ? 0 : (i - start + (hold ? Math.min(1, elapsed / hold) : 1)) / (end - start);
      fill.style.transform = "scaleX(" + p + ")";
      if (i >= start && i < end) c[2].setAttribute("aria-current", "step"); else c[2].removeAttribute("aria-current");
    });
  }

  // Where the scene changes, the camera flies through a chip: out of one scene, into the next.
  var OUT = 1.3, IN = 1.5, flew = false;
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  function flight() {
    var b = BEATS[i], next = BEATS[i + 1], prev = BEATS[i - 1], f = null;
    var leaving = b.hold && next && next.view !== b.view, entered = flew && prev && prev.view !== b.view;
    if (playing && !reduced.matches) {
      if (leaving && b.hold - elapsed < OUT) f = { out: clamp01(1 - (b.hold - elapsed) / OUT) };
      else if (entered && elapsed < IN) f = { "in": clamp01(elapsed / IN) };
    }
    window.SP_PORTAL = f;
    var words = !playing ? 1 : f ? (f.out != null ? clamp01(1 - f.out * 2.2) : clamp01(f["in"] * 2.2 - 1.2))
      : clamp01(Math.min(elapsed / .5, b.hold ? (b.hold - elapsed) / .5 : 1));
    var panel = !f ? 1 : words;
    cap.style.opacity = say.style.opacity = words;
    document.querySelectorAll("main .card").forEach(function (c) { c.style.opacity = panel; });
    document.querySelector("[data-stage]").style.setProperty("--labels", panel);
  }

  function go(n) {
    flew = playing && n === i + 1;
    i = Math.max(0, Math.min(BEATS.length - 1, n)); elapsed = 0;
    var b = BEATS[i];
    document.body.dataset.story = b.view;
    F.mode(b.view === "globe");
    if (b.view === "lot") links[b.step].click();
    // Header switch belongs to the story while it runs.
    document.querySelectorAll("[data-view-set]").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
    cap.hidden = b.view === "lot";
    say.hidden = b.view !== "lot";
    if (b.view === "lot") say.textContent = b.line;
    else {
      cap.querySelector("h2").textContent = b.title; cap.querySelector("p").textContent = b.line;
      cap.classList.remove("is-in"); void cap.offsetWidth; cap.classList.add("is-in");
    }
    cap.querySelector("[data-end]").hidden = b.view !== "end";
    window.SP_STORY = b.scene || null;
    document.dispatchEvent(new CustomEvent("sp-story"));
    flight();
    progress();
  }

  function tick(now) {
    if (!playing) return;
    if (last) elapsed += Math.min(.1, (now - last) / 1000);
    last = now;
    var hold = BEATS[i].hold;
    if (hold && elapsed >= hold) go(i + 1);
    flight(); progress();
    if (!BEATS[i].hold && elapsed > IN + 1) return pause();
    raf = requestAnimationFrame(tick);
  }
  function paint() { play.classList.toggle("is-playing", playing); play.setAttribute("aria-label", playing ? "Pause the story" : "Play the story"); }
  function resume() { if (i === BEATS.length - 1) go(0); playing = true; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); paint(); }
  function pause() { playing = false; cancelAnimationFrame(raf); flight(); paint(); }

  function start() {
    open = true; bar.hidden = false;
    $("[data-story-open]").setAttribute("aria-pressed", "true");
    history.replaceState(null, "", location.pathname);
    go(0);
    if (!reduced.matches) resume(); else pause();
  }
  function leave() {
    if (!open) return;
    open = false; pause(); bar.hidden = true; cap.hidden = true; say.hidden = true;
    delete document.body.dataset.story; window.SP_STORY = null; window.SP_PORTAL = null;
    document.querySelectorAll("main .card").forEach(function (c) { c.style.opacity = ""; }); document.querySelector("[data-stage]").style.removeProperty("--labels");
    $("[data-story-open]").setAttribute("aria-pressed", "false");
    var flow = F.on; F.mode(flow);
    document.dispatchEvent(new CustomEvent("sp-story"));
  }

  play.addEventListener("click", function () { if (playing) pause(); else resume(); });
  $("[data-story-next]").addEventListener("click", function () { go(i + 1); });
  $("[data-story-back]").addEventListener("click", function () { go(i - 1); });
  $("[data-story-again]").addEventListener("click", function () { go(0); resume(); });
  $("[data-story-open]").addEventListener("click", start);
  document.querySelectorAll("[data-view-set]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.dataset.viewSet === "lot") history.replaceState(null, "", "#lot-a7");
      leave();
    });
  });
  // Presenter keys, ahead of the step bar's own arrow handling.
  window.addEventListener("keydown", function (e) {
    if (!open || e.metaKey || e.ctrlKey || e.altKey) return;
    var next = e.key === "ArrowRight" || e.key === "PageDown", back = e.key === "ArrowLeft" || e.key === "PageUp";
    var space = e.key === " " && !(e.target.closest && e.target.closest("button, a"));
    if (!next && !back && !space) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (space) { if (playing) pause(); else resume(); } else go(i + (next ? 1 : -1));
  }, true);

  if (!location.hash) start();
})();
