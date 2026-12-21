import fs from "node:fs";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";

const tags = new Set("a abbr address area article aside audio b base bdi bdo blockquote body br button canvas caption circle cite code col colgroup data datalist dd defs del details dfn dialog div dl dt ellipse em embed fieldset figcaption figure footer form g h1 h2 h3 h4 h5 h6 head header hgroup hr html i iframe img input ins kbd label legend li line link main map mark menu meta meter nav noscript object ol optgroup option output p path picture polygon polyline pre progress q rect rp rt ruby s samp script search section select slot small source span strong style sub summary sup svg symbol table tbody td template text textarea tfoot th thead time title tr track u ul use var video wbr".split(" "));
const issues = [];
for (const file of ["styles.css", "src/features/share/reader/reader.css"]) {
const source = fs.readFileSync(file, "utf8");
// The imported AI module retains its independently maintained styles; enforce host conventions on host CSS.
if (file === "styles.css") postcss.parse(source, { from: file });
const css = postcss.parse(source.replace(/\/\* Built-in AI styles \*\/[\s\S]*?\/\* End built-in AI styles \*\//, ""), { from: file });
css.walkDecls((decl) => {
  // Obsidian sets these two indentation properties as inline styles on the editor line.
  const calloutIndent = file === "styles.css"
    && decl.parent.selector === "body .markdown-source-view.mod-cm6.is-live-preview .cm-content > .simple-callout-line"
    && (decl.prop === "padding-inline-start" || decl.prop === "text-indent");
  if (decl.important && !calloutIndent) issues.push(`Line ${decl.source.start.line}: avoid !important`);
});
css.walkRules((rule) => {
  if (rule.parent.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
  selectorParser((selectors) => {
  // A setting row is the last compound selector; ancestors may still have frames.
  selectors.each(selector => {
    const last = selector.nodes.reduce((index, node, i) => node.type === "combinator" ? i : index, -1);
    const isRow = selector.nodes.slice(last + 1).some(node => node.type === "class" && node.value === "setting-item");
    if (isRow) rule.walkDecls(decl => {
      if (/^border(?:-(?:top|bottom|block)(?:-width)?)?$/.test(decl.prop) && !/^(0|none)\b/.test(decl.value)) {
        issues.push(`Line ${decl.source.start.line}: settings rows must not add separator borders`);
      }
    });
  });
  selectors.walkPseudos((pseudo) => {
    // The public reader uses the outline's hidden state to reserve its desktop column.
    const readerOutline = file.endsWith("reader.css") && pseudo.toString() === ":has(.note-outline:not([hidden]))";
    if (pseudo.value === ":has" && !readerOutline) issues.push(`Line ${rule.source.start.line}: avoid :has()`);
  });
  selectors.walkTags((tag) => {
    // Selector parsers represent nth-child arithmetic (e.g. 7n) as tags.
    if (!tags.has(tag.value.toLowerCase()) && !/^[\d+-]/.test(tag.value)) issues.push(`Line ${rule.source.start.line}: unknown tag ${tag.value}`);
  });
}).processSync(rule.selector);
});
}
if (issues.length) throw new Error(issues.join("\n"));
console.log("CSS checks passed.");
