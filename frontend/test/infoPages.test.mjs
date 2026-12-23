import assert from "node:assert/strict";
import { test } from "node:test";
import { CONTACT_EMAIL, INFO_PAGES, LEGAL_PAGES, SITE_PAGES, infoPageBySlug } from "../src/lib/infoPages.js";

test("legal pages are Privacy Policy and Terms of Use", () => {
  assert.deepEqual(
    LEGAL_PAGES.map((page) => [page.slug, page.title]),
    [["privacy", "Privacy Policy"], ["terms", "Terms of Use"]],
  );
});

test("site pages are the info pages followed by the legal pages", () => {
  assert.deepEqual(SITE_PAGES, [...INFO_PAGES, ...LEGAL_PAGES]);
  assert.equal(INFO_PAGES.some((page) => page.slug === "privacy"), false);
});

test("a page is found by its slug, legal ones included", () => {
  assert.equal(infoPageBySlug("terms").title, "Terms of Use");
  assert.equal(infoPageBySlug("about").title, "About us");
  assert.equal(infoPageBySlug("nope"), null);
});

test("the contact email is set", () => {
  assert.equal(CONTACT_EMAIL, "himanshu1@me.iitr.ac.in");
});
