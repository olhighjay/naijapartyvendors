import DOMPurify from "isomorphic-dompurify";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "ul",
  "ol",
  "li",
  "a",
  "span",
  "div",
  "font",
  "h1",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "sub",
  "sup",
];

const ALLOWED_ATTR = [
  "href",
  "target",
  "rel",
  "style",
  "class",
  "align",
  "color",
  "face",
  "size",
];

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#0*39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (match, value: string) => {
      const code = Number(value);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    })
    .replace(/&#x([0-9a-f]+);/gi, (match, value: string) => {
      const code = Number.parseInt(value, 16);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    })
    .replace(/&amp;/gi, "&");
}

/** Plain text from HTML (for validation, cards, search-friendly previews). */
export function stripHtml(html: string): string {
  const withoutTags = html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|h\d|blockquote)>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  return decodeHtmlEntities(withoutTags).replace(/\s+/g, " ").trim();
}

/** Sanitize rich-text HTML for safe storage and display. */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
  }).trim();
}
