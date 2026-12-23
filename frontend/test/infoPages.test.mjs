import assert from "node:assert/strict";
import { test } from "node:test";
import { CONTACT_EMAIL, INFO_PAGES, LEGAL_PAGES, SITE_PAGES, contactLinks, infoPageBySlug, isLegalPage } from "../src/lib/infoPages.js";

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

test("contact links: email always, Instagram only when a handle is set", () => {
  assert.deepEqual(contactLinks(null), [
    { kind: "email", label: "himanshu1@me.iitr.ac.in", href: "mailto:himanshu1@me.iitr.ac.in" },
  ]);
  assert.deepEqual(contactLinks("@arena.buzz")[1], {
    kind: "instagram",
    label: "@arena.buzz",
    href: "https://www.instagram.com/arena.buzz/",
  });
  assert.equal(contactLinks("arena.buzz")[1].label, "@arena.buzz");
});

test("only legal pages show a last-updated date", () => {
  assert.equal(isLegalPage("privacy"), true);
  assert.equal(isLegalPage("terms"), true);
  assert.equal(isLegalPage("about"), false);
});
