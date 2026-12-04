// SiliconProof page centrepieces (Home, Problem, Solution, How it works,
// Pricing, Team). Each demo starts only if its root element is on the page.
// Simulated data comes from window.SPChain (js/chain.js); shared helpers from
// window.SPUI (js/main.js).
(function () {
  "use strict";
  var UI = window.SPUI;
  if (!UI) return;
  var demos = [];
  function demo(selector, init) { demos.push([selector, init]); }

  demos.forEach(function (d) {
    Array.prototype.forEach.call(document.querySelectorAll(d[0]), function (el) { d[1](el); });
  });
})();
