import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { writeDefaultReader } from "./build-share-reader.mjs";
import { gitBlobHash } from "./share-remote-fixture.mjs";

async function buildAssets() {
  await writeDefaultReader();
  const template = await readFile("default.html", "utf8");
  const asset = /data-simple-reader-mermaid data-src="(reader\/mermaid-([a-f0-9]{40})\.js)"/.exec(template);
  assert(asset, "template references a versioned Mermaid file");
  const mermaid = await readFile(asset[1]);
  assert.equal(gitBlobHash(mermaid), asset[2]);
  assert(Buffer.byteLength(template) < mermaid.byteLength, "Mermaid is outside the HTML");
  const licenses = await readFile("reader-licenses.txt", "utf8");
  assert(licenses.includes("=== mermaid ==="));
  return { template, mermaid, licenses };
}

assert.deepEqual(await buildAssets(), await buildAssets());
console.log("Reader build: deterministic split HTML, Mermaid fingerprint and license files passed.");
