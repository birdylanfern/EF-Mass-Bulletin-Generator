import { BulletinData } from '../types/bulletin';

export interface Page2FitStatus {
  status: 'fits' | 'overflow';
  overflowPercent: number;
  measured: boolean;
}

/**
 * Fallback character/count heuristic used when the Page 2 preview DOM
 * is hidden (e.g. Form-only view) or cannot be measured.
 */
export function estimatePage2FitFallback(bulletin: BulletinData): Page2FitStatus {
  const totalChars = bulletin.announcements.reduce(
    (acc, a) => acc + a.title.length + a.content.length,
    0
  );
  const countOverflow = bulletin.announcements.length > 4;
  if (totalChars <= 800 && !countOverflow) {
    return { status: 'fits', overflowPercent: 0, measured: false };
  }
  const charPct = totalChars > 800 ? Math.round(((totalChars - 800) / 800) * 100) : 0;
  const overflowPercent = Math.max(1, charPct, countOverflow ? 10 : 0);
  return { status: 'overflow', overflowPercent, measured: false };
}

/**
 * Measures the actual rendered height of the announcements container on Page 2
 * against the remaining vertical space inside the fixed A5 sheet.
 * Falls back to the character-count heuristic if measurement is unavailable.
 */
export function measurePage2AnnouncementsFit(bulletin: BulletinData): Page2FitStatus {
  try {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      return estimatePage2FitFallback(bulletin);
    }

    const page2 = document.querySelector<HTMLElement>('#bulletin-document [data-page="2"]');
    const top = page2?.querySelector<HTMLElement>('[data-page2-top]');
    const list = page2?.querySelector<HTMLElement>('[data-page2-announcements]');
    const bottom = page2?.querySelector<HTMLElement>('[data-page2-bottom]');

    if (!page2 || !top || !list || !bottom) {
      return estimatePage2FitFallback(bulletin);
    }

    if (page2.getClientRects().length === 0 || page2.clientHeight <= 0) {
      return estimatePage2FitFallback(bulletin);
    }

    const pageStyle = window.getComputedStyle(page2);
    const listStyle = window.getComputedStyle(list);
    const pagePaddingY =
      (parseFloat(pageStyle.paddingTop) || 0) + (parseFloat(pageStyle.paddingBottom) || 0);
    const listMarginY =
      (parseFloat(listStyle.marginTop) || 0) + (parseFloat(listStyle.marginBottom) || 0);

    const availableHeight =
      page2.clientHeight - pagePaddingY - top.offsetHeight - bottom.offsetHeight - listMarginY;
    const renderedHeight = Math.max(list.scrollHeight, list.offsetHeight);

    if (availableHeight <= 0 || renderedHeight <= 0) {
      return estimatePage2FitFallback(bulletin);
    }

    if (renderedHeight <= availableHeight + 1) {
      return { status: 'fits', overflowPercent: 0, measured: true };
    }

    const overflowPercent = Math.max(
      1,
      Math.round(((renderedHeight - availableHeight) / availableHeight) * 100)
    );
    return { status: 'overflow', overflowPercent, measured: true };
  } catch {
    return estimatePage2FitFallback(bulletin);
  }
}
