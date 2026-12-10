import { syntaxTree } from "@codemirror/language";
import { StateEffect } from "@codemirror/state";
import { Decoration, ViewPlugin, type DecorationSet, type EditorView, type ViewUpdate } from "@codemirror/view";
import { editorLivePreviewField } from "obsidian";

const styles = ["strong", "em"] as const;
type Style = typeof styles[number];
type Span = { from: number; to: number };
type Pair = Span & { markerLength: number; styles: readonly Style[]; needsClosingFix: boolean };
type Token = Span & { classes: string[] };

const punctuation = /[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E\p{P}]/u;
const eastAsian = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const hidden = Decoration.replace({});
const styleMarks = new Map<string, Decoration>();
export const refreshEmphasisPreview = StateEffect.define<void>();

function findPairs(text: string, isProtected: (offset: number) => boolean): Pair[] {
  const pairs: Pair[] = [];
  const opens = new Map<string, number>();
  for (const match of text.matchAll(/\\.|\*+|_+/gu)) {
    const marker = match[0];
    const from = match.index;
    const size = marker.length;
    if (marker.startsWith("\\") || size > 3 || isProtected(from)) continue;
    const before = Array.from(text.slice(Math.max(0, from - 2), from)).at(-1) ?? " ";
    const after = String.fromCodePoint(text.codePointAt(from + size) ?? 32);
    const beforeBoundary = /\s/u.test(before) || punctuation.test(before);
    const afterBoundary = /\s/u.test(after) || punctuation.test(after);
    const fromOpen = opens.get(marker);
    const needsClosingFix = !afterBoundary && (punctuation.test(before) ||
      (marker.startsWith("_") && eastAsian.test(before + after)));
    const canClose = !/\s/u.test(before) && (marker.startsWith("*") || afterBoundary || needsClosingFix);
    if (fromOpen !== undefined && canClose) {
      pairs.push({
        from: fromOpen + size, to: from, markerLength: size,
        styles: size === 3 ? styles : [size === 2 ? "strong" : "em"],
        needsClosingFix,
      });
      opens.delete(marker);
    } else if (fromOpen === undefined && !/\s/u.test(after) &&
        (beforeBoundary || (marker.startsWith("*") && !punctuation.test(after)))) {
      opens.set(marker, from);
    }
  }
  return pairs;
}

function styleMark(native: readonly Style[], desired: readonly Style[]): Decoration {
  const added = desired.filter(style => !native.includes(style)).map(style => `cm-${style}`);
  const removed = native.filter(style => !desired.includes(style));
  const classes = added.concat(removed.map(style => `simple-emphasis-reset-${style}`));
  if (removed.length) {
    classes.push("simple-emphasis-reset-color");
    if (desired.length) classes.push(`simple-emphasis-color-${desired.at(-1)}`);
  }
  const name = classes.join(" ");
  let mark = styleMarks.get(name);
  if (!mark) {
    mark = Decoration.mark({ class: name });
    styleMarks.set(name, mark);
  }
  return mark;
}

function draw(view: EditorView): DecorationSet {
  const { state, viewport } = view;
  if (!state.field(editorLivePreviewField, false)) return Decoration.none;
  const { doc, selection } = state;
  const tree = syntaxTree(state);
  const ranges = [];
  const firstVisible = doc.lineAt(viewport.from).number;
  let first = firstVisible;
  // A missed closing marker can carry its native style onto the next source line.
  while (first > 1 && doc.line(first - 1).text.trim()) first--;
  const carried = new Set<Style>();
  for (let n = first; n <= doc.lineAt(viewport.to).number; n++) {
    const line = doc.line(n);
    if (!line.text.trim()) {
      carried.clear();
      continue;
    }
    const nodeAt = (offset: number) => tree.resolveInner(line.from + offset, 1);
    // shortcut: repair pairs on one source line, since matching mixed runs across lines needs a block parser.
    const pairs = findPairs(line.text, offset => {
      const node = nodeAt(offset);
      return /inline-code|codeblock|frontmatter|math|comment|url|link|html|escape|mermaid/i.test(node.name) ||
        /codeblock|frontmatter/i.test(node.parent?.name ?? "") || node.name === "Document";
    }).map(pair => ({ ...pair, from: line.from + pair.from, to: line.from + pair.to }));
    const repairFrom = new Map<Style, number>();
    for (const style of styles) {
      if (carried.has(style)) {
        repairFrom.set(style, line.from);
        continue;
      }
      const firstRepair = pairs.find(pair => pair.styles.includes(style) && pair.needsClosingFix &&
        !nodeAt(pair.to - line.from).name.includes(`formatting-${style}-end`));
      if (firstRepair) repairFrom.set(style, firstRepair.from);
    }
    if (!repairFrom.size) continue;

    const tokens: Token[] = [];
    tree.iterate({ from: line.from, to: line.to, enter(node) {
      if (node.from >= line.to || node.to <= line.from) return;
      const classes = node.name.split("_");
      if (styles.some(style => classes.includes(style))) {
        tokens.push({ from: Math.max(line.from, node.from), to: Math.min(line.to, node.to), classes });
      }
    } });
    carried.clear();
    for (const style of repairFrom.keys()) {
      const last = tokens.at(-1);
      if (last?.to === line.to && last.classes.includes(style) && !last.classes.includes(`formatting-${style}-end`)) {
        carried.add(style);
      }
    }
    if (n < firstVisible) continue;

    const affectedPairs = pairs.filter(pair => pair.styles.some(style => pair.from >= (repairFrom.get(style) ?? Infinity)));
    for (const { from, to, markerLength } of affectedPairs) {
      const editing = selection.ranges.some(range => range.from <= to + markerLength && range.to >= from - markerLength);
      if (!editing) ranges.push(hidden.range(from - markerLength, from), hidden.range(to, to + markerLength));
    }
    const boundaries = [...new Set([line.to, ...repairFrom.values(),
      ...tokens.flatMap(token => [token.from, token.to]), ...pairs.flatMap(pair => [pair.from, pair.to])])]
      .sort((a, b) => a - b);
    let tokenIndex = 0;
    for (let i = 0; i < boundaries.length - 1; i++) {
      const from = boundaries[i];
      while (tokens[tokenIndex]?.to <= from) tokenIndex++;
      const token = tokens[tokenIndex];
      const classes = token && token.from <= from ? token.classes : [];
      if (classes.includes("formatting")) continue;
      const native = styles.filter(style => classes.includes(style));
      const desired = styles.filter(style => from < (repairFrom.get(style) ?? Infinity) ? native.includes(style)
        : pairs.some(pair => pair.from <= from && from < pair.to && pair.styles.includes(style)));
      if (native.length !== desired.length || native.some(style => !desired.includes(style))) {
        ranges.push(styleMark(native, desired).range(from, boundaries[i + 1]));
      }
    }
  }
  return Decoration.set(ranges, true);
}

export function emphasisPreviewExtension(isEnabled: () => boolean) {
  return ViewPlugin.fromClass(class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = isEnabled() ? draw(view) : Decoration.none;
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.selectionSet || update.viewportChanged ||
          syntaxTree(update.startState) !== syntaxTree(update.state) ||
          update.startState.field(editorLivePreviewField, false) !== update.state.field(editorLivePreviewField, false) ||
          update.transactions.some(tr => tr.effects.some(effect => effect.is(refreshEmphasisPreview)))) {
        this.decorations = isEnabled() ? draw(update.view) : Decoration.none;
      }
    }
  }, { decorations: value => value.decorations });
}
