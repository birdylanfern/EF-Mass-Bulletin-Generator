import { describe, expect, it } from 'vitest';
import {
  buildAutoLinkedHtmlFromPlainText,
  isCanonicalAutoLink,
  matchAutoLinkTokenBeforeCursor,
  normalizeLinkUrl,
  parseRichTextSegments,
  serializeEditableElement,
} from './hyperlink';

describe('normalizeLinkUrl', () => {
  it('accepts and preserves https://, http://, and mailto: URLs', () => {
    expect(normalizeLinkUrl('https://catholic.sg/mass')).toBe('https://catholic.sg/mass');
    expect(normalizeLinkUrl('http://example.org')).toBe('http://example.org');
    expect(normalizeLinkUrl('mailto:SingaporeEFministries@gmail.com')).toBe(
      'mailto:SingaporeEFministries@gmail.com'
    );
  });

  it('normalizes www., bare emails, and @handles', () => {
    expect(normalizeLinkUrl('www.linktr.ee/efmasscommunitysingapore')).toBe(
      'https://www.linktr.ee/efmasscommunitysingapore'
    );
    expect(normalizeLinkUrl('office@parish.sg')).toBe('mailto:office@parish.sg');
    expect(normalizeLinkUrl('@zackteo')).toBe('https://t.me/zackteo');
  });

  it('rejects javascript:, data:, vbscript:, and malformed/unsafe inputs', () => {
    expect(normalizeLinkUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeLinkUrl('JAVASCRIPT:void(0)')).toBeNull();
    expect(normalizeLinkUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(normalizeLinkUrl('vbscript:msgbox(1)')).toBeNull();
    expect(normalizeLinkUrl('   ')).toBeNull();
    expect(normalizeLinkUrl('not a url')).toBeNull();
    expect(normalizeLinkUrl('https://')).toBeNull();
  });
});

describe('parseRichTextSegments', () => {
  it('parses markdown links [label](url) without double-wrapping handles or URLs inside', () => {
    const segments = parseRichTextSegments(
      'Join [Telegram @singaporeefcommunity](https://t.me/singaporeefcommunity) or email office@parish.sg.'
    );
    expect(segments).toEqual([
      { type: 'text', text: 'Join ' },
      {
        type: 'link',
        text: 'Telegram @singaporeefcommunity',
        href: 'https://t.me/singaporeefcommunity',
      },
      { type: 'text', text: ' or email ' },
      { type: 'link', text: 'office@parish.sg', href: 'mailto:office@parish.sg' },
      { type: 'text', text: '.' },
    ]);
  });

  it('parses existing <a> anchors safely without duplicating or double-wrapping', () => {
    const segments = parseRichTextSegments(
      'Contact <a href="https://t.me/zackteo" target="_blank">@zackteo</a> today and visit www.catholic.sg!'
    );
    expect(segments).toEqual([
      { type: 'text', text: 'Contact ' },
      { type: 'link', text: '@zackteo', href: 'https://t.me/zackteo' },
      { type: 'text', text: ' today and visit ' },
      { type: 'link', text: 'www.catholic.sg', href: 'https://www.catholic.sg' },
      { type: 'text', text: '!' },
    ]);
  });

  it('strips unsafe hrefs from existing <a> tags while keeping plain label text', () => {
    const segments = parseRichTextSegments('Click <a href="javascript:alert(1)">here</a>');
    expect(segments).toEqual([
      { type: 'text', text: 'Click ' },
      { type: 'text', text: 'here' },
    ]);
  });
});

describe('matchAutoLinkTokenBeforeCursor', () => {
  it('matches URLs, emails, and @handles typed before space/Enter and strips trailing punctuation', () => {
    const line = 'Visit https://catholic.sg. ';
    expect(matchAutoLinkTokenBeforeCursor(line, line.length - 1)).toEqual({
      start: 6,
      end: 25,
      raw: 'https://catholic.sg',
      href: 'https://catholic.sg',
    });

    const handleLine = 'Message @timrichardtan';
    expect(matchAutoLinkTokenBeforeCursor(handleLine, handleLine.length)).toEqual({
      start: 8,
      end: 22,
      raw: '@timrichardtan',
      href: 'https://t.me/timrichardtan',
    });

    expect(matchAutoLinkTokenBeforeCursor('plain word ', 10)).toBeNull();
  });
});

describe('buildAutoLinkedHtmlFromPlainText & isCanonicalAutoLink', () => {
  it('escapes HTML payloads on paste while auto-linking valid tokens', () => {
    const { html, hasLinks } = buildAutoLinkedHtmlFromPlainText(
      '<img src=x onerror=alert(1)> See www.catholic.sg\nContact @zackteo'
    );
    expect(hasLinks).toBe(true);
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img');
    expect(html).toContain('href="https://www.catholic.sg"');
    expect(html).toContain('href="https://t.me/zackteo"');
    expect(html).toContain('<br>');
  });

  it('distinguishes canonical auto-links from custom-label manual links', () => {
    expect(isCanonicalAutoLink('@zackteo', 'https://t.me/zackteo')).toBe(true);
    expect(isCanonicalAutoLink('www.catholic.sg', 'https://www.catholic.sg')).toBe(true);
    expect(isCanonicalAutoLink('Sign up here', 'https://www.catholic.sg')).toBe(false);
  });
});

describe('serializeEditableElement', () => {
  const txt = (value: string) =>
    ({ nodeType: 3, nodeValue: value }) as unknown as Node;

  const el = (
    tagName: string,
    children: Node[] = [],
    attrs: Record<string, string> = {}
  ): HTMLElement =>
    ({
      nodeType: 1,
      tagName,
      childNodes: children,
      firstChild: children[0] ?? null,
      getAttribute: (k: string) => attrs[k] ?? null,
    }) as unknown as HTMLElement;

  it('serializes custom-label links as markdown, canonical links as plain text, and preserves line breaks', () => {
    const root = el('DIV', [
      txt('Please\u00A0'),
      el('A', [txt('sign up online')], { href: 'https://catholic.sg/register' }),
      txt(' or message '),
      el('A', [txt('@zackteo')], { href: 'https://t.me/zackteo' }),
      el('BR'),
      txt('Click '),
      el('A', [txt('here')], { href: 'javascript:alert(1)' }),
      el('DIV', [el('BR')]),
      el('DIV', [txt('Next paragraph')]),
    ]);

    expect(serializeEditableElement(root)).toBe(
      'Please [sign up online](https://catholic.sg/register) or message @zackteo\nClick here\n\nNext paragraph'
    );
  });
});
