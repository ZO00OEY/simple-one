import { requestUrl } from "obsidian";
import { blobSha } from "../sync/linkDiff";

export const DEFAULT_TEMPLATE_FILE = "default.html";
export const TEMPLATE_SELECTION_FILE = "share-template-selection.json";

export const embeddedMermaid = /<script data-simple-reader-mermaid>([\s\S]*?)<\/script>/;
const readerAssetRoot = "https://raw.githubusercontent.com/ZO00OEY/simple-one/reader-assets/";
const mermaidPathPattern = /^reader\/mermaid-([a-f0-9]{40})\.js$/;

export function externalMermaidPath(source: string): string | undefined {
  const path = new DOMParser().parseFromString(source, "text/html")
    .querySelector("script[data-simple-reader-mermaid][data-src]")?.getAttribute("data-src");
  if (path != null && !mermaidPathPattern.test(path)) throw new Error("HTML 模板的 Mermaid 文件路径不正确。");
  return path ?? undefined;
}

export async function downloadReaderFile(path: string): Promise<string> {
  if (path !== DEFAULT_TEMPLATE_FILE && path !== "reader-licenses.txt" && !mermaidPathPattern.test(path)) {
    throw new Error("分享阅读器文件路径不正确。");
  }
  const response = await requestUrl({ url: readerAssetRoot + path, throw: false }).catch(() => null);
  if (!response || response.status !== 200 || !response.text.trim()) {
    throw new Error(`无法从 Simple One 的 GitHub 仓库下载 ${path}，请检查网络后重试。`);
  }
  if (path === DEFAULT_TEMPLATE_FILE && !externalMermaidPath(response.text)) {
    throw new Error("GitHub 上的默认模板缺少 Mermaid 文件引用。");
  }
  return response.text;
}

export async function verifyMermaidAsset(path: string, source: string): Promise<string> {
  const expected = mermaidPathPattern.exec(path)?.[1];
  if (!expected || await blobSha(new TextEncoder().encode(source)) !== expected) {
    throw new Error("Mermaid 文件与 HTML 模板指定的版本不一致，请重新推送模板。");
  }
  return source;
}

export function templateAppearance(source: string, css: string): string {
  // User templates own their HTML, CSS and script; only the appearance slot is filled.
  return source.replace(/<style data-simple-appearance>[\s\S]*?<\/style>/,
    () => `<style data-simple-appearance>${css.replace(/<\/style/gi, "<\\/style")}</style>`);
}

export function readerAssets(source: string): Record<string, string> {
  const script = /<script data-simple-reader>([\s\S]*?)<\/script>/.exec(source)?.[1];
  const style = /<style data-simple-reader-style>([\s\S]*?)<\/style>/.exec(source)?.[1];
  if (!script || !style) throw new Error("default.html 缺少完整的阅读器脚本或样式，请重新安装默认模板文件。");
  const mermaid = embeddedMermaid.exec(source)?.[1];
  const app = mermaid ? mermaid + "\n" + script : script;
  return { "reader/app.js": app.replace(/<\\\/script/gi, "</script"), "reader/app.css": style.replace(/<\\\/style/gi, "</style") };
}

export function validateShareTemplate(source: string): void {
  if (!source.trim() || new TextEncoder().encode(source).byteLength > 16 * 1024 * 1024) throw new Error("请选择非空且小于 16 MB 的 HTML 模板。");
  if (!/<html(?:\s|>)/i.test(source) || !/<body(?:\s|>)/i.test(source)) throw new Error("模板需要完整的 HTML 和 body 元素。");
  const document = new DOMParser().parseFromString(source, "text/html");
  for (const id of ["content", "note-title", "note-list", "search"]) {
    if (document.querySelectorAll(`[id="${id}"]`).length !== 1) throw new Error(`模板必须保留一个 id="${id}" 的元素。`);
  }
  if (document.getElementById("search")?.tagName !== "INPUT") throw new Error("模板中的 search 必须是 input 元素。");
  const relative = (value: string | null) => value?.replace(/^\.\//, "");
  const standalone = document.querySelector("script[data-simple-reader]:not([src])");
  if (!standalone?.textContent?.trim() && !Array.from(document.querySelectorAll('script[type="module"]')).some(script => relative(script.getAttribute("src")) === "reader/app.js")) throw new Error("模板必须保留内嵌阅读脚本或 reader/app.js 的 module 阅读脚本。");
  for (const href of standalone ? [] : ["reader/app.css", "reader/appearance.css"]) {
    if (!Array.from(document.querySelectorAll('link[rel="stylesheet"]')).some(link => relative(link.getAttribute("href")) === href)) throw new Error(`模板必须保留 ${href} 样式引用。`);
  }
  if (document.querySelector("base")) throw new Error("模板不能使用 base 元素，以免破坏笔记和阅读器的相对链接。");
}
