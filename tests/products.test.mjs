import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { products } from "../server/products.mjs";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

test("products catalog and every entry are deeply frozen (#184)", () => {
  assert.equal(Object.isFrozen(products), true);
  assert.ok(products.length > 0);
  for (const product of products) {
    assert.equal(Object.isFrozen(product), true, `Expected ${product?.id} to be frozen`);
  }
});

test("products have unique kebab-case IDs and valid normalized fields (#184)", () => {
  const seenIds = new Set();

  for (const product of products) {
    assert.equal(typeof product.id, "string");
    assert.match(product.id, SLUG_RE);
    assert.equal(seenIds.has(product.id), false, `Duplicate product id: ${product.id}`);
    seenIds.add(product.id);

    assert.equal(typeof product.name, "string");
    assert.ok(product.name.length > 0 && product.name === product.name.trim(), `Invalid name on ${product.id}`);

    assert.ok(
      Number.isSafeInteger(product.price) && product.price > 0,
      `Expected positive safe integer price on ${product.id}`
    );

    assert.equal(typeof product.category, "string");
    assert.ok(
      product.category.length > 0 && product.category === product.category.trim().toLowerCase(),
      `Invalid category on ${product.id}`
    );

    assert.equal(typeof product.image, "string");
    const parsedUrl = new URL(product.image);
    assert.equal(parsedUrl.protocol, "https:");
  }
});

test("products catalog stays in sync with names, prices, and images in home.html (#184)", () => {
  const html = fs.readFileSync(new URL("../home.html", import.meta.url), "utf8");
  const cardRegex =
    /<div class="card product-card"[\s\S]*?<img\b[^>]*\bsrc="([^"]+)"[^>]*>[\s\S]*?<div class="price">\s*₹([\d,]+)\s*<\/div>[\s\S]*?addToCart\('([^']+)',(\d+)\)/g;

  const htmlProducts = [...html.matchAll(cardRegex)].map((match) => ({
    name: match[3],
    price: Number(match[4]),
    displayedPrice: Number(match[2].replaceAll(",", "")),
    image: match[1],
  }));

  assert.equal(htmlProducts.length, products.length);
  for (let i = 0; i < products.length; i += 1) {
    assert.equal(products[i].name, htmlProducts[i].name);
    assert.equal(products[i].price, htmlProducts[i].price);
    assert.equal(products[i].price, htmlProducts[i].displayedPrice);
    assert.equal(products[i].image, htmlProducts[i].image);
  }
});
