import MarkdownIt from "markdown-it";
import footnote from "markdown-it-footnote";
import mark from "markdown-it-mark";
import DOMPurify from "dompurify";
import katex from "katex";
import { enhanceMermaid } from "../../../shared/mermaidViewer";
import { parseColumns } from "../../../shared/columns";
import "katex/dist/katex.min.css";

let catalog = [];
let request = 0;
const content = document.getElementById("content");
const title = document.getElementById("note-title");
const list = document.getElementById("note-list");
const search = document.getElementById("search");
const mermaidSource = document.querySelector("script[data-simple-reader-mermaid][data-src]")?.dataset.src;
let mermaidLoad;

function loadMermaid() {
  if (window.simpleOneReaderMermaid) return Promise.resolve(window.simpleOneReaderMermaid);
  if (!/^reader\/mermaid-[a-f0-9]{40}\.js$/.test(mermaidSource || "")) {
    return Promise.reject(new Error("Mermaid script is unavailable"));
  }
  mermaidLoad ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = mermaidSource;
    script.onload = () => {
      if (window.simpleOneReaderMermaid) resolve(window.simpleOneReaderMermaid);
      else reject(new Error("Mermaid script did not initialize"));
    };
    script.onerror = () => reject(new Error("Mermaid script could not be loaded"));
    document.head.append(script);
  }).catch(error => {
    mermaidLoad = undefined;
    throw error;
  });
  return mermaidLoad;
}

const tutorial = document.body.classList.contains("tutorial-reader");
const drawerBreakpoint = tutorial ? 900 : 760;
const outlineBreakpoint = tutorial ? 1120 : 761;
const category = document.querySelector(".reader-category");
if (tutorial && category?.parentElement === title.parentElement) title.after(category);
const searchHost = document.createElement("div");
searchHost.className="reader-search";
searchHost.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>';
search.placeholder = tutorial ? "搜索文章或分类" : "搜索文件或文章标题";
search.setAttribute("aria-label", search.placeholder);
searchHost.append(search);
const searchHeader=document.querySelector("header");
const searchTitle=searchHeader?.querySelector(":scope>a");
const sidebar = document.querySelector("aside");
const outline = sidebar ? document.createElement("nav") : null;
const libraryIndexLink = tutorial ? sidebar?.querySelector(".reader-index-link") : null;
const libraryToolbar = libraryIndexLink ? document.createElement("div") : null;
if (sidebar) {
  sidebar.id = "reader-sidebar";
  if (libraryToolbar) {
    libraryToolbar.className = "reader-file-toolbar";
    libraryIndexLink.before(libraryToolbar);
    libraryToolbar.append(libraryIndexLink);
  }
  const outlineSidebar = document.createElement("aside");
  outlineSidebar.id = "reader-outline-sidebar";
  outlineSidebar.className = "outline-sidebar";
  outline.className = "note-outline";
  outline.setAttribute("aria-label", "当前笔记标题目录");
  outline.hidden = true;
  outlineSidebar.append(outline);
  const layout = sidebar.closest(".layout");
  if (tutorial && layout) layout.insertBefore(outlineSidebar, layout.querySelector("main"));
  else layout?.append(outlineSidebar);
  const panels = [
    { element:sidebar, side:"left", name:"文件列表", property:"--share-sidebar-width", key:"simple-reader-sidebar", width:250 },
    { element:outlineSidebar, side:"right", name:"文章目录", property:"--share-outline-width", key:"simple-reader-outline", width:tutorial ? 226 : 290 },
  ];
  for (const panel of panels) {
    const { element, side, name, property, key } = panel;
    const toggle = (side === "left" ? document.querySelector(".sidebar-toggle") : null) || document.createElement("button");
    toggle.type = "button";
    toggle.className = side === "left" ? "sidebar-toggle" : "sidebar-toggle outline-sidebar-toggle";
    toggle.setAttribute("aria-controls", element.id);
    // eslint-disable-next-line no-unsanitized/property -- The panel icon paths are fixed strings.
    toggle.innerHTML = side === "left"
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h15M4 12h6M4 18h6"/><path class="panel-open-icon" d="m18 10-4 4 4 4"/><path class="panel-closed-icon" d="m14 10 4 4-4 4"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="panel-open-icon" d="m11 7-5 5 5 5m6-10-5 5 5 5"/><path class="panel-closed-icon" d="M5 7h14M5 12h10M5 17h6"/></svg>';
    const setCollapsed = collapsed => {
      element.hidden = collapsed;
      if (tutorial && side === "left") document.body.classList.toggle("reader-library-collapsed", collapsed);
      document.documentElement.style.setProperty(side === "left" ? "--reader-header-file-width" : "--reader-header-outline-width", collapsed ? "0px" : `var(${property})`);
      element.closest(".layout")?.classList.toggle(side === "left" ? "sidebar-collapsed" : "outline-collapsed", collapsed);
      toggle.setAttribute("aria-expanded", String(!collapsed));
      toggle.title = `${collapsed ? "展开" : "收起"}${name}`;
      toggle.setAttribute("aria-label", toggle.title);
    };
    panel.setCollapsed = setCollapsed;
    let collapsed = side === "right" && (!tutorial || window.innerWidth < outlineBreakpoint);
    try { const saved=window.localStorage.getItem(`${key}-collapsed`); if(saved!==null)collapsed=saved==="true"; } catch {}
    setCollapsed(collapsed);
    toggle.addEventListener("click", () => {
      setCollapsed(!element.hidden);
      if (window.innerWidth <= drawerBreakpoint && !element.hidden) panels.filter(item => item !== panel).forEach(item => item.setCollapsed?.(true));
      panels.forEach(item => item.setWidth?.(item.width));
      try { window.localStorage.setItem(`${key}-collapsed`, String(element.hidden)); } catch {}
    });
    const header = document.querySelector("header");
    if (side === "left") header?.prepend(toggle);
    else if(searchTitle)searchTitle.after(toggle);else document.querySelector(".sidebar-toggle")?.after(toggle);
    const handle = document.createElement("div");
    handle.className = "sidebar-resizer";
    handle.tabIndex = 0;
    handle.setAttribute("role", "separator");
    handle.setAttribute("aria-label", `调整${name}宽度，左右方向键也可调整`);
    handle.setAttribute("aria-orientation", "vertical");
    const setWidth = value => {
      const layoutWidth = tutorial ? element.closest(".layout")?.clientWidth || window.innerWidth : window.innerWidth;
      const min = Math.floor(Math.min(180, layoutWidth * .22));
      const other = panels.find(item => item !== panel);
      const otherWidth = other.element.hidden || (tutorial && other.side === "right" && layoutWidth < outlineBreakpoint) ? 0 : other.width;
      const readingWidth = tutorial ? Math.min(560, layoutWidth * .5) : Math.min(320, layoutWidth * .45);
      const available = tutorial && layoutWidth <= drawerBreakpoint
        ? Math.floor(layoutWidth * .86)
        : layoutWidth - otherWidth - readingWidth;
      const max = Math.max(min, Math.min(520, available));
      panel.width = Math.round(Math.max(min, Math.min(max, value)));
      document.documentElement.style.setProperty(property, `${panel.width}px`);
      handle.setAttribute("aria-valuemin", String(min));
      handle.setAttribute("aria-valuenow", String(panel.width));
      handle.setAttribute("aria-valuemax", String(max));
    };
    panel.setWidth = setWidth;
    const saveWidth = () => { try { window.localStorage.setItem(`${key}-width`, String(panel.width)); } catch {} };
    try { const saved = Number(window.localStorage.getItem(`${key}-width`)); if (Number.isFinite(saved) && saved > 0) panel.width = saved; } catch {}
    setWidth(panel.width);
    let drag = null;
    handle.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      event.preventDefault();
      drag = { x:event.clientX, width:panel.width };
      handle.setPointerCapture(event.pointerId);
      document.body.classList.add("resizing-sidebar");
    });
    handle.addEventListener("pointermove", event => { if (drag) setWidth(drag.width + event.clientX - drag.x); });
    const endDrag = () => {
      if (!drag) return;
      drag = null;
      document.body.classList.remove("resizing-sidebar");
      saveWidth();
    };
    handle.addEventListener("pointerup", endDrag);
    handle.addEventListener("pointercancel", endDrag);
    handle.addEventListener("lostpointercapture", endDrag);
    handle.addEventListener("keydown", event => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault(); setWidth(panel.width + (event.key === "ArrowLeft" ? -16 : 16)); saveWidth();
    });
    window.addEventListener("resize", () => setWidth(panel.width));
    element.append(handle);
  }
  panels.forEach(panel => {
    if (window.innerWidth <= drawerBreakpoint || (tutorial && panel.side === "right" && window.innerWidth < outlineBreakpoint)) {
      panel.setCollapsed(true);
    }
    panel.setWidth(panel.width);
  });
  if (tutorial) {
    let previousWidth = window.innerWidth;
    window.addEventListener("resize", () => {
      const width = window.innerWidth;
      if (previousWidth > drawerBreakpoint && width <= drawerBreakpoint) panels[0].setCollapsed(true);
      if (previousWidth >= outlineBreakpoint && width < outlineBreakpoint) panels[1].setCollapsed(true);
      previousWidth = width;
    });
    document.querySelector(".layout")?.addEventListener("click", event => {
      const link = event.target.closest("a");
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const panel = panels.find(panel => panel.element.contains(link));
      if (panel && (panel.side === "left" ? window.innerWidth <= drawerBreakpoint : window.innerWidth < outlineBreakpoint)) panel.setCollapsed(true);
    });
  }
}
function mountLibrarySearch(navigationTools, fileToggle) {
  const searchButton = document.createElement("button");
  searchButton.type = "button";
  searchButton.className = "reader-file-search";
  searchButton.setAttribute("aria-controls", search.id);
  searchButton.append(searchHost.querySelector("svg").cloneNode(true));
  navigationTools.append(searchButton);

  let compactOpen = false;
  const isWide = () => !sidebar.hidden && navigationTools.clientWidth >= 290;
  const syncSearch = () => {
    const wide = isWide();
    const wasFocused = document.activeElement === search;
    if (!wide && (wasFocused || search.value)) compactOpen = true;
    const parent = wide ? navigationTools : libraryToolbar;
    if (searchHost.parentElement !== parent) parent.insertBefore(searchHost, wide ? searchButton : null);
    const expanded = !wide && compactOpen && !sidebar.hidden;
    searchHost.hidden = !wide && !expanded;
    libraryIndexLink.hidden = expanded;
    searchButton.title = expanded ? "收起搜索" : "搜索笔记";
    searchButton.setAttribute("aria-label", searchButton.title);
    if (wide) searchButton.removeAttribute("aria-expanded");
    else searchButton.setAttribute("aria-expanded", String(expanded));
    if (!searchHost.hidden && wasFocused && document.activeElement !== search) search.focus();
  };
  const closeSearch = () => {
    compactOpen = false;
    if (search.value) {
      search.value = "";
      renderList();
    }
    searchButton.focus();
    syncSearch();
  };
  searchButton.addEventListener("click", () => {
    if (!isWide() && compactOpen && !sidebar.hidden) {
      closeSearch();
      return;
    }
    compactOpen = true;
    if (sidebar.hidden) fileToggle?.click();
    syncSearch();
    search.focus();
  });
  search.addEventListener("keydown", event => {
    if (event.key === "Escape" && !isWide()) {
      event.preventDefault();
      closeSearch();
    }
  });
  fileToggle?.addEventListener("click", syncSearch);
  window.addEventListener("resize", syncSearch);
  if (window.ResizeObserver) new window.ResizeObserver(syncSearch).observe(navigationTools);
  new window.MutationObserver(syncSearch).observe(sidebar, { attributeFilter: ["hidden"] });
  syncSearch();
}
// Keep the controls in the embedded reader so saved HTML shells also receive them.
const header = document.querySelector("header");
if (header) {
  const navigationTools=document.createElement('div');navigationTools.className='reader-navigation-tools';
  const fileToggle=header.querySelector('.sidebar-toggle:not(.outline-sidebar-toggle)');
  if(fileToggle)navigationTools.append(fileToggle);
  const titlebar=document.createElement('div');titlebar.className='reader-titlebar';
  const outlineToggle=header.querySelector('.outline-sidebar-toggle');
  if(outlineToggle)titlebar.append(outlineToggle);
  const currentTitle = tutorial ? document.createElement("span") : searchTitle;
  if (tutorial) {
    if (searchTitle) {
      searchTitle.textContent = "笔记库";
      navigationTools.append(searchTitle);
    }
    currentTitle.className = "reader-current-title";
    currentTitle.setAttribute("aria-hidden", "true");
    titlebar.prepend(currentTitle);
    if (!libraryToolbar) titlebar.append(searchHost);
  } else {
    navigationTools.append(searchHost);
    if (currentTitle) titlebar.append(currentTitle);
  }
  if (currentTitle) {
    const syncTitle = () => {
      currentTitle.textContent = title.textContent;
      currentTitle.title = title.textContent;
    };
    new window.MutationObserver(syncTitle).observe(title, { childList: true, characterData: true, subtree: true });
    syncTitle();
  }
  header.prepend(navigationTools,titlebar);
  if (libraryToolbar) mountLibrarySearch(navigationTools, fileToggle);
  const picker = document.createElement("details");
  picker.className = "accent-picker";
  const summary = document.createElement("summary");
  summary.setAttribute("aria-label", "选择主题色和字体");
  summary.title = "主题色与字体";
  const swatch = document.createElement("span");
  swatch.className = "accent-swatch";
  swatch.setAttribute("aria-hidden", "true");
  summary.append(swatch);
  const options = document.createElement("div");
  options.className = "accent-options";
  options.setAttribute("role", "group");
  options.setAttribute("aria-label", "主题、强调色与排版");
  const colorOptions = document.createElement("div");
  colorOptions.className = "accent-colors";
  options.append(colorOptions);
  const colors = { pink: "#fb7299", purple: "#7c3aed", blue: "#2f80ed", green: "#478f14", dragon: "#e60f61" };
  const darkColors = { ...colors, purple: "#b69aff", blue: "#80b4ff" };
  const navigationTextColors = {
    light: { pink: "#bc2357", purple: "#6d28d9", blue: "#145ec7", green: "#326e0b", dragon: "#b80047" },
    night: { pink: "#ff8aae", purple: "#c6adff", blue: "#90bfff", green: "#a0df71", dragon: "#ff74a6" },
  };
  const names = { pink:"猛男粉", purple:"紫色", blue:"蓝色", green:"绿色", dragon:"火龙果粉" };
  let selected = "pink";
  try {
    const saved = window.localStorage.getItem("simple-reader-theme-color");
    if (Object.prototype.hasOwnProperty.call(colors, saved)) selected = saved;
  } catch { /* Reading still works when browser storage is unavailable. */ }

  const readerThemes = {
    light: { background: "#ffffff", text: "#20242b", muted: "#57616e", border: "#e0e7f1", navigation: "#f1f5fb" },
    night: { background: "#171a21", text: "#e7ebf1", muted: "#aab4c3", border: "#333d4b", navigation: "#1c2532" },
  };
  let themeMode='light';
  try {const saved=localStorage.getItem('simple-reader-appearance');if(Object.hasOwn(readerThemes,saved))themeMode=saved;} catch {}
  const themeToggle=document.createElement('button');themeToggle.type='button';themeToggle.className='reader-mode-toggle';
  // eslint-disable-next-line no-unsanitized/property -- The mode selects one of two fixed SVG paths.
  const updateModeButton=()=>{const night=themeMode==='night';themeToggle.title=night?'当前：夜间；点击切换到日间':'当前：日间；点击切换到夜间';themeToggle.setAttribute('aria-label',themeToggle.title);themeToggle.setAttribute('aria-pressed',String(night));themeToggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(!night?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>':'<path d="M20.5 13.5A8.5 8.5 0 0 1 10.5 3.5a8.5 8.5 0 1 0 10 10Z"/>')+'</svg>';};
  (tutorial ? titlebar : header).append(themeToggle);
  const accentLabel=document.createElement('div');accentLabel.className='accent-label';accentLabel.textContent='强调色';colorOptions.before(accentLabel);
  const applyTheme=()=>{const t=readerThemes[themeMode],root=document.documentElement;root.dataset.readerTheme=themeMode;root.style.colorScheme=themeMode==='night'?'dark':'light';
    for (const [property, value] of Object.entries({
      "--share-heading-neutral": t.text,
      "--share-bg": t.background,
      "--share-text": t.text,
      "--share-muted": t.muted,
      "--share-line": t.border,
      "--reader-file-bg": t.navigation,
      "--reader-outline-bg": t.background,
    })) root.style.setProperty(property, value);
    const headings=themeMode==='light'?[t.text,t.text,'#2e80f2','#478f14','#e83e3e',t.text]:[t.text,t.text,'#e6db74','#478f14','#66d9ef',t.text];
    headings.forEach((color,n)=>root.style.setProperty('--reader-heading-'+(n+1),'var(--share-h'+(n+1)+'-color, '+(tutorial ? 'var(--share-text)' : color)+')')); updateModeButton();
  };
  themeToggle.addEventListener('click',()=>{themeMode=themeMode==='night'?'light':'night';applyTheme();applyColor();try{localStorage.setItem('simple-reader-appearance',themeMode);}catch{}});
  applyTheme();
  const dark = window.matchMedia?.("(prefers-color-scheme: dark)");
  const applyColor = () => {
    const palette = themeMode === "night" ? darkColors : colors;
    document.documentElement.style.setProperty("--share-accent", palette[selected]);
    document.documentElement.style.setProperty("--navigation-accent-text", navigationTextColors[themeMode][selected]);
    document.documentElement.style.setProperty("--share-bold", "var(--share-bold-default, "+palette[selected]+")");
    document.documentElement.style.setProperty("--share-italic", "var(--share-italic-default, "+palette[selected]+")");
    swatch.style.setProperty("--swatch", palette[selected]);
    summary.setAttribute("aria-label", `主题色：${names[selected]}，点击调整主题色和排版`);
    colorOptions.querySelectorAll("button").forEach(button => {
      button.style.setProperty("--swatch", palette[button.dataset.color]);
      button.setAttribute("aria-pressed", String(button.dataset.color === selected));
    });
  };
  for (const [value, name] of Object.entries(names)) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.color = value;
    button.title = name;
    button.setAttribute("aria-label", name);
    const chip = document.createElement("span");
    chip.className = "accent-swatch";
    chip.setAttribute("aria-hidden", "true");
    button.append(chip);
    button.addEventListener("click", () => {
      selected = value; applyColor(); picker.open = false; summary.focus();
      try { window.localStorage.setItem("simple-reader-theme-color", value); } catch { /* Optional preference. */ }
    });
    colorOptions.append(button);
  }
  if (tutorial) {
    const key = "simple-reader-bold-accent";
    const label = document.createElement("label");
    label.className = "reader-font-control reader-bold-control";
    const preview = document.createElement("strong");
    preview.textContent = "加粗字体";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("role", "switch");
    input.setAttribute("aria-label", "加粗字体启用强调色");
    input.checked = true;
    try { input.checked = window.localStorage.getItem(key) !== "false"; } catch { /* Optional preference. */ }
    const update = () => document.documentElement.toggleAttribute("data-reader-bold-accent", input.checked);
    input.addEventListener("change", () => {
      update();
      try { window.localStorage.setItem(key, String(input.checked)); } catch { /* Optional preference. */ }
    });
    update();
    label.append(preview, input);
    options.append(label);
  }
  for (const [name, property, initial, min, max, step, unit] of [
    ["字号", "--reader-size", 15, 12, 36, 1, "px"],
    ["行高", "--reader-line-height", 1.7, 1.2, 2.4, 0.1, ""],
    ["字间距", "--reader-spacing", 0, -0.05, 0.2, 0.01, "em"],
    ["英文字间距", "--reader-latin-spacing", 0, -0.05, 0.2, 0.01, "em"],
    ["段间距", "--reader-paragraph", 0.8, 0, 2, 0.1, "em"],
  ]) {
    const label = document.createElement("label"); label.className = "reader-font-control"; label.append(name);
    const input = document.createElement("input"); input.type = "number"; input.min = min; input.max = max; input.step = step; input.value = initial; const exported = parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue(property.replace("--reader-", "--share-default-"))); if(Number.isFinite(exported) && exported >= min && exported <= max) input.value = exported; input.setAttribute("aria-label", name);
    const apply = () => { const value = Number(input.value); if (input.value && Number.isFinite(value) && value >= min && value <= max) {
      document.documentElement.style.setProperty(property, value + unit);
      try { localStorage.setItem(property, String(value)); } catch { /* Optional preference. */ }
    } };
    try { const saved = localStorage.getItem(property); if (saved !== null && Number(saved) >= min && Number(saved) <= max) { input.value = saved; apply(); } } catch { /* Optional preference. */ }
    input.addEventListener("input", apply); label.append(input); options.append(label);
  }
  picker.addEventListener("keydown", event => {
    if (event.key === "Escape") { picker.open = false; summary.focus(); }
  });
  document.addEventListener("click", event => { if (!picker.contains(event.target)) picker.open = false; });
  dark?.addEventListener?.("change", applyColor);
  applyColor();
  picker.append(summary, options);
  header.querySelector(":scope > span")?.remove();
  (tutorial ? titlebar : header).append(picker);
}
const md = new MarkdownIt({ html: true, linkify: true, breaks: tutorial }).use(footnote).use(mark);
const escape = md.utils.escapeHtml;
if (tutorial) {
  md.renderer.rules.text = (tokens, index) => escape(tokens[index].content)
    .replace(/ {2,}/g, spaces => `<span class="reader-inline-spaces">${spaces}</span>`);
  md.core.ruler.after("inline", "reader-section-label", state => {
    for (const [index, token] of state.tokens.entries()) {
      if (token.type !== "paragraph_open" || token.level !== 0) continue;
      const inline = state.tokens[index + 1];
      const parts = inline?.children?.filter(part => part.type !== "text" || part.content.trim()) ?? [];
      if (parts[0]?.type === "strong_open" && parts.at(-1)?.type === "strong_close" &&
          parts.slice(1, -1).every(part => part.level > 0)) {
        token.attrJoin("class", "reader-section-label");
      }
    }
  });
}
const normalFence = md.renderer.rules.fence;
md.renderer.rules.fence = (tokens, index, options, env, self) => {
  const token = tokens[index];
  if (token.info.trim() === "simple-translation") {
    const source = token.content.replace(/^<!-- simple-translation-original:.*? -->\r?\n/, "");
    return `<section class="share-translation"><div class="share-translation-title">翻译</div>${md.render(source, env)}</section>`;
  }
  if (token.info.trim() === "simple-columns") {
    const columns = parseColumns(token.content.replace(/\n$/, ""));
    if (columns) return `<div class="simple-columns" style="--columns:${columns.widths.map((value) => `minmax(0,${value}fr)`).join(" ")}">${columns.content.map((source) => `<div class="simple-column">${md.render(source, env)}</div>`).join("")}</div>`;
  }
  if (token.info.trim() === "mermaid") return `<pre class="mermaid">${escape(token.content)}</pre>`;
  if (token.info.trim().toLowerCase() === "html") return `<pre class="share-html-source"><code>${escape(token.content)}</code></pre>`;
  return normalFence(tokens, index, options, env, self);
};
md.inline.ruler.before("escape", "math", (state, silent) => {
  if (state.src[state.pos] !== "$" || state.src[state.pos + 1] === "$") return false;
  const end = state.src.indexOf("$", state.pos + 1);
  if (end < 0 || state.src.slice(state.pos + 1, end).includes("\n")) return false;
  if (!silent) {
    const token = state.push("math", "", 0);
    token.content = state.src.slice(state.pos + 1, end);
  }
  state.pos = end + 1;
  return true;
});
md.renderer.rules.math = (tokens, index) => katex.renderToString(tokens[index].content, { throwOnError: false, trust: false });
md.block.ruler.before("fence", "math-block", (state, start, end, silent) => {
  const line = state.src.slice(state.bMarks[start] + state.tShift[start], state.eMarks[start]);
  if (line.trim() !== "$$") return false;
  let next = start + 1;
  while (next < end && state.src.slice(state.bMarks[next], state.eMarks[next]).trim() !== "$$") next++;
  if (next === end) return false;
  if (!silent) {
    const token = state.push("math_block", "", 0);
    token.content = state.getLines(start + 1, next, 0, false);
    token.block = true;
  }
  state.line = next + 1;
  return true;
});
md.renderer.rules.math_block = (tokens, index) => katex.renderToString(tokens[index].content, { displayMode: true, throwOnError: false, trust: false });
md.core.ruler.push("heading-ids", (state) => {
  const used = /* @__PURE__ */ new Map();
  state.tokens.forEach((token, index) => {
    if (token.type !== "heading_open") return;
    const text = state.tokens[index + 1]?.content || "";
    const base = text.trim().toLowerCase().replace(/\s+/g, "-");
    const count = used.get(base) || 0;
    used.set(base, count + 1);
    token.attrSet("id", count ? `${base}-${count}` : base);
  });
  state.tokens.forEach((token, index) => {
    if (token.type !== "inline" || state.tokens[index - 1]?.type !== "paragraph_open") return;
    const tail = token.children?.[token.children.length - 1];
    const match = /(?:^|\s)\^([A-Za-z0-9-]+)\s*$/.exec(tail?.content || "");
    if (!match || tail?.type !== "text") return;
    state.tokens[index - 1].attrSet("id", `^${match[1]}`);
    tail.content = tail.content.slice(0, match.index);
  });
});
const contentExpanders = new WeakMap();
function revealTarget(target) {
  if (!target) return;
  for (let parent = target; parent; parent = parent.parentElement) {
    if (parent.hidden) contentExpanders.get(parent)?.(true);
    if (parent.tagName === "DETAILS") parent.open = true;
  }
  target.scrollIntoView();
}

let disposeOutline = () => {};
function renderOutline(noteId) {
  disposeOutline();
  if (!outline) return;
  outline.replaceChildren();
  const headings = [...content.querySelectorAll('h1,h2,h3,h4,h5,h6')];
  outline.hidden = !headings.length;
  list.querySelectorAll('a').forEach(a => {
    if(a.hash === '#/notes/'+noteId) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  if (!headings.length) return;
  const toolbar = document.createElement('div');
  toolbar.className = 'outline-toolbar';
  const caption = document.createElement('strong'); caption.textContent='文章目录';
  const fold = document.createElement('button'); fold.type='button'; fold.className='outline-fold-all';
  // eslint-disable-next-line no-unsanitized/property -- Fold state selects a fixed SVG path.
  const updateFoldIcon=collapsed=>{fold.title=collapsed?'全部展开':'全部收起';fold.setAttribute('aria-label',fold.title);fold.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(collapsed?'M6 9l6-5 6 5M6 15l6 5 6-5':'M6 5l6 5 6-5M6 19l6-5 6 5')+'"/></svg>';};
  updateFoldIcon(false);
  toolbar.append(caption,fold);
  const filter = search;
  const tree = document.createElement('div'); tree.className='outline-tree';
  outline.append(toolbar, tree);
  const used = new Set([...document.querySelectorAll('[id]')].filter(n=>!headings.includes(n)).map(n=>n.id));
  const stack = [], entries = [];
  for(const [index,heading] of headings.entries()) {
    const level=Number(heading.tagName[1]);
    while(stack.length && stack.at(-1).level>=level) stack.pop();
    const base=heading.id || 'heading-'+(index+1); let id=base,suffix=1;
    while(used.has(id)) id=base+'-'+suffix++;
    heading.id=id; used.add(id);
    const node=document.createElement('div'); node.className='outline-node';
    const row=document.createElement('div'); row.className='outline-row';
    const arrow=document.createElement('button'); arrow.type='button'; arrow.className='outline-arrow'; arrow.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7 4 6 6-6 6"/></svg>';
    const link=document.createElement('a'); link.href='#/notes/'+noteId+'/'+encodeURIComponent(id);
    link.style.setProperty('--outline-depth', String(stack.length));
    const text=heading.textContent || '无标题';
    link.append(document.createTextNode(text));
    const children=document.createElement('div'); children.className='outline-children';
    row.append(arrow,link); node.append(row,children);
    (stack.at(-1)?.children || tree).append(node);
    const entry={node,link,arrow,children,heading,text,level}; entries.push(entry);stack.push(entry);
    const setOpen=open=>{children.hidden=!open;arrow.setAttribute('aria-expanded',String(open));arrow.setAttribute('aria-label',(open?'收起 ':'展开 ')+text);};
    entry.setOpen=setOpen;setOpen(true);
    arrow.addEventListener('click',()=>{setOpen(children.hidden);syncFold();});
    link.addEventListener('click',event=>{
      if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault(); revealTarget(heading);setActive(entry);
      window.history.replaceState(null,'',link.href);
    });
  }
  entries.forEach(e=>{if(!e.children.childElementCount){e.arrow.disabled=true;e.arrow.classList.add('is-leaf');e.arrow.removeAttribute('aria-expanded');}});
  const branches=entries.filter(e=>e.children.childElementCount);
  function syncFold(){updateFoldIcon(branches.length>0 && branches.every(e=>e.children.hidden));}
  fold.disabled=!branches.length;
  fold.addEventListener('click',()=>{const open=branches.every(e=>e.children.hidden);branches.forEach(e=>e.setOpen(open));syncFold();});
  const filterOutline=()=>{
    const q=filter.value.trim().toLowerCase();
    for(const e of [...entries].reverse()){
      e.node.hidden=!!q&&!e.text.toLowerCase().includes(q)&&![...e.children.children].some(n=>!n.hidden);
      if(q&&!e.node.hidden)e.setOpen(true);
    }
    syncFold();
    list.querySelectorAll('a').forEach(a=>{if(a.hash==='#/notes/'+noteId)a.setAttribute('aria-current','page');});
  };
  if (!tutorial) {
    filter.addEventListener('input', filterOutline);
    filterOutline();
  }
  function setActive(entry){ entries.forEach(e=>{e.link.classList.toggle('is-active',e===entry);if(e===entry)e.link.setAttribute('aria-current','location');else e.link.removeAttribute('aria-current');}); }
  let raf=0;
  const update=()=>{raf=0;let active=entries[0];for(const e of entries){if(e.heading.getClientRects().length&&e.heading.getBoundingClientRect().top<150)active=e;}setActive(active);};
  const scroll=()=>{if(!raf)raf=window.requestAnimationFrame ? window.requestAnimationFrame(update) : (update(),0);};
  window.addEventListener('scroll',scroll,{passive:true});
  disposeOutline=()=>{fold.remove();window.removeEventListener('scroll',scroll);filter.removeEventListener('input',filterOutline);window.cancelAnimationFrame?.(raf);};
  update();
}
function createContentToggle(targets, label, className) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  const arrow = document.createElement("span");
  arrow.setAttribute("aria-hidden", "true");
  button.append(arrow);
  const setExpanded = expanded => {
    for (const target of targets) target.hidden = !expanded;
    button.setAttribute("aria-expanded", String(expanded));
    button.setAttribute("aria-label", `${expanded ? "收起" : "展开"} ${label}`);
  };
  setExpanded(true);
  for (const target of targets) contentExpanders.set(target, setExpanded);
  button.addEventListener("click", () => setExpanded(targets[0].hidden));
  return button;
}

function foldHeadings(root) {
  const parents = new Set(Array.from(root.querySelectorAll("h1,h2,h3,h4,h5,h6"), (heading) => heading.parentElement));
  for (const parent of parents) {
    const stack = [];
    const sections = [];
    for (const node of Array.from(parent.childNodes)) {
      const tag = node.nodeType === Node.ELEMENT_NODE ? node.tagName : "";
      const level = /^H[1-6]$/.test(tag) ? Number(tag[1]) : 0;
      if (!level) {
        stack[stack.length - 1]?.body.append(node);
        continue;
      }
      while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
      const heading = node;
      const section = document.createElement("section");
      section.className = "heading-section";
      if (stack.length) stack[stack.length - 1].body.append(section);
      else parent.insertBefore(section, heading);
      const body = document.createElement("div");
      body.className = "heading-body";
      section.append(heading, body);
      stack.push({ level, body });
      sections.push({ heading, body });
    }
    for (const { heading, body } of sections) {
      if (body.children.length || body.textContent.trim()) {
        heading.prepend(createContentToggle([body], heading.textContent || "章节", "heading-toggle"));
      }
    }
  }
}

function foldNestedLists(root) {
  for (const item of root.querySelectorAll("li")) {
    for (const paragraph of item.querySelectorAll(":scope > p")) {
      item.classList.add("reader-loose-item");
      if (paragraph.nextElementSibling?.matches("ul, ol")) paragraph.classList.add("reader-list-intro");
    }
    const sublists = [...item.children].filter(child => child.matches("ul, ol"));
    if (!sublists.length) continue;
    item.classList.add("reader-list-branch");
    const label = Array.from(item.childNodes)
      .filter(node => !sublists.includes(node))
      .map(node => node.textContent.trim())
      .filter(Boolean).join(" ");
    item.prepend(createContentToggle(sublists, label || "子列表", "heading-toggle list-branch-toggle"));
  }
}
const diagramViewers = new Set();
function enhanceDiagram(node) {
  const dispose = enhanceMermaid(node);
  if (dispose) diagramViewers.add(dispose);
}
function renderTags(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.parentElement?.closest("a,pre,code,script,style,textarea,.katex,.mermaid,.share-tag")) nodes.push(node);
  }
  for (const node of nodes) {
    const text = node.textContent || "";
    const fragment = document.createDocumentFragment();
    let offset = 0;
    for (const match of text.matchAll(/(^|[\s（(，,；;：:])#([\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*)/gu)) {
      // Numeric fragments such as #123 are not Obsidian tags.
      if (!/[\p{L}_-]/u.test(match[2])) continue;
      const start = match.index + match[1].length;
      fragment.append(document.createTextNode(text.slice(offset, start)));
      const tag = document.createElement("span");
      tag.className = "share-tag";
      tag.textContent = `#${match[2]}`;
      fragment.append(tag);
      offset = match.index + match[0].length;
    }
    if (offset) {
      fragment.append(document.createTextNode(text.slice(offset)));
      node.replaceWith(fragment);
    }
  }
}
function addBlockCopyButtons(root) {
  for (const block of root.querySelectorAll("pre:not(.mermaid),blockquote,.share-translation,.share-special-block")) {
    if (block.querySelector(":scope > .share-block-copy")) continue;
    let host = block;
    if (block.tagName === "PRE") {
      host = document.createElement("div"); host.className = "share-copy-host";
      block.before(host); host.append(block);
    } else host.classList.add("share-copy-block");
    const button = document.createElement("button"); button.type = "button"; button.className = "share-block-copy";
    const icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
    // eslint-disable-next-line no-unsanitized/property -- The icon is a fixed SVG string.
    button.innerHTML = icon;
    const label = text => { button.title = text; button.setAttribute("aria-label", text); };
    label("复制区块内容");
    button.addEventListener("click", async event => {
      event.preventDefault(); event.stopPropagation();
      const clone = block.cloneNode(true);
      clone.querySelectorAll(".share-block-copy,.share-translation-title,.heading-toggle,.footnotes,.footnotes-sep,.footnote-backref").forEach(node => node.remove());
      if (block.classList.contains("callout")) clone.querySelectorAll(":scope > strong,:scope > details > summary").forEach(node => node.remove());
      if (block.classList.contains("share-special-block")) clone.querySelector(":scope > summary")?.remove();
      let text;
      if (block.tagName === "PRE") text = block.querySelector("code")?.textContent ?? block.textContent;
      else {
        clone.querySelectorAll("br").forEach(node => node.replaceWith(document.createTextNode("\n")));
        clone.querySelectorAll("p,div,li,blockquote,pre,h1,h2,h3,h4,h5,h6,tr").forEach(node => node.append(document.createTextNode("\n\n")));
        text = clone.textContent.replace(/\n{3,}/g, "\n\n").trim();
      }
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
        else {
          const active = document.activeElement, input = document.createElement("textarea");
          input.value = text; input.style.cssText = "position:fixed;left:-9999px;top:0"; document.body.append(input);
          try { input.select(); if (!document.execCommand("copy")) throw new Error("复制失败"); }
          finally { input.remove(); active?.focus(); }
        }
        label("已复制");
        button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
      } catch { label("复制失败，请选中文字手动复制"); }
      // eslint-disable-next-line no-unsanitized/property -- Restore the fixed SVG icon.
      window.setTimeout(() => { label("复制区块内容"); button.innerHTML = icon; }, 1800);
    });
    host.append(button);
  }
}
function decorate(root) {
  renderTags(root);
  if (tutorial) {
    for (const table of root.querySelectorAll("table")) {
      const scroll = document.createElement("div");
      scroll.className = "reader-table-scroll";
      table.before(scroll);
      scroll.append(table);
    }
  }
  root.querySelectorAll("img[width][height]").forEach((image) => {
    const width = Number(image.getAttribute("width")), height = Number(image.getAttribute("height"));
    if (width > 0 && height > 0 && width <= 4096 && height <= 4096) image.style.aspectRatio = `${width} / ${height}`;
  });
  root.querySelectorAll("pre.share-html-source").forEach((source) => {
    const raw = source.textContent || "";
    const frame = document.createElement("iframe");
    frame.className = "share-html-preview";
    frame.title = "HTML \u9759\u6001\u9884\u89C8";
    frame.setAttribute("sandbox", "");
    frame.referrerPolicy = "no-referrer";
    const safe = DOMPurify.sanitize(raw, { WHOLE_DOCUMENT: true, ADD_TAGS: ["style"], FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "link", "meta", "base"], FORBID_ATTR: ["srcdoc"] });
    const preview = new DOMParser().parseFromString(safe, "text/html");
    const policy = preview.createElement("meta");
    policy.httpEquiv = "Content-Security-Policy";
    policy.content = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' https: data:; font-src 'none'; script-src 'none'; form-action 'none'; base-uri 'none'";
    preview.head.prepend(policy);
    const style = preview.createElement("style");
    style.textContent = 'body{font-family:"Microsoft YaHei",sans-serif;font-size:16px;line-height:1.8;margin:16px}img{max-width:100%;height:auto}';
    preview.head.prepend(style);
    frame.srcdoc = "<!doctype html>" + preview.documentElement.outerHTML;
    const details = document.createElement("details"), summary = document.createElement("summary");
    summary.textContent = "\u67E5\u770B HTML \u6E90\u7801";
    source.before(frame, details);
    details.append(summary, source);
  });
  root.querySelectorAll("think,thinking,think_nya\\~,snapshot,abstract,todo,seeds,events").forEach((node) => {
    const details = document.createElement("details");
    details.className = "share-special-block";
    const summary = document.createElement("summary");
    const labels = { think: "\u601D\u8003\u8FC7\u7A0B", thinking: "\u601D\u8003\u8FC7\u7A0B", "think_nya~": "\u601D\u8003\u8FC7\u7A0B", snapshot: "Snapshot", abstract: "\u6458\u8981", todo: "\u5F85\u529E", seeds: "Seeds", events: "\u4E8B\u4EF6" };
    summary.textContent = labels[node.tagName.toLowerCase()] || node.tagName;
    const body = document.createElement("div");
    body.append(...Array.from(node.childNodes));
    details.append(summary, body);
    node.replaceWith(details);
  });
  root.querySelectorAll("blockquote").forEach((block) => {
    const first = block.querySelector("p");
    const match = /^\[!([\p{L}\p{N}_-]+)\]([+-]?)([^\n]*)\n?/u.exec(first?.textContent || "");
    if (!first || !match) return;
    block.classList.add("callout");
    block.dataset.callout = match[1].toLowerCase();
    const heading = document.createElement("strong");
    heading.textContent = match[3].trim() || match[1];
    let remaining = match[0].length;
    const walker = document.createTreeWalker(first, NodeFilter.SHOW_TEXT);
    while (remaining > 0) {
      const node = walker.nextNode();
      if (!node) break;
      const value = node.textContent || "";
      node.textContent = value.slice(remaining);
      remaining -= value.length;
    }
    if (match[2]) {
      const details = document.createElement("details");
      details.open = match[2] !== "-";
      const summary = document.createElement("summary");
      summary.append(heading);
      details.append(summary);
      while (block.firstChild) details.append(block.firstChild);
      block.append(details);
    } else block.prepend(heading);
  });
  root.querySelectorAll("li > p, li").forEach((item) => {
    const node = item.firstChild;
    const match = /^\[([ xX])\]\s/.exec(node?.textContent || "");
    if (!node || node.nodeType !== Node.TEXT_NODE || !match) return;
    node.textContent = (node.textContent || "").slice(match[0].length);
    const check = document.createElement("input");
    check.type = "checkbox";
    check.disabled = true;
    check.checked = match[1] !== " ";
    item.prepend(check);
  });
  root.querySelectorAll("a").forEach((link) => {
    if (/^https?:/.test(link.getAttribute("href") || "")) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    } else if (link.getAttribute("href")?.startsWith("#") && !link.getAttribute("href")?.startsWith("#/")) {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        revealTarget(root.querySelector(`[id="${CSS.escape(decodeURIComponent(link.hash.slice(1)))}"]`));
      });
    }
  });
}
function renderList() {
  list.replaceChildren();
  const query = search.value.trim().toLowerCase();
  const activeId = /^#\/notes\/([a-z0-9]{12})(?:\/|$)/.exec(location.hash)?.[1];
  const root = { folders: new Map(), notes: [] };
  catalog.filter((note) => `${note.title} ${note.category}`.toLowerCase().includes(query)).forEach((note) => {
    // Categories are public folder paths; never expose the private source path.
    const parts = (note.category || "").split(/[\\/]+/).filter(Boolean);
    let folder = root;
    for (const part of parts) {
      if (!folder.folders.has(part)) folder.folders.set(part, { folders: new Map(), notes: [] });
      folder = folder.folders.get(part);
    }
    folder.notes.push(note);
  });
  function appendFolder(parent, folder) {
    for (const [name, child] of folder.folders) {
      const details = document.createElement("details");
      details.open = true;
      const summary = document.createElement("summary");
      summary.textContent = name;
      const children = document.createElement("div");
      children.className = "folder-children";
      appendFolder(children, child);
      details.append(summary, children);
      parent.append(details);
    }
    for (const note of folder.notes) {
      const link = document.createElement("a");
      link.href = `#/notes/${note.id}`;
      if (tutorial) {
        const icon = document.createElement("span");
        icon.className = "reader-file-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.innerHTML = '<svg viewBox="0 0 20 20"><rect x="4.5" y="2.5" width="11" height="15" rx="2"/><path d="M8 7h4m-4 3h4m-4 3h3"/></svg>';
        const label = document.createElement("span");
        label.className = "reader-file-label";
        label.textContent = note.title;
        link.append(icon, label);
      } else link.textContent = note.title;
      if (note.id === activeId) link.setAttribute("aria-current", "page");
      parent.append(link);
    }
  }
  appendFolder(list, root);
  if (tutorial && query && !list.childElementCount) list.textContent = "没有匹配的文章";
}
function renderTutorialIndex() {
  const sections = new Map();
  for (const note of catalog) {
    const section = (note.category || "").split(/[\\/]+/).filter(Boolean)[0] || "未分类";
    if (!sections.has(section)) sections.set(section, note);
  }
  if (!sections.size) {
    content.textContent = "暂无已发布的文章。";
    return;
  }
  const index = document.createElement("nav");
  index.className = "reader-index";
  index.setAttribute("aria-label", "教程分类");
  for (const [section, note] of sections) {
    const link = document.createElement("a");
    link.href = `#/notes/${note.id}`;
    link.textContent = section === "未分类" ? note.title : section;
    index.append(link);
  }
  content.append(index);
}
async function route() {
  disposeOutline();
  const current = ++request;
  diagramViewers.forEach(dispose => dispose());
  diagramViewers.clear();
  const match = /^#\/notes\/([a-z0-9]{12})(?:\/(.*))?$/.exec(location.hash);
  if (tutorial) {
    for (const link of list.querySelectorAll("a")) {
      if (match && link.hash === "#/notes/" + match[1]) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (!match?.[2]) window.scrollTo({ top: 0, behavior: "instant" });
  }
  content.replaceChildren();
  outline?.replaceChildren();
  if (outline) outline.hidden = true;
  content.closest("main")?.classList.remove("has-columns");
  title.classList.remove("reader-title-in-toolbar");
  if (category) category.hidden = true;
  if (!match) {
    title.textContent = "\u5206\u4EAB\u7B14\u8BB0";
    if (tutorial) renderTutorialIndex();
    else content.textContent = `\u5171 ${catalog.length} \u7BC7\u7B14\u8BB0\uFF0C\u8BF7\u4ECE\u76EE\u5F55\u9009\u62E9\u3002`;
    return;
  }
  const note = catalog.find((item) => item.id === match[1]);
  title.textContent = note?.title || "\u7B14\u8BB0\u4E0D\u5B58\u5728\u6216\u5DF2\u5220\u9664";
  if (!note) return;
  if (tutorial && header) title.classList.add("reader-title-in-toolbar");
  if (category) {
    category.textContent = (note.category || "").split(/[\\/]+/).filter(Boolean).join(" / ");
    category.hidden = !category.textContent;
  }
  content.textContent = "\u6B63\u5728\u8BFB\u53D6\u2026";
  try {
    const path = note.path || `notes/${note.id}.md`;
    // eslint-disable-next-line no-control-regex -- Reject control characters in published note paths.
    if (!path.startsWith("notes/") || !path.endsWith(`/${note.id}.md`) || path.split("/").some(part => !part || part.startsWith(".") || /[\\\x00-\x1f]/.test(part))) throw new Error("Invalid note path");
    const response = await fetch(path.split("/").map(encodeURIComponent).join("/"), { cache: "no-cache" });
    if (!response.ok) throw new Error("\u7B14\u8BB0\u6587\u4EF6\u5C1A\u672A\u90E8\u7F72\u6216\u5DF2\u5220\u9664");
    const source = await response.text();
    if (current !== request) return;
    content.replaceChildren(DOMPurify.sanitize(md.render(source), { RETURN_DOM_FRAGMENT: true, ADD_TAGS: ["math", "annotation", "think", "thinking", "think_nya~", "snapshot", "abstract", "todo", "seeds", "events"], FORBID_TAGS: ["iframe", "object", "embed", "form", "style", "link", "meta"], FORBID_ATTR: ["srcdoc"] }));
    decorate(content);
    const walker = document.createTreeWalker(content, 4), textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    for (const node of textNodes) {
      if (node.parentElement?.closest("pre,code,svg,math,.katex,script,style")) continue;
      const parts = node.textContent.split(/([\u0020-\u024f]+)/g);
      if (parts.length < 2) continue;
      const fragment = document.createDocumentFragment();
      parts.forEach((text, index) => {
        if (index % 2) { const span = document.createElement("span"); span.className = "share-latin"; span.textContent = text; fragment.append(span); }
        else fragment.append(document.createTextNode(text));
      });
      node.replaceWith(fragment);
    }
    content.closest("main")?.classList.toggle("has-columns", Boolean(content.querySelector(".simple-columns")));
    renderOutline(note.id);
    foldHeadings(content);
    if (tutorial) foldNestedLists(content);
    addBlockCopyButtons(content);
    const diagrams = Array.from(content.querySelectorAll(".mermaid"));
    if (diagrams.length) {
      try {
        const mermaid = await loadMermaid();
        if (current !== request) return;
        mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "default" });
        for (const node of diagrams) {
          if (current !== request) return;
          try {
            await mermaid.run({ nodes: [node], suppressErrors: true });
            if (current === request) enhanceDiagram(node);
          } catch {
            node.classList.remove("mermaid");
          }
        }
      } catch {
        for (const node of diagrams) node.classList.remove("mermaid");
      }
    }
    if (current === request && match[2]) revealTarget(content.querySelector(`[id="${CSS.escape(decodeURIComponent(match[2]))}"]`));
  } catch (error) {
    if (current === request) {
      content.textContent = error instanceof Error ? error.message : "\u8BFB\u53D6\u5931\u8D25";
      outline?.replaceChildren();
      if (outline) outline.hidden = true;
    }
  }
}
search.addEventListener("input", renderList);
if (tutorial) {
  list.addEventListener("pointerover", event => {
    const link = event.target.closest("a");
    const label = link?.querySelector(".reader-file-label");
    if (!label) return;
    if (label.scrollWidth > label.clientWidth) link.title = label.textContent;
    else link.removeAttribute("title");
  });
}
window.addEventListener("hashchange", () => {
  void route();
});
void fetch("catalog.json", { cache: "no-cache" }).then((response) => {
  if (!response.ok) throw new Error("\u76EE\u5F55\u5C1A\u672A\u90E8\u7F72");
  return response.json();
}).then((value) => {
  catalog = value.notes.filter((note) => /^[a-z0-9]{12}$/.test(note.id));
  renderList();
  return route();
}).catch(() => {
  title.textContent = "\u76EE\u5F55\u8BFB\u53D6\u5931\u8D25";
  content.textContent = "\u8BF7\u7A0D\u540E\u5237\u65B0\uFF0C\u6216\u68C0\u67E5\u7F51\u7AD9\u90E8\u7F72\u72B6\u6001\u3002";
});
