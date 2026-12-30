// SiliconProof: page demos for Platform, Architecture and Pricing.
(function () {
  "use strict";
  var UI = window.SPUI;
  function $(root, sel) { return root.querySelector(sel); }
  function demo(sel, init) { Array.prototype.forEach.call(document.querySelectorAll(sel), init); }

  /* ===== Accessible tabs ======================================================== */
  demo("[data-tabs]", function (el) {
    var tabs = Array.prototype.slice.call(el.querySelectorAll('[role="tab"]'));
    function select(t) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute("aria-selected", on);
        x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
      });
    }
    if (el.hasAttribute("data-tabs-init")) select(tabs[0]);
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        var step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        var next = tabs[(i + step + tabs.length) % tabs.length];
        select(next); next.focus();
      });
    });
  });

  /* ===== Platform: count-up figures. The final values are already in the page. ======= */
  demo("[data-count]", function (el) {
    var d = el.dataset, end = el.textContent, from = +(d.from || 0), to = +d.to;
    if (UI.reducedMotion() || !window.IntersectionObserver) return;
    var seen = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      seen.disconnect();
      var start = performance.now();
      (function step(now) {
        var p = Math.min(1, Math.max(0, (now - start) / 1400)), v = from + (to - from) * (1 - Math.pow(1 - p, 4));
        el.textContent = p === 1 ? end : (d.before || "") + (d.decimals ? v.toFixed(+d.decimals) : UI.num(Math.round(v))) + (d.after || "");
        if (p < 1) requestAnimationFrame(step);
      })(start);
    });
    seen.observe(el);
  });

  /* ===== Platform: endless ticker. A hidden copy of the list closes the loop. ======== */
  demo("[data-ticker]", function (el) {
    var view = $(el, ".ticker-view"), list = $(view, "ul"), pause = $(el, ".ticker-pause");
    if (UI.reducedMotion()) { pause.hidden = true; return; }
    var track = document.createElement("div"), copy = list.cloneNode(true);
    track.className = "ticker-track";
    copy.setAttribute("aria-hidden", "true");
    copy.querySelectorAll("a").forEach(function (a) { a.tabIndex = -1; });
    view.insertBefore(track, list); track.appendChild(list); track.appendChild(copy);
    el.classList.add("is-moving");
    pause.addEventListener("click", function () {
      var stop = el.classList.toggle("is-paused");
      pause.setAttribute("aria-pressed", stop); pause.textContent = stop ? "Play" : "Pause";
    });
  });

  /* ===== Platform: the handover gap, with and without SiliconProof ==================== */
  demo("[data-gap]", function (el) {
    var btns = el.querySelectorAll("[data-gap-set]");
    btns.forEach(function (b) { b.addEventListener("click", function () {
      el.dataset.filled = b.getAttribute("data-gap-set");
      btns.forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
    }); });
  });

  /* ===== Platform: lineage steps (real Sepolia transactions) ======================== */
  demo("[data-lineage]", function (el) {
    var btns = el.querySelectorAll("[data-step-btn]"), proof = $(el, "[data-step-proof]"), timer = null;
    function go(n) {
      el.dataset.at = n;
      btns.forEach(function (b) { b.setAttribute("aria-pressed", +b.getAttribute("data-step-btn") === n); });
      window.SPSepolia.load().then(function (d) { proof.innerHTML = window.SPSepolia.txLink(d.scenarios[n - 1]); });
    }
    function play() {
      clearInterval(timer);
      if (UI.reducedMotion()) { go(4); return; }
      var n = 1; go(1);
      timer = setInterval(function () { go(++n); if (n === 4) clearInterval(timer); }, 1100);
    }
    btns.forEach(function (b) { b.addEventListener("click", function () { clearInterval(timer); go(+b.getAttribute("data-step-btn")); }); });
    $(el, "[data-replay]").addEventListener("click", play);
    go(4);
  });

  /* ===== Platform: quarantine (illustrative) ========================================= */
  demo("[data-quarantine]", function (el) {
    var nodes = Array.prototype.slice.call(el.querySelectorAll("[data-lot-node]")), sum = $(el, "[data-q-sum]"), broken = { "LOT-C2": true };
    function hit(id) { return Object.keys(broken).some(function (b) { return broken[b] && (id === b || id.indexOf(b + "-") === 0); }); }
    function paint() {
      var bad = 0, good = 0;
      nodes.forEach(function (n) {
        var id = n.getAttribute("data-lot-node"), q = hit(id), units = +n.getAttribute("data-units");
        if (q) bad += units; else good += units;
        n.dataset.state = q ? "bad" : "ok";
        n.setAttribute("aria-pressed", !!broken[id]);
        $(n, "[data-lot-state]").textContent = q ? "Quarantined · Re-test required" : "Verified · Clear to trade";
      });
      sum.innerHTML = '<span class="is-bad"><b class="mono">' + UI.num(bad) + '</b> units locked</span><span class="is-ok"><b class="mono">' + UI.num(good) + "</b> units clear</span>";
    }
    nodes.forEach(function (n) { n.addEventListener("click", function () { var id = n.getAttribute("data-lot-node"); broken[id] = !broken[id]; paint(); }); });
    paint();
  });

  /* ===== Platform: SHA-256 avalanche (sample report) ================================= */
  demo("[data-avalanche]", function (el) {
    var report = $(el, "[data-av-report]"), seal = $(el, "[data-av-seal]"), was = $(el, "[data-av-was]"), now = $(el, "[data-av-now]");
    var grid = $(el, "[data-av-bits]"), count = $(el, "[data-av-count]"), verdict = $(el, "[data-av-verdict]"), base = null, first = [report.value, seal.value], run = 0;
    if (!(window.crypto && crypto.subtle)) { verdict.textContent = "This check needs a secure (https) page."; return; }
    var hex = function (b) { return Array.prototype.map.call(b, function (n) { return ("0" + n.toString(16)).slice(-2); }).join(""); };
    grid.innerHTML = new Array(257).join("<i></i>");
    function check() {
      var me = ++run;
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(report.value + "\nSeal: " + seal.value)).then(function (buf) {
        if (me !== run) return;
        var b = new Uint8Array(buf), flips = 0;
        if (!base) { base = b; was.textContent = hex(b); }
        Array.prototype.forEach.call(grid.children, function (c, i) {
          var bit = b[i >> 3] >> (7 - i % 8) & 1, diff = bit !== (base[i >> 3] >> (7 - i % 8) & 1);
          if (diff) flips++;
          c.className = diff ? "flip" : bit ? "on" : "";
        });
        var a = hex(base), h = hex(b);
        now.innerHTML = h.split("").map(function (c, i) { return c === a[i] ? c : '<span class="diff">' + c + "</span>"; }).join("");
        count.textContent = flips + " of 256 bits changed";
        verdict.innerHTML = flips ? '<span class="badge badge-blocked">Verification broken</span>' : '<span class="badge badge-verified">Matches anchored hash</span>';
      });
    }
    report.addEventListener("input", check); seal.addEventListener("input", check);
    $(el, "[data-av-edit]").addEventListener("click", function () { report.value = report.value.replace(/LOT-A7|LOT-B7/, function (m) { return m === "LOT-A7" ? "LOT-B7" : "LOT-A7"; }); check(); });
    $(el, "[data-av-reset]").addEventListener("click", function () { report.value = first[0]; seal.value = first[1]; check(); });
    check();
  });

  /* ===== Repeat-test cost calculator (illustrative) =================================== */
  demo("[data-calc]", function (el) {
    var CHECK = 30;
    var cost = $(el, '[data-in="cost"]'), hand = $(el, '[data-in="handovers"]'), subs = $(el, '[data-in="sublots"]');
    function put(k, v) { $(el, '[data-out="' + k + '"]').textContent = v; }
    function money(v) { return "US$" + UI.num(Math.round(v)); }
    var shares = el.querySelectorAll("[data-share]");
    function update() {
      var sixths = +$(el, '[data-share][aria-pressed="true"]').getAttribute("data-share");
      var c = +cost.value, checks = hand.value * subs.value;      // every sub-lot is checked at every handover
      var tests = Math.round(checks * sixths / 6);                // our assumption: the share of checks that replace a test
      var before = c * (1 + tests), after = c + CHECK * checks;   // one first test either way
      var saved = before - after;
      put("cost", money(c)); put("handovers", hand.value); put("sublots", subs.value);
      put("before", money(before)); put("after", money(after)); put("saved", (saved < 0 ? "−" : "") + money(Math.abs(saved)));
      put("tests", UI.num(tests)); put("lab", money(CHECK * checks));
      var n = +subs.value;                                       // splitting means a lab checks each new seal
      put("reseal", n < 2 ? "No split, so no reseal check." : saved > 0 ? "Reseal checks are not priced yet. The saving disappears if each costs more than " + money(saved / n) + "." : "Reseal checks are not priced yet and would add to the loss.");
      $(el, "[data-bar]").style.width = Math.min(100, Math.max(1, after / before * 100)) + "%";
    }
    [cost, hand, subs].forEach(function (i) { i.addEventListener("input", update); });
    Array.prototype.forEach.call(shares, function (b) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(shares, function (x) { x.setAttribute("aria-pressed", x === b); });
        update();
      });
    });
    update();
  });

  /* ===== Architecture: check the real encrypted report against Sepolia ============== */
  demo("[data-tamper]", function (el) {
    var hexEl = $(el, "[data-hex]"), verdict = $(el, "[data-verdict]"), chainEl = $(el, "[data-chain]"), liveEl = $(el, "[data-live]"), btn = $(el, "[data-flip]");
    var hex = function (n) { return ("0" + n.toString(16)).slice(-2); };
    if (!(window.crypto && crypto.subtle)) { verdict.textContent = "This check needs a secure (https) page."; btn.disabled = true; return; }
    Promise.all([window.SPSepolia.load(), fetch("poc/evidence/lab-report-LOT-A7.enc").then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer();
    })]).then(function (res) {
      var onChain = res[0].reportSha256, bytes = new Uint8Array(res[1]), at = 40, changed = false;
      chainEl.textContent = onChain;
      function check() {
        hexEl.innerHTML = Array.prototype.map.call(bytes, function (b, i) { return changed && i === at ? "<b>" + hex(b) + "</b>" : hex(b); }).join(" ");
        return crypto.subtle.digest("SHA-256", bytes).then(function (buf) {
          var live = "0x" + Array.prototype.map.call(new Uint8Array(buf), hex).join(""), ok = live === onChain;
          liveEl.innerHTML = live.split("").map(function (c, i) { return c === onChain[i] ? c : '<span class="diff">' + c + "</span>"; }).join("");
          verdict.innerHTML = ok ? '<span class="badge badge-done">Matches the hash on Sepolia</span>' : '<span class="badge badge-blocked">Does not match</span>';
        });
      }
      btn.addEventListener("click", function () {
        bytes[at] ^= 1; changed = !changed;
        btn.textContent = changed ? "Restore the file" : "Change one byte";
        check();
      });
      return check();
    }).catch(function () { verdict.textContent = "The report file did not load. Refresh the page to try again."; btn.disabled = true; });
  });

  /* ===== Architecture: inventory sync (simulated) ===================================== */
  demo("[data-sync]", function (el) {
    var stockEl = $(el, "[data-stock]"), ledgerEl = $(el, "[data-sync-ledger]");
    var codeEl = $(el, "[data-sync-code]"), statusEl = $(el, "[data-sync-status]");
    UI.withChain(function (C) {
      var K = C.COMPANIES, E = C.ERRORS;
      var buyers = [K.larkspur, K.tanjong, K.kanto];
      var sold = 0, seq = 0, busy = false, block = C.head().number;
      var stock = Object.keys(C.lots).map(function (id) { return C.lots[id]; })
        .filter(function (l) { return l.owner === K.strait.addr && l.status === "Verified" && l.qty >= 10; })
        .sort(function (a, b) { return b.created - a.created; }).slice(0, 4)
        .map(function (l) { return { id: l.id, desc: l.desc, qty: l.qty, seal: l.seal, next: l.children.length + 1 }; });

      function renderStock() {
        stockEl.innerHTML = stock.length ? stock.map(function (s, i) {
          return '<li class="sync-row"><span class="mono sync-id">' + UI.esc(s.id) + "</span>" +
            '<span class="sync-desc">' + UI.esc(s.desc) + "</span>" +
            '<span class="mono sync-qty">' + UI.qtyText(s.qty) + "</span>" +
            '<span class="sync-btns"><button type="button" class="btn btn-small btn-primary" data-sell="' + i + '">Sell</button>' +
            '<button type="button" class="btn btn-small btn-ghost" data-split="' + i + '"' + (s.qty < 2 ? " disabled" : "") + '>Split</button></span></li>';
        }).join("") : '<li class="muted">All stock sold.</li>';
      }
      function json(o) { return JSON.stringify(o, null, 2); }
      function send(method, path, body, respond) {
        if (busy) return;
        busy = true;
        codeEl.textContent = method + " " + path + "\n" + json(body);
        statusEl.textContent = "Sending…";
        statusEl.className = "sync-status";
        setTimeout(function () {
          var r = respond();
          codeEl.textContent = method + " " + path + "\n" + json(body) + "\n\n← " + r.code + "\n" + json(r.body);
          statusEl.textContent = r.code;
          statusEl.className = "sync-status " + (r.ok ? "ok" : "bad");
          busy = false;
          renderStock();
        }, UI.reducedMotion() ? 50 : 900);
      }
      function record(type, lotId, detail) {
        seq++; block += 1 + (seq % 2);
        var hash = C.demoHash("sync:" + seq + ":" + lotId);
        var empty = $(ledgerEl, ".sync-empty");
        if (empty) empty.remove();
        var li = document.createElement("li");
        li.className = "sync-tx";
        li.innerHTML = '<strong>' + type + '</strong> <span class="mono">' + UI.esc(lotId) + "</span> " + detail +
          '<span class="sync-hash mono">' + UI.short(hash, 8, 4) + " · block #" + UI.num(block) + "</span>";
        ledgerEl.insertBefore(li, ledgerEl.firstChild);
        while (ledgerEl.children.length > 6) ledgerEl.removeChild(ledgerEl.lastChild);
        return { txHash: hash, block: block };
      }
      stockEl.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b || busy) return;
        if (b.hasAttribute("data-sell")) {
          var s = stock[+b.getAttribute("data-sell")];
          var to = buyers[sold++ % buyers.length];
          var body = { lotId: s.id, to: to.addr, qty: s.qty, sealId: s.seal };
          send("POST", "/v1/transfers", body, function () {
            stock.splice(stock.indexOf(s), 1);
            var r = record("Transfer", s.id, "→ " + UI.esc(to.name.split(",")[0]));
            return { ok: true, code: "201 Created", body: r };
          });
        } else if (b.hasAttribute("data-split")) {
          var p = stock[+b.getAttribute("data-split")];
          var q = Math.max(1, Math.floor(p.qty / 10));
          send("POST", "/v1/splits", { lotId: p.id, quantities: [q] }, function () {
            if (q >= p.qty) return { ok: false, code: "409 Conflict", body: { error: E.splitQty } };
            var child = { id: p.id + "-" + p.next++, desc: p.desc, qty: q, seal: "SEAL-" + (100000 + (seq * 7919 + p.qty) % 900000), next: 1 };
            p.qty -= q;
            stock.splice(stock.indexOf(p) + 1, 0, child);
            var r = record("Split", p.id, "→ " + UI.esc(child.id) + " (" + UI.qtyText(q) + ")");
            r.newLot = child.id;
            return { ok: true, code: "201 Created", body: r };
          });
        }
      });
      renderStock();
    });
  });
})();
