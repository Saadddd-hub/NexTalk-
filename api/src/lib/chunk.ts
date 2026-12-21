export interface Chunk {
  id: string;
  heading: string;
  text: string;
}

export function slugify(heading: string): string {
  return heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Splits text into pieces of at most maxWords, breaking on sentence ends where possible. */
function splitByWords(text: string, maxWords: number): string[] {
  if (wordCount(text) <= maxWords) return [text];
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) ?? [text];
  const pieces: string[] = [];
  let current: string[] = [];
  for (const sentence of sentences) {
    const words = sentence.split(/\s+/).filter(Boolean);
    if (current.length + words.length > maxWords && current.length > 0) {
      pieces.push(current.join(" "));
      current = [];
    }
    // A single sentence longer than maxWords is cut hard.
    for (let i = 0; i < words.length; i += maxWords) {
      const part = words.slice(i, i + maxWords);
      if (current.length + part.length > maxWords) {
        pieces.push(current.join(" "));
        current = [];
      }
      current.push(...part);
    }
  }
  if (current.length > 0) pieces.push(current.join(" "));
  return pieces;
}

/** Splits markdown on `## ` headings. Anything before the first `## ` is ignored. */
export function chunkMarkdown(md: string, maxWords = 120): Chunk[] {
  const chunks: Chunk[] = [];
  const parts = md.split(/^## /m).slice(1);
  for (const part of parts) {
    const newline = part.indexOf("\n");
    const heading = (newline === -1 ? part : part.slice(0, newline)).trim();
    const body = (newline === -1 ? "" : part.slice(newline)).replace(/\s+/g, " ").trim();
    if (!heading || !body) continue;
    const slug = slugify(heading);
    splitByWords(body, maxWords).forEach((text, i) => {
      chunks.push({ id: i === 0 ? slug : `${slug}-${i + 1}`, heading, text });
    });
  }
  return chunks;
}
