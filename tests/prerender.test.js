import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { tools } from "../tools/catalog.js";

const readRoute = path => readFile(new URL("../" + path.slice(1) + "/index.html", import.meta.url), "utf8");
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

test("build emits crawlable route HTML with unique canonical and social metadata for every tool", async () => {
  for (const tool of tools) {
    const html = await readRoute(tool.path);
    const canonical = "https://examgati.pages.dev" + tool.path;
    assert.ok(html.includes("<h1>" + escapeHtml(tool.name) + "</h1>"), "Missing prerendered heading for " + tool.path);
    assert.ok(html.includes('rel="canonical" href="' + canonical + '"'), "Wrong canonical for " + tool.path);
    assert.ok(html.includes('property="og:url" content="' + canonical + '"'), "Wrong social URL for " + tool.path);
    assert.ok(html.includes("<title>" + escapeHtml(tool.name) + " — ExamGati</title>"), "Wrong title for " + tool.path);
    assert.ok(html.includes(escapeHtml(tool.description)), "Missing route description for " + tool.path);
    assert.ok(html.includes('id="route-prerender"'), "Missing no-JS route content for " + tool.path);
  }
});

test("privacy policy has a crawlable route entry point", async () => {
  const html = await readRoute("/privacy-policy");
  assert.ok(html.includes("<h1>Privacy Policy</h1>"));
  assert.ok(html.includes('rel="canonical" href="https://examgati.pages.dev/privacy-policy"'));
  assert.ok(html.includes('property="og:url" content="https://examgati.pages.dev/privacy-policy"'));
});

test("client router removes prerendered content before rendering the interactive route", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /document\.querySelector\("#route-prerender"\)\?\.remove\(\)/);
});
