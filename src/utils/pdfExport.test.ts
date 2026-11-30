import { describe, expect, it } from 'vitest';
import {
  assembleBookletPdf,
  assembleEBulletinPdf,
  CapturedBulletinPage,
  extractLinksFromPage,
  SAFE_MARGIN_MM,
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

// 1x1 white PNG data URL for verifying image placement in jsPDF
const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';

const PT_PER_MM = 72 / 25.4;

function parseImagePlacementsMm(pageStreamChunks: string[], pageHeightMm: number) {
  const joined = pageStreamChunks.join('\n');
  const matches = [
    ...joined.matchAll(
      /([\d.+-]+)\s+0\s+0\s+([\d.+-]+)\s+([\d.+-]+)\s+([\d.+-]+)\s+cm\s+\/I\d+\s+Do/g
    ),
  ];
  return matches.map((m) => {
    const wMm = Number(m[1]) / PT_PER_MM;
    const hMm = Number(m[2]) / PT_PER_MM;
    const xMm = Number(m[3]) / PT_PER_MM;
    const bottomYMm = Number(m[4]) / PT_PER_MM;
    const topYMm = pageHeightMm - bottomYMm - hMm;
    return { xMm, yMm: topYMm, wMm, hMm };
  });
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

describe('PDF page sizes and booklet safe margins', () => {
  const samplePages: CapturedBulletinPage[] = [1, 2, 3, 4].map((pageNumber) => ({
    pageNumber,
    imgData: TINY_PNG,
    links: [
      {
        x: 10,
        y: 20,
        w: 30,
        h: 5,
        url: `https://example.org/page-${pageNumber}`,
      },
    ],
  }));

  it('assembleEBulletinPdf creates 4 A5 portrait pages (148mm × 210mm) unchanged', () => {
    const pdf = assembleEBulletinPdf(samplePages);
    expect(pdf.getNumberOfPages()).toBe(4);
    for (let i = 1; i <= 4; i++) {
      const size = pdf.getPageInfo(i).pageContext.mediaBox;
      const widthMm = (size.topRightX - size.bottomLeftX) / PT_PER_MM;
      const heightMm = (size.topRightY - size.bottomLeftY) / PT_PER_MM;
      expect(widthMm).toBeCloseTo(148, 1);
      expect(heightMm).toBeCloseTo(210, 1);
    }
  });

  it('assembleBookletPdf creates 2 A4 landscape pages (297mm × 210mm) with safe margins by default', () => {
    expect(SAFE_MARGIN_MM).toBe(5);
    const s = (210 - 2 * SAFE_MARGIN_MM) / 210;
    const expectedW = 148.5 * s;
    const expectedH = 210 * s;
    const expectedLeftX = SAFE_MARGIN_MM;
    const expectedRightX = 297 - SAFE_MARGIN_MM - expectedW;

    const pdf = assembleBookletPdf(samplePages);

    expect(pdf.getNumberOfPages()).toBe(2);
    for (let i = 1; i <= 2; i++) {
      const size = pdf.getPageInfo(i).pageContext.mediaBox;
      const widthMm = (size.topRightX - size.bottomLeftX) / PT_PER_MM;
      const heightMm = (size.topRightY - size.bottomLeftY) / PT_PER_MM;
      expect(widthMm).toBeCloseTo(297, 1);
      expect(heightMm).toBeCloseTo(210, 1);
    }

    // Verify actual image placement matrices in PDF page streams for both sheets
    const internalPages = (pdf.internal as unknown as { pages: string[][] }).pages;
    const sheet1Placements = parseImagePlacementsMm(internalPages[1], 210);
    const sheet2Placements = parseImagePlacementsMm(internalPages[2], 210);

    expect(sheet1Placements).toHaveLength(2);
    expect(sheet2Placements).toHaveLength(2);

    // Sheet 1 Left (Page 2) & Sheet 2 Left (Page 3): >= 5mm from left, top, bottom, and left of center fold (148.5mm)
    for (const leftImg of [sheet1Placements[0], sheet2Placements[0]]) {
      expect(leftImg.xMm).toBeCloseTo(expectedLeftX, 2);
      expect(leftImg.yMm).toBeCloseTo(SAFE_MARGIN_MM, 2);
      expect(leftImg.wMm).toBeCloseTo(expectedW, 2);
      expect(leftImg.hMm).toBeCloseTo(expectedH, 2);
      expect(leftImg.xMm).toBeGreaterThanOrEqual(4.99);
      expect(leftImg.yMm).toBeGreaterThanOrEqual(4.99);
      expect(210 - (leftImg.yMm + leftImg.hMm)).toBeGreaterThanOrEqual(4.99);
      expect(leftImg.xMm + leftImg.wMm).toBeLessThan(148.5);
    }

    // Sheet 1 Right (Page 1) & Sheet 2 Right (Page 4): >= 5mm from right (297mm), top, bottom, and right of center fold (148.5mm)
    for (const rightImg of [sheet1Placements[1], sheet2Placements[1]]) {
      expect(rightImg.xMm).toBeCloseTo(expectedRightX, 2);
      expect(rightImg.yMm).toBeCloseTo(SAFE_MARGIN_MM, 2);
      expect(rightImg.wMm).toBeCloseTo(expectedW, 2);
      expect(rightImg.hMm).toBeCloseTo(expectedH, 2);
      expect(rightImg.xMm).toBeGreaterThan(148.5);
      expect(297 - (rightImg.xMm + rightImg.wMm)).toBeGreaterThanOrEqual(4.99);
      expect(rightImg.yMm).toBeGreaterThanOrEqual(4.99);
      expect(210 - (rightImg.yMm + rightImg.hMm)).toBeGreaterThanOrEqual(4.99);
    }

    // Verify PDF /Rect coordinates and /URI links in raw PDF output match scaled/offset positions and page order (2, 1, 3, 4)
    const rawPdf = pdf.output();
    const scaleX = (148.5 / 148) * s;

    const rectMatches = [...rawPdf.matchAll(/\/Rect \[([^\]]+)\]/g)].map((m) =>
      m[1].trim().split(/\s+/).map(Number)
    );
    const uriMatches = [...rawPdf.matchAll(/\/URI \(([^)]+)\)/g)].map((m) => m[1]);

    expect(rectMatches).toHaveLength(4);
    expect(uriMatches).toEqual([
      'https://example.org/page-2',
      'https://example.org/page-1',
      'https://example.org/page-3',
      'https://example.org/page-4',
    ]);

    // Left-half links (Page 2, Page 3)
    for (const idx of [0, 2]) {
      const [llx, lly, urx, ury] = rectMatches[idx];
      expect(llx / PT_PER_MM).toBeCloseTo(expectedLeftX + 10 * scaleX, 2);
      expect(urx / PT_PER_MM).toBeCloseTo(expectedLeftX + 40 * scaleX, 2);
      expect(210 - ury / PT_PER_MM).toBeCloseTo(SAFE_MARGIN_MM + 20 * s, 2);
      expect(210 - lly / PT_PER_MM).toBeCloseTo(SAFE_MARGIN_MM + 25 * s, 2);
    }

    // Right-half links (Page 1, Page 4)
    for (const idx of [1, 3]) {
      const [llx, lly, urx, ury] = rectMatches[idx];
      expect(llx / PT_PER_MM).toBeCloseTo(expectedRightX + 10 * scaleX, 2);
      expect(urx / PT_PER_MM).toBeCloseTo(expectedRightX + 40 * scaleX, 2);
      expect(210 - ury / PT_PER_MM).toBeCloseTo(SAFE_MARGIN_MM + 20 * s, 2);
      expect(210 - lly / PT_PER_MM).toBeCloseTo(SAFE_MARGIN_MM + 25 * s, 2);
    }

    // Verify viewerPreferences in PDF catalog
    expect(rawPdf).toContain('/Duplex /DuplexFlipShortEdge');
    expect(rawPdf).toContain('/PrintPageRange [0 1]');
    expect(rawPdf).toContain('/NumCopies 1');
    expect(rawPdf).toContain('/DisplayDocTitle true');
    expect(rawPdf).not.toContain('/PrintScaling');
  });

  it('assembleBookletPdf uses edge-to-edge layout when safeMargins is false', () => {
    const pdf = assembleBookletPdf(samplePages, { safeMargins: false });
    expect(pdf.getNumberOfPages()).toBe(2);

    const internalPages = (pdf.internal as unknown as { pages: string[][] }).pages;
    const sheet1Placements = parseImagePlacementsMm(internalPages[1], 210);

    expect(sheet1Placements[0].xMm).toBeCloseTo(0, 2);
    expect(sheet1Placements[0].yMm).toBeCloseTo(0, 2);
    expect(sheet1Placements[0].wMm).toBeCloseTo(148.5, 2);
    expect(sheet1Placements[0].hMm).toBeCloseTo(210, 2);

    expect(sheet1Placements[1].xMm).toBeCloseTo(148.5, 2);
    expect(sheet1Placements[1].yMm).toBeCloseTo(0, 2);
    expect(sheet1Placements[1].wMm).toBeCloseTo(148.5, 2);
    expect(sheet1Placements[1].hMm).toBeCloseTo(210, 2);

    const rawPdf = pdf.output();
    const scaleX = 148.5 / 148;
    const rectMatches = [...rawPdf.matchAll(/\/Rect \[([^\]]+)\]/g)].map((m) =>
      m[1].trim().split(/\s+/).map(Number)
    );
    expect(rectMatches[0][0] / PT_PER_MM).toBeCloseTo(10 * scaleX, 2);
    expect(210 - rectMatches[0][3] / PT_PER_MM).toBeCloseTo(20, 2);
    expect(rectMatches[1][0] / PT_PER_MM).toBeCloseTo(148.5 + 10 * scaleX, 2);
    expect(210 - rectMatches[1][3] / PT_PER_MM).toBeCloseTo(20, 2);
  });
});
