(function () {
  var host = document.getElementById("site-nav");
  if (!host) return;

  var nav = document.createElement("nav");
  nav.setAttribute("aria-label", "Site");
  nav.innerHTML =
    '<a href="/">Home</a>' +
    '<a href="/deals/">Daily Deals</a>' +
    '<a href="/about/">About</a>' +
    '<a href="/disclaimer/">Disclaimer</a>';

  var path = location.pathname;
  var links = nav.querySelectorAll("a");
  for (var i = 0; i < links.length; i++) {
    var href = links[i].getAttribute("href");
    var here =
      href === "/"
        ? path === "/" || path === "/index.html"
        : path === href || path === href + "index.html";
    if (here) links[i].setAttribute("aria-current", "page");
  }

  host.replaceChildren(nav);
})();
