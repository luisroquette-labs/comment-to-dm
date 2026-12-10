(function () {
  var track = function (name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params);
  };
  var params = new URLSearchParams(location.search);
  var source = params.get("ref") || params.get("utm_source") || "";

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-ga]");
    if (!el) return;
    var action = el.getAttribute("data-ga");
    var payload = { cta: action, placement: el.getAttribute("data-ga-place") || "", source: source };
    track("cta_click", payload);
    if (action === "github" || action === "star") track("generate_lead", { method: action, placement: payload.placement, source: source });
  });

  var copy = document.getElementById("copy-prompt");
  if (copy) {
    copy.addEventListener("click", function () {
      var text = document.getElementById("prompt-text").textContent;
      navigator.clipboard.writeText(text).then(function () {
        copy.textContent = "Copied ✓";
        setTimeout(function () { copy.textContent = "Copy prompt"; }, 2000);
      });
    });
  }

  var seen = {};
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var id = en.target.id || en.target.className.split(" ")[0];
        if (en.isIntersecting && !seen[id]) {
          seen[id] = true;
          track("section_view", { section: id });
        }
      });
    }, { threshold: 0.5 });
    document.querySelectorAll("main > section").forEach(function (s) { io.observe(s); });
  }

  document.querySelectorAll(".faq details").forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (d.open) track("faq_open", { question: d.querySelector("summary").textContent });
    });
  });
})();
