import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { flagPath } from "../src/lib/flags.js";

test("finds the flag of every country our teams come from, and the file exists", () => {
  const countries = [
    "India", "Pakistan", "Indonesia", "China", "Brazil", "Turkey", "South Korea",
    "UAE", "Uzbekistan", "Thailand", "Vietnam", "Nepal", "Mongolia", "Saudi Arabia",
  ];
  for (const country of countries) {
    const path = flagPath(country);
    assert.ok(path, country);
    assert.ok(existsSync(new URL(`../public${path}`, import.meta.url)), path);
  }
});

test("capital letters, accents and spaces do not matter", () => {
  assert.equal(flagPath("  south korea "), "/images/flags/kr.svg");
  assert.equal(flagPath("Türkiye"), "/images/flags/tr.svg");
});

test("no flag for an empty or unknown country", () => {
  assert.equal(flagPath(""), null);
  assert.equal(flagPath(undefined), null);
  assert.equal(flagPath("Atlantis"), null);
  assert.equal(flagPath("constructor"), null);
});

test("a player's nationality has a flag that exists", () => {
  for (const nationality of ["Brazilian", "Turkish", "Indonesian", "Pakistani", "Uzbek", "Vietnamese", "French", "Chinese", "South Korean", "Iraqi", "American", "Thai", "Indian", "Algerian", "Saudi", "Syrian", "Nepalese", "Mongolian", "Ukrainian", "Serbian", "Filipino"]) {
    const path = flagPath(nationality);
    assert.ok(path && existsSync(new URL(`../public${path}`, import.meta.url)), nationality);
  }
  assert.equal(flagPath("Brazilian"), flagPath("Brazil"));
});
