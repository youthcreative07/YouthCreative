import React, { useEffect, useRef, useState } from 'react';
import { CalendarPlus, Check, ChevronDown, Copy, Gift, Heart, Instagram, MailOpen, MapPin, QrCode, Send } from 'lucide-react';
import { resolveInvitationFeatures } from '../lib/invitationFeatures';
import { formatIndonesianDate, formatShortDate } from '../lib/storage';
import { getDefaultThemeStationery } from '../lib/themeStationery';
import type { CanvasSectionId, Invitation, ThemeTemplate } from '../types';
import {
  AnimatedLayerStack,
  CornerAndRotateHandles,
  getAnimationLayersKey,
  getBlockTransformStyle,
  getBlockTypographyStyle,
  resolveAnimationLayers,
  SECTION_BLOCKS_META,
  type CanvasHandleType,
} from './CanvasElementRenderer';

const InlineBlockTextEditor: React.FC<{
  initialValue: string;
  onCommit: (next: string) => void;
  onCancel: () => void;
}> = ({ initialValue, onCommit, onCancel }) => {
  const [val, setVal] = useState(initialValue);
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setVal(initialValue);
  }, [initialValue]);

  useEffect(() => {
    if (ref.current) {
      ref.current.focus();
      ref.current.select();
    }
  }, []);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      className="relative z-50 min-w-[180px] rounded-xl bg-[#0e1318]/92 border-2 border-[#00c4cc] p-2 shadow-2xl text-left"
    >
      <textarea
        ref={ref}
        rows={Math.min(5, Math.max(2, val.split('\n').length))}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onBlur={() => onCommit(val)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onCancel();
          } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || !val.includes('\n'))) {
            if (!e.shiftKey) {
              e.preventDefault();
              onCommit(val);
            }
          }
        }}
        className="w-full px-2 py-1.5 rounded-lg bg-[#1a1f27] border border-[#343b48] text-xs text-white focus:outline-none focus:border-[#00c4cc] resize-none"
      />
      <div className="flex items-center justify-between gap-2 pt-1.5 text-[9.5px] text-[#9ff3f7]">
        <span>Enter simpan · Shift+Enter baris · Esc batal</span>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            onCommit(val);
          }}
          className="px-2 py-0.5 rounded bg-[#00c4cc] text-[#0e1318] font-bold cursor-pointer"
        >
          Simpan
        </button>
      </div>
    </div>
  );
};

interface CanvasSectionPreviewProps {
  sectionId: CanvasSectionId;
  theme: ThemeTemplate;
  invitation: Invitation | null;
  interactive?: boolean;
  selectedBlockId?: string;
  inlineEditingBlockId?: string;
  inlineInitialText?: string;
  animReplayKey?: number;
  onBlockPointerDown?: (blockId: string, e: React.PointerEvent<HTMLDivElement>) => void;
  onBlockDoubleClick?: (blockId: string, e: React.MouseEvent<HTMLDivElement>) => void;
  onBlockInlineCommit?: (blockId: string, nextText: string) => void;
  onBlockInlineCancel?: () => void;
  onBlockHandlePointerDown?: (
    blockId: string,
    handle: CanvasHandleType,
    e: React.PointerEvent<HTMLDivElement>
  ) => void;
}

export const CanvasSectionPreview: React.FC<CanvasSectionPreviewProps> = ({
  sectionId,
  theme,
  invitation,
  interactive = false,
  selectedBlockId = '',
  inlineEditingBlockId = '',
  inlineInitialText = '',
  animReplayKey = 0,
  onBlockPointerDown,
  onBlockDoubleClick,
  onBlockInlineCommit,
  onBlockInlineCancel,
  onBlockHandlePointerDown,
}) => {
  const p = theme.palette;
  const custom = theme.customDesign ?? {};
  const feat = resolveInvitationFeatures(invitation);
  const defaultSt = getDefaultThemeStationery(theme);
  const sec = custom.sections?.[sectionId] ?? {};
  const blocks = sec.blocks ?? {};
  const blockLabels = new Map(SECTION_BLOCKS_META[sectionId].map((b) => [b.id, b.label]));

  const blk = (id: string) => blocks[id];
  const blkTypo = (id: string) => getBlockTypographyStyle(blocks[id]);
  const blkSurf = (id: string, defaultBg?: string, defaultBorder?: string): React.CSSProperties => {
    const t = blocks[id];
    const hasCustomSurface = Boolean(t?.bgColor || t?.borderColor || typeof t?.borderRadius === 'number');
    return {
      ...(t?.bgColor ? { backgroundColor: t.bgColor } : defaultBg ? { backgroundColor: defaultBg } : {}),
      ...(t?.borderColor ? { borderColor: t.borderColor } : defaultBorder ? { borderColor: defaultBorder } : {}),
      ...(t?.borderColor && !defaultBorder ? { borderWidth: '1px', borderStyle: 'solid' } : {}),
      ...(typeof t?.borderRadius === 'number' ? { borderRadius: `${t.borderRadius}px` } : {}),
      ...(hasCustomSurface && !defaultBg ? { padding: '6px 10px' } : {}),
    };
  };

  const isBlank = Boolean(custom.blankBackdrop);
  const showOrnaments = !(custom.hideAllOrnaments || sec.hideOrnaments);
  const hasExplicitRemovedBg = Boolean(sec.hideBgImage);
  const backdropSrc = hasExplicitRemovedBg
    ? ''
    : sec.bgImageUrl?.trim() || custom.backdropImageUrl?.trim() || (isBlank ? '' : defaultSt.backdropImg);
  const pavilionSrc =
    custom.pavilionImageUrl !== undefined
      ? custom.pavilionImageUrl.trim() || undefined
      : isBlank
        ? undefined
        : defaultSt.pavilionImg;
  const coverEyebrow = sec.eyebrow?.trim() || custom.coverEyebrow?.trim() || defaultSt.coverEyebrow;
  const frameStyle = custom.portraitFrameStyle || defaultSt.portraitFrameStyle;
  const btnRounded = custom.coverButtonRounded || defaultSt.coverButtonRounded;
  const ivoryRsvp =
    typeof custom.rsvpIvoryCard === 'boolean'
      ? custom.rsvpIvoryCard
      : Boolean(defaultSt.rsvpIvoryCard);

  const bg = sec.bgColor ?? p.bg;
  const text = sec.textColor ?? p.text;
  const muted = sec.mutedColor ?? p.muted;
  const accent = sec.accentColor ?? p.accent;
  const cardBg = sec.cardBg ?? p.surface;
  const cardBorder = sec.cardBorderColor ?? p.border;
  const isAdat = theme.category === 'Adat' || Boolean(theme.adatRegion);

  const groomNick = invitation?.groom.nickname ?? 'Dimas';
  const brideNick = invitation?.bride.nickname ?? 'Nadia';
  const groomFull = invitation?.groom.fullName ?? 'Dimas Pratama Putra';
  const brideFull = invitation?.bride.fullName ?? 'Nadia Lestari Putri';
  const heroPhoto = invitation?.heroPhoto ?? '';
  const dateShort = invitation ? formatShortDate(invitation.akad.date) : '12 Jun 2027';
  const dateFull = invitation ? formatIndonesianDate(invitation.akad.date) : 'Sabtu, 12 Juni 2027';
  const coupleInitials = `${(groomNick[0] ?? 'D').toUpperCase()} & ${(brideNick[0] ?? 'N').toUpperCase()}`;

  const wrapBlock = (blockId: string, children: React.ReactNode, className = '') => {
    const t = blocks[blockId];
    const isSelected = interactive && selectedBlockId === blockId;
    const isInlineEditing = interactive && inlineEditingBlockId === blockId;
    if (t?.hidden && !isSelected) return null;

    const transformStyle = getBlockTransformStyle(t);
    const label = blockLabels.get(blockId) ?? blockId;
    const isPhotoBlock = blockId === 'portrait' || blockId === 'pavilion' || blockId === 'groom' || blockId === 'bride' || blockId === 'grid';
    const animLayers = resolveAnimationLayers({
      animations: t?.animations,
      animation: t?.animation,
      animationDuration: t?.animationDuration,
      animationDelay: t?.animationDelay,
      animationLoop: t?.animationLoop,
      fallbackAnimation: isPhotoBlock && custom.photoMotion && custom.photoMotion !== 'none' ? custom.photoMotion : undefined,
    });
    const animKey = getAnimationLayersKey(animLayers);

    return (
      <div
        data-canvas-block={blockId}
        onPointerDown={
          interactive && !isInlineEditing && onBlockPointerDown
            ? (e) => {
                e.stopPropagation();
                onBlockPointerDown(blockId, e);
              }
            : isInlineEditing
              ? (e) => e.stopPropagation()
              : undefined
        }
        onDoubleClick={
          interactive && onBlockDoubleClick
            ? (e) => {
                e.stopPropagation();
                onBlockDoubleClick(blockId, e);
              }
            : undefined
        }
        style={{
          ...transformStyle,
          position: 'relative',
          zIndex: isInlineEditing ? 50 : isSelected ? 35 : undefined,
        }}
        className={`${className} ${
          interactive
            ? `pointer-events-auto ${isInlineEditing ? 'cursor-text' : 'cursor-move'} touch-none rounded-md transition-shadow ${
                isSelected
                  ? 'ring-2 ring-[#00c4cc] shadow-[0_0_0_4px_rgba(0,196,204,0.18)]'
                  : 'hover:ring-1 hover:ring-dashed hover:ring-[#00c4cc]/80'
              }`
            : ''
        } ${t?.hidden ? 'opacity-30 grayscale' : ''}`}
      >
        {isSelected && !isInlineEditing && (
          <span
            className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#00c4cc] text-[#0e1318] text-[9px] font-bold whitespace-nowrap shadow-sm z-40"
          >
            {label}
            {t?.hidden ? ' (terhapus)' : ''}
          </span>
        )}
        {isSelected && !isInlineEditing && onBlockHandlePointerDown && (
          <CornerAndRotateHandles
            onHandlePointerDown={(handle, e) => onBlockHandlePointerDown(blockId, handle, e)}
          />
        )}
        {isInlineEditing ? (
          <InlineBlockTextEditor
            initialValue={inlineInitialText}
            onCommit={(nextVal) => onBlockInlineCommit?.(blockId, nextVal)}
            onCancel={() => onBlockInlineCancel?.()}
          />
        ) : animLayers.length > 0 ? (
          <div key={`${blockId}-${animKey}-${animReplayKey}`}>
            <AnimatedLayerStack layers={animLayers} active>
              {children}
            </AnimatedLayerStack>
          </div>
        ) : (
          children
        )}
      </div>
    );
  };

  const renderSectionBg = (defaultOpacity: number) => (
    <>
      {backdropSrc && (
        <>
          <img
            src={backdropSrc}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
            style={{ opacity: sec.bgOpacity ?? (custom.backdropOpacity ?? defaultOpacity) }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: p.isDark
                ? 'radial-gradient(ellipse at 50% 48%, rgba(15,29,51,0.40) 0%, rgba(15,29,51,0.14) 65%, transparent 100%)'
                : 'radial-gradient(ellipse at 50% 50%, rgba(255,253,248,0.58) 0%, rgba(255,253,248,0.18) 65%, transparent 100%)',
            }}
          />
        </>
      )}
      {showOrnaments && isAdat && sectionId !== 'cover' && sectionId !== 'hero' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-1.5 opacity-60"
            style={{
              background: `repeating-linear-gradient(90deg, ${accent} 0 8px, transparent 8px 14px)`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 inset-x-0 h-1.5 opacity-60"
            style={{
              background: `repeating-linear-gradient(90deg, ${accent} 0 8px, transparent 8px 14px)`,
            }}
          />
        </>
      )}
    </>
  );

  const renderCardCornerAccents = (color = accent) => {
    if (!showOrnaments || !isAdat) return null;
    return (
      <>
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 opacity-75" style={{ borderColor: color }} />
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 opacity-75" style={{ borderColor: color }} />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 opacity-75" style={{ borderColor: color }} />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 opacity-75" style={{ borderColor: color }} />
      </>
    );
  };

  const renderFramePhoto = (sizeClass: string, overrideImgUrl?: string, t = blk('portrait')) => {
    const activePhoto = overrideImgUrl?.trim() || heroPhoto.trim();
    const customBorderStyle = t?.borderColor ? { borderColor: t.borderColor } : undefined;
    const customBgStyle = t?.bgColor ? { backgroundColor: t.bgColor } : undefined;
    const customRadius = typeof t?.borderRadius === 'number' ? { borderRadius: `${t.borderRadius}px` } : undefined;

    if (frameStyle === 'pavilion' && pavilionSrc && !overrideImgUrl?.trim()) {
      return (
        <div
          className="w-48 mx-auto overflow-hidden"
          style={{ ...customBgStyle, ...customRadius }}
        >
          <img
            src={pavilionSrc}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-auto object-contain mix-blend-multiply pointer-events-none"
          />
        </div>
      );
    }
    if (frameStyle === 'oval-gold') {
      return (
        <div
          className={`${sizeClass} rounded-full p-[3px] shadow-md mx-auto`}
          style={{
            background: t?.borderColor
              ? t.borderColor
              : `linear-gradient(145deg, ${accent} 0%, #E7D2A2 50%, ${accent} 100%)`,
            ...customRadius,
          }}
        >
          <div
            className="w-full h-full rounded-full overflow-hidden border-2 border-[#FFFDF8]"
            style={{ ...customBgStyle, ...customRadius }}
          >
            {activePhoto && (
              <img src={activePhoto} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
            )}
          </div>
        </div>
      );
    }
    if (frameStyle === 'arch-starlight') {
      return (
        <div
          className={`${sizeClass} rounded-t-full p-[2px] mx-auto shadow-[0_0_24px_rgba(212,175,106,0.28)]`}
          style={{
            background: t?.borderColor || 'linear-gradient(180deg, #F3DFA8 0%, #C7A463 60%, #7F6331 100%)',
            ...customRadius,
          }}
        >
          <div
            className="w-full h-full rounded-t-full overflow-hidden bg-[#0F1D33]"
            style={{ ...customBgStyle, ...customRadius }}
          >
            {activePhoto && (
              <img src={activePhoto} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
            )}
          </div>
        </div>
      );
    }
    if (frameStyle === 'none') {
      return (
        <div
          className={`${sizeClass} rounded-2xl overflow-hidden shadow-sm mx-auto`}
          style={{ backgroundColor: t?.bgColor ?? cardBg, ...customRadius, ...customBorderStyle }}
        >
          <div className="w-full h-full rounded-2xl overflow-hidden" style={customRadius}>
            {activePhoto && (
              <img src={activePhoto} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
            )}
          </div>
        </div>
      );
    }
    return (
      <div
        className={`${sizeClass} rounded-t-full p-[2px] mx-auto shadow-sm`}
        style={{ border: `1.5px solid ${t?.borderColor ?? cardBorder}`, backgroundColor: t?.bgColor ?? cardBg, ...customRadius, ...customBorderStyle }}
      >
        <div className="w-full h-full rounded-t-full overflow-hidden" style={customRadius}>
          {activePhoto && (
            <img src={activePhoto} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col justify-center text-center select-none ${
        interactive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      style={{ backgroundColor: bg, color: text }}
    >
      {/* Hidden badge if section toggled off */}
      {sec.hidden && (
        <div className="pointer-events-none absolute top-3 inset-x-4 z-50 rounded-lg bg-amber-500/90 text-[#181715] px-2.5 py-1 text-[10px] font-bold">
          Halaman ini sedang disembunyikan di undangan
        </div>
      )}

      {/* 1. COVER */}
      {sectionId === 'cover' && (
        <>
          {renderSectionBg(1)}
          <div className="relative z-10 w-full h-full px-7 py-10 flex flex-col items-center justify-between">
            {wrapBlock(
              'eyebrow',
              <div
                className="space-y-1 pt-1 px-2"
                style={blkSurf('eyebrow')}
              >
                <p
                  className="text-[10px] font-mono-data uppercase tracking-[0.26em] font-medium"
                  style={{ color: blk('eyebrow')?.color ?? accent, ...blkTypo('eyebrow') }}
                >
                  {blk('eyebrow')?.text?.trim() || coverEyebrow}
                </p>
                {(defaultSt.variant === 'floral' || blk('eyebrow')?.subtext?.trim()) && (
                  <p
                    className="font-display italic text-3xl font-medium"
                    style={{ color: blk('eyebrow')?.color ?? text, fontFamily: blk('eyebrow')?.fontFamily }}
                  >
                    {blk('eyebrow')?.subtext?.trim() || coupleInitials}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-4 my-auto flex flex-col items-center">
              {wrapBlock('portrait', renderFramePhoto('w-36 h-44', blk('portrait')?.imageUrl, blk('portrait')), 'p-1')}
              {wrapBlock(
                'coupleName',
                <div className="space-y-1 px-2 py-1" style={blkSurf('coupleName')}>
                  <h3
                    className="font-display text-3xl font-semibold leading-tight"
                    style={blkTypo('coupleName')}
                  >
                    {blk('coupleName')?.text?.trim() ? (
                      blk('coupleName')!.text
                    ) : (
                      <>
                        {groomNick}{' '}
                        <span className="italic font-normal" style={{ color: blk('coupleName')?.color ?? accent }}>
                          &amp;
                        </span>{' '}
                        {brideNick}
                      </>
                    )}
                  </h3>
                  <p
                    className="text-[11px] font-mono-data tracking-[0.18em]"
                    style={{ color: blk('coupleName')?.color ?? muted, fontFamily: blk('coupleName')?.fontFamily }}
                  >
                    {blk('coupleName')?.subtext?.trim() || dateShort}
                  </p>
                </div>
              )}
            </div>

            <div className="w-full space-y-3 flex flex-col items-center">
              {wrapBlock(
                'guest',
                <div
                  className="w-full border-t pt-2.5 px-2"
                  style={{
                    borderColor: blk('guest')?.borderColor ?? `${accent}55`,
                    ...(blk('guest')?.bgColor ? { backgroundColor: blk('guest')!.bgColor } : {}),
                    ...(typeof blk('guest')?.borderRadius === 'number' ? { borderRadius: `${blk('guest')!.borderRadius}px` } : {}),
                  }}
                >
                  <p
                    className="text-[10px]"
                    style={{ color: blk('guest')?.color ?? muted, fontFamily: blk('guest')?.fontFamily }}
                  >
                    {blk('guest')?.text?.trim() || custom.coverGreetingLabel?.trim() || 'Kepada Yth.'}
                  </p>
                  <p
                    className="font-display text-lg font-medium"
                    style={blkTypo('guest')}
                  >
                    {blk('guest')?.subtext?.trim() || 'Budi Santoso'}
                  </p>
                </div>,
                'w-full'
              )}
              {wrapBlock(
                'button',
                <span
                  className={`inline-flex items-center justify-center gap-1.5 px-6 py-2.5 ${btnRounded} text-xs font-semibold shadow-md ${
                    blk('button')?.borderColor ? 'border' : ''
                  }`}
                  style={{
                    backgroundColor: blk('button')?.bgColor ?? accent,
                    color: blk('button')?.color ?? p.accentInk,
                    ...(blk('button')?.borderColor ? { borderColor: blk('button')!.borderColor } : {}),
                    ...(typeof blk('button')?.borderRadius === 'number' ? { borderRadius: `${blk('button')!.borderRadius}px` } : {}),
                    ...blkTypo('button'),
                  }}
                >
                  {!blk('button')?.hideIcon && <MailOpen className="w-3.5 h-3.5" />}
                  {blk('button')?.text?.trim() || custom.coverButtonLabel?.trim() || 'Buka Undangan'}
                </span>
              )}
            </div>
          </div>
        </>
      )}

      {/* 2. HERO */}
      {sectionId === 'hero' && (
        <>
          {renderSectionBg(0.95)}
          <div className="relative z-10 px-6 py-10 space-y-3.5 flex flex-col items-center">
            {wrapBlock(
              'portrait',
              blk('portrait')?.imageUrl?.trim() ? (
                renderFramePhoto('w-36 h-44', blk('portrait')?.imageUrl, blk('portrait'))
              ) : pavilionSrc ? (
                <div className="w-44 mx-auto" style={blkSurf('portrait')}>
                  <img src={pavilionSrc} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-auto object-contain mix-blend-multiply pointer-events-none" />
                </div>
              ) : (
                renderFramePhoto('w-32 h-40', undefined, blk('portrait'))
              ),
              'p-1'
            )}
            {wrapBlock(
              'eyebrow',
              <p
                className="text-[10px] font-mono-data uppercase tracking-[0.24em] px-2 py-0.5"
                style={{ color: blk('eyebrow')?.color ?? accent, ...blkSurf('eyebrow'), ...blkTypo('eyebrow') }}
              >
                {blk('eyebrow')?.text?.trim() || coverEyebrow}
              </p>
            )}
            {wrapBlock(
              'coupleName',
              <div className="space-y-1.5 px-2 py-1" style={blkSurf('coupleName')}>
                <h2 className="font-display text-4xl font-semibold leading-tight" style={blkTypo('coupleName')}>
                  {blk('coupleName')?.text?.trim() ? (
                    blk('coupleName')!.text
                  ) : (
                    <>
                      {groomNick} <span className="italic font-normal">&amp;</span> {brideNick}
                    </>
                  )}
                </h2>
                {showOrnaments && !blk('coupleName')?.hideIcon && (
                  <div className="flex items-center justify-center gap-2 py-0.5">
                    <span className="h-px w-10" style={{ backgroundColor: `${blk('coupleName')?.color ?? accent}88` }} />
                    <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: blk('coupleName')?.color ?? accent }} />
                    <span className="h-px w-10" style={{ backgroundColor: `${blk('coupleName')?.color ?? accent}88` }} />
                  </div>
                )}
              </div>
            )}
            {wrapBlock(
              'date',
              <div className="space-y-0.5 px-2 py-0.5" style={blkSurf('date')}>
                <p className="text-xs font-medium" style={blkTypo('date')}>
                  {blk('date')?.text?.trim() || dateFull}
                </p>
                <p className="text-[11px]" style={{ color: blk('date')?.color ?? muted, fontFamily: blk('date')?.fontFamily }}>
                  {blk('date')?.subtext?.trim() || (invitation?.akad.venue ?? 'Pendopo Agung Keraton')}
                </p>
              </div>
            )}
            {wrapBlock(
              'scrollHint',
              <div className="pt-2 px-3 py-1 opacity-80 flex flex-col items-center gap-0.5" style={{ ...blkSurf('scrollHint'), ...blkTypo('scrollHint') }}>
                <span className="text-[9.5px] uppercase tracking-[0.2em]">
                  {blk('scrollHint')?.text?.trim() || 'Gulir'}
                </span>
                {!blk('scrollHint')?.hideIcon && <ChevronDown className="w-3.5 h-3.5" />}
              </div>
            )}
          </div>
        </>
      )}

      {/* 3. QUOTE */}
      {sectionId === 'quote' && (
        <>
          {renderSectionBg(0.28)}
          <div className="relative z-10 px-6">
            <div
              className="rounded-2xl border p-6 space-y-4 shadow-md relative overflow-hidden"
              style={{ backgroundColor: cardBg, borderColor: cardBorder }}
            >
              {renderCardCornerAccents(cardBorder)}
              {wrapBlock(
                'eyebrow',
                <div className="space-y-1 px-2 py-0.5" style={blkSurf('eyebrow')}>
                  {showOrnaments && !blk('eyebrow')?.hideIcon && (
                    <div className="flex items-center justify-center gap-2 pb-1">
                      <span className="h-px w-8" style={{ backgroundColor: `${blk('eyebrow')?.color ?? accent}66` }} />
                      <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: blk('eyebrow')?.color ?? accent }} />
                      <span className="h-px w-8" style={{ backgroundColor: `${blk('eyebrow')?.color ?? accent}66` }} />
                    </div>
                  )}
                  <p
                    className="text-[10px] font-mono-data uppercase tracking-[0.22em]"
                    style={{ color: blk('eyebrow')?.color ?? accent, ...blkTypo('eyebrow') }}
                  >
                    {blk('eyebrow')?.text?.trim() || sec.eyebrow?.trim() || 'Doa & Harapan'}
                  </p>
                </div>
              )}
              {wrapBlock(
                'text',
                <blockquote
                  className="font-display italic text-lg leading-relaxed px-2 py-1"
                  style={{ ...blkSurf('text'), ...blkTypo('text') }}
                >
                  &ldquo;{blk('text')?.text?.trim() || sec.description?.trim() || invitation?.quote.text || 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup agar kamu cenderung dan merasa tenteram kepadanya.'}&rdquo;
                </blockquote>
              )}
              {wrapBlock(
                'source',
                <p
                  className="text-[10px] uppercase tracking-[0.18em] px-2 py-0.5"
                  style={{ color: blk('source')?.color ?? muted, ...blkSurf('source'), ...blkTypo('source') }}
                >
                  {blk('source')?.text?.trim() || sec.heading?.trim() || invitation?.quote.source || 'QS. Ar-Rum: 21'}
                </p>
              )}
            </div>
          </div>
        </>
      )}

      {/* 4. COUPLE */}
      {sectionId === 'couple' && (
        <>
          {renderSectionBg(0.25)}
          <div className="relative z-10 px-5 py-6 space-y-4">
            {wrapBlock(
              'header',
              <div className="space-y-1 px-2 py-1" style={blkSurf('header')}>
                <p
                  className="text-[10px] uppercase tracking-[0.22em]"
                  style={{ color: blk('header')?.color ?? accent, fontFamily: blk('header')?.fontFamily }}
                >
                  {blk('header')?.subtext?.trim() || sec.eyebrow?.trim() || 'Mempelai'}
                </p>
                <h3 className="font-display text-2xl font-semibold" style={blkTypo('header')}>
                  {blk('header')?.text?.trim() || sec.heading?.trim() || 'Assalamu’alaikum'}
                </h3>
                <p className="text-[10px] leading-relaxed" style={{ color: blk('header')?.color ?? muted, fontFamily: blk('header')?.fontFamily }}>
                  {blk('header')?.extraText?.trim() || sec.description?.trim() || 'Dengan memohon rahmat Tuhan Yang Maha Esa, kami mengundang kehadiran Anda.'}
                </p>
              </div>
            )}
            <div className="space-y-3">
              {wrapBlock(
                'groom',
                <div
                  className="flex items-center gap-3 p-3 rounded-xl border text-left relative overflow-hidden"
                  style={blkSurf('groom', cardBg, cardBorder)}
                >
                  {renderCardCornerAccents(blk('groom')?.borderColor ?? accent)}
                  <div className="w-14 h-16 rounded-t-full overflow-hidden shrink-0 border" style={{ borderColor: blk('groom')?.borderColor ?? accent }}>
                    {(blk('groom')?.imageUrl?.trim() || invitation?.groom.photoUrl?.trim()) && (
                      <img src={blk('groom')?.imageUrl?.trim() || invitation?.groom.photoUrl?.trim()} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] uppercase tracking-wider" style={{ color: blk('groom')?.color ?? accent }}>
                      {blk('groom')?.extraText?.trim() || 'Mempelai Pria'}
                    </p>
                    <p className="font-display text-base font-semibold truncate" style={blkTypo('groom')}>
                      {blk('groom')?.text?.trim() || groomFull}
                    </p>
                    <p className="text-[10px] leading-snug line-clamp-2" style={{ color: blk('groom')?.color ?? muted, fontFamily: blk('groom')?.fontFamily }}>
                      {blk('groom')?.subtext?.trim() || (invitation?.groom.parentsLabel ?? 'Putra dari Bpk. & Ibu')}
                    </p>
                    {!blk('groom')?.hideIcon && (blk('groom')?.extraText2?.trim() || invitation?.groom.instagram) && (
                      <p className="inline-flex items-center gap-1 text-[9.5px] pt-0.5" style={{ color: blk('groom')?.color ?? accent }}>
                        <Instagram className="w-2.5 h-2.5" />
                        {blk('groom')?.extraText2?.trim() || invitation?.groom.instagram}
                      </p>
                    )}
                  </div>
                </div>
              )}
              {wrapBlock(
                'bride',
                <div
                  className="flex items-center gap-3 p-3 rounded-xl border text-left relative overflow-hidden"
                  style={blkSurf('bride', cardBg, cardBorder)}
                >
                  {renderCardCornerAccents(blk('bride')?.borderColor ?? accent)}
                  <div className="w-14 h-16 rounded-t-full overflow-hidden shrink-0 border" style={{ borderColor: blk('bride')?.borderColor ?? accent }}>
                    {(blk('bride')?.imageUrl?.trim() || invitation?.bride.photoUrl?.trim()) && (
                      <img src={blk('bride')?.imageUrl?.trim() || invitation?.bride.photoUrl?.trim()} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] uppercase tracking-wider" style={{ color: blk('bride')?.color ?? accent }}>
                      {blk('bride')?.extraText?.trim() || 'Mempelai Wanita'}
                    </p>
                    <p className="font-display text-base font-semibold truncate" style={blkTypo('bride')}>
                      {blk('bride')?.text?.trim() || brideFull}
                    </p>
                    <p className="text-[10px] leading-snug line-clamp-2" style={{ color: blk('bride')?.color ?? muted, fontFamily: blk('bride')?.fontFamily }}>
                      {blk('bride')?.subtext?.trim() || (invitation?.bride.parentsLabel ?? 'Putri dari Bpk. & Ibu')}
                    </p>
                    {!blk('bride')?.hideIcon && (blk('bride')?.extraText2?.trim() || invitation?.bride.instagram) && (
                      <p className="inline-flex items-center gap-1 text-[9.5px] pt-0.5" style={{ color: blk('bride')?.color ?? accent }}>
                        <Instagram className="w-2.5 h-2.5" />
                        {blk('bride')?.extraText2?.trim() || invitation?.bride.instagram}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* 5. COUNTDOWN */}
      {sectionId === 'countdown' && (() => {
        const customLabels = (blk('timer')?.text ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const unitLabels = [
          customLabels[0] || 'Hari',
          customLabels[1] || 'Jam',
          customLabels[2] || 'Menit',
          customLabels[3] || 'Detik',
        ];
        return (
          <>
            {renderSectionBg(0.28)}
            <div className="relative z-10 px-6 space-y-4">
              {wrapBlock(
                'header',
                <div className="space-y-1 px-2 py-1" style={blkSurf('header')}>
                  <p
                    className="text-[10px] uppercase tracking-[0.22em]"
                    style={{ color: blk('header')?.color ?? accent, fontFamily: blk('header')?.fontFamily }}
                  >
                    {blk('header')?.subtext?.trim() || sec.eyebrow?.trim() || 'Menghitung Hari'}
                  </p>
                  <h3 className="font-display text-3xl font-semibold" style={blkTypo('header')}>
                    {blk('header')?.text?.trim() || sec.heading?.trim() || 'Menuju Hari Bahagia'}
                  </h3>
                </div>
              )}
              {(blk('pavilion')?.imageUrl?.trim() || pavilionSrc) &&
                wrapBlock(
                  'pavilion',
                  <div className="w-36 mx-auto overflow-hidden" style={blkSurf('pavilion')}>
                    <img
                      src={blk('pavilion')?.imageUrl?.trim() || pavilionSrc}
                      alt=""
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-auto object-contain mix-blend-multiply pointer-events-none"
                    />
                  </div>
                )}
              {wrapBlock(
                'timer',
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: unitLabels[0], val: '45' },
                    { label: unitLabels[1], val: '12' },
                    { label: unitLabels[2], val: '38' },
                    { label: unitLabels[3], val: '09' },
                  ].map((u, idx) => (
                    <div
                      key={`${u.label}-${idx}`}
                      className="py-3 rounded-xl border shadow-sm relative overflow-hidden"
                      style={blkSurf('timer', cardBg, cardBorder)}
                    >
                      {showOrnaments && isAdat && (
                        <div className="absolute top-0 inset-x-0 h-1" style={{ backgroundColor: accent }} />
                      )}
                      <p className="font-mono-data text-lg font-semibold" style={blkTypo('timer')}>{u.val}</p>
                      <p className="text-[9px]" style={{ color: blk('timer')?.color ?? muted, fontFamily: blk('timer')?.fontFamily }}>{u.label}</p>
                    </div>
                  ))}
                </div>
              )}
              {wrapBlock(
                'actions',
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[10.5px] font-medium ${blk('actions')?.borderColor ? 'border' : ''}`}
                    style={{
                      backgroundColor: blk('actions')?.bgColor ?? accent,
                      color: blk('actions')?.color ?? p.accentInk,
                      ...(blk('actions')?.borderColor ? { borderColor: blk('actions')!.borderColor } : {}),
                      ...(typeof blk('actions')?.borderRadius === 'number' ? { borderRadius: `${blk('actions')!.borderRadius}px` } : {}),
                      ...blkTypo('actions'),
                    }}
                  >
                    {!blk('actions')?.hideIcon && <CalendarPlus className="w-3 h-3" />}
                    {blk('actions')?.text?.trim() || 'Simpan ke Kalender'}
                  </span>
                  {blk('actions')?.subtext?.trim() && (
                    <span
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-[10px] font-medium border"
                      style={{
                        borderColor: blk('actions')?.borderColor ?? cardBorder,
                        color: text,
                        backgroundColor: cardBg,
                        ...(typeof blk('actions')?.borderRadius === 'number' ? { borderRadius: `${blk('actions')!.borderRadius}px` } : {}),
                      }}
                    >
                      {blk('actions')!.subtext}
                    </span>
                  )}
                </div>
              )}
            </div>
          </>
        );
      })()}

      {/* 6. EVENTS */}
      {sectionId === 'events' && (
        <>
          {renderSectionBg(0.24)}
          <div className="relative z-10 px-5 space-y-3">
            {wrapBlock(
              'header',
              <div className="space-y-1 px-2 py-0.5" style={blkSurf('header')}>
                <p
                  className="text-[10px] uppercase tracking-[0.22em]"
                  style={{ color: blk('header')?.color ?? accent, fontFamily: blk('header')?.fontFamily }}
                >
                  {blk('header')?.subtext?.trim() || sec.eyebrow?.trim() || 'Rangkaian Acara'}
                </p>
                <h3 className="font-display text-2xl font-semibold" style={blkTypo('header')}>
                  {blk('header')?.text?.trim() || sec.heading?.trim() || 'Waktu & Lokasi'}
                </h3>
                {(blk('header')?.extraText?.trim() || sec.description?.trim()) && (
                  <p className="text-[9.5px]" style={{ color: muted }}>
                    {blk('header')?.extraText?.trim() || sec.description}
                  </p>
                )}
              </div>
            )}
            {wrapBlock(
              'akad',
              <div
                className="p-3.5 rounded-xl border space-y-1 shadow-sm relative overflow-hidden"
                style={{ ...blkSurf('akad', cardBg, cardBorder), ...blkTypo('akad') }}
              >
                {!blk('akad')?.hideIcon && renderCardCornerAccents(blk('akad')?.borderColor ?? accent)}
                <h4 className="font-display text-lg font-medium" style={blkTypo('akad')}>
                  {blk('akad')?.text?.trim() || (invitation?.akad.label ?? 'Akad Nikah')}
                </h4>
                <p className="text-[10.5px] font-mono-data" style={{ color: blk('akad')?.color ?? muted }}>
                  {blk('akad')?.extraText?.trim() || `Pukul ${invitation?.akad.startTime ?? '08:00'} – ${invitation?.akad.endTime ?? '10:00'} WIB`}
                </p>
                <p className="text-[11px] font-medium">
                  {blk('akad')?.subtext?.trim() || (invitation?.akad.venue ?? 'Pendopo Utama')}
                </p>
                {(blk('akad')?.extraText2?.trim() || invitation?.akad.address) && (
                  <p className="text-[9.5px] opacity-80 truncate" style={{ color: blk('akad')?.color ?? muted }}>
                    {blk('akad')?.extraText2?.trim() || invitation?.akad.address}
                  </p>
                )}
                {feat.showMapsButton && (
                <span
                  className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded border text-[9.5px]"
                  style={{ borderColor: blk('akad')?.borderColor ?? cardBorder }}
                >
                  <MapPin className="w-2.5 h-2.5" /> {blk('akad')?.buttonText?.trim() || feat.mapsButtonLabel}
                </span>
                )}
              </div>
            )}
            {wrapBlock(
              'resepsi',
              <div
                className="p-3.5 rounded-xl border space-y-1 shadow-sm relative overflow-hidden"
                style={{ ...blkSurf('resepsi', cardBg, cardBorder), ...blkTypo('resepsi') }}
              >
                {!blk('resepsi')?.hideIcon && renderCardCornerAccents(blk('resepsi')?.borderColor ?? accent)}
                <h4 className="font-display text-lg font-medium" style={blkTypo('resepsi')}>
                  {blk('resepsi')?.text?.trim() || (invitation?.resepsi.label ?? 'Resepsi')}
                </h4>
                <p className="text-[10.5px] font-mono-data" style={{ color: blk('resepsi')?.color ?? muted }}>
                  {blk('resepsi')?.extraText?.trim() || `Pukul ${invitation?.resepsi.startTime ?? '11:00'} – ${invitation?.resepsi.endTime ?? '14:00'} WIB`}
                </p>
                <p className="text-[11px] font-medium">
                  {blk('resepsi')?.subtext?.trim() || (invitation?.resepsi.venue ?? 'Ballroom Utama')}
                </p>
                {(blk('resepsi')?.extraText2?.trim() || invitation?.resepsi.address) && (
                  <p className="text-[9.5px] opacity-80 truncate" style={{ color: blk('resepsi')?.color ?? muted }}>
                    {blk('resepsi')?.extraText2?.trim() || invitation?.resepsi.address}
                  </p>
                )}
                {feat.showMapsButton && (
                <span
                  className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded border text-[9.5px]"
                  style={{ borderColor: blk('resepsi')?.borderColor ?? cardBorder }}
                >
                  <MapPin className="w-2.5 h-2.5" /> {blk('resepsi')?.buttonText?.trim() || feat.mapsButtonLabel}
                </span>
                )}
              </div>
            )}
            {(feat.showQrCheckin || feat.showLiveStream) && wrapBlock(
              'qr',
              <div
                className="p-2.5 rounded-xl border flex items-center justify-between gap-2 text-left relative overflow-hidden"
                style={{ ...blkSurf('qr', p.surfaceAlt, cardBorder), ...blkTypo('qr') }}
              >
                {!blk('qr')?.hideIcon && renderCardCornerAccents(blk('qr')?.borderColor ?? accent)}
                <div className="space-y-0.5 min-w-0">
                  <p className="text-[10px] font-semibold flex items-center gap-1 truncate" style={{ color: blk('qr')?.color ?? accent }}>
                    <QrCode className="w-3 h-3 shrink-0" /> {blk('qr')?.text?.trim() || feat.qrCheckinLabel}
                  </p>
                  <p className="text-[9.5px] truncate" style={{ color: blk('qr')?.color ?? muted }}>
                    {blk('qr')?.subtext?.trim() || feat.qrCheckinNote}
                  </p>
                  {(blk('qr')?.buttonText?.trim() || (feat.showLiveStream && feat.liveStreamLabel)) && (
                    <p className="text-[9px] underline truncate" style={{ color: blk('qr')?.color ?? accent }}>
                      {blk('qr')?.buttonText?.trim() || feat.liveStreamLabel}
                    </p>
                  )}
                </div>
                {feat.showQrCheckin && (
                <span className="w-7 h-7 rounded bg-white border flex items-center justify-center shrink-0" style={{ borderColor: blk('qr')?.borderColor ?? cardBorder }}>
                  <QrCode className="w-4 h-4 text-[#181715]" />
                </span>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* 7. GALLERY & LOVE STORY */}
      {sectionId === 'gallery' && (() => {
        const photosSource = blk('grid')?.images !== undefined
          ? blk('grid')!.images!
          : (invitation?.galleryPhotos ?? []);
        const displayPhotos = photosSource.slice(0, 4);
        return (
          <>
            {renderSectionBg(0.24)}
            <div className="relative z-10 px-5 space-y-3.5">
              {wrapBlock(
                'header',
                <div className="space-y-1 px-2 py-0.5" style={blkSurf('header')}>
                  <p
                    className="text-[10px] uppercase tracking-[0.22em]"
                    style={{ color: blk('header')?.color ?? accent, fontFamily: blk('header')?.fontFamily }}
                  >
                    {blk('header')?.subtext?.trim() || sec.eyebrow?.trim() || 'Kisah & Momen'}
                  </p>
                  <h3 className="font-display text-2xl font-semibold" style={blkTypo('header')}>
                    {blk('header')?.text?.trim() || sec.heading?.trim() || feat.loveStoryHeading}
                  </h3>
                  {(blk('header')?.extraText?.trim() || sec.description?.trim()) && (
                    <p className="text-[9.5px]" style={{ color: muted }}>
                      {blk('header')?.extraText?.trim() || sec.description}
                    </p>
                  )}
                </div>
              )}
              {feat.showLoveStory && wrapBlock(
                'story',
                <div
                  className="text-left p-3 rounded-xl border space-y-1"
                  style={{ ...blkSurf('story', cardBg, cardBorder), ...blkTypo('story') }}
                >
                  <p className="text-[10px] font-mono-data font-medium" style={{ color: blk('story')?.color ?? accent }}>
                    {blk('story')?.extraText?.trim() || (invitation?.loveStory[0]?.year ?? '2022')}
                  </p>
                  <p className="font-display text-sm font-semibold" style={blkTypo('story')}>
                    {blk('story')?.text?.trim() || (invitation?.loveStory[0]?.title ?? 'Pertama Bertemu')}
                  </p>
                  <p className="text-[10px] line-clamp-2" style={{ color: blk('story')?.color ?? muted }}>
                    {blk('story')?.subtext?.trim() || (invitation?.loveStory[0]?.story ?? 'Perjalanan indah kami dimulai dari sebuah pertemuan sederhana.')}
                  </p>
                </div>
              )}
              {feat.showGallery && wrapBlock(
                'grid',
                <div className="grid grid-cols-2 gap-2">
                  {(displayPhotos.length > 0 ? displayPhotos : ['', '']).map((url, i) => (
                    <div
                      key={i}
                      className="aspect-[3/4] rounded-lg overflow-hidden border flex items-center justify-center text-[10px]"
                      style={{
                        ...blkSurf('grid', p.surfaceAlt, cardBorder),
                        color: blk('grid')?.color ?? muted,
                      }}
                    >
                      {url?.trim() ? (
                        <img src={url.trim()} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                      ) : (
                        <span>Foto {i + 1}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        );
      })()}

      {/* 8. GIFT */}
      {sectionId === 'gift' && (
        <>
          {renderSectionBg(0.25)}
          <div className="relative z-10 px-5 space-y-3.5">
            {wrapBlock(
              'header',
              <div className="space-y-1 px-2 py-0.5" style={blkSurf('header')}>
                <p
                  className="text-[10px] uppercase tracking-[0.22em]"
                  style={{ color: blk('header')?.color ?? accent, fontFamily: blk('header')?.fontFamily }}
                >
                  {blk('header')?.extraText?.trim() || sec.eyebrow?.trim() || 'Tanda Kasih'}
                </p>
                <h3 className="font-display text-2xl font-semibold" style={blkTypo('header')}>
                  {blk('header')?.text?.trim() || sec.heading?.trim() || feat.envelopeHeading}
                </h3>
                <p className="text-[10px] leading-relaxed" style={{ color: blk('header')?.color ?? muted, fontFamily: blk('header')?.fontFamily }}>
                  {blk('header')?.subtext?.trim() || sec.description?.trim() || 'Doa restu Anda adalah karunia terbesar bagi kami.'}
                </p>
              </div>
            )}
            {feat.showDigitalEnvelope && wrapBlock(
              'banks',
              <div className="space-y-2.5">
                {(invitation?.bankAccounts.slice(0, 2).length
                  ? invitation.bankAccounts.slice(0, 2)
                  : [{ id: 'b1', bankName: 'BCA', accountNumber: '1234 5678 90', accountHolder: groomFull }]
                ).map((bank, bIdx) => (
                  <div
                    key={bank.id}
                    className="p-3.5 rounded-xl border text-left space-y-1 shadow-sm relative overflow-hidden"
                    style={{ ...blkSurf('banks', cardBg, cardBorder), ...blkTypo('banks') }}
                  >
                    {renderCardCornerAccents(blk('banks')?.borderColor ?? accent)}
                    <p className="text-[10px]" style={{ color: blk('banks')?.color ?? muted }}>
                      {bIdx === 0 && blk('banks')?.subtext?.trim() ? blk('banks')!.subtext : bank.bankName}
                    </p>
                    <p className="font-mono-data text-sm font-semibold">
                      {bIdx === 0 && blk('banks')?.extraText?.trim() ? blk('banks')!.extraText : bank.accountNumber}
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <p className="text-[10px] truncate" style={{ color: blk('banks')?.color ?? muted }}>
                        a.n. {bIdx === 0 && blk('banks')?.extraText2?.trim() ? blk('banks')!.extraText2 : bank.accountHolder}
                      </p>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[9px]" style={{ borderColor: blk('banks')?.borderColor ?? cardBorder }}>
                        <Copy className="w-2.5 h-2.5" /> {blk('banks')?.text?.trim() || feat.envelopeCopyLabel}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {feat.showGiftRegistry && wrapBlock(
              'address',
              <div
                className="p-3 rounded-xl border text-left flex items-start gap-2.5 relative overflow-hidden"
                style={{ ...blkSurf('address', p.surfaceAlt, cardBorder), ...blkTypo('address') }}
              >
                {renderCardCornerAccents(blk('address')?.borderColor ?? accent)}
                {!blk('address')?.hideIcon && (
                  <Gift className="w-4 h-4 shrink-0 mt-0.5" style={{ color: blk('address')?.color ?? accent }} />
                )}
                <div className="min-w-0 space-y-0.5">
                  <p className="text-[10px] font-semibold truncate">{blk('address')?.text?.trim() || feat.giftRegistryHeading}</p>
                  {blk('address')?.extraText?.trim() && (
                    <p className="text-[9.5px] truncate" style={{ color: blk('address')?.color ?? muted }}>
                      {blk('address')!.extraText}
                    </p>
                  )}
                  <p className="text-[10px] line-clamp-2" style={{ color: blk('address')?.color ?? muted }}>
                    {blk('address')?.subtext?.trim() || invitation?.giftAddress.address || 'Alamat pengiriman kado fisik'}
                  </p>
                  {(blk('address')?.buttonText?.trim() || feat.giftCopyLabel) && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded border text-[9px]" style={{ borderColor: blk('address')?.borderColor ?? cardBorder }}>
                      {blk('address')?.buttonText?.trim() || feat.giftCopyLabel}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* 9. RSVP */}
      {sectionId === 'rsvp' && (() => {
        const rBg = blk('form')?.bgColor ?? sec.cardBg ?? (ivoryRsvp ? (custom.rsvpCardBg ?? defaultSt.rsvpCardBg ?? '#F9F5EC') : p.surface);
        const rText = blk('form')?.color ?? sec.textColor ?? (ivoryRsvp ? (custom.rsvpCardTextColor ?? defaultSt.rsvpCardTextColor ?? '#16243B') : p.text);
        const rMuted = sec.mutedColor ?? (ivoryRsvp ? (custom.rsvpCardMutedColor ?? defaultSt.rsvpCardMutedColor ?? '#56647B') : p.muted);
        const rBorder = blk('form')?.borderColor ?? sec.cardBorderColor ?? (ivoryRsvp ? (custom.rsvpCardBorderColor ?? defaultSt.rsvpCardBorderColor ?? '#D4AF6A') : p.border);
        const rRadius = typeof blk('form')?.borderRadius === 'number' ? `${blk('form')!.borderRadius}px` : undefined;
        const statusParts = (blk('form')?.extraText ?? '').split('|').map((s) => s.trim());
        const nameLabel = blk('form')?.subtext?.trim() || 'Nama Lengkap';
        const statusLabel = statusParts[0] || 'Kehadiran';
        const countLabel = statusParts[1] || 'Jumlah';
        const msgLabel = blk('form')?.extraText2?.trim() || 'Ucapan & Doa';
        return (
          <>
            {renderSectionBg(0.24)}
            <div className="relative z-10 px-5 space-y-3">
              {wrapBlock(
                'header',
                <div className="space-y-1 px-2 py-0.5" style={blkSurf('header')}>
                  <p
                    className="text-[10px] uppercase tracking-[0.22em]"
                    style={{ color: blk('header')?.color ?? accent, fontFamily: blk('header')?.fontFamily }}
                  >
                    {blk('header')?.subtext?.trim() || sec.eyebrow?.trim() || feat.rsvpSubtitle}
                  </p>
                  <h3 className="font-display text-2xl font-semibold" style={blkTypo('header')}>
                    {blk('header')?.text?.trim() || sec.heading?.trim() || feat.rsvpHeading}
                  </h3>
                  {blk('header')?.extraText?.trim() && (
                    <p className="text-[9.5px] font-mono-data" style={{ color: muted }}>
                      {blk('header')!.extraText}
                    </p>
                  )}
                </div>
              )}
              {wrapBlock(
                'form',
                <div
                  className="rounded-2xl border-2 p-4 space-y-2.5 text-left shadow-md relative overflow-hidden"
                  style={{ backgroundColor: rBg, color: rText, borderColor: rBorder, ...(rRadius ? { borderRadius: rRadius } : {}), ...blkTypo('form') }}
                >
                  {renderCardCornerAccents(rBorder)}
                  <div>
                    <p className="text-[9px] mb-1" style={{ color: rMuted }}>{nameLabel}</p>
                    <div className="h-7 rounded border bg-white/75 px-2 flex items-center text-[10px]" style={{ borderColor: rBorder }}>
                      Budi Santoso
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-[9px] mb-1" style={{ color: rMuted }}>{statusLabel}</p>
                      <div className="h-7 rounded border bg-white/75 px-2 flex items-center text-[10px] gap-1" style={{ borderColor: rBorder }}>
                        <Check className="w-3 h-3" /> Hadir
                      </div>
                    </div>
                    <div>
                      <p className="text-[9px] mb-1" style={{ color: rMuted }}>{countLabel}</p>
                      <div className="h-7 rounded border bg-white/75 px-2 flex items-center text-[10px]" style={{ borderColor: rBorder }}>
                        2 orang
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-[9px] mb-1" style={{ color: rMuted }}>{msgLabel}</p>
                    <div className="h-10 rounded border bg-white/75 p-2 text-[10px]" style={{ borderColor: rBorder, color: rMuted }}>
                      Selamat menempuh hidup baru...
                    </div>
                  </div>
                  {feat.allowWishStickers && feat.wishStickers.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {feat.wishStickers.slice(0, 6).map((stk) => (
                        <span key={stk} className="px-1.5 py-0.5 rounded border text-xs bg-white/60" style={{ borderColor: rBorder }}>
                          {stk}
                        </span>
                      ))}
                    </div>
                  )}
                  <div
                    className="py-1.5 rounded-lg text-center text-[11px] font-medium flex items-center justify-center gap-1.5"
                    style={{ backgroundColor: accent, color: p.accentInk }}
                  >
                    <Send className="w-3 h-3" /> {blk('form')?.text?.trim() || feat.rsvpButtonLabel}
                  </div>
                </div>
              )}
              {wrapBlock(
                'wishes',
                <div
                  className="p-2.5 rounded-xl border text-left space-y-0.5"
                  style={{ ...blkSurf('wishes', cardBg, cardBorder), ...blkTypo('wishes') }}
                >
                  <p className="text-[10px] font-semibold">
                    {blk('wishes')?.text?.trim() || 'Rina & Keluarga'} · Hadir
                  </p>
                  <p className="text-[9.5px]" style={{ color: blk('wishes')?.color ?? muted }}>
                    {blk('wishes')?.subtext?.trim() || 'Selamat berbahagia dan langgeng selalu!'}
                  </p>
                </div>
              )}
            </div>
          </>
        );
      })()}

      {/* 10. FOOTER */}
      {sectionId === 'footer' && (
        <>
          {renderSectionBg(0.32)}
          <div className="relative z-10 px-6 space-y-4 flex flex-col items-center">
            {wrapBlock(
              'monogram',
              <div className="space-y-2 px-3 py-1" style={blkSurf('monogram')}>
                {showOrnaments && !blk('monogram')?.hideIcon && (
                  <Heart className="w-5 h-5 mx-auto" style={{ color: blk('monogram')?.color ?? accent }} />
                )}
                <p
                  className="text-[10px] uppercase tracking-[0.24em]"
                  style={{ color: blk('monogram')?.color ?? accent, fontFamily: blk('monogram')?.fontFamily }}
                >
                  {blk('monogram')?.subtext?.trim() || sec.eyebrow?.trim() || 'Terima Kasih'}
                </p>
                <h3 className="font-display text-3xl font-semibold" style={blkTypo('monogram')}>
                  {blk('monogram')?.text?.trim() || sec.heading?.trim() || `${groomNick} & ${brideNick}`}
                </h3>
              </div>
            )}
            {wrapBlock(
              'note',
              <p
                className="text-xs leading-relaxed px-2 py-1"
                style={{ color: blk('note')?.color ?? muted, ...blkSurf('note'), ...blkTypo('note') }}
              >
                {blk('note')?.text?.trim() || custom.footerClosingNote?.trim() || sec.description?.trim() || 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.'}
              </p>
            )}
            {wrapBlock(
              'brand',
              <div className="space-y-1 px-2 pt-2" style={blkSurf('brand')}>
                {blk('brand')?.subtext?.trim() && (
                  <p className="text-[9px] font-mono-data uppercase tracking-[0.2em]" style={{ color: blk('brand')?.color ?? accent }}>
                    {blk('brand')!.subtext}
                  </p>
                )}
                <p
                  className="text-[10px] opacity-70"
                  style={{ color: blk('brand')?.color ?? muted, ...blkTypo('brand') }}
                >
                  {blk('brand')?.text?.trim() || custom.footerBrandText?.trim() || 'Undangan digital oleh YouthCreative'}
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
