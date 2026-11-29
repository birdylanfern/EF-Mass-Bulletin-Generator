import { describe, expect, it } from 'vitest';
import {
  assembleBookletPdf,
  assembleEBulletinPdf,
  CapturedBulletinPage,
  extractLinksFromPage,
} from './pdfExport';

interface MockAnchorSpec {
  href: string;
  rects: Array<{ left: number; top: number; width: number; height: number }>;
  isNoPrint?: boolean;
}

function createMockPageElement(
  pageWidthPx: number,
  pageHeightPx: number,
  anchors: MockAnchorSpec[]
): HTMLElement {
  const anchorNodes = anchors.map((spec) => ({
    href: spec.href,
    getAttribute: (name: string) => (name === 'href' ? spec.href : null),
    closest: (selector: string) => (selector === '.no-print' && spec.isNoPrint ? {} : null),
    getClientRects: () => spec.rects,
    getBoundingClientRect: () =>
      spec.rects[0] ?? { left: 0, top: 0, width: 0, height: 0 },
  }));

  return {
    getBoundingClientRect: () => ({
      left: 100,
      top: 50,
      width: pageWidthPx,
      height: pageHeightPx,
    }),
    querySelectorAll: () => anchorNodes,
  } as unknown as HTMLElement;
}

describe('extractLinksFromPage', () => {
  it('extracts accurate A5 millimeter boxes for single-line and two-line wrapped manual links', () => {
    const pageEl = createMockPageElement(592, 840, [
      {
        href: 'https://parish.sg/events',
        rects: [{ left: 174, top: 260, width: 148, height: 20 }],
      },
      {
        // Two-line wrapped manual link produces two separate client rects
        href: 'https://catholic.sg/long-registration-page',
        rects: [
          { left: 400, top: 320, width: 200, height: 16 },
          { left: 140, top: 340, width: 120, height: 16 },
        ],
      },
    ]);

    const links = extractLinksFromPage(pageEl, 148, 210);
    // 592px -> 148mm (scaleX = 0.25), 840px -> 210mm (scaleY = 0.25), padding = 0.4mm
    expect(links).toHaveLength(3);

    expect(links[0]).toEqual({
      x: 18.5 - 0.4,
      y: 52.5 - 0.4,
      w: 37 + 0.8,
      h: 5 + 0.8,
      url: 'https://parish.sg/events',
    });

    // Line 1 of wrapped link
    expect(links[1]).toEqual({
      x: 75 - 0.4,
      y: 67.5 - 0.4,
      w: 50 + 0.8,
      h: 4 + 0.8,
      url: 'https://catholic.sg/long-registration-page',
    });

    // Line 2 of wrapped link
    expect(links[2]).toEqual({
      x: 10 - 0.4,
      y: 72.5 - 0.4,
      w: 30 + 0.8,
      h: 4 + 0.8,
      url: 'https://catholic.sg/long-registration-page',
    });
  });

  it('skips .no-print links, empty/# hrefs, and unsafe schemes, and normalizes bare emails', () => {
    const pageEl = createMockPageElement(592, 840, [
      {
        href: 'https://ignored.example',
        rects: [{ left: 120, top: 100, width: 80, height: 16 }],
        isNoPrint: true,
      },
      {
        href: 'JAVASCRIPT:alert(1)',
        rects: [{ left: 120, top: 120, width: 80, height: 16 }],
      },
      {
        href: 'data:text/html,<script>',
        rects: [{ left: 120, top: 140, width: 80, height: 16 }],
      },
      {
        href: '#',
        rects: [{ left: 120, top: 160, width: 80, height: 16 }],
      },
      {
        href: 'office@parish.sg',
        rects: [{ left: 120, top: 180, width: 100, height: 16 }],
      },
    ]);

    const links = extractLinksFromPage(pageEl, 148, 210);
    expect(links).toHaveLength(1);
    expect(links[0].url).toBe('mailto:office@parish.sg');
  });
});

describe('PDF page sizes', () => {
  const samplePages: CapturedBulletinPage[] = [1, 2, 3, 4].map((pageNumber) => ({
    pageNumber,
    imgData: '',
    links:
      pageNumber === 2
        ? [{ x: 10, y: 20, w: 30, h: 5, url: 'https://t.me/zackteo' }]
        : [],
  }));

  it('assembleEBulletinPdf creates 4 A5 portrait pages (148mm × 210mm)', () => {
    const pdf = assembleEBulletinPdf(samplePages);
    expect(pdf.getNumberOfPages()).toBe(4);
    for (let i = 1; i <= 4; i++) {
      const size = pdf.getPageInfo(i).pageContext.mediaBox;
      const widthMm = ((size.topRightX - size.bottomLeftX) * 25.4) / 72;
      const heightMm = ((size.topRightY - size.bottomLeftY) * 25.4) / 72;
      expect(widthMm).toBeCloseTo(148, 1);
      expect(heightMm).toBeCloseTo(210, 1);
    }
  });

  it('assembleBookletPdf creates 2 A4 landscape pages (297mm × 210mm)', () => {
    const pdf = assembleBookletPdf(samplePages);
    expect(pdf.getNumberOfPages()).toBe(2);
    for (let i = 1; i <= 2; i++) {
      const size = pdf.getPageInfo(i).pageContext.mediaBox;
      const widthMm = ((size.topRightX - size.bottomLeftX) * 25.4) / 72;
      const heightMm = ((size.topRightY - size.bottomLeftY) * 25.4) / 72;
      expect(widthMm).toBeCloseTo(297, 1);
      expect(heightMm).toBeCloseTo(210, 1);
    }
  });
});
