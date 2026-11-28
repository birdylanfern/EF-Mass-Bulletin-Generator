import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Type,
  Palette,
  Link,
  Unlink,
  Check,
  X,
} from 'lucide-react';
import {
  applyBulletinLinkAttributes,
  escapeHtml,
  normalizeLinkUrl,
} from '../../utils/hyperlink';
import { BULLETIN_COMMIT_EVENT } from './previewShared';

// Finds the enclosing contentEditable host element inside #bulletin-document, or null if non-editable
export function findEditableHost(node: Node | null, docEl: HTMLElement): HTMLElement | null {
  if (!node) return null;
  let el: HTMLElement | null =
    node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as HTMLElement);
  if (!el || !docEl.contains(el) || el === docEl || !el.isContentEditable) {
    return null;
  }
  while (el && el !== docEl) {
    if (el.hasAttribute('contenteditable') && el.getAttribute('contenteditable') !== 'false') {
      return el;
    }
    el = el.parentElement;
  }
  return null;
}

export function findEnclosingAnchor(
  node: Node | null,
  hostEl: HTMLElement
): HTMLAnchorElement | null {
  if (!node) return null;
  let el: Node | null = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  while (el && el !== hostEl) {
    if (el.nodeType === Node.ELEMENT_NODE && (el as HTMLElement).tagName === 'A') {
      return el as HTMLAnchorElement;
    }
    el = el.parentElement;
  }
  return null;
}

export interface ToolbarPositionState {
  top: number;
  left: number;
  isFloating: boolean;
  arrowLeft: number;
  placementBelow: boolean;
  activeTextSnippet: string;
}

export interface FloatingToolbarControls {
  toolbarRef: React.RefObject<HTMLDivElement | null>;
  linkInputRef: React.RefObject<HTMLInputElement | null>;
  toolbarState: ToolbarPositionState;
  selectedFont: string;
  selectedSize: string;
  isSelectionInLink: boolean;
  isLinkEditorOpen: boolean;
  linkUrlInput: string;
  linkError: string | null;
  setLinkUrlInput: (val: string) => void;
  openLinkEditor: () => void;
  closeLinkEditor: () => void;
  applyLink: (rawUrl: string) => void;
  removeLink: () => void;
  execFormat: (cmd: string, val?: string) => void;
  applyFontFamily: (fontFamily: string) => void;
  applyFontSize: (sizeStr: string) => void;
  adjustFontSize: (delta: number) => void;
  applyTextColor: (color: string) => void;
}

export function useFloatingToolbar(viewMode: 'split' | 'preview' | 'form' = 'split'): FloatingToolbarControls {
  const [toolbarState, setToolbarState] = useState<ToolbarPositionState>({
    top: 80,
    left: 20,
    isFloating: false,
    arrowLeft: 40,
    placementBelow: false,
    activeTextSnippet: '',
  });

  const toolbarRef = useRef<HTMLDivElement>(null);
  const linkInputRef = useRef<HTMLInputElement>(null);
  const lastTargetRef = useRef<HTMLElement | null>(null);
  const lastRangeRef = useRef<Range | null>(null);

  const [selectedFont, setSelectedFont] = useState<string>("'EB Garamond', Georgia, serif");
  const [selectedSize, setSelectedSize] = useState<string>('14px');
  const [isSelectionInLink, setIsSelectionInLink] = useState(false);
  const [isLinkEditorOpen, setIsLinkEditorOpen] = useState(false);
  const [linkUrlInput, setLinkUrlInput] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const hideToolbar = useCallback(() => {
    lastTargetRef.current = null;
    lastRangeRef.current = null;
    setIsSelectionInLink(false);
    setIsLinkEditorOpen(false);
    setLinkError(null);
    setToolbarState((prev) => (prev.isFloating ? { ...prev, isFloating: false } : prev));
  }, []);

  // Hide toolbar whenever viewMode changes
  useEffect(() => {
    hideToolbar();
    try {
      const docEl = document.getElementById('bulletin-document');
      const active = document.activeElement as HTMLElement | null;
      if (docEl && active && docEl.contains(active)) {
        active.blur();
      }
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && docEl) {
        const range = sel.getRangeAt(0);
        if (docEl.contains(range.commonAncestorContainer)) {
          sel.removeAllRanges();
        }
      }
    } catch {
      // ignore
    }
  }, [viewMode, hideToolbar]);

  // Updates the toolbar coordinates directly according to the selected text range or focused contentEditable element
  const updateToolbar = useCallback(() => {
    const docEl = document.getElementById('bulletin-document');
    if (!docEl || docEl.getClientRects().length === 0) {
      hideToolbar();
      return;
    }

    let targetRect: DOMRect | null = null;
    let snippet = '';
    let foundTargetEl: HTMLElement | null = null;
    let foundRange: Range | null = null;

    const selection = window.getSelection();

    // 1. Check if user selected/highlighted text or placed caret inside a contentEditable element within #bulletin-document
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const startHost = findEditableHost(range.startContainer, docEl);
      const endHost = findEditableHost(range.endContainer, docEl);
      const editableHost =
        startHost && endHost && startHost === endHost
          ? startHost
          : findEditableHost(range.commonAncestorContainer, docEl);

      if (editableHost) {
        if (!range.collapsed) {
          const rect = range.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            targetRect = rect;
            snippet = selection.toString().trim().slice(0, 24);
            foundTargetEl = editableHost;
            foundRange = range;
          }
        } else {
          // Collapsed selection: only valid when focus/caret is actually inside this contentEditable element
          const activeEl = document.activeElement as HTMLElement | null;
          const activeHost = findEditableHost(activeEl, docEl);
          if (activeHost === editableHost) {
            const rect = editableHost.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              targetRect = rect;
              snippet = (editableHost.textContent || '').trim().slice(0, 24);
              foundTargetEl = editableHost;
              foundRange = range;
            }
          }
        }
      }
    }

    // 2. Fall back to active focused contentEditable element inside bulletin-document
    if (!targetRect) {
      const activeEl = document.activeElement as HTMLElement | null;
      const activeHost = findEditableHost(activeEl, docEl);
      if (activeHost) {
        foundTargetEl = activeHost;
        const rect = activeHost.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          targetRect = rect;
          snippet = (activeHost.textContent || '').trim().slice(0, 24);
        }
      } else if (
        activeEl &&
        toolbarRef.current &&
        toolbarRef.current.contains(activeEl) &&
        lastTargetRef.current &&
        lastTargetRef.current.isConnected &&
        docEl.contains(lastTargetRef.current)
      ) {
        // Keep toolbar anchored while user interacts with toolbar controls (e.g. font/size <select>)
        foundTargetEl = lastTargetRef.current;
        const rect =
          lastRangeRef.current && !lastRangeRef.current.collapsed
            ? lastRangeRef.current.getBoundingClientRect()
            : lastTargetRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          targetRect = rect;
          snippet = (
            (lastRangeRef.current && !lastRangeRef.current.collapsed
              ? lastRangeRef.current.toString()
              : lastTargetRef.current.textContent) || ''
          )
            .trim()
            .slice(0, 24);
        }
      }
    }

    if (!targetRect || !foundTargetEl) {
      hideToolbar();
      return;
    }

    // Hide if the target has scrolled out of view of the preview scroll pane / viewport
    const scrollPane = docEl.closest<HTMLElement>('[data-scroll-pane="preview"]');
    const containerRect = scrollPane?.getBoundingClientRect();
    const minVisibleTop = containerRect ? Math.max(64, containerRect.top) : 64;
    const maxVisibleBottom = containerRect
      ? Math.min(window.innerHeight, containerRect.bottom)
      : window.innerHeight;
    const minVisibleLeft = containerRect ? Math.max(0, containerRect.left) : 0;
    const maxVisibleRight = containerRect
      ? Math.min(window.innerWidth, containerRect.right)
      : window.innerWidth;
    if (
      targetRect.bottom <= minVisibleTop ||
      targetRect.top >= maxVisibleBottom ||
      targetRect.right <= minVisibleLeft ||
      targetRect.left >= maxVisibleRight
    ) {
      setToolbarState((prev) => (prev.isFloating ? { ...prev, isFloating: false } : prev));
      return;
    }

    lastTargetRef.current = foundTargetEl;
    if (foundRange) {
      lastRangeRef.current = foundRange.cloneRange();
    }

    const activeRange = foundRange || lastRangeRef.current;
    const anchorInRange = activeRange
      ? findEnclosingAnchor(activeRange.startContainer, foundTargetEl) ||
        findEnclosingAnchor(activeRange.endContainer, foundTargetEl)
      : null;
    setIsSelectionInLink(Boolean(anchorInRange));

    const toolbarWidth = toolbarRef.current?.offsetWidth || 560;
    const toolbarHeight = toolbarRef.current?.offsetHeight || 44;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const targetCenterX = targetRect.left + targetRect.width / 2;
    const minTop = Math.max(74, minVisibleTop + 6);

    // Position above text by default; if too close to top, position below
    let top = targetRect.top - toolbarHeight - 12;
    let placementBelow = false;
    if (top < minTop) {
      top = targetRect.bottom + 10;
      placementBelow = true;
    }
    if (top + toolbarHeight > viewportHeight - 10) {
      top = Math.max(minTop, targetRect.top - toolbarHeight - 12);
      placementBelow = false;
    }

    // Horizontal clamping within viewport bounds
    let left = targetCenterX - toolbarWidth / 2;
    if (left < 16) {
      left = 16;
    } else if (left + toolbarWidth > viewportWidth - 16) {
      left = Math.max(16, viewportWidth - toolbarWidth - 16);
    }

    const arrowLeft = Math.max(20, Math.min(toolbarWidth - 20, targetCenterX - left));

    setToolbarState({
      top: Math.round(top),
      left: Math.round(left),
      isFloating: true,
      arrowLeft: Math.round(arrowLeft),
      placementBelow,
      activeTextSnippet: snippet ? `“${snippet}${snippet.length >= 24 ? '…' : ''}”` : '',
    });
  }, [hideToolbar]);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (toolbarRef.current && target && toolbarRef.current.contains(target)) {
        return;
      }
      const docEl = document.getElementById('bulletin-document');
      if (docEl && findEditableHost(target, docEl)) {
        return;
      }

      hideToolbar();
      try {
        const active = document.activeElement as HTMLElement | null;
        if (
          active &&
          ((docEl && docEl.contains(active)) ||
            (toolbarRef.current && toolbarRef.current.contains(active)))
        ) {
          active.blur();
        }
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && docEl) {
          const range = sel.getRangeAt(0);
          if (docEl.contains(range.commonAncestorContainer)) {
            sel.removeAllRanges();
          }
        }
      } catch {
        // ignore
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const docEl = document.getElementById('bulletin-document');
      const active = document.activeElement as HTMLElement | null;
      const wasInBulletinOrToolbar =
        (docEl && active && docEl.contains(active)) ||
        (toolbarRef.current && active && toolbarRef.current.contains(active));

      hideToolbar();
      try {
        if (wasInBulletinOrToolbar && active) {
          active.blur();
        }
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && docEl) {
          const range = sel.getRangeAt(0);
          if (docEl.contains(range.commonAncestorContainer)) {
            sel.removeAllRanges();
          }
        }
      } catch {
        // ignore
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('selectionchange', updateToolbar);
    document.addEventListener('mouseup', updateToolbar);
    document.addEventListener('keyup', updateToolbar);
    document.addEventListener('focusin', updateToolbar);
    window.addEventListener('scroll', updateToolbar, true);
    window.addEventListener('resize', updateToolbar);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('selectionchange', updateToolbar);
      document.removeEventListener('mouseup', updateToolbar);
      document.removeEventListener('keyup', updateToolbar);
      document.removeEventListener('focusin', updateToolbar);
      window.removeEventListener('scroll', updateToolbar, true);
      window.removeEventListener('resize', updateToolbar);
    };
  }, [updateToolbar, hideToolbar]);

  // Command handlers that prevent losing focus in the preview contentEditable element
  const restoreSavedRange = () => {
    const target = lastTargetRef.current;
    if (target && target.isConnected && document.activeElement !== target) {
      target.focus({ preventScroll: true });
    }
    if (lastRangeRef.current) {
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(lastRangeRef.current);
    }
  };

  const getActiveAnchorFromSavedRange = (): HTMLAnchorElement | null => {
    const target = lastTargetRef.current;
    const range = lastRangeRef.current;
    if (!target || !range) return null;
    const direct =
      findEnclosingAnchor(range.startContainer, target) ||
      findEnclosingAnchor(range.endContainer, target);
    if (direct) return direct;
    if (!range.collapsed) {
      const anchors = Array.from(target.querySelectorAll<HTMLAnchorElement>('a[href]'));
      for (const a of anchors) {
        try {
          if (range.intersectsNode(a)) return a;
        } catch {
          // ignore
        }
      }
    }
    return null;
  };

  const notifyTargetCommitted = (target: HTMLElement | null) => {
    if (!target) return;
    target.dispatchEvent(new CustomEvent(BULLETIN_COMMIT_EVENT));
  };

  const openLinkEditor = () => {
    if (!toolbarState.isFloating || !lastTargetRef.current) return;
    const existingAnchor = getActiveAnchorFromSavedRange();
    setLinkUrlInput(existingAnchor?.getAttribute('href') || '');
    setLinkError(null);
    setIsLinkEditorOpen(true);
    window.requestAnimationFrame(() => {
      linkInputRef.current?.focus();
      linkInputRef.current?.select();
    });
  };

  const closeLinkEditor = () => {
    setIsLinkEditorOpen(false);
    setLinkError(null);
    restoreSavedRange();
    setTimeout(updateToolbar, 30);
  };

  const applyLink = (rawUrl: string) => {
    const normalized = normalizeLinkUrl(rawUrl);
    if (!normalized) {
      setLinkError('Enter https://, http://, www., mailto:, email, or @handle');
      return;
    }

    const target = lastTargetRef.current;
    if (!target) return;

    restoreSavedRange();
    const sel = window.getSelection();
    const existingAnchor = getActiveAnchorFromSavedRange();

    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      if (range.collapsed && existingAnchor && target.contains(existingAnchor)) {
        const nextRange = document.createRange();
        nextRange.selectNodeContents(existingAnchor);
        sel.removeAllRanges();
        sel.addRange(nextRange);
        document.execCommand('createLink', false, normalized);
      } else if (range.collapsed) {
        const label = rawUrl.trim();
        const safeHref = escapeHtml(normalized);
        const safeLabel = escapeHtml(label);
        document.execCommand(
          'insertHTML',
          false,
          `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" title="${safeHref}">${safeLabel}</a>`
        );
      } else {
        document.execCommand('createLink', false, normalized);
      }
    }

    // Ensure target="_blank", rel="noopener noreferrer", title, and standard bulletin link styling on created/updated anchors
    const updatedSel = window.getSelection();
    const currentRange = updatedSel && updatedSel.rangeCount > 0 ? updatedSel.getRangeAt(0) : null;
    const anchors = Array.from(target.querySelectorAll<HTMLAnchorElement>('a[href]'));
    for (const anchor of anchors) {
      const hrefAttr = anchor.getAttribute('href') || '';
      const intersects = currentRange
        ? (() => {
            try {
              return currentRange.intersectsNode(anchor);
            } catch {
              return false;
            }
          })()
        : false;
      if (hrefAttr === normalized || intersects || anchor === existingAnchor) {
        const validHref = normalizeLinkUrl(hrefAttr) || normalized;
        applyBulletinLinkAttributes(anchor, validHref);
      }
    }

    if (currentRange) {
      lastRangeRef.current = currentRange.cloneRange();
    }
    setIsLinkEditorOpen(false);
    setLinkError(null);
    notifyTargetCommitted(target);
    setTimeout(updateToolbar, 30);
  };

  const removeLink = () => {
    const target = lastTargetRef.current;
    if (!target) return;
    restoreSavedRange();
    const sel = window.getSelection();
    const existingAnchor = getActiveAnchorFromSavedRange();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      if (range.collapsed && existingAnchor && target.contains(existingAnchor)) {
        const nextRange = document.createRange();
        nextRange.selectNodeContents(existingAnchor);
        sel.removeAllRanges();
        sel.addRange(nextRange);
      }
    }
    document.execCommand('unlink');
    const updatedSel = window.getSelection();
    if (updatedSel && updatedSel.rangeCount > 0) {
      lastRangeRef.current = updatedSel.getRangeAt(0).cloneRange();
    }
    setIsLinkEditorOpen(false);
    setLinkError(null);
    notifyTargetCommitted(target);
    setTimeout(updateToolbar, 30);
  };

  const execFormat = (cmd: string, val: string | undefined = undefined) => {
    restoreSavedRange();
    document.execCommand(cmd, false, val);
    setTimeout(updateToolbar, 50);
  };

  const applyFontFamily = (fontFamily: string) => {
    setSelectedFont(fontFamily);
    restoreSavedRange();
    const target = lastTargetRef.current || (document.activeElement as HTMLElement);
    if (target && (target.isContentEditable || target.hasAttribute('contenteditable'))) {
      target.style.fontFamily = fontFamily;
    }
    document.execCommand('fontName', false, fontFamily);
    setTimeout(updateToolbar, 50);
  };

  const applyFontSize = (sizeStr: string) => {
    setSelectedSize(sizeStr);
    restoreSavedRange();
    const target = lastTargetRef.current || (document.activeElement as HTMLElement);
    if (target && (target.isContentEditable || target.hasAttribute('contenteditable'))) {
      target.style.fontSize = sizeStr;
    }
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      const span = document.createElement('span');
      span.style.fontSize = sizeStr;
      const range = sel.getRangeAt(0);
      try {
        span.appendChild(range.extractContents());
        range.insertNode(span);
      } catch {
        // fallback
      }
    }
    setTimeout(updateToolbar, 50);
  };

  const adjustFontSize = (delta: number) => {
    const target = lastTargetRef.current || (document.activeElement as HTMLElement);
    if (target && (target.isContentEditable || target.hasAttribute('contenteditable'))) {
      const current = parseFloat(window.getComputedStyle(target).fontSize) || 14;
      const next = Math.max(8, Math.min(48, current + delta));
      target.style.fontSize = `${next}px`;
      setSelectedSize(`${next}px`);
    }
    setTimeout(updateToolbar, 50);
  };

  const applyTextColor = (color: string) => {
    restoreSavedRange();
    const target = lastTargetRef.current || (document.activeElement as HTMLElement);
    if (target && (target.isContentEditable || target.hasAttribute('contenteditable'))) {
      target.style.color = color;
    }
    document.execCommand('foreColor', false, color);
    setTimeout(updateToolbar, 50);
  };

  return {
    toolbarRef,
    linkInputRef,
    toolbarState,
    selectedFont,
    selectedSize,
    isSelectionInLink,
    isLinkEditorOpen,
    linkUrlInput,
    linkError,
    setLinkUrlInput,
    openLinkEditor,
    closeLinkEditor,
    applyLink,
    removeLink,
    execFormat,
    applyFontFamily,
    applyFontSize,
    adjustFontSize,
    applyTextColor,
  };
}

interface ToolbarActionsProps {
  controls: FloatingToolbarControls;
}

const ToolbarActions: React.FC<ToolbarActionsProps> = ({ controls }) => {
  const {
    selectedFont,
    selectedSize,
    isSelectionInLink,
    isLinkEditorOpen,
    openLinkEditor,
    removeLink,
    execFormat,
    applyFontFamily,
    applyFontSize,
    adjustFontSize,
    applyTextColor,
  } = controls;

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {/* Font Family Picker */}
      <div className="flex items-center bg-stone-800 rounded-md border border-stone-700 px-1.5 py-0.5">
        <Type className="w-3.5 h-3.5 text-amber-400 mr-1 shrink-0" />
        <select
          value={selectedFont}
          onChange={(e) => applyFontFamily(e.target.value)}
          className="bg-transparent text-xs text-white focus:outline-none cursor-pointer pr-1"
          title="Apply Font Family"
        >
          <option value="'EB Garamond', Georgia, serif" className="bg-stone-900 text-white">
            EB Garamond
          </option>
          <option value="'Cinzel', serif" className="bg-stone-900 text-white">
            Cinzel
          </option>
          <option value="'Cormorant Garamond', Georgia, serif" className="bg-stone-900 text-white">
            Cormorant
          </option>
          <option value="'Cardo', Georgia, serif" className="bg-stone-900 text-white">
            Cardo
          </option>
          <option value="Georgia, serif" className="bg-stone-900 text-white">
            Georgia
          </option>
        </select>
      </div>

      {/* Font Size Step & Picker */}
      <div className="flex items-center bg-stone-800 rounded-md border border-stone-700 p-0.5">
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            adjustFontSize(-1);
          }}
          title="Decrease Font Size"
          className="px-1.5 py-1 hover:bg-stone-700 rounded text-stone-300 font-bold text-xs"
        >
          A-
        </button>
        <select
          value={selectedSize}
          onChange={(e) => applyFontSize(e.target.value)}
          className="bg-transparent text-[11px] text-white focus:outline-none cursor-pointer px-1"
          title="Font Size"
        >
          <option value="10px" className="bg-stone-900 text-white">10px</option>
          <option value="11px" className="bg-stone-900 text-white">11px</option>
          <option value="12px" className="bg-stone-900 text-white">12px</option>
          <option value="13px" className="bg-stone-900 text-white">13px</option>
          <option value="14px" className="bg-stone-900 text-white">14px</option>
          <option value="15px" className="bg-stone-900 text-white">15px</option>
          <option value="16px" className="bg-stone-900 text-white">16px</option>
          <option value="18px" className="bg-stone-900 text-white">18px</option>
          <option value="20px" className="bg-stone-900 text-white">20px</option>
          <option value="24px" className="bg-stone-900 text-white">24px</option>
        </select>
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            adjustFontSize(1);
          }}
          title="Increase Font Size"
          className="px-1.5 py-1 hover:bg-stone-700 rounded text-stone-300 font-bold text-xs"
        >
          A+
        </button>
      </div>

      {/* Bold, Italic, Underline */}
      <div className="flex items-center bg-stone-800 rounded-md border border-stone-700 p-0.5">
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            execFormat('bold');
          }}
          title="Bold"
          className="p-1 hover:bg-stone-700 rounded text-stone-200"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            execFormat('italic');
          }}
          title="Italic"
          className="p-1 hover:bg-stone-700 rounded text-stone-200"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            execFormat('underline');
          }}
          title="Underline"
          className="p-1 hover:bg-stone-700 rounded text-stone-200"
        >
          <Underline className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Hyperlink Controls (Add/Edit & Remove) */}
      <div className="flex items-center bg-stone-800 rounded-md border border-stone-700 p-0.5">
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
          }}
          onClick={openLinkEditor}
          aria-label="Add or edit link"
          title={isSelectionInLink ? 'Edit link' : 'Add link'}
          className={`p-1 rounded transition-colors ${
            isLinkEditorOpen || isSelectionInLink
              ? 'bg-amber-700/80 text-amber-200'
              : 'hover:bg-stone-700 text-stone-200'
          }`}
        >
          <Link className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            removeLink();
          }}
          aria-label="Remove link"
          title="Remove link"
          className="p-1 hover:bg-stone-700 rounded text-stone-300 hover:text-white transition-colors"
        >
          <Unlink className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Alignment */}
      <div className="hidden sm:flex items-center bg-stone-800 rounded-md border border-stone-700 p-0.5">
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            execFormat('justifyLeft');
          }}
          title="Align Left"
          className="p-1 hover:bg-stone-700 rounded text-stone-300"
        >
          <AlignLeft className="w-3.5 h-3.5" />
        </button>
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            execFormat('justifyCenter');
          }}
          title="Align Center"
          className="p-1 hover:bg-stone-700 rounded text-stone-300"
        >
          <AlignCenter className="w-3.5 h-3.5" />
        </button>
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            execFormat('justifyRight');
          }}
          title="Align Right"
          className="p-1 hover:bg-stone-700 rounded text-stone-300"
        >
          <AlignRight className="w-3.5 h-3.5" />
        </button>
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            execFormat('justifyFull');
          }}
          title="Justify"
          className="p-1 hover:bg-stone-700 rounded text-stone-300"
        >
          <AlignJustify className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Color Swatches */}
      <div className="flex items-center gap-1 bg-stone-800 rounded-md border border-stone-700 px-1.5 py-1">
        <Palette className="w-3 h-3 text-stone-400 mr-0.5" />
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            applyTextColor('#000000');
          }}
          title="Black"
          className="w-3.5 h-3.5 rounded-full bg-black border border-stone-600 hover:scale-110 transition-transform"
        />
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            applyTextColor('#78350f');
          }}
          title="Amber / Gold"
          className="w-3.5 h-3.5 rounded-full bg-amber-800 border border-stone-600 hover:scale-110 transition-transform"
        />
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            applyTextColor('#991b1b');
          }}
          title="Crimson Liturgical"
          className="w-3.5 h-3.5 rounded-full bg-red-800 border border-stone-600 hover:scale-110 transition-transform"
        />
      </div>
    </div>
  );
};

interface FloatingToolbarProps {
  controls: FloatingToolbarControls;
  viewMode?: 'split' | 'preview' | 'form';
}

export const FloatingToolbar: React.FC<FloatingToolbarProps> = ({
  controls,
  viewMode = 'split',
}) => {
  const {
    toolbarRef,
    linkInputRef,
    toolbarState,
    isLinkEditorOpen,
    linkUrlInput,
    linkError,
    setLinkUrlInput,
    closeLinkEditor,
    applyLink,
  } = controls;

  return (
    <>
      {/* 1. Contextual Floating Toolbar (moves dynamically according to selected text) */}
      {toolbarState.isFloating && (
        <div
          ref={toolbarRef}
          className="no-print fixed z-50 bg-stone-900/98 dark:bg-stone-950/98 backdrop-blur-md text-white px-3.5 py-2 rounded-xl shadow-2xl dark:shadow-black/70 border border-stone-600 dark:border-stone-500/80 flex flex-wrap items-center justify-between gap-2.5 max-w-[calc(100vw-2rem)] sm:max-w-xl text-xs transition-[top,left] duration-150 ease-out"
          style={{
            top: `${toolbarState.top}px`,
            left: `${toolbarState.left}px`,
          }}
        >
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="flex h-2 w-2 rounded-full bg-amber-400 animate-ping" />
            <span className="font-semibold text-amber-300 max-w-36 truncate text-[11px]">
              {toolbarState.activeTextSnippet || 'Editing Selection'}
            </span>
          </div>

          <ToolbarActions controls={controls} />

          {/* Inline Link URL Input Bar */}
          {isLinkEditorOpen && (
            <div className="w-full pt-1.5 mt-0.5 border-t border-stone-700/80 flex flex-col gap-1">
              <div className="flex items-center gap-1.5">
                <Link className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <input
                  ref={linkInputRef}
                  type="text"
                  value={linkUrlInput}
                  onChange={(e) => setLinkUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      applyLink(linkUrlInput);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      e.stopPropagation();
                      closeLinkEditor();
                    }
                  }}
                  placeholder="https://..., www., email@..., or @handle"
                  aria-label="Link URL"
                  className="flex-1 min-w-0 px-2 py-1 rounded bg-stone-800 border border-stone-600 text-xs text-white placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyLink(linkUrlInput)}
                  aria-label="Apply link"
                  title="Apply link"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-700 hover:bg-amber-600 text-white font-semibold text-[11px] shrink-0"
                >
                  <Check className="w-3 h-3" />
                  <span>Apply</span>
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={closeLinkEditor}
                  aria-label="Cancel link edit"
                  title="Cancel"
                  className="p-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {linkError && (
                <p className="text-[11px] text-red-300 pl-5" role="alert">
                  {linkError}
                </p>
              )}
            </div>
          )}

          {/* Pointer caret arrow pointing to the selected text */}
          <div
            className="absolute w-3 h-3 bg-stone-900 dark:bg-stone-950 border-r border-b border-stone-600 dark:border-stone-500/80 rotate-45 pointer-events-none transition-[left] duration-150"
            style={{
              left: `${toolbarState.arrowLeft}px`,
              ...(toolbarState.placementBelow
                ? {
                    top: '-6px',
                    borderTop: '1px solid #57534e',
                    borderLeft: '1px solid #57534e',
                    borderRight: 'none',
                    borderBottom: 'none',
                  }
                : { bottom: '-6px' }),
            }}
          />
        </div>
      )}

      {/* 2. Docked Guidance Toolbar (visible when idle at top of preview) */}
      {!toolbarState.isFloating && (
        <div
          className={`no-print sticky ${
            viewMode === 'split' ? 'top-20 lg:top-0' : 'top-20'
          } z-20 mb-4 bg-stone-900/95 dark:bg-stone-900/95 backdrop-blur-md text-white px-3.5 py-2 rounded-xl shadow-xl border border-stone-700/80 dark:border-stone-700 flex flex-wrap items-center justify-between gap-2.5 max-w-4xl w-full text-xs animate-in fade-in`}
        >
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="font-semibold text-stone-200">
              Direct Edit Mode Active
            </span>
            <span className="hidden sm:inline text-[11px] text-stone-400">
              • Click or highlight any text on the pages below to edit &amp; float toolbar directly to it
            </span>
          </div>

          <ToolbarActions controls={controls} />
        </div>
      )}
    </>
  );
};
