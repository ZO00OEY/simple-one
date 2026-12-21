import esbuild from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

const readerDirectory = "src/features/share/reader";
const shellPath = `${readerDirectory}/default.html`;
const stylePath = `${readerDirectory}/reader.css`;
const scriptPath = `${readerDirectory}/reader.mjs`;
const mermaidPath = `${readerDirectory}/reader-mermaid.mjs`;
const styleLink = '<link rel="stylesheet" href="./reader.css" data-simple-reader-style>';
const scriptTag = '<script type="module" src="./reader.mjs" data-simple-reader></script>';
const bundleEntry = "default.html.js";

export async function buildReaderFiles() {
  const [html, style, source] = await Promise.all(
    [shellPath, stylePath, scriptPath].map(async file => (await fs.readFile(file, "utf8")).replace(/\r\n/g, "\n"))
  );
  if (!html.includes(scriptTag) || !html.includes(styleLink)) {
    throw new Error("Default reader HTML is missing its script or style reference");
  }
  const shell = html.replace(scriptTag, '<script data-simple-reader-mermaid>__SIMPLE_READER_MERMAID__</script>\n<script data-simple-reader>__SIMPLE_READER_SCRIPT__</script>')
    .replace(styleLink, '<style data-simple-reader-style>__SIMPLE_READER_STYLE__</style>');

  const bundleOptions = {
    bundle: true, write: false, outdir: "reader", format: "iife", minify: true, target: "es2020", metafile: true,
    loader: { ".woff2": "dataurl", ".woff": "dataurl", ".ttf": "dataurl" }, logLevel: "warning",
  };
  const [reader, mermaid] = await Promise.all([
    esbuild.build({
      ...bundleOptions,
      stdin: { contents: source, resolveDir: path.resolve(readerDirectory), sourcefile: bundleEntry, loader: "js" },
      plugins: [{ name: "modern-fonts", setup(build) {
        build.onLoad({ filter: /katex\.min\.css$/ }, async args => ({
          contents: (await fs.readFile(args.path, "utf8")).replace(/@font-face\s*\{[^}]*\}/g, ""), loader: "css", resolveDir: path.dirname(args.path),
        }));
      } }],
    }),
    esbuild.build({ ...bundleOptions, entryPoints: [mermaidPath] }),
  ]);
  const script = reader.outputFiles.find(file => file.path.endsWith(".js"))?.text;
  const mermaidScript = mermaid.outputFiles.find(file => file.path.endsWith(".js"))?.text;
  if (!script || !mermaidScript) throw new Error("Default reader scripts did not build");
  const css = "\n" + style + "\n" + (reader.outputFiles.find(file => file.path.endsWith(".css"))?.text || "");
  const files = { "reader/shell.html": shell, "reader/app.js": script, "reader/app.css": css, "reader/mermaid.js": mermaidScript };
  const inputs = new Set([...Object.keys(reader.metafile.inputs), ...Object.keys(mermaid.metafile.inputs)]);
  const packages = new Set([...inputs].map(input => /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(input)?.[1]).filter(Boolean));
  const licenses = [];
  for (const name of [...packages].sort()) {
    const directory = `node_modules/${name}`;
    const filenames = (await fs.readdir(directory)).sort();
    const file = ["license", "license.md", "license.txt", "copying"].map(candidate => filenames.find(filename => filename.toLowerCase() === candidate)).find(Boolean);
    if (file) licenses.push(`\n=== ${name} ===\n${(await fs.readFile(`${directory}/${file}`, "utf8")).replace(/\r\n/g, "\n")}`);
  }
  files["reader/licenses.txt"] = licenses.join("\n");
  const dependencies = [...inputs].filter(input => input !== bundleEntry);
  const watchFiles = [shellPath, stylePath, scriptPath, ...dependencies].map(file => path.resolve(file));
  return { files, watchFiles };
}

export function standaloneReader(files, mermaidAsset) {
  const shell = mermaidAsset
    ? files["reader/shell.html"].replace('<script data-simple-reader-mermaid>__SIMPLE_READER_MERMAID__</script>',
      '<script type="application/json" data-simple-reader-mermaid data-src="' + mermaidAsset + '"></script>')
    : files["reader/shell.html"].replace("__SIMPLE_READER_MERMAID__", () => files["reader/mermaid.js"].replace(/<\/script/gi, "<\\/script"));
  return shell
    .replace("__SIMPLE_READER_SCRIPT__", () => files["reader/app.js"].replace(/<\/script/gi, "<\\/script"))
    .replace("__SIMPLE_READER_STYLE__", () => files["reader/app.css"].replace(/<\/style/gi, "<\\/style"));
}

export async function writeDefaultReader() {
  const { files, watchFiles } = await buildReaderFiles();
  const mermaid = files["reader/mermaid.js"];
  const hash = createHash("sha1").update(`blob ${Buffer.byteLength(mermaid)}\0`).update(mermaid).digest("hex");
  const mermaidAsset = `reader/mermaid-${hash}.js`;
  const template = standaloneReader(files, mermaidAsset);
  await fs.mkdir("reader", { recursive: true });
  await fs.writeFile(mermaidAsset, mermaid);
  await fs.writeFile("default.html", template);
  await fs.writeFile("reader-licenses.txt", files["reader/licenses.txt"]);
  return watchFiles;
}
