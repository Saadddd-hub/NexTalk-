import { describe, expect, it } from "vitest";

const cssFiles = import.meta.glob("../src/styles.css", { query: "?inline", import: "default", eager: true }) as Record<string, string>;
const css = Object.values(cssFiles)[0] ?? "";
const sources = import.meta.glob("../src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const vars = Object.fromEntries([...css.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1]!, m[2]!]));

function lum(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};

describe("AC12 contrast (WCAG AA, 4.5:1)", () => {
  const pairs: [string, string, string][] = [
    ["text", "bg", "body text"],
    ["text", "panel", "text on panel"],
    ["muted", "bg", "muted on page"],
    ["muted", "panel", "muted on panel"],
    ["accent-ink", "accent", "primary button"],
    ["hot-ink", "hot", "HOT badge"],
    ["text", "browse", "BROWSING badge"],
    ["danger", "bg", "error text"],
    ["accent", "panel", "accent text on panel"],
  ];
  for (const [fg, bg, name] of pairs) {
    it(`${name}: ${fg} on ${bg}`, () => {
      expect(ratio(vars[fg]!, vars[bg]!)).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe("security greps", () => {
  it("no dangerouslySetInnerHTML anywhere in src", () => {
    const files = Object.keys(sources);
    expect(files.length).toBeGreaterThan(5);
    for (const f of files) expect(sources[f]).not.toContain("dangerouslySetInnerHTML");
  });
});
