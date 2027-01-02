import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  CanvasSectionId,
  CustomCanvasElement,
  Invitation,
  LiveNodeOverride,
  ThemeTemplate,
} from '../types';
import {
  CanvasElementNode,
  CornerAndRotateHandles,
  type CanvasHandleType,
} from './CanvasElementRenderer';
import { CustomFeaturePageView } from './CustomFeaturePageView';

export interface LiveNodeDescriptor {
  id: string;
  sectionId: CanvasSectionId;
  tag: string;
  kind: 'text' | 'image' | 'button' | 'card' | 'ornament' | 'section';
  label: string;
  origText: string;
  origSrc: string;
  computedFontSize: number;
  computedColor: string;
  computedBg: string;
  computedFontFamily: string;
  computedTextAlign: 'left' | 'center' | 'right';
}

export interface LiveCoreThemeEditorProps {
  theme: ThemeTemplate;
  invitation: Invitation;
  guestName?: string;
  embedded?: boolean;
  studioInteractive?: boolean;
  externalCoverOpen?: boolean;
  selectedNodeId?: string;
  selectedElementId?: string;
  inlineEditingNodeId?: string;
  inlineEditingElementId?: string;
  onSelectLiveNode?: (node: LiveNodeDescriptor | null) => void;
  onUpdateLiveNode?: (nodeId: string, patch: Partial<LiveNodeOverride>, recordHistory?: boolean) => void;
  onNodeDoubleClick?: (node: LiveNodeDescriptor) => void;
  onInlineCommit?: (nodeId: string, nextText: string) => void;
  onInlineCancel?: () => void;
  onSelectElement?: (el: CustomCanvasElement) => void;
  onUpdateElement?: (elId: string, patch: Partial<CustomCanvasElement>, recordHistory?: boolean) => void;
  onElementDoubleClick?: (el: CustomCanvasElement) => void;
  onElementInlineCommit?: (elId: string, nextText: string) => void;
  onElementInlineCancel?: () => void;
  onSelectCustomPage?: (pageId: string) => void;
  children: React.ReactNode;
}

const VALID_SECTION_IDS = new Set<CanvasSectionId>([
  'cover',
  'hero',
  'quote',
  'couple',
  'countdown',
  'events',
  'gallery',
  'gift',
  'rsvp',
  'footer',
]);

function normalizeSectionId(raw: string): CanvasSectionId {
  switch (raw) {
    case 'cover':
      return 'cover';
    case 'hero':
      return 'hero';
    case 'quote':
      return 'quote';
    case 'couple':
      return 'couple';
    case 'countdown':
      return 'countdown';
    case 'events':
    case 'maps':
    case 'livestream':
    case 'qr':
      return 'events';
    case 'gallery':
    case 'story':
      return 'gallery';
    case 'gift':
    case 'envelope':
      return 'gift';
    case 'rsvp':
    case 'reply':
      return 'rsvp';
    case 'footer':
      return 'footer';
    default:
      return VALID_SECTION_IDS.has(raw as CanvasSectionId)
        ? (raw as CanvasSectionId)
        : 'hero';
  }
}

function getSectionLabel(raw: string): string {
  switch (raw) {
    case 'cover':
      return 'Sampul';
    case 'hero':
      return 'Hero';
    case 'quote':
      return 'Kutipan';
    case 'couple':
      return 'Mempelai';
    case 'countdown':
      return 'Countdown';
    case 'events':
      return 'Acara';
    case 'maps':
      return 'Peta';
    case 'story':
      return 'Kisah Cinta';
    case 'gallery':
      return 'Galeri';
    case 'gift':
      return 'Hadiah';
    case 'rsvp':
      return 'RSVP';
    case 'footer':
      return 'Penutup';
    default:
      return raw || 'Bagian';
  }
}

function classifyElement(el: HTMLElement): {
  kind: LiveNodeDescriptor['kind'];
  label: string;
} {
  const tag = el.tagName.toLowerCase();
  if (tag === 'img') return { kind: 'image', label: 'Foto' };
  if (tag === 'svg') return { kind: 'ornament', label: 'Ornamen / Ikon' };
  if (tag === 'button') return { kind: 'button', label: 'Tombol' };
  if (tag === 'a') return { kind: 'button', label: 'Tautan' };
  if (tag === 'h1') return { kind: 'text', label: 'Judul Utama' };
  if (tag === 'h2') return { kind: 'text', label: 'Judul Bagian' };
  if (tag === 'h3' || tag === 'h4' || tag === 'h5') return { kind: 'text', label: 'Subjudul' };
  if (tag === 'blockquote') return { kind: 'text', label: 'Kutipan' };
  if (tag === 'p') return { kind: 'text', label: 'Teks' };
  if (tag === 'label') return { kind: 'text', label: 'Label' };
  if (tag === 'span') return { kind: 'text', label: 'Teks Kecil' };
  if (tag === 'section') return { kind: 'section', label: 'Bagian' };
  return { kind: 'card', label: 'Kartu / Kotak' };
}

function hasDirectReadableText(el: HTMLElement): boolean {
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE && (child.nodeValue ?? '').trim().length > 0) {
      return true;
    }
  }
  return false;
}

function getDirectTextContent(el: HTMLElement): string {
  const parts: string[] = [];
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      parts.push(child.nodeValue ?? '');
    }
  }
  const joined = parts.join('').replace(/\s+/g, ' ').trim();
  if (joined) return joined;
  return (el.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function setNodeTextSafely(el: HTMLElement, nextText: string) {
  const textNodes = Array.from(el.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE);
  if (textNodes.length === 1 && el.children.length === 0) {
    if (textNodes[0].nodeValue !== nextText) {
      textNodes[0].nodeValue = nextText;
    }
    return;
  }
  if (el.children.length === 0) {
    if (el.textContent !== nextText) {
      el.textContent = nextText;
    }
    return;
  }
  const nonEmptyTextNodes = textNodes.filter((n) => (n.nodeValue ?? '').trim().length > 0);
  if (nonEmptyTextNodes.length >= 1) {
    nonEmptyTextNodes[0].nodeValue = nextText;
    for (let i = 1; i < nonEmptyTextNodes.length; i += 1) {
      nonEmptyTextNodes[i].nodeValue = '';
    }
  } else {
    el.textContent = nextText;
  }
}

function isInsideStudioUI(el: HTMLElement | null): boolean {
  return Boolean(el?.closest('[data-studio-ui="true"]'));
}

function isSelectableCard(el: HTMLElement): boolean {
  if (el.tagName.toLowerCase() !== 'div' && el.tagName.toLowerCase() !== 'article') return false;
  if (el.hasAttribute('data-studio-ui')) return false;
  if (el.id.startsWith('inv-sec-')) return false;
  if (el.classList.contains('pointer-events-none')) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width < 48 || rect.height < 28) return false;
  const cls = el.className;
  if (typeof cls !== 'string') return false;
  return (
    /rounded-(lg|xl|2xl|3xl|\[)/.test(cls) &&
    /(border|shadow|bg-|backdrop-)/.test(cls)
  );
}

/**
 * Assign deterministic data-studio-id attributes to every editable DOM node
 * across all sections of ANY Core theme without altering React's layout or DOM structure.
 */
function indexCoreThemeNodes(root: HTMLElement): Map<string, HTMLElement> {
  const map = new Map<string, HTMLElement>();
  const sectionEls = Array.from(root.querySelectorAll<HTMLElement>('[id^="inv-sec-"]'));

  for (const secEl of sectionEls) {
    const rawSec = secEl.id.replace('inv-sec-', '');
    if (!secEl.dataset.studioSec) {
      secEl.dataset.studioSec = rawSec;
    }
    const secNodeId = `sec::${rawSec}`;
    secEl.dataset.studioId = secNodeId;
    map.set(secNodeId, secEl);

    const counters: Record<string, number> = {};
    const nextId = (bucket: string) => {
      const idx = counters[bucket] ?? 0;
      counters[bucket] = idx + 1;
      return `${rawSec}::${bucket}::${idx}`;
    };

    const walker = secEl.querySelectorAll<HTMLElement>(
      'h1, h2, h3, h4, h5, p, blockquote, label, button, a, img, svg, span, article, div'
    );

    for (const el of walker) {
      if (isInsideStudioUI(el)) continue;
      // Avoid stealing elements inside a nested #inv-sec-* child
      const closestSec = el.closest<HTMLElement>('[id^="inv-sec-"]');
      if (closestSec && closestSec !== secEl) continue;

      const tag = el.tagName.toLowerCase();
      if (tag === 'svg') {
        const rect = el.getBoundingClientRect();
        // Skip tiny icons inside buttons/cards so the button or card remains the clean click target
        if (el.closest('button, a') && rect.width <= 28 && rect.height <= 28) continue;
        if (rect.width < 20 && rect.height < 20) continue;
        const id = nextId('svg');
        el.dataset.studioId = id;
        el.dataset.studioSec = rawSec;
        map.set(id, el);
        continue;
      }

      if (tag === 'img') {
        // Ignore full-bleed decorative texture backdrops so foreground cards/text are easy to click
        if (el.closest('[aria-hidden="true"]') || el.classList.contains('pointer-events-none')) continue;
        const id = nextId('img');
        el.dataset.studioId = id;
        el.dataset.studioSec = rawSec;
        map.set(id, el);
        continue;
      }

      if (tag === 'button' || tag === 'a') {
        const id = nextId(tag);
        el.dataset.studioId = id;
        el.dataset.studioSec = rawSec;
        map.set(id, el);
        continue;
      }

      if (
        tag === 'h1' ||
        tag === 'h2' ||
        tag === 'h3' ||
        tag === 'h4' ||
        tag === 'h5' ||
        tag === 'p' ||
        tag === 'blockquote' ||
        tag === 'label'
      ) {
        if (!el.textContent?.trim()) continue;
        const id = nextId(tag);
        el.dataset.studioId = id;
        el.dataset.studioSec = rawSec;
        map.set(id, el);
        continue;
      }

      if (tag === 'span') {
        if (el.closest('button, a, h1, h2, h3, h4, h5, p, blockquote, label')) continue;
        if (!hasDirectReadableText(el)) continue;
        // Skip 3D ambient particles or empty spacer spans
        if (el.className && typeof el.className === 'string' && el.className.includes('yc-3d-')) continue;
        const text = getDirectTextContent(el);
        if (!text) continue;
        const id = nextId('span');
        el.dataset.studioId = id;
        el.dataset.studioSec = rawSec;
        map.set(id, el);
        continue;
      }

      if (tag === 'div' || tag === 'article') {
        if (isSelectableCard(el)) {
          const id = nextId('card');
          el.dataset.studioId = id;
          el.dataset.studioSec = rawSec;
          map.set(id, el);
        }
      }
    }
  }

  return map;
}

function buildDescriptor(el: HTMLElement): LiveNodeDescriptor {
  const id = el.dataset.studioId || '';
  const rawSec = el.dataset.studioSec || 'hero';
  const sectionId = normalizeSectionId(rawSec);
  const tag = el.tagName.toLowerCase();
  const { kind, label } = el.id.startsWith('inv-sec-')
    ? { kind: 'section' as const, label: `Bagian ${getSectionLabel(rawSec)}` }
    : classifyElement(el);
  const cs = window.getComputedStyle(el);
  const origText =
    el.dataset.studioOrigText !== undefined
      ? el.dataset.studioOrigText
      : tag === 'img' || tag === 'svg'
      ? ''
      : getDirectTextContent(el);
  const origSrc =
    el.dataset.studioOrigSrc !== undefined
      ? el.dataset.studioOrigSrc
      : tag === 'img'
      ? (el as HTMLImageElement).getAttribute('src') || (el as HTMLImageElement).src || ''
      : '';
  const align = cs.textAlign === 'left' || cs.textAlign === 'right' ? cs.textAlign : 'center';
  return {
    id,
    sectionId,
    tag,
    kind,
    label: `${label} · ${getSectionLabel(rawSec)}`,
    origText,
    origSrc,
    computedFontSize: Math.round(parseFloat(cs.fontSize) || 14),
    computedColor: cs.color,
    computedBg: cs.backgroundColor,
    computedFontFamily: cs.fontFamily,
    computedTextAlign: align,
  };
}

function rememberOriginals(el: HTMLElement) {
  const tag = el.tagName.toLowerCase();
  if (el.dataset.studioOrigSaved === '1') return;
  el.dataset.studioOrigSaved = '1';
  if (tag === 'img') {
    el.dataset.studioOrigSrc = (el as HTMLImageElement).getAttribute('src') || '';
  } else if (tag !== 'svg') {
    el.dataset.studioOrigText = getDirectTextContent(el);
  }
  el.dataset.studioOrigColor = el.style.color || '';
  el.dataset.studioOrigBg = el.style.backgroundColor || '';
  el.dataset.studioOrigBorderColor = el.style.borderColor || '';
  el.dataset.studioOrigBorderWidth = el.style.borderWidth || '';
  el.dataset.studioOrigBorderStyle = el.style.borderStyle || '';
  el.dataset.studioOrigBorderRadius = el.style.borderRadius || '';
  el.dataset.studioOrigFontFamily = el.style.fontFamily || '';
  el.dataset.studioOrigFontSize = el.style.fontSize || '';
  el.dataset.studioOrigFontWeight = el.style.fontWeight || '';
  el.dataset.studioOrigFontStyle = el.style.fontStyle || '';
  el.dataset.studioOrigTextAlign = el.style.textAlign || '';
  el.dataset.studioOrigLetterSpacing = el.style.letterSpacing || '';
  el.dataset.studioOrigLineHeight = el.style.lineHeight || '';
  el.dataset.studioOrigPadding = el.style.padding || '';
  el.dataset.studioOrigOpacity = el.style.opacity || '';
  el.dataset.studioOrigDisplay = el.style.display || '';
  el.dataset.studioOrigBoxShadow = el.style.boxShadow || '';
  el.dataset.studioOrigTranslate = el.style.translate || '';
  el.dataset.studioOrigScale = el.style.scale || '';
  el.dataset.studioOrigRotate = el.style.rotate || '';
}

function resetElementToOriginal(el: HTMLElement) {
  if (el.dataset.studioOrigSaved !== '1') return;
  const tag = el.tagName.toLowerCase();
  if (tag === 'img' && el.dataset.studioOrigSrc !== undefined) {
    if ((el as HTMLImageElement).getAttribute('src') !== el.dataset.studioOrigSrc) {
      (el as HTMLImageElement).setAttribute('src', el.dataset.studioOrigSrc);
    }
  } else if (tag !== 'svg' && el.dataset.studioOrigText !== undefined) {
    setNodeTextSafely(el, el.dataset.studioOrigText);
  }
  el.style.color = el.dataset.studioOrigColor || '';
  el.style.backgroundColor = el.dataset.studioOrigBg || '';
  el.style.borderColor = el.dataset.studioOrigBorderColor || '';
  el.style.borderWidth = el.dataset.studioOrigBorderWidth || '';
  el.style.borderStyle = el.dataset.studioOrigBorderStyle || '';
  el.style.borderRadius = el.dataset.studioOrigBorderRadius || '';
  el.style.fontFamily = el.dataset.studioOrigFontFamily || '';
  el.style.fontSize = el.dataset.studioOrigFontSize || '';
  el.style.fontWeight = el.dataset.studioOrigFontWeight || '';
  el.style.fontStyle = el.dataset.studioOrigFontStyle || '';
  el.style.textAlign = el.dataset.studioOrigTextAlign || '';
  el.style.letterSpacing = el.dataset.studioOrigLetterSpacing || '';
  el.style.lineHeight = el.dataset.studioOrigLineHeight || '';
  el.style.padding = el.dataset.studioOrigPadding || '';
  el.style.opacity = el.dataset.studioOrigOpacity || '';
  el.style.display = el.dataset.studioOrigDisplay || '';
  el.style.boxShadow = el.dataset.studioOrigBoxShadow || '';
  el.style.translate = el.dataset.studioOrigTranslate || '';
  el.style.scale = el.dataset.studioOrigScale || '';
  el.style.rotate = el.dataset.studioOrigRotate || '';
  if (el.dataset.studioAnimApplied) {
    el.classList.remove(el.dataset.studioAnimApplied);
    delete el.dataset.studioAnimApplied;
  }
}

function applyOverrideToNode(
  el: HTMLElement,
  ov: LiveNodeOverride,
  studioInteractive: boolean
) {
  rememberOriginals(el);
  const tag = el.tagName.toLowerCase();

  if (ov.text !== undefined && tag !== 'img' && tag !== 'svg') {
    setNodeTextSafely(el, ov.text);
  }
  if (ov.imageUrl !== undefined && tag === 'img') {
    const img = el as HTMLImageElement;
    if (img.getAttribute('src') !== ov.imageUrl) {
      img.setAttribute('src', ov.imageUrl);
    }
  }

  el.style.color = ov.color !== undefined ? ov.color : (el.dataset.studioOrigColor || '');
  el.style.backgroundColor = ov.bgColor !== undefined ? ov.bgColor : (el.dataset.studioOrigBg || '');
  el.style.borderColor =
    ov.borderColor !== undefined ? ov.borderColor : (el.dataset.studioOrigBorderColor || '');
  if (ov.borderWidth !== undefined) {
    el.style.borderWidth = `${ov.borderWidth}px`;
    el.style.borderStyle = ov.borderWidth > 0 ? 'solid' : 'none';
  } else {
    el.style.borderWidth = el.dataset.studioOrigBorderWidth || '';
    el.style.borderStyle = el.dataset.studioOrigBorderStyle || '';
  }
  el.style.borderRadius =
    ov.borderRadius !== undefined
      ? `${ov.borderRadius}px`
      : (el.dataset.studioOrigBorderRadius || '');
  el.style.fontFamily =
    ov.fontFamily !== undefined ? ov.fontFamily : (el.dataset.studioOrigFontFamily || '');
  el.style.fontSize =
    ov.fontSize !== undefined ? `${ov.fontSize}px` : (el.dataset.studioOrigFontSize || '');
  el.style.fontWeight =
    ov.fontWeight !== undefined ? ov.fontWeight : (el.dataset.studioOrigFontWeight || '');
  el.style.fontStyle =
    ov.italic !== undefined
      ? ov.italic
        ? 'italic'
        : 'normal'
      : (el.dataset.studioOrigFontStyle || '');
  el.style.textAlign =
    ov.textAlign !== undefined ? ov.textAlign : (el.dataset.studioOrigTextAlign || '');
  el.style.letterSpacing =
    ov.letterSpacing !== undefined
      ? `${ov.letterSpacing}em`
      : (el.dataset.studioOrigLetterSpacing || '');
  el.style.lineHeight =
    ov.lineHeight !== undefined ? String(ov.lineHeight) : (el.dataset.studioOrigLineHeight || '');
  el.style.padding =
    ov.padding !== undefined ? `${ov.padding}px` : (el.dataset.studioOrigPadding || '');
  el.style.boxShadow =
    ov.boxShadow !== undefined ? ov.boxShadow : (el.dataset.studioOrigBoxShadow || '');

  // Use CSS individual transform properties so Tailwind/reveal animations never conflict
  el.style.translate =
    ov.x || ov.y ? `${ov.x ?? 0}px ${ov.y ?? 0}px` : (el.dataset.studioOrigTranslate || '');
  el.style.scale =
    ov.scale !== undefined && ov.scale !== 1 ? String(ov.scale) : (el.dataset.studioOrigScale || '');
  el.style.rotate =
    ov.rotation !== undefined && ov.rotation !== 0
      ? `${ov.rotation}deg`
      : (el.dataset.studioOrigRotate || '');

  if (ov.hidden) {
    if (studioInteractive) {
      el.style.display = el.dataset.studioOrigDisplay || '';
      el.style.opacity = '0.18';
      el.style.outline = '1px dashed rgba(244, 63, 94, 0.8)';
    } else {
      el.style.display = 'none';
    }
  } else {
    el.style.display = el.dataset.studioOrigDisplay || '';
    el.style.opacity =
      ov.opacity !== undefined ? String(ov.opacity) : (el.dataset.studioOrigOpacity || '');
    el.style.outline = '';
  }

  // Animation class
  if (el.dataset.studioAnimApplied) {
    el.classList.remove(el.dataset.studioAnimApplied);
    delete el.dataset.studioAnimApplied;
  }
  if (ov.animation && ov.animation !== 'none') {
    const cls = `yc-el-anim-${ov.animation}`;
    el.classList.add(cls);
    el.dataset.studioAnimApplied = cls;
  }
}

const EMPTY_CUSTOM: NonNullable<ThemeTemplate['customDesign']> = {};
const EMPTY_LIVE_OVERRIDES: Record<string, LiveNodeOverride> = {};
const EMPTY_SECTION_OVERRIDES: NonNullable<NonNullable<ThemeTemplate['customDesign']>['sections']> = {};
const EMPTY_CANVAS_ELEMENTS: CustomCanvasElement[] = [];

export const LiveCoreThemeEditor: React.FC<LiveCoreThemeEditorProps> = ({
  theme,
  invitation,
  guestName = 'Tamu Undangan',
  embedded = false,
  studioInteractive = false,
  externalCoverOpen,
  selectedNodeId = '',
  selectedElementId = '',
  inlineEditingNodeId = '',
  inlineEditingElementId = '',
  onSelectLiveNode,
  onUpdateLiveNode,
  onNodeDoubleClick,
  onInlineCommit,
  onInlineCancel,
  onSelectElement,
  onUpdateElement,
  onElementDoubleClick,
  onElementInlineCommit,
  onElementInlineCancel,
  onSelectCustomPage,
  children,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const nodeMapRef = useRef<Map<string, HTMLElement>>(new Map());
  const isApplyingRef = useRef(false);
  const [hoverInfo, setHoverInfo] = useState<{
    rect: { left: number; top: number; width: number; height: number };
    label: string;
  } | null>(null);
  const [selectedRect, setSelectedRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    rotation: number;
  } | null>(null);
  const [inlineDraft, setInlineDraft] = useState('');
  const inlineInputRef = useRef<HTMLTextAreaElement | null>(null);
  const [portalTargets, setPortalTargets] = useState<Record<string, HTMLElement>>({});
  const portalTargetsRef = useRef<Record<string, HTMLElement>>({});
  const [customPageAnchor, setCustomPageAnchor] = useState<HTMLElement | null>(null);
  const customPageAnchorRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<{
    kind: 'move-node' | 'handle-node' | 'move-el' | 'handle-el';
    targetId: string;
    handle?: CanvasHandleType;
    startClientX: number;
    startClientY: number;
    centerClientX: number;
    centerClientY: number;
    startX: number;
    startY: number;
    startScale: number;
    startFontSize: number;
    startWidth: number;
    startHeight: number;
    startRotation: number;
    snapshotTaken: boolean;
  } | null>(null);

  const custom = theme.customDesign ?? EMPTY_CUSTOM;
  const liveOverrides = custom.liveOverrides ?? EMPTY_LIVE_OVERRIDES;
  const sectionOverrides = custom.sections ?? EMPTY_SECTION_OVERRIDES;
  const canvasElements = custom.canvasElements ?? EMPTY_CANVAS_ELEMENTS;
  const liveOverridesRef = useRef(liveOverrides);
  liveOverridesRef.current = liveOverrides;
  const customPages = useMemo(
    () => (custom.customPages ?? []).filter((cp) => !cp.hidden),
    [custom.customPages]
  );

  // Scoped CSS string for global whole-theme overrides (fonts, colors, cards, radius, ornaments)
  const scopedStyleCss = useMemo(() => {
    const rules: string[] = [];
    const scope = `[data-live-core-scope="${theme.id}"]`;

    if (custom.globalFontFamily) {
      rules.push(
        `${scope}, ${scope} h1, ${scope} h2, ${scope} h3, ${scope} h4, ${scope} h5, ${scope} p, ${scope} blockquote, ${scope} button, ${scope} a, ${scope} span { font-family: ${custom.globalFontFamily} !important; }`
      );
    }
    if (custom.globalBgColor) {
      rules.push(`${scope} > div { background-color: ${custom.globalBgColor} !important; }`);
    }
    if (custom.globalTextColor) {
      rules.push(
        `${scope} h1, ${scope} h2, ${scope} h3, ${scope} h4, ${scope} h5, ${scope} blockquote { color: ${custom.globalTextColor} !important; }`
      );
    }
    if (custom.globalMutedColor) {
      rules.push(`${scope} p { color: ${custom.globalMutedColor}; }`);
    }
    if (custom.globalCardBg) {
      rules.push(
        `${scope} [class*="rounded-2xl"], ${scope} [class*="rounded-3xl"], ${scope} [class*="rounded-[2"], ${scope} [class*="rounded-[3"] { background-color: ${custom.globalCardBg} !important; }`
      );
    }
    if (custom.globalCardBorder) {
      rules.push(
        `${scope} [class*="rounded-2xl"], ${scope} [class*="rounded-3xl"], ${scope} [class*="rounded-[2"], ${scope} [class*="rounded-[3"] { border-color: ${custom.globalCardBorder} !important; }`
      );
    }
    if (typeof custom.globalBorderRadius === 'number') {
      rules.push(
        `${scope} [class*="rounded-2xl"], ${scope} [class*="rounded-3xl"], ${scope} [class*="rounded-[2"], ${scope} [class*="rounded-[3"] { border-radius: ${custom.globalBorderRadius}px !important; }`
      );
    }
    if (custom.hideAllOrnaments) {
      rules.push(
        `${scope} svg[aria-hidden="true"]:not([class*="lucide"]) { opacity: 0 !important; pointer-events: none !important; }`
      );
    }

    // Section-level overrides (bgColor, bgImageUrl, textColor, mutedColor, accentColor, hidden, hideOrnaments)
    for (const [secId, secOv] of Object.entries(sectionOverrides)) {
      if (!secOv) continue;
      const sel = `${scope} #inv-sec-${secId}`;
      if (secOv.hidden && !studioInteractive) {
        rules.push(`${sel} { display: none !important; }`);
      } else if (secOv.hidden && studioInteractive) {
        rules.push(`${sel} { opacity: 0.22 !important; outline: 2px dashed rgba(244,63,94,0.8) !important; }`);
      }
      if (secOv.bgColor) {
        rules.push(`${sel} { background-color: ${secOv.bgColor} !important; }`);
      }
      if (secOv.hideBgImage) {
        rules.push(`${sel} > div[aria-hidden="true"] img { opacity: 0 !important; }`);
      }
      if (secOv.bgImageUrl) {
        rules.push(
          `${sel} { background-image: url("${secOv.bgImageUrl.replace(/"/g, '\\"')}") !important; background-size: cover !important; background-position: center !important; }`
        );
      }
      if (secOv.textColor) {
        rules.push(
          `${sel} h1, ${sel} h2, ${sel} h3, ${sel} h4, ${sel} p, ${sel} blockquote { color: ${secOv.textColor} !important; }`
        );
      }
      if (secOv.mutedColor) {
        rules.push(`${sel} p { color: ${secOv.mutedColor} !important; }`);
      }
      if (secOv.hideOrnaments) {
        rules.push(
          `${sel} svg[aria-hidden="true"]:not([class*="lucide"]) { opacity: 0 !important; pointer-events: none !important; }`
        );
      }
    }

    return rules.join('\n');
  }, [theme.id, custom, sectionOverrides, studioInteractive]);

  // Index nodes & apply liveOverrides to the real Core theme DOM
  const syncDomOverrides = useCallback(() => {
    const root = rootRef.current;
    if (!root || isApplyingRef.current) return;
    isApplyingRef.current = true;
    try {
      const map = indexCoreThemeNodes(root);
      nodeMapRef.current = map;

      // Reset previously modified nodes that no longer have an override
      for (const [id, el] of map.entries()) {
        const ov = liveOverrides[id];
        if (ov) {
          applyOverrideToNode(el, ov, studioInteractive);
        } else if (el.dataset.studioOrigSaved === '1') {
          resetElementToOriginal(el);
        }
      }

      // Collect portal targets for sections that have free canvasElements
      const nextTargets: Record<string, HTMLElement> = {};
      for (const secEl of Array.from(root.querySelectorAll<HTMLElement>('[id^="inv-sec-"]'))) {
        const rawSec = secEl.id.replace('inv-sec-', '');
        if (canvasElements.some((ce) => ce.sectionId === rawSec && !ce.hidden)) {
          if (window.getComputedStyle(secEl).position === 'static') {
            secEl.style.position = 'relative';
          }
          nextTargets[rawSec] = secEl;
        }
      }
      const prevTargets = portalTargetsRef.current;
      const prevKeys = Object.keys(prevTargets).sort().join(',');
      const nextKeys = Object.keys(nextTargets).sort().join(',');
      const targetsChanged =
        prevKeys !== nextKeys ||
        Object.keys(nextTargets).some((k) => prevTargets[k] !== nextTargets[k]);
      if (targetsChanged) {
        portalTargetsRef.current = nextTargets;
        setPortalTargets(nextTargets);
      }

      // Custom feature pages anchor (insert right before footer inside the theme scroll body)
      const footerEl = root.querySelector<HTMLElement>('#inv-sec-footer');
      const nextAnchor = footerEl?.parentElement ?? null;
      if (customPageAnchorRef.current !== nextAnchor) {
        customPageAnchorRef.current = nextAnchor;
        setCustomPageAnchor(nextAnchor);
      }
    } finally {
      isApplyingRef.current = false;
    }
  }, [liveOverrides, canvasElements, studioInteractive]);

  useLayoutEffect(() => {
    syncDomOverrides();
  }, [syncDomOverrides, externalCoverOpen, theme.id, invitation.slug]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    // Re-sync after cover 3D swing animation or lazy sections settle
    const t1 = window.setTimeout(syncDomOverrides, 180);
    const t2 = window.setTimeout(syncDomOverrides, 800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [syncDomOverrides, externalCoverOpen]);

  // Measure selected element bounding box relative to rootRef
  const measureSelected = useCallback(() => {
    const root = rootRef.current;
    if (!root || !selectedNodeId || !studioInteractive) {
      setSelectedRect((prev) => (prev === null ? prev : null));
      return;
    }
    const target = nodeMapRef.current.get(selectedNodeId);
    if (!target || !root.contains(target)) {
      setSelectedRect((prev) => (prev === null ? prev : null));
      return;
    }
    const rootRect = root.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    if (targetRect.width === 0 && targetRect.height === 0) {
      setSelectedRect((prev) => (prev === null ? prev : null));
      return;
    }
    const scaleX = root.offsetWidth > 0 ? rootRect.width / root.offsetWidth : 1;
    const scaleY = root.offsetHeight > 0 ? rootRect.height / root.offsetHeight : 1;
    const ov = liveOverridesRef.current[selectedNodeId];
    const next = {
      left: (targetRect.left - rootRect.left) / scaleX,
      top: (targetRect.top - rootRect.top) / scaleY,
      width: targetRect.width / scaleX,
      height: targetRect.height / scaleY,
      rotation: ov?.rotation ?? 0,
    };
    setSelectedRect((prev) => {
      if (
        prev &&
        Math.abs(prev.left - next.left) < 0.5 &&
        Math.abs(prev.top - next.top) < 0.5 &&
        Math.abs(prev.width - next.width) < 0.5 &&
        Math.abs(prev.height - next.height) < 0.5 &&
        prev.rotation === next.rotation
      ) {
        return prev;
      }
      return next;
    });
  }, [selectedNodeId, studioInteractive]);

  useEffect(() => {
    measureSelected();
    if (!studioInteractive || !selectedNodeId) return;
    const root = rootRef.current;
    if (!root) return;
    const onScrollOrResize = () => measureSelected();
    root.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    const raf = window.setInterval(measureSelected, 120);
    return () => {
      root.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
      window.clearInterval(raf);
    };
  }, [measureSelected, studioInteractive, selectedNodeId, externalCoverOpen]);

  // Populate inline text draft whenever inlineEditingNodeId opens
  useEffect(() => {
    if (!inlineEditingNodeId) return;
    const target = nodeMapRef.current.get(inlineEditingNodeId);
    const ov = liveOverridesRef.current[inlineEditingNodeId];
    const currentText =
      ov?.text !== undefined ? ov.text : target ? getDirectTextContent(target) : '';
    setInlineDraft(currentText);
    const t = window.setTimeout(() => {
      inlineInputRef.current?.focus();
      inlineInputRef.current?.select();
    }, 30);
    return () => window.clearTimeout(t);
  }, [inlineEditingNodeId]);

  // Pointer drag / resize / rotate inside window so dragging outside phone never drops
  useEffect(() => {
    if (!studioInteractive) return;
    const onMove = (e: PointerEvent) => {
      const dr = dragRef.current;
      if (!dr) return;
      const root = rootRef.current;
      const zoomFactor =
        root && root.offsetWidth > 0
          ? root.getBoundingClientRect().width / root.offsetWidth
          : 1;

      if (dr.kind === 'move-node') {
        const dx = Math.round((e.clientX - dr.startClientX) / zoomFactor);
        const dy = Math.round((e.clientY - dr.startClientY) / zoomFactor);
        onUpdateLiveNode?.(
          dr.targetId,
          { x: dr.startX + dx, y: dr.startY + dy },
          !dr.snapshotTaken
        );
        dr.snapshotTaken = true;
        return;
      }

      if (dr.kind === 'handle-node') {
        if (dr.handle === 'rotate') {
          const angleRad = Math.atan2(e.clientY - dr.centerClientY, e.clientX - dr.centerClientX);
          let deg = Math.round((angleRad * 180) / Math.PI + 90);
          if (deg > 180) deg -= 360;
          if (deg < -180) deg += 360;
          for (const snap of [0, 90, -90, 180, -180]) {
            if (Math.abs(deg - snap) <= 5) deg = snap;
          }
          onUpdateLiveNode?.(dr.targetId, { rotation: deg }, !dr.snapshotTaken);
          dr.snapshotTaken = true;
          return;
        }
        const target = nodeMapRef.current.get(dr.targetId);
        const isText =
          target &&
          ['h1', 'h2', 'h3', 'h4', 'h5', 'p', 'blockquote', 'span', 'label'].includes(
            target.tagName.toLowerCase()
          );
        const signX = dr.handle?.includes('w') ? -1 : 1;
        const signY = dr.handle?.includes('n') ? -1 : 1;
        const delta =
          ((e.clientX - dr.startClientX) * signX + (e.clientY - dr.startClientY) * signY) /
          (2 * zoomFactor);
        if (isText) {
          const nextSize = Math.max(10, Math.min(96, Math.round(dr.startFontSize + delta * 0.25)));
          onUpdateLiveNode?.(dr.targetId, { fontSize: nextSize }, !dr.snapshotTaken);
        } else {
          const nextScale = Math.max(0.3, Math.min(2.4, Number((dr.startScale + delta * 0.006).toFixed(2))));
          onUpdateLiveNode?.(dr.targetId, { scale: nextScale }, !dr.snapshotTaken);
        }
        dr.snapshotTaken = true;
        return;
      }

      if (dr.kind === 'move-el') {
        const dx = (e.clientX - dr.startClientX) / zoomFactor;
        const dy = (e.clientY - dr.startClientY) / zoomFactor;
        onUpdateElement?.(
          dr.targetId,
          { x: Math.round(dr.startX + dx), y: Math.round(dr.startY + dy) },
          !dr.snapshotTaken
        );
        dr.snapshotTaken = true;
        return;
      }

      if (dr.kind === 'handle-el') {
        if (dr.handle === 'rotate') {
          const angleRad = Math.atan2(e.clientY - dr.centerClientY, e.clientX - dr.centerClientX);
          let deg = Math.round((angleRad * 180) / Math.PI + 90);
          if (deg > 180) deg -= 360;
          if (deg < -180) deg += 360;
          for (const snap of [0, 90, -90, 180, -180]) {
            if (Math.abs(deg - snap) <= 5) deg = snap;
          }
          onUpdateElement?.(dr.targetId, { rotation: deg }, !dr.snapshotTaken);
          dr.snapshotTaken = true;
          return;
        }
        const signX = dr.handle?.includes('w') ? -1 : 1;
        const signY = dr.handle?.includes('n') ? -1 : 1;
        const dx = ((e.clientX - dr.startClientX) * signX) / zoomFactor;
        const dy = ((e.clientY - dr.startClientY) * signY) / zoomFactor;
        onUpdateElement?.(
          dr.targetId,
          {
            width: Math.max(40, Math.round(dr.startWidth + dx)),
            height: Math.max(28, Math.round(dr.startHeight + dy)),
          },
          !dr.snapshotTaken
        );
        dr.snapshotTaken = true;
      }
    };

    const onUp = () => {
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [studioInteractive, onUpdateLiveNode, onUpdateElement]);

  const findStudioTarget = (raw: EventTarget | null): HTMLElement | null => {
    const start = raw instanceof HTMLElement ? raw : null;
    if (!start || isInsideStudioUI(start)) return null;
    return start.closest<HTMLElement>('[data-studio-id]');
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!studioInteractive || dragRef.current) return;
    const root = rootRef.current;
    if (!root) return;
    const el = findStudioTarget(e.target);
    if (!el || el.dataset.studioId === selectedNodeId) {
      setHoverInfo(null);
      return;
    }
    const rootRect = root.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const scaleX = root.offsetWidth > 0 ? rootRect.width / root.offsetWidth : 1;
    const scaleY = root.offsetHeight > 0 ? rootRect.height / root.offsetHeight : 1;
    const desc = buildDescriptor(el);
    setHoverInfo({
      rect: {
        left: (r.left - rootRect.left) / scaleX,
        top: (r.top - rootRect.top) / scaleY,
        width: r.width / scaleX,
        height: r.height / scaleY,
      },
      label: desc.label,
    });
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!studioInteractive) return;
    const raw = e.target as HTMLElement | null;
    if (isInsideStudioUI(raw)) return;
    // Allow clicking "Buka Undangan" cover button ONLY if it already is selected, otherwise allow selection & open via floating bar
    const el = findStudioTarget(raw);
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    const desc = buildDescriptor(el);
    onSelectLiveNode?.(desc);
  };

  const handleDoubleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!studioInteractive) return;
    const raw = e.target as HTMLElement | null;
    if (isInsideStudioUI(raw)) return;
    const el = findStudioTarget(raw);
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    const desc = buildDescriptor(el);
    onNodeDoubleClick?.(desc);
  };

  const startNodeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!studioInteractive || !selectedNodeId) return;
    e.stopPropagation();
    const ov = liveOverrides[selectedNodeId] ?? {};
    dragRef.current = {
      kind: 'move-node',
      targetId: selectedNodeId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      centerClientX: e.clientX,
      centerClientY: e.clientY,
      startX: ov.x ?? 0,
      startY: ov.y ?? 0,
      startScale: ov.scale ?? 1,
      startFontSize: ov.fontSize ?? 18,
      startWidth: selectedRect?.width ?? 140,
      startHeight: selectedRect?.height ?? 60,
      startRotation: ov.rotation ?? 0,
      snapshotTaken: false,
    };
  };

  const startNodeHandle = (handle: CanvasHandleType, e: React.PointerEvent<HTMLDivElement>) => {
    if (!studioInteractive || !selectedNodeId || !selectedRect) return;
    e.stopPropagation();
    const target = nodeMapRef.current.get(selectedNodeId);
    const ov = liveOverrides[selectedNodeId] ?? {};
    const r = target?.getBoundingClientRect();
    const cs = target ? window.getComputedStyle(target) : null;
    dragRef.current = {
      kind: 'handle-node',
      targetId: selectedNodeId,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      centerClientX: r ? r.left + r.width / 2 : e.clientX,
      centerClientY: r ? r.top + r.height / 2 : e.clientY,
      startX: ov.x ?? 0,
      startY: ov.y ?? 0,
      startScale: ov.scale ?? 1,
      startFontSize: ov.fontSize ?? (cs ? Math.round(parseFloat(cs.fontSize) || 18) : 18),
      startWidth: selectedRect.width,
      startHeight: selectedRect.height,
      startRotation: ov.rotation ?? 0,
      snapshotTaken: false,
    };
  };

  const customPagesContainer = useMemo(() => {
    if (!customPageAnchor || customPages.length === 0) return null;
    const footerEl = customPageAnchor.querySelector<HTMLElement>('#inv-sec-footer');
    let host = customPageAnchor.querySelector<HTMLElement>('[data-live-custom-pages="1"]');
    if (!host) {
      host = document.createElement('div');
      host.dataset.liveCustomPages = '1';
      host.className = 'w-full space-y-6 py-4';
      if (footerEl) {
        customPageAnchor.insertBefore(host, footerEl);
      } else {
        customPageAnchor.appendChild(host);
      }
    }
    return host;
  }, [customPageAnchor, customPages.length]);

  // Clean up injected custom pages host if all custom pages are removed
  useEffect(() => {
    if (customPages.length > 0 || !customPageAnchor) return;
    const host = customPageAnchor.querySelector('[data-live-custom-pages="1"]');
    if (host) host.remove();
  }, [customPages.length, customPageAnchor]);

  return (
    <div
      ref={rootRef}
      data-live-core-scope={theme.id}
      className={`relative w-full h-full ${embedded ? '' : 'min-h-[100dvh]'}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoverInfo(null)}
      onClickCapture={handleClickCapture}
      onDoubleClickCapture={handleDoubleClickCapture}
    >
      {scopedStyleCss && <style>{scopedStyleCss}</style>}

      {children}

      {/* Portal free Canvas Elements directly onto their matching sections in the REAL Core theme */}
      {Object.entries(portalTargets).map(([secId, targetEl]) => {
        const els = canvasElements.filter((ce) => ce.sectionId === secId && !ce.hidden);
        if (els.length === 0) return null;
        return createPortal(
          <div
            data-studio-ui="true"
            className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
          >
            {els.map((el) => (
              <CanvasElementNode
                key={el.id}
                el={el}
                fallbackTextColor={theme.palette.text}
                fallbackAccentColor={theme.palette.accent}
                interactive={studioInteractive}
                isSelected={studioInteractive && el.id === selectedElementId}
                isInlineEditing={studioInteractive && el.id === inlineEditingElementId}
                showHandles={studioInteractive}
                triggerOnView={!studioInteractive && secId !== 'cover'}
                invitation={invitation}
                theme={theme}
                guestName={guestName}
                onPointerDown={
                  studioInteractive
                    ? (e) => {
                        e.stopPropagation();
                        onSelectElement?.(el);
                        dragRef.current = {
                          kind: 'move-el',
                          targetId: el.id,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          centerClientX: e.clientX,
                          centerClientY: e.clientY,
                          startX: el.x,
                          startY: el.y,
                          startScale: 1,
                          startFontSize: el.fontSize ?? 18,
                          startWidth: el.width ?? 160,
                          startHeight: el.height ?? 140,
                          startRotation: el.rotation ?? 0,
                          snapshotTaken: false,
                        };
                      }
                    : undefined
                }
                onDoubleClick={
                  studioInteractive ? () => onElementDoubleClick?.(el) : undefined
                }
                onInlineCommit={
                  studioInteractive
                    ? (next) => onElementInlineCommit?.(el.id, next)
                    : undefined
                }
                onInlineCancel={studioInteractive ? onElementInlineCancel : undefined}
                onHandlePointerDown={
                  studioInteractive
                    ? (handle, e) => {
                        e.stopPropagation();
                        const parentRect = (e.currentTarget as HTMLElement).parentElement?.getBoundingClientRect();
                        dragRef.current = {
                          kind: 'handle-el',
                          targetId: el.id,
                          handle,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          centerClientX: parentRect
                            ? parentRect.left + parentRect.width / 2
                            : e.clientX,
                          centerClientY: parentRect
                            ? parentRect.top + parentRect.height / 2
                            : e.clientY,
                          startX: el.x,
                          startY: el.y,
                          startScale: 1,
                          startFontSize: el.fontSize ?? 18,
                          startWidth: el.width ?? 160,
                          startHeight: el.height ?? 140,
                          startRotation: el.rotation ?? 0,
                          snapshotTaken: false,
                        };
                      }
                    : undefined
                }
              />
            ))}
          </div>,
          targetEl
        );
      })}

      {/* Portal Custom Feature Pages seamlessly inside the real theme body */}
      {customPagesContainer &&
        createPortal(
          <div className="space-y-6 w-full">
            {customPages.map((cp) => (
              <div
                key={cp.id}
                id={`inv-sec-${cp.id}`}
                onClick={
                  studioInteractive
                    ? (e) => {
                        e.stopPropagation();
                        onSelectCustomPage?.(cp.id);
                      }
                    : undefined
                }
                className={studioInteractive ? 'cursor-pointer hover:ring-2 hover:ring-[#00c4cc]/60 rounded-2xl transition' : ''}
              >
                <CustomFeaturePageView
                  page={cp}
                  invitation={invitation}
                  theme={theme}
                  guestName={guestName}
                  embedded
                  interactiveCanvas={false}
                />
              </div>
            ))}
          </div>,
          customPagesContainer
        )}

      {/* Calm Hover Highlight Overlay */}
      {studioInteractive && hoverInfo && !inlineEditingNodeId && (
        <div
          data-studio-ui="true"
          className="pointer-events-none absolute z-[60] border border-[#00c4cc]/70 rounded-[4px]"
          style={{
            left: `${hoverInfo.rect.left}px`,
            top: `${hoverInfo.rect.top}px`,
            width: `${Math.max(12, hoverInfo.rect.width)}px`,
            height: `${Math.max(12, hoverInfo.rect.height)}px`,
          }}
        />
      )}

      {/* Canva-Style Active Selection Bounding Box with Move, 4-Corner Resize & Rotate Handles */}
      {studioInteractive && selectedRect && !inlineEditingNodeId && (
        <div
          data-studio-ui="true"
          onPointerDown={startNodeMove}
          onDoubleClick={(e) => {
            e.stopPropagation();
            const target = nodeMapRef.current.get(selectedNodeId);
            if (target) onNodeDoubleClick?.(buildDescriptor(target));
          }}
          className="absolute z-[70] border-2 border-[#00c4cc] rounded-[3px] cursor-move bg-[#00c4cc]/[0.04]"
          style={{
            left: `${selectedRect.left}px`,
            top: `${selectedRect.top}px`,
            width: `${Math.max(20, selectedRect.width)}px`,
            height: `${Math.max(20, selectedRect.height)}px`,
          }}
        >
          <span className="pointer-events-none absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-[#0e1318] border border-[#00c4cc] text-[#6df0f6] text-[9px] font-bold whitespace-nowrap shadow">
            {nodeMapRef.current.get(selectedNodeId)
              ? buildDescriptor(nodeMapRef.current.get(selectedNodeId)!).label
              : 'Elemen'}
          </span>
          <CornerAndRotateHandles
            onHandlePointerDown={(handle, e) => startNodeHandle(handle, e)}
          />
        </div>
      )}

      {/* Inline Floating Text Editor Directly Over Selected Text Element */}
      {studioInteractive && selectedRect && inlineEditingNodeId && (
        <div
          data-studio-ui="true"
          className="absolute z-[85] rounded-xl bg-[#0e1318]/95 border-2 border-[#00c4cc] p-2 shadow-2xl"
          style={{
            left: `${Math.max(8, Math.min(selectedRect.left, (rootRef.current?.offsetWidth ?? 390) - 248))}px`,
            top: `${Math.max(8, selectedRect.top)}px`,
            width: `${Math.max(220, Math.min(selectedRect.width + 24, 340))}px`,
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <textarea
            ref={inlineInputRef}
            rows={Math.min(5, Math.max(2, Math.ceil(inlineDraft.length / 28)))}
            value={inlineDraft}
            onChange={(e) => setInlineDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onInlineCancel?.();
              } else if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onInlineCommit?.(inlineEditingNodeId, inlineDraft);
              }
            }}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[#1a1f27] border border-[#343b48] text-xs text-white focus:outline-none focus:border-[#00c4cc] resize-none"
          />
          <div className="flex items-center justify-between gap-2 pt-1.5 text-[9.5px] text-[#9be7ec]">
            <span>Enter simpan · Esc batal</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onInlineCancel?.()}
                className="px-2 py-0.5 rounded bg-[#252b35] text-white cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => onInlineCommit?.(inlineEditingNodeId, inlineDraft)}
                className="px-2 py-0.5 rounded bg-[#00c4cc] text-[#0e1318] font-bold cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
