/**
 * Vite plugin: compiles blog/*.md at build time into `virtual:blog-posts`,
 * so the Worker ships finished HTML and no Markdown tooling.
 *
 * Markdown goes through Words (https://diffs.com/words): GFM, footnotes, and
 * TeX math (`$…$`, `$$…$$`) rendered to SVG. Code blocks, widget slots and
 * figures use our own markup through its hooks; code is colored by Highlights
 * with Pierre's light and dark themes.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { createHtmlRenderer } from "@pierre/words/html";
import {
  codeToTokens,
  isSupportedLanguage,
  pierreDark,
  pierreLight,
} from "@pierre/highlights";
import type { Plugin } from "vite";

const VIRTUAL_ID = "virtual:blog-posts";
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

export type CompiledPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  /** A running series, e.g. "Learning" for posts written to learn a topic. */
  series?: string;
  /** A style name, or `{ style, seed, palette, ...knobs }`. */
  cover?: string | Record<string, string | number>;
  draft: boolean;
  minutes: number;
  html: string;
};

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** `{4,6-8}` in a code fence's meta → the set of lines to highlight. */
function highlightedLines(meta: string): Set<number> {
  const out = new Set<number>();
  const match = meta.match(/\{([\d,\s-]+)\}/);
  for (const part of match?.[1].split(",") ?? []) {
    const [a, b] = part.trim().split("-").map(Number);
    for (let n = a; n <= (b || a); n++) out.add(n);
  }
  return out;
}

// Fence languages that get our code block (Highlights knows ~190; these are
// the ones posts are likely to use). Others fall back to Words' own block.
const CODE_LANGS = [
  ...["text", "txt", "plain", "js", "jsx", "ts", "tsx", "javascript"],
  ...["typescript", "json", "jsonc", "css", "scss", "html", "xml", "svg"],
  ...["rust", "rs", "go", "py", "python", "c", "cpp", "h", "zig", "wat"],
  ...["wasm", "java", "kotlin", "swift", "ruby", "rb", "lua", "sh", "bash"],
  ...["zsh", "shell", "console", "toml", "yaml", "yml", "ini", "sql"],
  ...["graphql", "md", "markdown", "diff", "dockerfile", "makefile", "glsl"],
  ...["wgsl", "tex", "latex", "haskell", "hs", "ocaml", "elixir", "clojure"],
];

const escapeAttr = (s: string) => s.replace(/"/g, "&quot;");

/** One line of tokens → spans colored for light and dark via light-dark(). */
function tokensHtml(tokens: ReturnType<typeof codeToTokens>["tokens"][number]) {
  return tokens
    .map(({ content, htmlStyle, color }) => {
      const style = htmlStyle
        ? Object.entries(htmlStyle)
            .map(([k, v]) => `${k}:${v}`)
            .join(";")
        : color
          ? `color:${color}`
          : "";
      const text = escapeHtml(content);
      return style ? `<span style="${escapeAttr(style)}">${text}</span>` : text;
    })
    .join("");
}

/** Code fence → highlighted block with line numbers. */
function codeBlock(code: string, language: string, meta: string) {
  const marked = highlightedLines(meta);
  const source = code.replace(/\n$/, "");
  const lines = isSupportedLanguage(language)
    ? codeToTokens(source, {
        lang: language,
        themes: { light: pierreLight, dark: pierreDark },
        defaultColor: "light-dark()",
      }).tokens.map(tokensHtml)
    : source.split("\n").map(escapeHtml);
  const body = lines
    .map(
      (line, i) =>
        `<span class="line${marked.has(i + 1) ? " hl" : ""}"><span class="ln">${i + 1}</span>${line}</span>`,
    )
    .join("");
  return `<div class="code" data-lang="${escapeHtml(language)}"><pre><code>${body}</code></pre></div>`;
}

/**
 * A `widget` fence → a slot the post page mounts an interactive component in:
 *
 *     ```widget lwe/clock
 *     Optional caption.
 *     ```
 */
function widgetSlot(name: string, caption: string) {
  const cap = caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : "";
  return `<figure class="widget" data-widget="${escapeHtml(name)}"><div class="widget-mount"></div>${cap}</figure>`;
}

/** A paragraph holding only an image → <figure>, with its title as the caption. */
function figure(html: string) {
  const img = html.match(/^<p[^>]*>(<img [^>]*>)<\/p>$/);
  if (!img) return html;
  const title = img[1].match(/ title="([^"]*)"/)?.[1];
  const tag = img[1].replace(/ title="[^"]*"/, "");
  return `<figure>${tag}${title ? `<figcaption>${title}</figcaption>` : ""}</figure>`;
}

function renderMarkdown(source: string) {
  // A renderer is a session that reuses earlier output, so use one per post.
  const renderer = createHtmlRenderer({
    math: true,
    controls: false,
    lineNumbers: false,
    // The only raw HTML posts may use; anything else is dropped.
    allowedHtml: { span: ["class"], sup: [], sub: [], br: [] },
    components: { p: figure },
    plugins: {
      renderers: [
        {
          language: "widget",
          render: ({ meta, code }) => widgetSlot(meta, code.trim()),
        },
        {
          language: CODE_LANGS,
          render: ({ code, language, meta }) => codeBlock(code, language, meta),
        },
      ],
    },
  });
  try {
    return renderer.render(source, false).html;
  } finally {
    renderer.dispose();
  }
}

function compile(file: string): CompiledPost {
  const { data, content } = matter(readFileSync(file, "utf8"));
  const words = content.split(/\s+/).filter(Boolean).length;
  const date =
    data.date instanceof Date
      ? data.date.toISOString().slice(0, 10)
      : String(data.date ?? "");
  return {
    slug: path.basename(file, ".md"),
    title: String(data.title ?? path.basename(file, ".md")),
    description: String(data.description ?? ""),
    date,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    series: data.series ? String(data.series) : undefined,
    cover:
      data.cover && typeof data.cover === "object"
        ? data.cover
        : data.cover
          ? String(data.cover)
          : undefined,
    draft: Boolean(data.draft),
    minutes: Math.max(1, Math.round(words / 230)),
    html: renderMarkdown(content),
  };
}

export function blogPosts(dir = "blog"): Plugin {
  let includeDrafts = false;
  return {
    name: "blog-posts",
    configResolved(config) {
      includeDrafts = config.command === "serve";
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
    },
    load(id) {
      if (id !== RESOLVED_ID) return;
      const root = path.resolve(dir);
      const files = readdirSync(root).filter((f) => f.endsWith(".md"));
      const posts = files
        .map((f) => {
          const file = path.join(root, f);
          this.addWatchFile(file);
          return compile(file);
        })
        .filter((p) => includeDrafts || !p.draft)
        .sort((a, b) => b.date.localeCompare(a.date));
      return `export default ${JSON.stringify(posts)};`;
    },
  };
}
