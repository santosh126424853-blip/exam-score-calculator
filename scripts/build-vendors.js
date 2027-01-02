import { copyFile, mkdir, access, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { categories, tools } from "../tools/catalog.js";

const root = process.cwd();
const output = path.join(root, "vendor");
await mkdir(output, { recursive: true });

async function firstExisting(candidates, label) {
  for (const candidate of candidates) {
    try {
      await access(candidate);
      return candidate;
    } catch {}
  }
  throw new Error("Required " + label + " package file was not found. Checked: " + candidates.join(", "));
}

async function copy(source, destination) {
  await copyFile(source, path.join(output, destination));
  process.stdout.write("Prepared vendor/" + destination + "\n");
}

const pdfLibRoot = path.join(root, "node_modules", "pdf-lib");
const pdfJsRoot = path.join(root, "node_modules", "pdfjs-dist");
const pdfLib = await firstExisting([
  path.join(pdfLibRoot, "dist", "pdf-lib.esm.min.js")
], "pdf-lib 1.17.1 bundle");
const pdfJsBuild = path.join(pdfJsRoot, "legacy", "build");
const pdfJs = await firstExisting([
  path.join(pdfJsBuild, "pdf.min.mjs"),
  path.join(pdfJsBuild, "pdf.mjs")
], "PDF.js module");
const pdfWorker = await firstExisting([
  path.join(pdfJsBuild, "pdf.worker.min.mjs"),
  path.join(pdfJsBuild, "pdf.worker.mjs")
], "PDF.js worker");

await copy(pdfLib, "pdf-lib.esm.min.js");
await copy(pdfJs, "pdf.mjs");
await copy(pdfWorker, "pdf.worker.mjs");
const pdfLibLicense = await firstExisting([
  path.join(pdfLibRoot, "LICENSE"),
  path.join(pdfLibRoot, "LICENSE.md")
], "pdf-lib license");
const pdfJsLicense = await firstExisting([
  path.join(pdfJsRoot, "LICENSE"),
  path.join(pdfJsRoot, "LICENSE.md")
], "PDF.js license");
await copy(pdfLibLicense, "PDF-LIB-LICENSE");
await copy(pdfJsLicense, "PDFJS-LICENSE");


// Generate crawlable HTML entry points for every client-rendered route.
const template = await readFile(path.join(root, "index.html"), "utf8");
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);
const routePages = [
  ...tools.map(tool => ({
    path: tool.path,
    title: tool.name + " — ExamGati",
    description: tool.description + " Free online tool.",
    heading: tool.name,
    copy: tool.description,
    category: categories.find(item => item.id === tool.category)?.name || "Free tool",
    related: tools.filter(item => item.category === tool.category && item.id !== tool.id).slice(0, 4)
  })),
  {
    path: "/privacy-policy",
    title: "Privacy Policy — ExamGati",
    description: "Learn how ExamGati handles files and information when you use its browser-based tools.",
    heading: "Privacy Policy",
    copy: "Learn how ExamGati handles files and information when you use its browser-based tools.",
    category: "ExamGati",
    related: []
  }
];
for (const page of routePages) {
  const canonical = "https://examgati.pages.dev" + page.path;
  const links = page.related.map(item =>
    '<a href="' + escapeHtml(item.path) + '">' + escapeHtml(item.name) + '</a>'
  ).join("");
  const prerender = '<section id="route-prerender" class="tool-page"><nav class="tool-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>' + escapeHtml(page.category) + '</span></nav><p class="tool-page-eyebrow">' + escapeHtml(page.category.toUpperCase()) + '</p><h1>' + escapeHtml(page.heading) + '</h1><p class="tool-page-description">' + escapeHtml(page.copy) + '</p>' + (links ? '<section class="related-tools"><h2>Related tools</h2><div class="related-tool-links">' + links + '</div></section>' : '') + '</section>';
  function replaceRequired(source, search, replacement, label) {
    const first = source.indexOf(search);
    if (first === -1 || source.indexOf(search, first + search.length) !== -1) {
      throw new Error("Expected exactly one " + label + " template marker while prerendering " + page.path);
    }
    return source.slice(0, first) + replacement + source.slice(first + search.length);
  }
  let html = template;
  html = replaceRequired(html, '<title>ExamGati — Free Online Tools</title>', '<title>' + escapeHtml(page.title) + '</title>', "document title");
  html = replaceRequired(html, '<meta name="description" content="Fast, free online PDF, image and exam utility tools. Process files in your browser without creating an account.">', '<meta name="description" content="' + escapeHtml(page.description) + '">', "meta description");
  html = replaceRequired(html, '<meta property="og:title" content="ExamGati — Free Online Tools">', '<meta property="og:title" content="' + escapeHtml(page.title) + '">', "Open Graph title");
  html = replaceRequired(html, '<meta property="og:description" content="Fast, free online PDF, image and exam utility tools. Process files in your browser without creating an account.">', '<meta property="og:description" content="' + escapeHtml(page.description) + '">', "Open Graph description");
  html = replaceRequired(html, '<meta property="og:url" content="https://examgati.pages.dev/">', '<meta property="og:url" content="' + canonical + '">', "Open Graph URL");
  html = replaceRequired(html, '<meta name="twitter:title" content="ExamGati — Free Online Tools">', '<meta name="twitter:title" content="' + escapeHtml(page.title) + '">', "Twitter title");
  html = replaceRequired(html, '<meta name="twitter:description" content="Fast, free online PDF, image and exam utility tools. Process files in your browser without creating an account.">', '<meta name="twitter:description" content="' + escapeHtml(page.description) + '">', "Twitter description");
  html = replaceRequired(html, '<link rel="canonical" href="https://examgati.pages.dev/">', '<link rel="canonical" href="' + canonical + '">', "canonical URL");
  // Keep the homepage shell out of the initial HTML for tool routes. The client router
  // restores it when navigating back to the homepage after hydration.
  html = replaceRequired(html, '<section class="hero" id="home-hero">', '<section class="hero" id="home-hero" hidden>', "homepage hero");
  html = replaceRequired(html, '<section class="tools-section" id="tools">', '<section class="tools-section" id="tools" hidden>', "homepage tools section");
  html = replaceRequired(html, '<section class="privacy-strip">', '<section class="privacy-strip" hidden>', "homepage privacy strip");
  html = replaceRequired(html, '<main id="main">', '<main id="main">' + prerender, "main content insertion point");
  const destination = path.join(root, page.path.slice(1), "index.html");
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, html, "utf8");
  process.stdout.write("Prerendered " + page.path + "\n");
}
