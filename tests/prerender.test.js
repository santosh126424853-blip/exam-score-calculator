import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { tools } from "../tools/catalog.js";

const readRoute = path => readFile(new URL("../" + path.slice(1) + "/index.html", import.meta.url), "utf8");
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

const routePages = [
  ...tools.map(tool => ({
    path: tool.path,
    title: tool.name + " — ExamGati",
    description: tool.description + " Free online tool."
  })),
  {
    path: "/privacy-policy",
    title: "Privacy Policy — ExamGati",
    description: "Learn how ExamGati handles files and information when you use its browser-based tools."
  }
];

test("every generated route has complete, route-specific search and social metadata", async () => {
  const canonicals = new Set();
  for (const page of routePages) {
    const html = await readRoute(page.path);
    const canonical = "https://examgati.pages.dev" + page.path;
    const title = escapeHtml(page.title);
    const description = escapeHtml(page.description);
    assert.ok(html.includes("<title>" + title + "</title>"), "Wrong title for " + page.path);
    assert.ok(html.includes('<meta name="description" content="' + description + '">'), "Wrong meta description for " + page.path);
    assert.ok(html.includes('<meta property="og:title" content="' + title + '">'), "Wrong Open Graph title for " + page.path);
    assert.ok(html.includes('<meta property="og:description" content="' + description + '">'), "Wrong Open Graph description for " + page.path);
    assert.ok(html.includes('<meta property="og:url" content="' + canonical + '">'), "Wrong Open Graph URL for " + page.path);
    assert.ok(html.includes('<meta name="twitter:title" content="' + title + '">'), "Wrong Twitter title for " + page.path);
    assert.ok(html.includes('<meta name="twitter:description" content="' + description + '">'), "Wrong Twitter description for " + page.path);
    assert.ok(html.includes('<link rel="canonical" href="' + canonical + '">'), "Wrong canonical for " + page.path);
    assert.ok(!html.includes('content="ExamGati — Free Online Tools"'), "Homepage social title leaked into " + page.path);
    assert.ok(!html.includes('content="Fast, free online PDF, image and exam utility tools.'), "Homepage description leaked into " + page.path);
    assert.equal((html.match(/<title>/g) || []).length, 1, "Route must have exactly one document title: " + page.path);
    assert.equal((html.match(/<meta name="description"/g) || []).length, 1, "Route must have exactly one meta description: " + page.path);
    assert.equal((html.match(/<link rel="canonical"/g) || []).length, 1, "Route must have exactly one canonical link: " + page.path);
    assert.equal((html.match(/<meta property="og:url"/g) || []).length, 1, "Route must have exactly one Open Graph URL: " + page.path);
    assert.ok(html.includes('<link rel="stylesheet" href="/styles.css">'), "Route lost the shared stylesheet: " + page.path);
    assert.ok(html.includes('<script type="module" src="/app.js"></script>'), "Route lost the interactive app entry point: " + page.path);
    assert.ok(html.includes('<main id="main">'), "Route lost the main landmark: " + page.path);
    assert.equal(canonicals.has(canonical), false, "Duplicate canonical " + canonical);
    canonicals.add(canonical);
  }
});

test("every tool has crawlable no-JavaScript content and valid related-tool links", async () => {
  const validPaths = new Set(tools.map(tool => tool.path));
  for (const tool of tools) {
    const html = await readRoute(tool.path);
    assert.ok(html.includes("<h1>" + escapeHtml(tool.name) + "</h1>"), "Missing prerendered heading for " + tool.path);
    assert.ok(html.includes('<p class="tool-page-description">' + escapeHtml(tool.description) + "</p>"), "Missing route copy for " + tool.path);
    assert.ok(html.includes('id="route-prerender"'), "Missing no-JS route content for " + tool.path);
    const relatedSection = html.match(/<section class="related-tools">([\s\S]*?)<\/section>/);
    if (relatedSection) {
      const links = [...relatedSection[1].matchAll(/<a href="([^"]+)">/g)].map(match => match[1]);
      assert.ok(links.length > 0 && links.length <= 4, "Unexpected related-link count for " + tool.path);
      for (const href of links) {
        assert.ok(validPaths.has(href), "Broken related-tool link " + href + " from " + tool.path);
        assert.notEqual(href, tool.path, "Tool links to itself: " + tool.path);
      }
    }
  }
});

test("privacy policy has crawlable content and route-specific metadata", async () => {
  const html = await readRoute("/privacy-policy");
  assert.ok(html.includes("<h1>Privacy Policy</h1>"));
  assert.ok(html.includes('id="route-prerender"'));
  assert.ok(html.includes('<link rel="canonical" href="https://examgati.pages.dev/privacy-policy">'));
  assert.ok(html.includes('<meta name="description" content="Learn how ExamGati handles files and information when you use its browser-based tools.">'));
});

test("client router removes prerendered content before rendering the interactive route", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /document\.querySelector\("#route-prerender"\)\?\.remove\(\)/);
});
