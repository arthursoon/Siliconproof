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

  /* ===== Re-test cost calculator (illustrative) =================================== */
  demo("[data-calc]", function (el) {
    var CHECK = 30, LAB_SHARE = 0.2;
    var cost = $(el, '[data-in="cost"]'), hand = $(el, '[data-in="handovers"]'), subs = $(el, '[data-in="sublots"]');
    function put(k, v) { $(el, '[data-out="' + k + '"]').textContent = v; }
    function money(v) { return "US$" + UI.num(Math.round(v)); }
    function update() {
      var c = +cost.value, checks = hand.value * subs.value;      // every sub-lot is checked at every handover
      var before = c * (1 + checks), after = c + CHECK * checks;  // one first test either way
      put("cost", money(c)); put("handovers", hand.value); put("sublots", subs.value);
      put("before", money(before)); put("after", money(after)); put("saved", money(before - after));
      put("tests", UI.num(checks)); put("lab", money(CHECK * checks * LAB_SHARE));
      $(el, "[data-bar]").style.width = Math.max(1, after / before * 100) + "%";
    }
    [cost, hand, subs].forEach(function (i) { i.addEventListener("input", update); });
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
        .filter(function (l) { return l.owner === K.strait.addr && l.status === "Verified"; })
        .sort(function (a, b) { return b.created - a.created; }).slice(0, 4)
        .map(function (l) { return { id: l.id, desc: l.desc, qty: l.qty, seal: l.seal, next: l.children.length + 1 }; });

      function renderStock() {
        stockEl.innerHTML = stock.length ? stock.map(function (s, i) {
          return '<li class="sync-row"><span class="mono sync-id">' + UI.esc(s.id) + "</span>" +
            '<span class="sync-desc">' + UI.esc(s.desc) + "</span>" +
            '<span class="mono sync-qty">' + UI.qtyText(s.qty) + "</span>" +
            '<span class="sync-btns"><button type="button" class="btn btn-small btn-primary" data-sell="' + i + '">Sell</button>' +
            '<button type="button" class="btn btn-small btn-ghost" data-split="' + i + '">Split</button></span></li>';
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
