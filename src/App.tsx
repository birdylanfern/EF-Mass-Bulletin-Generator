/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { BulletinData } from './types/bulletin';
import { generateBulletinForSunday, getUpcomingSunday, formatDateISO } from './utils/liturgicalCalendar';
import { BulletinPreview } from './components/BulletinPreview';
import { BulletinForm } from './components/BulletinForm';
import { HeaderBar } from './components/HeaderBar';
import { exportBulletinToPdf, exportBookletToPdf } from './utils/pdfExport';
import {
  resolveInitialDraft,
  saveBulletinDraft,
  clearBulletinDraft,
  StoredBulletinDraft,
} from './utils/draftStorage';
import { loadTheme, saveTheme, applyThemeClass, ThemeMode } from './utils/themeStorage';
import { FileText, CheckCircle2, RotateCcw, History, X } from 'lucide-react';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());

  useEffect(() => {
    applyThemeClass(theme);
    saveTheme(theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Always compute default upcoming Sunday; only auto-restore a saved draft if it belongs to that Sunday
  const [{ initialBulletin, initialDraftStatus, initialDifferentDraft }] = useState(() => {
    const upcomingSunday = getUpcomingSunday();
    const upcomingIso = formatDateISO(upcomingSunday);
    const { matchedDraft, differentDateDraft } = resolveInitialDraft(upcomingIso);
    return {
      initialBulletin: matchedDraft ?? generateBulletinForSunday(upcomingSunday),
      initialDraftStatus: (matchedDraft ? 'saved' : 'none') as 'none' | 'saving' | 'saved',
      initialDifferentDraft: differentDateDraft,
    };
  });

  const [bulletin, setBulletin] = useState<BulletinData>(initialBulletin);
  const [draftStatus, setDraftStatus] = useState<'none' | 'saving' | 'saved'>(initialDraftStatus);
  const [olderDraftNotice, setOlderDraftNotice] = useState<StoredBulletinDraft | null>(
    initialDifferentDraft
  );
  const hasMountedRef = useRef(false);
  const skipNextSaveRef = useRef(false);

  const [viewMode, setViewMode] = useState<'split' | 'preview' | 'form'>('split');
  const [zoom, setZoom] = useState<number>(1.0);
  const [bookletSafeMargins, setBookletSafeMargins] = useState<boolean>(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadType, setDownloadType] = useState<'ebulletin' | 'booklet' | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadSuccessType, setDownloadSuccessType] = useState<'ebulletin' | 'booklet' | null>(null);
  const [downloadBlobUrl, setDownloadBlobUrl] = useState<string | null>(null);
  const [downloadFilename, setDownloadFilename] = useState<string>('');
  const [downloadProgress, setDownloadProgress] = useState<string>('');
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const downloadToastTimerRef = useRef<number | null>(null);

  // Auto-save bulletin state (including edits and selected Sunday) to localStorage, debounced ~500 ms
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    setDraftStatus('saving');
    const timer = window.setTimeout(() => {
      const ok = saveBulletinDraft(bulletin);
      setDraftStatus(ok ? 'saved' : 'none');
      if (ok) {
        setOlderDraftNotice(null);
      }
    }, 500);

    return () => window.clearTimeout(timer);
  }, [bulletin]);

  // Auto-adjust default zoom for A5 display
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setZoom(0.8);
      } else if (window.innerWidth < 1440) {
        setZoom(1.0);
      } else {
        setZoom(1.15);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  /**
   * Formats E-bulletin filename as "YYYY-MM-DD (D MMMM YYYY).pdf", e.g. "2026-10-18 (18 October 2026).pdf"
   */
  const getEBulletinFilename = (data: BulletinData): string => {
    const dateStr = data.sunday.dateStr; // "YYYY-MM-DD"
    const [yearStr, monthStr, dayStr] = dateStr.split('-');
    const year = parseInt(yearStr, 10);
    const monthIdx = parseInt(monthStr, 10) - 1;
    const day = parseInt(dayStr, 10);

    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const monthName = months[monthIdx] || 'October';

    return `${dateStr} (${day} ${monthName} ${year}).pdf`;
  };

  /**
   * Formats Booklet filename as "YYYY-MM-DD (D MMMM YYYY) Booklet.pdf"
   */
  const getBookletFilename = (data: BulletinData): string => {
    const dateStr = data.sunday.dateStr; // "YYYY-MM-DD"
    const [yearStr, monthStr, dayStr] = dateStr.split('-');
    const year = parseInt(yearStr, 10);
    const monthIdx = parseInt(monthStr, 10) - 1;
    const day = parseInt(dayStr, 10);

    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const monthName = months[monthIdx] || 'October';

    return `${dateStr} (${day} ${monthName} ${year}) Booklet.pdf`;
  };

  // Download 4-Page A5 E-bulletin
  const handleDownloadEBulletin = async () => {
    setIsDownloading(true);
    setDownloadType('ebulletin');
    setDownloadProgress('Preparing pages...');
    setDownloadSuccess(false);
    setDownloadError(null);

    // If currently in form-only mode, temporarily switch to preview so bulletin-document is rendered
    if (viewMode === 'form') {
      setViewMode('preview');
      await new Promise((resolve) => setTimeout(resolve, 250));
    }

    try {
      const filename = getEBulletinFilename(bulletin);
      const result = await exportBulletinToPdf('bulletin-document', filename, (p) => {
        setDownloadProgress(`Page ${p.currentPage} of ${p.totalPages}...`);
      });
      setDownloadBlobUrl(result.blobUrl);
      setDownloadFilename(result.filename);
      setDownloadSuccessType('ebulletin');
      setDownloadSuccess(true);
      if (downloadToastTimerRef.current) window.clearTimeout(downloadToastTimerRef.current);
      downloadToastTimerRef.current = window.setTimeout(() => setDownloadSuccess(false), 7000);
    } catch (err) {
      console.error('E-bulletin export failed:', err);
      const msg = err instanceof Error ? err.message : 'E-bulletin export encountered an issue.';
      setDownloadError(msg);
      setTimeout(() => setDownloadError(null), 8000);
    } finally {
      setIsDownloading(false);
      setDownloadType(null);
      setDownloadProgress('');
    }
  };

  // Download Folded A4 Landscape Booklet (Side 1: Pgs 2 & 1, Side 2: Pgs 3 & 4)
  const handleDownloadBooklet = async () => {
    setIsDownloading(true);
    setDownloadType('booklet');
    setDownloadProgress('Preparing pages...');
    setDownloadSuccess(false);
    setDownloadError(null);

    // If currently in form-only mode, temporarily switch to preview so bulletin-document is rendered
    if (viewMode === 'form') {
      setViewMode('preview');
      await new Promise((resolve) => setTimeout(resolve, 250));
    }

    try {
      const filename = getBookletFilename(bulletin);
      const result = await exportBookletToPdf(
        'bulletin-document',
        filename,
        (p) => {
          setDownloadProgress(`Page ${p.currentPage} of ${p.totalPages}...`);
        },
        { safeMargins: bookletSafeMargins }
      );
      setDownloadBlobUrl(result.blobUrl);
      setDownloadFilename(result.filename);
      setDownloadSuccessType('booklet');
      setDownloadSuccess(true);
      if (downloadToastTimerRef.current) window.clearTimeout(downloadToastTimerRef.current);
      downloadToastTimerRef.current = window.setTimeout(() => setDownloadSuccess(false), 15000);
    } catch (err) {
      console.error('Booklet export failed:', err);
      const msg = err instanceof Error ? err.message : 'Booklet export encountered an issue.';
      setDownloadError(msg);
      setTimeout(() => setDownloadError(null), 8000);
    } finally {
      setIsDownloading(false);
      setDownloadType(null);
      setDownloadProgress('');
    }
  };

  const handleLoadOlderDraft = () => {
    if (!olderDraftNotice) return;
    skipNextSaveRef.current = true;
    setBulletin(olderDraftNotice.bulletin);
    setDraftStatus('saved');
    setOlderDraftNotice(null);
  };

  const handleResetToDefaults = () => {
    clearBulletinDraft();
    skipNextSaveRef.current = true;
    setDraftStatus('none');
    setOlderDraftNotice(null);
    const parts = bulletin.generationDate.split('-');
    const targetDate =
      parts.length === 3
        ? new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)))
        : getUpcomingSunday();
    const validDate = Number.isNaN(targetDate.getTime()) ? getUpcomingSunday() : targetDate;
    setBulletin(generateBulletinForSunday(validDate));
  };

  const isSplit = viewMode === 'split';

  return (
    <div
      id="app-shell"
      className={`min-h-screen ${
        isSplit ? 'lg:h-dvh lg:overflow-hidden' : ''
      } print:h-auto print:overflow-visible bg-stone-100 dark:bg-[#141312] text-stone-900 dark:text-stone-100 flex flex-col font-sans`}
    >
      {/* Top Application Bar */}
      <HeaderBar
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        zoom={zoom}
        onZoomChange={setZoom}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onDownloadEBulletin={handleDownloadEBulletin}
        onDownloadBooklet={handleDownloadBooklet}
        bookletSafeMargins={bookletSafeMargins}
        onBookletSafeMarginsChange={setBookletSafeMargins}
        isDownloading={isDownloading}
        downloadType={downloadType}
        downloadProgress={downloadProgress}
        downloadSuccess={downloadSuccess}
        downloadSuccessType={downloadSuccessType}
        sundayDateFormatted={bulletin.sunday.dateFormatted}
        sundayTitle={bulletin.sunday.title}
      />

      {/* Quick notice bar */}
      <div className="no-print shrink-0 bg-stone-900/90 dark:bg-stone-900 text-stone-200 border-b border-stone-800 px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
          <span className="truncate">
            Extraordinary Form A5 Bulletin •{' '}
            <strong className="text-white">{bulletin.sunday.dateFormatted}</strong> ({bulletin.sunday.title})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {draftStatus === 'saving' && (
            <span className="text-stone-400 text-[11px]">Saving draft…</span>
          )}
          {draftStatus === 'saved' && (
            <span className="inline-flex items-center gap-1 text-emerald-300 text-[11px] font-medium">
              <CheckCircle2 className="w-3 h-3" />
              <span>Draft saved</span>
            </span>
          )}

          <button
            type="button"
            onClick={handleResetToDefaults}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-600/60 text-[11px] font-medium transition-colors"
          >
            <RotateCcw className="w-3 h-3 text-stone-300" />
            <span>Reset form to liturgical defaults</span>
          </button>

          <span className="text-stone-500 hidden sm:inline">|</span>

          <span className="text-stone-400">
            Campion Propers: <strong className="text-amber-300">p. {bulletin.massSettings.propersPage}</strong>
          </span>
        </div>
      </div>

      {/* Dismissible notice when a saved draft exists for a different Sunday */}
      {olderDraftNotice && (
        <div
          role="status"
          className="no-print shrink-0 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800/70 px-4 py-2 text-xs text-amber-950 dark:text-amber-100 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <History className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
            <span>
              A saved draft for{' '}
              <strong>
                {olderDraftNotice.bulletin.sunday.dateFormatted || olderDraftNotice.sundayDate}
              </strong>{' '}
              exists. Load it?
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLoadOlderDraft}
              className="px-2.5 py-1 rounded bg-amber-800 hover:bg-amber-900 dark:bg-amber-700 dark:hover:bg-amber-600 text-white text-[11px] font-semibold transition-colors"
            >
              Load draft
            </button>
            <button
              type="button"
              onClick={() => setOlderDraftNotice(null)}
              aria-label="Dismiss saved draft notice"
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-amber-800 dark:text-amber-300 hover:bg-amber-200/60 dark:hover:bg-amber-900/50 text-[11px] font-medium transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>Dismiss</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main
        id="main-viewport"
        className={`flex-1 max-w-[1700px] w-full mx-auto p-4 sm:p-6 print:h-auto print:overflow-visible ${
          isSplit ? 'flex flex-col lg:min-h-0 lg:overflow-hidden' : ''
        }`}
      >
        {/* Mobile View Toggle Bar */}
        <div className="md:hidden shrink-0 flex rounded-lg bg-stone-200 dark:bg-stone-800 p-1 mb-4 text-xs font-semibold">
          <button
            onClick={() => setViewMode('form')}
            className={`flex-1 py-1.5 rounded-md transition-colors ${
              viewMode === 'form'
                ? 'bg-amber-800 dark:bg-amber-700 text-white'
                : 'text-stone-700 dark:text-stone-300'
            }`}
          >
            Edit Form
          </button>
          <button
            onClick={() => setViewMode('preview')}
            className={`flex-1 py-1.5 rounded-md transition-colors ${
              viewMode === 'preview'
                ? 'bg-amber-800 dark:bg-amber-700 text-white'
                : 'text-stone-700 dark:text-stone-300'
            }`}
          >
            View A5 PDF (4 Pgs)
          </button>
        </div>

        {/* Layout Grid */}
        <div
          className={
            isSplit
              ? 'flex flex-col lg:flex-row gap-6 items-start lg:items-stretch justify-center lg:flex-1 lg:min-h-0'
              : 'flex flex-col lg:flex-row gap-6 items-start justify-center'
          }
        >
          {/* LEFT: Bulletin Form (Editable Settings) */}
          {(viewMode === 'split' || viewMode === 'form') && (
            <div
              id="form-container"
              data-scroll-pane={isSplit ? 'form' : undefined}
              className={`w-full ${
                viewMode === 'split'
                  ? 'lg:w-[460px] xl:w-[500px] 2xl:w-[540px] shrink-0 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain split-scroll-pane lg:pr-1'
                  : 'max-w-3xl mx-auto'
              }`}
            >
              <BulletinForm
                bulletin={bulletin}
                onChange={setBulletin}
              />
            </div>
          )}

          {/* RIGHT: High-fidelity 4-Page A5 Document Preview */}
          <div
            data-scroll-pane={isSplit ? 'preview' : undefined}
            className={`flex-1 w-full min-w-0 flex flex-col items-stretch overflow-x-hidden ${
              isSplit
                ? 'lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain split-scroll-pane lg:pr-1'
                : ''
            } ${viewMode === 'preview' ? 'max-w-7xl mx-auto' : ''} ${
              viewMode === 'form' ? 'hidden' : ''
            }`}
          >
            {/* Document Header Indicator */}
            <div className="no-print w-full flex flex-wrap items-center justify-between gap-2 pb-3 px-2 text-xs text-stone-500 dark:text-stone-400">
              <div className="flex items-center gap-1.5 font-medium">
                <FileText className="w-4 h-4 text-stone-600 dark:text-stone-400 shrink-0" />
                <span>4-Page A5 Booklet Preview</span>
              </div>
              <span>A5 Dimensions: 148mm × 210mm</span>
            </div>

            {/* The 4-page Bulletin Component */}
            <BulletinPreview
              bulletin={bulletin}
              onChange={setBulletin}
              scale={zoom}
              viewMode={viewMode}
            />
          </div>
        </div>
      </main>

      {/* Floating Download Success Toast with Guaranteed Direct Download Link & View Action */}
      {downloadSuccess && (
        <div className="fixed bottom-6 right-6 z-50 bg-stone-900 dark:bg-stone-950 text-white p-4 rounded-xl shadow-2xl border border-stone-700 dark:border-stone-600 flex items-start gap-3 text-xs max-w-md animate-in fade-in slide-in-from-bottom-4">
          <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="space-y-1.5 flex-1">
            <div className="flex items-center justify-between">
              <p className="font-bold text-sm text-stone-100">
                {downloadSuccessType === 'booklet' ? 'A4 Print Booklet Ready!' : 'A5 E-bulletin PDF Ready!'}
              </p>
              <button
                onClick={() => setDownloadSuccess(false)}
                className="text-stone-400 hover:text-stone-200 text-[10px] uppercase font-bold"
              >
                Dismiss
              </button>
            </div>
            <p className="text-stone-300 text-[11px] leading-relaxed">
              {downloadSuccessType === 'booklet'
                ? 'Print settings: Pages = All (2), Scaling = None / 100%, Two-sided = flip on SHORT edge. Do not use Booklet mode: pages are already arranged. Fold in half and staple at the fold.'
                : 'Your 4-page A5 digital E-bulletin with clickable links is ready.'}
            </p>
            {downloadBlobUrl && (
              <div className="flex items-center gap-3 pt-1">
                <a
                  href={downloadBlobUrl}
                  download={downloadFilename}
                  className="px-2.5 py-1 bg-amber-700 hover:bg-amber-600 text-white rounded font-semibold text-[11px] transition-colors"
                >
                  Download File
                </a>
                <a
                  href={downloadBlobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-300 hover:text-amber-200 underline font-medium text-[11px]"
                >
                  Open PDF in Tab
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Download Error Toast */}
      {downloadError && (
        <div className="fixed bottom-6 right-6 z-50 bg-red-950 text-white p-4 rounded-xl shadow-2xl border border-red-700 flex items-start gap-3 text-xs max-w-md animate-in fade-in slide-in-from-bottom-4">
          <div className="space-y-1.5 flex-1">
            <div className="flex items-center justify-between">
              <p className="font-bold text-sm text-red-200">PDF Download Notice</p>
              <button
                onClick={() => setDownloadError(null)}
                className="text-red-300 hover:text-white text-[10px] uppercase font-bold"
              >
                Dismiss
              </button>
            </div>
            <p className="text-red-100 text-[11px] leading-relaxed">{downloadError}</p>
            <div className="pt-1 flex items-center gap-2">
              <button
                onClick={handleDownloadEBulletin}
                className="px-2.5 py-1 bg-red-800 hover:bg-red-700 text-white rounded font-semibold text-[11px]"
              >
                Retry E-bulletin
              </button>
              <button
                onClick={handleDownloadBooklet}
                className="px-2.5 py-1 bg-stone-800 hover:bg-stone-700 text-amber-200 rounded font-semibold text-[11px]"
              >
                Retry Booklet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
