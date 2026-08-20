(function () {
  var DP = /^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}\/$/;

  function filled(value) {
    return typeof value === "string" && value.trim() !== "";
  }

  function percentLabel(value) {
    if (value == null || value === "") return "";
    if (typeof value === "number" && isFinite(value)) return String(value) + "%";
    if (typeof value === "string" && value.trim()) return value.trim();
    return "";
  }

  function isRow(row) {
    return (
      row &&
      filled(row.title) &&
      filled(row.thumb) &&
      typeof row.href === "string" &&
      DP.test(row.href)
    );
  }

  function renderRow(row) {
    var a = document.createElement("a");
    a.className = "deal";
    a.href = row.href;
    a.target = "_blank";
    a.rel = "nofollow sponsored noopener";

    var img = document.createElement("img");
    img.src = row.thumb;
    img.alt = row.title;

    var body = document.createElement("div");
    body.className = "deal-copy";

    var title = document.createElement("p");
    title.className = "deal-title";
    title.textContent = row.title;
    body.appendChild(title);

    if (filled(row.price)) {
      var price = document.createElement("p");
      price.className = "deal-price";
      price.textContent = row.price;
      body.appendChild(price);
    }

    var off = percentLabel(row.percentOff);
    if (off) {
      var pill = document.createElement("p");
      pill.className = "deal-off";
      pill.textContent = off;
      body.appendChild(pill);
    }

    var go = document.createElement("span");
    go.className = "deal-go";
    go.textContent = "View on Amazon";
    body.appendChild(go);

    a.appendChild(img);
    a.appendChild(body);
    return a;
  }

  var mount = document.getElementById("featured");
  if (!mount) return;

  fetch(new URL("data/site.json", document.baseURI))
    .then(function (res) {
      if (!res.ok) throw new Error("site.json missing");
      return res.json();
    })
    .then(function (site) {
      var featured = site && site.featured;
      if (!Array.isArray(featured) || featured.length !== 3) return;
      if (!featured.every(isRow)) return;
      mount.replaceChildren(
        renderRow(featured[0]),
        renderRow(featured[1]),
        renderRow(featured[2])
      );
    })
    .catch(function () {
      // Static #featured rows stay on screen if fetch or parse fails.
    });
})();
