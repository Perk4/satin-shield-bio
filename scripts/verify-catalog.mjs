import { readFileSync } from "node:fs";
import { amazonDp, percentOff } from "../cards/sku-card.js";

const LOCKED = ["B0DNJMDTGV", "B0BRV4CMB9", "B01F2XR2LE"];
const AMAZON_DP = /^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}\/$/;
const FORBIDDEN = [/tag=/, /joylink\.io/i, /500k/i, /accordion/i, /💰/, /MONEY MONEY/];

function read(path) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

function fail(message) {
  throw new Error(message);
}

const episodes = JSON.parse(read("../data/episodes.json"));
const deals = JSON.parse(read("../data/deals.json"));
const pages = {
  "/001/": read("../001/index.html"),
  "/deals/": read("../deals/index.html"),
};

if (episodes.keyword !== "BREAD" || episodes.code.value !== "BREAD10" || !episodes.code.mock) {
  fail("Episode 001 must keep keyword BREAD and MOCK code BREAD10");
}
if (deals.date !== "2026-08-20" || deals.skus.length !== 3) {
  fail("Daily Deals must be dated 2026-08-20 with exactly 3 SKUs");
}

for (const catalog of [episodes, deals]) {
  const asins = catalog.skus.map((sku) => sku.asin);
  if (asins.join() !== LOCKED.join()) {
    fail(`SKU order must stay ${LOCKED.join(", ")}`);
  }
  for (const sku of catalog.skus) {
    const url = amazonDp(sku.asin);
    if (!AMAZON_DP.test(url)) {
      fail(`Bad Amazon URL for ${sku.asin}`);
    }
    if (sku.price.was !== undefined && percentOff(sku.price) === null) {
      fail(`${sku.asin} has a was price that is not a real discount`);
    }
    if (!("rating" in sku) && sku.asin === "B0BRV4CMB9") {
      fail("Neretva rating 4.3 is documented and should stay");
    }
    if ("rating" in sku && sku.asin !== "B0BRV4CMB9") {
      fail(`${sku.asin} must not invent a rating`);
    }
  }
}

for (const [route, html] of Object.entries(pages)) {
  if (!html.includes("AD · affiliate")) {
    fail(`${route} is missing AD · affiliate`);
  }
  if (!html.includes("View on Amazon")) {
    fail(`${route} is missing a labeled Amazon CTA`);
  }
  for (const asin of LOCKED) {
    if (!html.includes(`https://www.amazon.com/dp/${asin}/`)) {
      fail(`${route} is missing raw /dp/${asin}/`);
    }
  }
  for (const pattern of FORBIDDEN) {
    if (pattern.test(html)) {
      fail(`${route} contains forbidden pattern ${pattern}`);
    }
  }
  const hrefs = [...html.matchAll(/href="(https:[^"]+)"/g)].map((m) => m[1]);
  for (const href of hrefs) {
    if (href.includes("amazon.com") && !AMAZON_DP.test(href)) {
      fail(`Non-raw Amazon href: ${href}`);
    }
  }
}

if (pages["/001/"].includes("<details") || pages["/deals/"].includes("<details")) {
  fail("Accordion markup is not allowed");
}

console.log("catalog ok");
