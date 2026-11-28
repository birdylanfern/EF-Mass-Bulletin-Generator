export const BULLETIN_LINK_CLASS =
  'font-bold text-black underline decoration-stone-500 hover:text-stone-700';

const EMAIL_EXACT_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const HANDLE_EXACT_RE = /^@([a-zA-Z0-9_]+)$/;
const WWW_EXACT_RE = /^www\.[^\s]+$/i;
const SCHEME_RE = /^([a-zA-Z][a-zA-Z0-9+.-]*):(.*)$/;

/**
 * Validates and normalizes user-entered or detected link URLs.
 * Accepts https://, http://, www. (normalized to https://), mailto:,
 * bare emails (normalized to mailto:), and @handles (normalized to https://t.me/handle).
 * Rejects javascript:, data:, vbscript:, and other unsafe/unknown schemes.
 */
export function normalizeLinkUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Reject ASCII control chars or embedded whitespace
  if (/[\u0000-\u001F\u007F\s]/.test(trimmed)) return null;

  const schemeMatch = trimmed.match(SCHEME_RE);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    const rest = schemeMatch[2];
    if (scheme === 'http' || scheme === 'https') {
      if (!rest.startsWith('//')) return null;
      const afterSlashes = rest.slice(2);
      if (!afterSlashes || afterSlashes.startsWith('/')) return null;
      try {
        const parsed = new URL(`${scheme}:${rest}`);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
        if (!parsed.hostname) return null;
        return `${scheme}:${rest}`;
      } catch {
        return null;
      }
    }
    if (scheme === 'mailto') {
      if (!rest || rest.startsWith('//')) return null;
      const addrPart = rest.split('?')[0];
      if (!EMAIL_EXACT_RE.test(addrPart)) return null;
      return `mailto:${rest}`;
    }
    // Reject javascript:, data:, vbscript:, file:, etc.
    return null;
  }

  const handleMatch = trimmed.match(HANDLE_EXACT_RE);
  if (handleMatch) {
    return `https://t.me/${handleMatch[1]}`;
  }

  if (EMAIL_EXACT_RE.test(trimmed)) {
    return `mailto:${trimmed}`;
  }

  if (WWW_EXACT_RE.test(trimmed)) {
    try {
      const parsed = new URL(`https://${trimmed}`);
      if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
      return `https://${trimmed}`;
    } catch {
      return null;
    }
  }

  return null;
}

export interface RichTextSegment {
  type: 'text' | 'link';
  text: string;
  href?: string;
}

const RICH_TOKEN_RE =
  /(\[[^\]\n]+\]\([^)\s\n]+\)|<a\b[^>]*>[\s\S]*?<\/a>|https?:\/\/[^\s<>"']+|mailto:[^\s<>"']+|www\.[^\s<>"']+|@[a-zA-Z0-9_]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;

const TRAILING_PUNCT_RE = /[.,;:!?)]+$/;

function stripTrailingPunctuation(token: string): { core: string; trailing: string } {
  const match = token.match(TRAILING_PUNCT_RE);
  if (!match) return { core: token, trailing: '' };
  let trailing = match[0];
  let core = token.slice(0, token.length - trailing.length);

  // Keep balanced closing ')' if '(' is inside core (e.g. Wikipedia URLs)
  while (trailing.startsWith(')')) {
    const opens = (core.match(/\(/g) || []).length;
    const closes = (core.match(/\)/g) || []).length;
    if (opens > closes) {
      core += ')';
      trailing = trailing.slice(1);
    } else {
      break;
    }
  }

  return { core, trailing };
}

function decodeBasicEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/**
 * Parses text containing markdown links [label](url), existing <a href="...">label</a> tags,
 * URLs, mailto:, emails, and @handles into flat segments without ever double-wrapping anchors.
 */
export function parseRichTextSegments(text: string): RichTextSegment[] {
  if (!text) return [];
  const segments: RichTextSegment[] = [];
  let lastIndex = 0;

  RICH_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = RICH_TOKEN_RE.exec(text)) !== null) {
    const raw = match[0];
    const start = match.index;

    if (start > lastIndex) {
      segments.push({ type: 'text', text: text.slice(lastIndex, start) });
    }

    if (raw.startsWith('[')) {
      const mdMatch = raw.match(/^\[([^\]\n]+)\]\(([^)\s\n]+)\)$/);
      if (mdMatch) {
        const label = mdMatch[1];
        const href = normalizeLinkUrl(mdMatch[2]);
        if (href) {
          segments.push({ type: 'link', text: label, href });
        } else {
          segments.push({ type: 'text', text: label });
        }
        lastIndex = RICH_TOKEN_RE.lastIndex;
        continue;
      }
    }

    if (raw.toLowerCase().startsWith('<a')) {
      const htmlMatch = raw.match(/^<a\b([^>]*)>([\s\S]*?)<\/a>$/i);
      if (htmlMatch) {
        const attrs = htmlMatch[1];
        const innerPlain = decodeBasicEntities(htmlMatch[2].replace(/<[^>]*>/g, ''));
        const hrefMatch = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const rawHref = decodeBasicEntities(
          hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? ''
        );
        const href = normalizeLinkUrl(rawHref);
        if (href && innerPlain) {
          segments.push({ type: 'link', text: innerPlain, href });
        } else if (innerPlain) {
          segments.push({ type: 'text', text: innerPlain });
        }
        lastIndex = RICH_TOKEN_RE.lastIndex;
        continue;
      }
    }

    const { core, trailing } = stripTrailingPunctuation(raw);
    const href = normalizeLinkUrl(core);
    if (href) {
      segments.push({ type: 'link', text: core, href });
      if (trailing) {
        segments.push({ type: 'text', text: trailing });
      }
    } else {
      segments.push({ type: 'text', text: raw });
    }

    lastIndex = RICH_TOKEN_RE.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', text: text.slice(lastIndex) });
  }

  return segments;
}

export function isCanonicalAutoLink(label: string, href: string): boolean {
  const trimmedLabel = label.trim();
  if (!trimmedLabel) return false;
  const auto = normalizeLinkUrl(trimmedLabel);
  return auto !== null && auto === href;
}

export function applyBulletinLinkAttributes(anchor: HTMLAnchorElement, href: string): void {
  anchor.setAttribute('href', href);
  anchor.setAttribute('target', '_blank');
  anchor.setAttribute('rel', 'noopener noreferrer');
  anchor.setAttribute('title', href);
  anchor.className = BULLETIN_LINK_CLASS;
}

export function renderSegmentsToFragment(text: string, doc: Document): DocumentFragment {
  const fragment = doc.createDocumentFragment();
  const segments = parseRichTextSegments(text);
  for (const seg of segments) {
    if (seg.type === 'link' && seg.href) {
      const a = doc.createElement('a');
      applyBulletinLinkAttributes(a, seg.href);
      a.textContent = seg.text;
      fragment.appendChild(a);
    } else {
      fragment.appendChild(doc.createTextNode(seg.text));
    }
  }
  return fragment;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escapes arbitrary pasted plain text and wraps recognized URLs, emails, and @handles
 * in safe styled anchor tags for insertion with document.execCommand('insertHTML').
 */
export function buildAutoLinkedHtmlFromPlainText(plainText: string): {
  html: string;
  hasLinks: boolean;
} {
  const normalizedLines = plainText.replace(/\r\n?/g, '\n');
  const segments = parseRichTextSegments(normalizedLines);
  let hasLinks = false;

  const html = segments
    .map((seg) => {
      if (seg.type === 'link' && seg.href) {
        hasLinks = true;
        const safeHref = escapeHtml(seg.href);
        const safeText = escapeHtml(seg.text).replace(/\n/g, '<br>');
        return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" title="${safeHref}" class="${BULLETIN_LINK_CLASS}">${safeText}</a>`;
      }
      return escapeHtml(seg.text).replace(/\n/g, '<br>');
    })
    .join('');

  return { html, hasLinks };
}

/**
 * Checks whether the word immediately ending at `tokenEndOffset` inside a text node
 * is an auto-linkable URL, email, mailto:, or @handle.
 */
export function matchAutoLinkTokenBeforeCursor(
  text: string,
  tokenEndOffset: number
): { start: number; end: number; raw: string; href: string } | null {
  if (tokenEndOffset <= 0 || tokenEndOffset > text.length) return null;
  const before = text.slice(0, tokenEndOffset);

  // Find the contiguous non-whitespace run ending at tokenEndOffset
  const runMatch = before.match(/([^\s\u00A0]+)$/);
  if (!runMatch) return null;

  const run = runMatch[1];
  const runStart = tokenEndOffset - run.length;

  // Strip leading '(' if user typed "(https://..."
  let leadingTrim = 0;
  if (run.startsWith('(')) {
    leadingTrim = 1;
  }

  const trimmedStart = run.slice(leadingTrim);
  const { core } = stripTrailingPunctuation(trimmedStart);
  if (!core) return null;

  const href = normalizeLinkUrl(core);
  if (!href) return null;

  const start = runStart + leadingTrim;
  const end = start + core.length;
  return { start, end, raw: core, href };
}

const BLOCK_TAGS = new Set(['DIV', 'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE']);

/**
 * Serializes a contentEditable host element back into bulletin state text,
 * preserving manual links as [label](href) and canonical auto-links as plain text,
 * as well as line breaks from <br> or block children.
 */
export function serializeEditableElement(root: HTMLElement): string {
  const TEXT_NODE_TYPE = 3;
  const ELEMENT_NODE_TYPE = 1;

  const walk = (node: Node): string => {
    if (node.nodeType === TEXT_NODE_TYPE) {
      return (node.nodeValue || '').replace(/\u00A0/g, ' ');
    }
    if (node.nodeType !== ELEMENT_NODE_TYPE) {
      return '';
    }

    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (tag === 'BR') {
      return '\n';
    }

    if (tag === 'A') {
      let inner = '';
      el.childNodes.forEach((child) => {
        inner += walk(child);
      });
      const cleanLabel = inner.replace(/\n+/g, ' ');
      const rawHref = el.getAttribute('href') || '';
      const normalizedHref = normalizeLinkUrl(rawHref);
      if (!normalizedHref || !cleanLabel) {
        return cleanLabel;
      }
      if (isCanonicalAutoLink(cleanLabel, normalizedHref)) {
        return cleanLabel;
      }
      return `[${cleanLabel}](${normalizedHref})`;
    }

    let out = '';
    const children = Array.from(el.childNodes);
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (child.nodeType === ELEMENT_NODE_TYPE) {
        const childTag = (child as HTMLElement).tagName.toUpperCase();
        if (BLOCK_TAGS.has(childTag) && i > 0 && !out.endsWith('\n')) {
          out += '\n';
        }
        // Handle Chrome's empty <div><br></div> line-break pattern cleanly
        if (
          BLOCK_TAGS.has(childTag) &&
          child.childNodes.length === 1 &&
          child.firstChild?.nodeType === ELEMENT_NODE_TYPE &&
          (child.firstChild as HTMLElement).tagName.toUpperCase() === 'BR'
        ) {
          out += '\n';
          continue;
        }
      }
      out += walk(child);
    }
    return out;
  };

  return walk(root).replace(/\r/g, '');
}
