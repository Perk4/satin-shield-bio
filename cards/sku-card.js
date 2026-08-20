const AMAZON_DP = /^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}\/$/;

export function amazonDp(asin) {
  if (typeof asin !== "string" || !/^[A-Z0-9]{10}$/.test(asin)) {
    throw new Error("ASIN must be a 10-character Amazon id");
  }
  const url = `https://www.amazon.com/dp/${asin}/`;
  if (url.includes("tag=") || url.includes("joylink") || !AMAZON_DP.test(url)) {
    throw new Error("Outbound Amazon URL must be a raw /dp/ASIN/ link");
  }
  return url;
}

export function percentOff(price) {
  if (!price || typeof price.now !== "number") {
    return null;
  }
  if (typeof price.was !== "number" || price.was <= price.now) {
    return null;
  }
  return Math.round(((price.was - price.now) / price.was) * 100);
}

export function money(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

export function bindSkuCards(root) {
  const scope = root ?? document;
  for (const button of scope.querySelectorAll("[data-code]")) {
    button.addEventListener("click", async () => {
      const code = button.getAttribute("data-code");
      if (!code) {
        return;
      }
      try {
        await navigator.clipboard.writeText(code);
        button.dataset.copied = "true";
        button.textContent = `Copied ${code}`;
      } catch {
        button.textContent = code;
      }
    });
  }

  for (const link of scope.querySelectorAll("a.sku-cta")) {
    const href = link.getAttribute("href") ?? "";
    if (!AMAZON_DP.test(href) || href.includes("tag=")) {
      link.removeAttribute("href");
      link.setAttribute("aria-disabled", "true");
    }
  }
}

export function bindDealSearch(form, cardsRoot) {
  const input = form.querySelector("input[name='q']");
  const note = form.querySelector("[data-search-note]");
  if (!input) {
    return;
  }
  const cards = [...cardsRoot.querySelectorAll(".sku-card")];
  const apply = () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    for (const card of cards) {
      const hay = `${card.dataset.title ?? ""} ${card.dataset.asin ?? ""}`.toLowerCase();
      const match = q === "" || hay.includes(q);
      card.hidden = !match;
      if (match) {
        shown += 1;
      }
    }
    if (note) {
      note.textContent = `${shown} of ${cards.length} deals`;
    }
  };
  input.addEventListener("input", apply);
  apply();
}
