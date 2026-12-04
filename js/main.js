// SiliconProof — shared script
(function () {
  document.documentElement.classList.remove("no-js");

  // Mobile nav toggle
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Images not uploaded yet: swap a broken <img data-placeholder> for a labelled box
  function showPlaceholder(img) {
    var box = document.createElement("div");
    box.className = "placeholder";
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", img.alt + " (image coming soon)");
    box.innerHTML = "<strong>Image coming soon</strong><span></span><code></code>";
    box.querySelector("span").textContent = img.alt;
    box.querySelector("code").textContent = img.getAttribute("src");
    img.replaceWith(box);
  }
  document.querySelectorAll("img[data-placeholder]").forEach(function (img) {
    if (img.complete && img.naturalWidth === 0) {
      showPlaceholder(img);
    } else {
      img.addEventListener("error", function () { showPlaceholder(img); });
    }
  });

  // Footer year
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
