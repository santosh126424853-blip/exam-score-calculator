import { copyFile, mkdir, access } from "node:fs/promises";
import path from "node:path";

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
  process.stdout.write("Prepared vendor/" + destination + "\\n");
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
