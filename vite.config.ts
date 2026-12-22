import githubLight from "@shikijs/themes/github-light-default";
import react from "@vitejs/plugin-react";
import { unified } from "unified";
import rehypeParse from "rehype-parse";
import rehypeStringify from "rehype-stringify";
import { rehypePrettyCode } from "rehype-pretty-code";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

// The code colors of deho.design's portfolio: navy text, with whatever is being run or called in rust.
const LIGHT = { text: "#1f3a6e", call: "#a1441c" };
const DARK = { text: "#a9c1ee", call: "#e79a73" };

// The color github-light gives function names.
const GITHUB_CALL = "#8250df";

function toPalette(color: string, { text, call }: typeof LIGHT): string {
  return color.toLowerCase() === GITHUB_CALL ? call : text;
}

function codeTheme(palette: typeof LIGHT, name: string) {
  const theme = structuredClone(githubLight);
  theme.name = `linecove-code-${name}`;
  theme.displayName = `Linecove Code ${name}`;
  theme.colors["editor.foreground"] = palette.text;
  for (const token of theme.tokenColors) {
    if (!token.settings) continue;
    if (token.settings.foreground) token.settings.foreground = toPalette(token.settings.foreground, palette);
    delete token.settings.background;
  }
  theme.tokenColors.push({ scope: "entity.name.command", settings: { foreground: palette.call } });
  return theme;
}

function prettyCode(): Plugin {
  return {
    name: "rehype-pretty-code",
    async transformIndexHtml(html) {
      const file = await unified()
        .use(rehypeParse)
        .use(rehypePrettyCode, {
          theme: { light: codeTheme(LIGHT, "light"), dark: codeTheme(DARK, "dark") },
          keepBackground: false,
        })
        .use(rehypeStringify)
        .process(html);
      return String(file);
    },
  };
}

export default defineConfig({
  root: "demo",
  plugins: [react(), prettyCode()],
  resolve: {
    alias: {
      linecove: fileURLToPath(new URL("./src/index.ts", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
