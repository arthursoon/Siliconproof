// SiliconProof: live, read-only Ethereum Sepolia reader (JSON-RPC over fetch).
// Sends only eth_blockNumber, eth_call and eth_getTransactionReceipt. No wallet, no keys.
// Pages never wait for it: recorded results show first, then live checks are added.
(function () {
  "use strict";
  var URL_ = "https://ethereum-sepolia-rpc.publicnode.com";
  var GET_LOT = "0x8ce16f81", VERIFY_LOT = "0x6f8ba0ff";       // function selectors
  var ERRORS = { "0x6938b20f": "LotNotVerified", "0xef73a34f": "SealMismatch", "0xeee7dcda": "UnknownLot", "0x233d1021": "ReportHashMismatch" };
  var STATUS = ["None", "Awaiting test", "Verified", "Rejected", "Re-check needed"];

  /* ---- keccak-256, so any typed lot ID can be looked up ---------------------- */
  var M = (1n << 64n) - 1n, RC = [], ROT = [], PI = [];
  (function () {
    var x = 1, y = 0, r = 1, t, i, j;
    for (t = 0; t < 24; t++) { PI.push([x, y]); ROT.push(BigInt((t + 1) * (t + 2) / 2 % 64)); var n = (2 * x + 3 * y) % 5; x = y; y = n; }
    for (i = 0; i < 24; i++) {
      var c = 0n;
      for (j = 0; j < 7; j++) { if (r & 1) c |= 1n << BigInt((1 << j) - 1); r = (r << 1) ^ ((r >> 7) * 0x171); }
      RC.push(c);
    }
  })();
  function rot(v, n) { return n ? ((v << n) | (v >> (64n - n))) & M : v; }
  function keccak(text) {
    var msg = Array.from(new TextEncoder().encode(text)), s = new Array(25).fill(0n), i, x, y;
    msg.push(1); while (msg.length % 136) msg.push(0);
    msg[msg.length - 1] |= 0x80;
    for (var o = 0; o < msg.length; o += 136) {
      for (i = 0; i < 136; i++) s[i >> 3] ^= BigInt(msg[o + i]) << BigInt(8 * (i % 8));
      for (var round = 0; round < 24; round++) {
        var c = [], b = [];
        for (x = 0; x < 5; x++) c[x] = s[x] ^ s[x + 5] ^ s[x + 10] ^ s[x + 15] ^ s[x + 20];
        for (x = 0; x < 5; x++) for (y = 0; y < 25; y += 5) s[x + y] ^= c[(x + 4) % 5] ^ rot(c[(x + 1) % 5], 1n);
        b[0] = s[0];
        for (i = 0; i < 24; i++) { x = PI[i][0]; y = PI[i][1]; b[y + 5 * ((2 * x + 3 * y) % 5)] = rot(s[x + 5 * y], ROT[i]); }
        for (y = 0; y < 25; y += 5) for (x = 0; x < 5; x++) s[x + y] = b[x + y] ^ (~b[(x + 1) % 5 + y] & M & b[(x + 2) % 5 + y]);
        s[0] ^= RC[round];
      }
    }
    var out = "0x";
    for (i = 0; i < 32; i++) out += ("0" + Number((s[i >> 3] >> BigInt(8 * (i % 8))) & 255n).toString(16)).slice(-2);
    return out;
  }

  /* ---- Transport ----------------------------------------------------------------- */
  var state = { live: false, tried: false, block: 0, ms: 0 }, nextId = 1;
  // Always returns a promise, so a browser that throws here cannot stop the page script.
  function request(method, params) {
    try { return send(method, params); } catch (e) { return Promise.reject(e); }
  }
  function send(method, params) {
    var ctl = new AbortController(), t0 = performance.now(), timer = setTimeout(function () { ctl.abort(); }, 8000);
    return fetch(URL_, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: nextId++, method: method, params: params }), signal: ctl.signal })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) {
        clearTimeout(timer);
        state.ms = Math.round(performance.now() - t0);
        if (!j.error) return j.result;
        var e = new Error(j.error.message), data = j.error.data;
        if (typeof data === "string" && data.length >= 10) { e.revert = ERRORS[data.slice(0, 10)] || "Reverted"; }
        throw e;
      }, function (e) { clearTimeout(timer); throw e; });
  }
  function contract() { return window.POC_DATA.contractAddress; }
  function call(data) { return request("eth_call", [{ to: contract(), data: data }, "latest"]); }

  function getLot(id) {
    return call(GET_LOT + keccak(id).slice(2)).then(function (hex) {
      var w = hex.slice(2).match(/.{64}/g);
      return { status: STATUS[parseInt(w[0], 16)], holder: "0x" + w[1].slice(24), quantity: parseInt(w[3], 16), sealHash: "0x" + w[7], reportSha256: "0x" + w[8] };
    });
  }
  // Resolves to { ok } or { ok: false, error: "SealMismatch" }. Rejects only if the RPC is unreachable.
  function verifyLot(id, seal) {
    return call(VERIFY_LOT + keccak(id).slice(2) + window.POC_DATA.reportSha256.slice(2) + keccak(seal).slice(2))
      .then(function () { return { ok: true }; }, function (e) { if (e.revert) return { ok: false, error: e.revert }; throw e; });
  }
  // The first node drops old receipts, so ask a second public node before giving up.
  function receipt(hash) {
    return request("eth_getTransactionReceipt", [hash]).then(function (r) {
      return r || fetch("https://sepolia.drpc.org", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [hash] }) })
        .then(function (res) { return res.json(); }).then(function (j) { if (!j.result) throw new Error("no receipt"); return j.result; });
    });
  }

  /* ---- Block poll and the telemetry strip ------------------------------------------- */
  function paint() {
    document.querySelectorAll("[data-rpc]").forEach(function (el) {
      el.dataset.rpc = state.live ? "live" : "offline";
      el.querySelector("b").textContent = state.live ? "SEPOLIA RPC LIVE · BLOCK #" + state.block.toLocaleString("en-US")
        : "SEPOLIA RPC OFFLINE · RECORDED DATA";
    });
    document.dispatchEvent(new CustomEvent("sp-rpc", { detail: state }));
  }
  var timer = null;
  function poll() {
    clearTimeout(timer);
    if (document.hidden) return;
    request("eth_blockNumber", []).then(function (n) { state.live = true; state.block = parseInt(n, 16); }, function () { state.live = false; })
      .then(function () { state.tried = true; paint(); timer = setTimeout(poll, 12000); });
  }
  document.addEventListener("visibilitychange", poll);
  poll();

  window.SPRpc = { state: state, getLot: getLot, verifyLot: verifyLot, receipt: receipt, keccak: keccak };
})();
