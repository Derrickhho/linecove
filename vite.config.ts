import githubLight from "@shikijs/themes/github-light-default";
import react from "@vitejs/plugin-react";
import { unified } from "unified";
import rehypeParse from "rehype-parse";
import rehypeStringify from "rehype-stringify";
import { rehypePrettyCode } from "rehype-pretty-code";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

const LIGHT = { strong: "#1a1a1a", soft: "#737373" };
const DARK = { strong: "#e8e8e8", soft: "#8f8f8f" };

function toMono(color: string, { strong, soft }: typeof LIGHT): string {
  const hex = color.slice(1, 7);
  const red = Number.parseInt(hex.slice(0, 2), 16) / 255;
  const green = Number.parseInt(hex.slice(2, 4), 16) / 255;
  const blue = Number.parseInt(hex.slice(4, 6), 16) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const delta = max - min;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  return saturation < 0.15 && lightness < 0.35 ? strong : soft;
}

function monoTheme(palette: typeof LIGHT, name: string) {
  const theme = structuredClone(githubLight);
  theme.name = `linecove-mono-${name}`;
  theme.displayName = `Linecove Mono ${name}`;
  theme.colors["editor.foreground"] = palette.strong;
  for (const token of theme.tokenColors) {
    if (!token.settings) continue;
    if (token.settings.foreground) token.settings.foreground = toMono(token.settings.foreground, palette);
    delete token.settings.background;
  }
  return theme;
}

function prettyCode(): Plugin {
  return {
    name: "rehype-pretty-code",
    async transformIndexHtml(html) {
      const file = await unified()
        .use(rehypeParse)
        .use(rehypePrettyCode, {
          theme: { light: monoTheme(LIGHT, "light"), dark: monoTheme(DARK, "dark") },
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
