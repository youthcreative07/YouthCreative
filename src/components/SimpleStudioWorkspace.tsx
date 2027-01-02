import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Palette,
  Pencil,
  RotateCcw,
  Trash2,
  Type,
  Upload,
  Users,
  Layers,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  CanvasSectionId,
  CustomCanvasElement,
  Invitation,
  LiveNodeOverride,
  ThemePalette,
  ThemeTemplate,
} from '../types';
import { ELEMENT_ANIMATION_OPTIONS } from './CanvasElementRenderer';
import { CanvasInvitationDataTab } from './CanvasInvitationDataTab';
import { InvitationView } from './InvitationView';
import type { LiveNodeDescriptor } from './LiveCoreThemeEditor';

interface FontOption {
  label: string;
  value: string;
}

interface SimpleStudioWorkspaceProps {
  draft: ThemeTemplate;
  effectiveInvitation: Invitation | null;
  invDraft: Invitation | null;
  previewInvitations: Invitation[];
  activeSectionId: CanvasSectionId;
  previewCoverOpen: boolean;
  sectionFocusSeq: number;
  selectedLiveNode: LiveNodeDescriptor | null;
  selectedElement: CustomCanvasElement | null;
  liveInlineEditNodeId: string;
  inlineEditingElementId: string;
  zoom: number;
  fontOptions: FontOption[];
  onSetZoom: (next: number) => void;
  onSetPreviewCoverOpen: (open: boolean) => void;
  onSwitchSection: (secId: CanvasSectionId) => void;
  onSelectLiveNode: (node: LiveNodeDescriptor | null) => void;
  onUpdateLiveNode: (nodeId: string, patch: Partial<LiveNodeOverride>, recordHistory?: boolean) => void;
  onResetLiveNode: (nodeId: string) => void;
  onResetAllLiveOverrides: () => void;
  onLiveNodeDoubleClick: (node: LiveNodeDescriptor) => void;
  onLiveInlineCommit: (nodeId: string, nextText: string) => void;
  onLiveInlineCancel: () => void;
  onStartLiveInlineEdit: (nodeId: string) => void;
  onAddText: () => void;
  onAddImage: (url: string) => void;
  onSelectElement: (el: CustomCanvasElement | null) => void;
  onUpdateElement: (elId: string, patch: Partial<CustomCanvasElement>, recordHistory?: boolean) => void;
  onDuplicateElement: (el: CustomCanvasElement) => void;
  onDeleteElement: (elId: string) => void;
  onElementDoubleClick: (el: CustomCanvasElement) => void;
  onElementInlineCommit: (elId: string, nextText: string) => void;
  onElementInlineCancel: () => void;
  onUpdateCustom: (patch: Partial<NonNullable<ThemeTemplate['customDesign']>>) => void;
  onUpdatePalette: (patch: Partial<ThemePalette>) => void;
  onSelectInvitation: (slug: string) => void;
  onChangeInvDraft: (nextInv: Invitation) => void;
  onReadImageFile: (file: File, onDone: (url: string) => void) => void;
  onToast: (msg: string) => void;
}

const SIMPLE_SECTIONS: Array<{ id: CanvasSectionId; label: string }> = [
  { id: 'cover', label: 'Sampul' },
  { id: 'hero', label: 'Pembuka (Hero)' },
  { id: 'quote', label: 'Kutipan / Ayat' },
  { id: 'couple', label: 'Profil Mempelai' },
  { id: 'countdown', label: 'Hitung Mundur' },
  { id: 'events', label: 'Acara & Peta' },
  { id: 'gallery', label: 'Galeri & Kisah' },
  { id: 'gift', label: 'Amplop & Kado' },
  { id: 'rsvp', label: 'RSVP & Ucapan' },
  { id: 'footer', label: 'Penutup' },
];

export const SimpleStudioWorkspace: React.FC<SimpleStudioWorkspaceProps> = ({
  draft,
  effectiveInvitation,
  invDraft,
  previewInvitations,
  activeSectionId,
  previewCoverOpen,
  sectionFocusSeq,
  selectedLiveNode,
  selectedElement,
  liveInlineEditNodeId,
  inlineEditingElementId,
  zoom,
  fontOptions,
  onSetZoom,
  onSetPreviewCoverOpen,
  onSwitchSection,
  onSelectLiveNode,
  onUpdateLiveNode,
  onResetLiveNode,
  onResetAllLiveOverrides,
  onLiveNodeDoubleClick,
  onLiveInlineCommit,
  onLiveInlineCancel,
  onStartLiveInlineEdit,
  onAddText,
  onAddImage,
  onSelectElement,
  onUpdateElement,
  onDuplicateElement,
  onDeleteElement,
  onElementDoubleClick,
  onElementInlineCommit,
  onElementInlineCancel,
  onUpdateCustom,
  onUpdatePalette,
  onSelectInvitation,
  onChangeInvDraft,
  onReadImageFile,
  onToast,
}) => {
  const [leftTab, setLeftTab] = useState<'bagian' | 'warna' | 'data'>('bagian');
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const addPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const custom = draft.customDesign ?? {};
  const liveOverrides = custom.liveOverrides ?? {};
  const activeOv: LiveNodeOverride = selectedLiveNode ? (liveOverrides[selectedLiveNode.id] ?? {}) : {};
  const hiddenEntries = Object.entries(liveOverrides).filter(([, ov]) => Boolean(ov?.hidden));
  const hasAnyOverride =
    Object.keys(liveOverrides).length > 0 ||
    Boolean(custom.globalFontFamily || custom.globalBgColor || custom.globalTextColor || custom.globalCardBg || custom.hideAllOrnaments);

  const phoneW = 390;
  const phoneH = 740;
  const clampedZoom = Math.max(55, Math.min(130, zoom));

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0 bg-[#14161a] text-white">
      {/* Hidden File Inputs */}
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          onReadImageFile(file, (url) => {
            if (selectedLiveNode?.kind === 'image') {
              onUpdateLiveNode(selectedLiveNode.id, { imageUrl: url, label: selectedLiveNode.label });
              onToast('Foto berhasil diganti.');
            } else if (selectedElement?.type === 'image') {
              onUpdateElement(selectedElement.id, { content: url });
              onToast('Foto berhasil diganti.');
            } else {
              onAddImage(url);
            }
          });
        }}
      />
      <input
        ref={addPhotoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          onReadImageFile(file, (url) => {
            onAddImage(url);
            onToast('Foto baru ditambahkan.');
          });
        }}
      />

      {/* LEFT COLUMN: Simple 3-Tab Navigation */}
      <aside className="w-full lg:w-[250px] bg-[#1a1d23] border-b lg:border-b-0 lg:border-r border-[#2b303a] flex flex-col shrink-0 max-h-[280px] lg:max-h-none">
        <div className="grid grid-cols-3 gap-1 p-2.5 border-b border-[#2b303a] shrink-0">
          {(
            [
              { id: 'bagian', label: 'Bagian', icon: Layers },
              { id: 'warna', label: 'Warna', icon: Palette },
              { id: 'data', label: 'Data', icon: Users },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = leftTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setLeftTab(t.id)}
                className={`py-2 px-1 rounded-xl flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#00c4cc] text-[#0c141d]'
                    : 'bg-[#22262e] text-[#b4bcc6] hover:text-white hover:bg-[#2a2f3a]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {leftTab === 'bagian' && (
            <>
              <button
                type="button"
                onClick={() => onSetPreviewCoverOpen(!previewCoverOpen)}
                className="w-full py-2.5 px-3 rounded-xl bg-[#252a34] hover:bg-[#2f3542] border border-[#3a4250] text-xs font-semibold text-[#7df2f7] cursor-pointer transition-colors"
              >
                {previewCoverOpen ? '← Lihat Sampul Depan' : 'Buka Isi Undangan →'}
              </button>

              <div className="space-y-1">
                <p className="px-1 text-[10.5px] uppercase tracking-wider text-[#8892a0] font-semibold">
                  Loncat ke Bagian
                </p>
                {SIMPLE_SECTIONS.map((sec) => {
                  const active = activeSectionId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        onSwitchSection(sec.id);
                        onSelectLiveNode(null);
                        onSelectElement(null);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#00c4cc]/18 text-[#7df2f7] border border-[#00c4cc]/50'
                          : 'text-[#d6dbe2] hover:bg-[#252a34] border border-transparent'
                      }`}
                    >
                      {sec.label}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#2b303a] grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onAddText}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-[#252a34] hover:bg-[#2f3542] text-xs font-medium text-white cursor-pointer"
                >
                  <Type className="w-3.5 h-3.5 text-[#00c4cc]" />
                  + Teks
                </button>
                <button
                  type="button"
                  onClick={() => addPhotoInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-[#252a34] hover:bg-[#2f3542] text-xs font-medium text-white cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#00c4cc]" />
                  + Foto
                </button>
              </div>
            </>
          )}

          {leftTab === 'warna' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className="text-[11px] text-[#aeb6c2] block">Latar</span>
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(custom.globalBgColor ?? draft.palette.bg) ? (custom.globalBgColor ?? draft.palette.bg) : '#FFFFFF'}
                    onChange={(e) => {
                      onUpdateCustom({ globalBgColor: e.target.value });
                      onUpdatePalette({ bg: e.target.value });
                    }}
                    className="w-full h-10 rounded-xl bg-[#101318] border border-[#353c48] p-1 cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#aeb6c2] block">Aksen</span>
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(draft.palette.accent) ? draft.palette.accent : '#C5A059'}
                    onChange={(e) => onUpdatePalette({ accent: e.target.value })}
                    className="w-full h-10 rounded-xl bg-[#101318] border border-[#353c48] p-1 cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#aeb6c2] block">Judul</span>
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(custom.globalTextColor ?? draft.palette.text) ? (custom.globalTextColor ?? draft.palette.text) : '#1E293B'}
                    onChange={(e) => {
                      onUpdateCustom({ globalTextColor: e.target.value });
                      onUpdatePalette({ text: e.target.value });
                    }}
                    className="w-full h-10 rounded-xl bg-[#101318] border border-[#353c48] p-1 cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#aeb6c2] block">Kartu</span>
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(custom.globalCardBg ?? draft.palette.surface) ? (custom.globalCardBg ?? draft.palette.surface) : '#FFFFFF'}
                    onChange={(e) => onUpdateCustom({ globalCardBg: e.target.value })}
                    className="w-full h-10 rounded-xl bg-[#101318] border border-[#353c48] p-1 cursor-pointer"
                  />
                </label>
              </div>

              <label className="space-y-1.5 block">
                <span className="text-[11px] text-[#aeb6c2] block">Font Utama</span>
                <select
                  value={custom.globalFontFamily ?? ''}
                  onChange={(e) => onUpdateCustom({ globalFontFamily: e.target.value || undefined })}
                  className="w-full px-3 py-2 rounded-xl bg-[#101318] border border-[#353c48] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                >
                  <option value="">Font Bawaan Tema</option>
                  {fontOptions.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-[11px] text-[#aeb6c2] flex justify-between">
                  <span>Sudut Kartu</span>
                  <span className="text-white">{custom.globalBorderRadius ?? 24}px</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={custom.globalBorderRadius ?? 24}
                  onChange={(e) => onUpdateCustom({ globalBorderRadius: Number(e.target.value) })}
                  className="w-full accent-[#00c4cc]"
                />
              </label>

              <button
                type="button"
                onClick={() => onUpdateCustom({ hideAllOrnaments: !custom.hideAllOrnaments })}
                className={`w-full py-2.5 px-3 rounded-xl text-xs font-medium border cursor-pointer ${
                  custom.hideAllOrnaments
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                    : 'bg-[#252a34] border-[#353c48] text-[#e5e7eb] hover:bg-[#2f3542]'
                }`}
              >
                {custom.hideAllOrnaments ? 'Tampilkan Semua Ornamen' : 'Sembunyikan Ornamen'}
              </button>

              {hasAnyOverride && (
                <button
                  type="button"
                  onClick={onResetAllLiveOverrides}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#252a34] hover:bg-rose-500/20 border border-[#353c48] text-xs font-medium text-rose-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Kembalikan Desain Asli
                </button>
              )}
            </div>
          )}

          {leftTab === 'data' && (
            <CanvasInvitationDataTab
              invitations={previewInvitations}
              draft={invDraft}
              onSelectInvitation={onSelectInvitation}
              onChange={onChangeInvDraft}
              onFocusSection={(secId) => onSwitchSection(secId)}
              onNotify={onToast}
            />
          )}
        </div>
      </aside>

      {/* CENTER COLUMN: Clean, Spacious Live Invitation Preview */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-[#111317]">
        <div className="flex-1 overflow-auto p-5 flex">
          <div
            className="m-auto relative shrink-0 transition-[width,height] duration-150 ease-out"
            style={{
              width: `${Math.round(phoneW * (clampedZoom / 100))}px`,
              height: `${Math.round(phoneH * (clampedZoom / 100))}px`,
            }}
          >
            <div
              style={{
                width: `${phoneW}px`,
                height: `${phoneH}px`,
                transform: `scale(${clampedZoom / 100})`,
                transformOrigin: 'top left',
              }}
              className="relative rounded-[40px] bg-[#FAF9F7] p-[8px] shadow-[0_24px_60px_rgba(0,0,0,0.5)] border border-white ring-1 ring-black/20"
            >
              <div className="w-full h-full rounded-[32px] overflow-hidden relative bg-white">
                {effectiveInvitation ? (
                  <InvitationView
                    invitation={effectiveInvitation}
                    theme={draft}
                    guestName="Budi Santoso"
                    rsvps={[]}
                    onSubmitRsvp={() => onToast('Simulasi RSVP terkirim!')}
                    embedded
                    externalCoverOpen={previewCoverOpen}
                    onCoverOpenChange={onSetPreviewCoverOpen}
                    focusSectionId={activeSectionId}
                    focusTrigger={sectionFocusSeq}
                    studioInteractive
                    studioSelectedLiveNodeId={selectedLiveNode?.id ?? ''}
                    studioSelectedElementId={selectedElement?.id ?? ''}
                    studioInlineEditingLiveNodeId={liveInlineEditNodeId}
                    studioInlineEditingElementId={inlineEditingElementId}
                    onStudioSelectLiveNode={(node) => {
                      onSelectElement(null);
                      onSelectLiveNode(node);
                    }}
                    onStudioUpdateLiveNode={onUpdateLiveNode}
                    onStudioLiveNodeDoubleClick={(node) => {
                      onSelectElement(null);
                      onSelectLiveNode(node);
                      if (node.kind === 'image') {
                        uploadInputRef.current?.click();
                      } else {
                        onLiveNodeDoubleClick(node);
                      }
                    }}
                    onStudioLiveInlineCommit={onLiveInlineCommit}
                    onStudioLiveInlineCancel={onLiveInlineCancel}
                    onStudioSelectElement={(el) => {
                      onSelectLiveNode(null);
                      onSelectElement(el);
                    }}
                    onStudioUpdateElement={onUpdateElement}
                    onStudioElementDoubleClick={onElementDoubleClick}
                    onStudioElementInlineCommit={onElementInlineCommit}
                    onStudioElementInlineCancel={onElementInlineCancel}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm text-slate-500">
                    Pilih undangan atau tema di bagian atas.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Minimal Bottom Control Bar */}
        <div className="py-2.5 px-4 flex items-center justify-center gap-3 border-t border-[#22262e] bg-[#16191f] shrink-0">
          <button
            type="button"
            onClick={() => onSetPreviewCoverOpen(!previewCoverOpen)}
            className="px-3 py-1.5 rounded-lg bg-[#252a34] hover:bg-[#313846] text-xs font-medium text-white cursor-pointer"
          >
            {previewCoverOpen ? 'Lihat Sampul' : 'Buka Undangan'}
          </button>
          <div className="inline-flex items-center gap-1 bg-[#20242c] border border-[#303644] rounded-lg px-1.5 py-0.5">
            <button
              type="button"
              onClick={() => onSetZoom(Math.max(55, clampedZoom - 10))}
              className="p-1 rounded hover:bg-[#2d3340] text-[#cbd2db] cursor-pointer"
              aria-label="Perkecil"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSetZoom(95)}
              className="w-11 text-center text-[11px] font-medium text-white cursor-pointer"
            >
              {clampedZoom}%
            </button>
            <button
              type="button"
              onClick={() => onSetZoom(Math.min(130, clampedZoom + 10))}
              className="p-1 rounded hover:bg-[#2d3340] text-[#cbd2db] cursor-pointer"
              aria-label="Perbesar"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </main>

      {/* RIGHT COLUMN: Dedicated Calm Inspector (Never Overlaps Phone!) */}
      <aside className="w-full lg:w-[296px] bg-[#1a1d23] border-t lg:border-t-0 lg:border-l border-[#2b303a] flex flex-col shrink-0 max-h-[300px] lg:max-h-none">
        <div className="px-4 py-3 border-b border-[#2b303a] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-[#00c4cc] font-semibold">
              {selectedLiveNode
                ? 'Edit Elemen'
                : selectedElement
                ? 'Elemen Tambahan'
                : 'Cara Edit Cepat'}
            </p>
            <h3 className="text-sm font-semibold text-white truncate">
              {selectedLiveNode
                ? selectedLiveNode.label
                : selectedElement
                ? (selectedElement.type === 'image' ? 'Foto Tambahan' : 'Teks Tambahan')
                : 'Pilih Elemen di Tengah'}
            </h3>
          </div>
          {selectedLiveNode && liveOverrides[selectedLiveNode.id] && (
            <button
              type="button"
              onClick={() => onResetLiveNode(selectedLiveNode.id)}
              className="p-1.5 rounded-lg bg-[#252a34] hover:bg-[#313846] text-[#7df2f7] cursor-pointer shrink-0"
              title="Kembalikan elemen ke asli"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {selectedLiveNode ? (
            <>
              {(selectedLiveNode.kind === 'text' || selectedLiveNode.kind === 'button') && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-medium text-[#d2d8e0]">Isi Teks</label>
                    <button
                      type="button"
                      onClick={() => onStartLiveInlineEdit(selectedLiveNode.id)}
                      className="inline-flex items-center gap-1 text-[10.5px] text-[#00c4cc] hover:underline cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" /> Ketik Langsung
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={activeOv.text ?? selectedLiveNode.origText}
                    onChange={(e) =>
                      onUpdateLiveNode(
                        selectedLiveNode.id,
                        { text: e.target.value, label: selectedLiveNode.label },
                        false
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#111419] border border-[#353c48] text-xs text-white focus:outline-none focus:border-[#00c4cc] resize-none"
                  />
                </div>
              )}

              {selectedLiveNode.kind === 'image' && (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#00c4cc] hover:bg-[#19d3db] text-[#0b131e] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    Upload Foto Baru
                  </button>
                  <input
                    type="text"
                    placeholder="Atau tempel link foto https://..."
                    value={activeOv.imageUrl ?? selectedLiveNode.origSrc}
                    onChange={(e) =>
                      onUpdateLiveNode(selectedLiveNode.id, {
                        imageUrl: e.target.value,
                        label: selectedLiveNode.label,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#111419] border border-[#353c48] text-[11px] text-white focus:outline-none focus:border-[#00c4cc]"
                  />
                </div>
              )}

              {(selectedLiveNode.kind === 'text' || selectedLiveNode.kind === 'button') && (
                <div className="space-y-3">
                  <label className="space-y-1 block">
                    <span className="text-[11px] text-[#aeb6c2] flex justify-between">
                      <span>Ukuran Huruf</span>
                      <span className="text-white">{activeOv.fontSize ?? selectedLiveNode.computedFontSize}px</span>
                    </span>
                    <input
                      type="range"
                      min={10}
                      max={72}
                      value={activeOv.fontSize ?? selectedLiveNode.computedFontSize}
                      onChange={(e) =>
                        onUpdateLiveNode(selectedLiveNode.id, {
                          fontSize: Number(e.target.value),
                          label: selectedLiveNode.label,
                        })
                      }
                      className="w-full accent-[#00c4cc]"
                    />
                  </label>

                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'left', icon: AlignLeft },
                        { id: 'center', icon: AlignCenter },
                        { id: 'right', icon: AlignRight },
                      ] as const
                    ).map((a) => {
                      const Icon = a.icon;
                      const active = (activeOv.textAlign ?? selectedLiveNode.computedTextAlign) === a.id;
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() =>
                            onUpdateLiveNode(selectedLiveNode.id, {
                              textAlign: a.id,
                              label: selectedLiveNode.label,
                            })
                          }
                          className={`flex-1 py-2 rounded-xl flex items-center justify-center cursor-pointer ${
                            active ? 'bg-[#00c4cc] text-[#0c141d]' : 'bg-[#252a34] text-[#d2d8e0] hover:bg-[#303644]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLiveNode(selectedLiveNode.id, {
                          fontWeight: activeOv.fontWeight === '700' ? '400' : '700',
                          label: selectedLiveNode.label,
                        })
                      }
                      className={`px-3 py-2 rounded-xl font-bold cursor-pointer ${
                        activeOv.fontWeight === '700' ? 'bg-[#00c4cc] text-[#0c141d]' : 'bg-[#252a34] text-white'
                      }`}
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLiveNode(selectedLiveNode.id, {
                          italic: !activeOv.italic,
                          label: selectedLiveNode.label,
                        })
                      }
                      className={`px-3 py-2 rounded-xl italic cursor-pointer ${
                        activeOv.italic ? 'bg-[#00c4cc] text-[#0c141d]' : 'bg-[#252a34] text-white'
                      }`}
                    >
                      I
                    </button>
                  </div>

                  <select
                    value={activeOv.fontFamily ?? ''}
                    onChange={(e) =>
                      onUpdateLiveNode(selectedLiveNode.id, {
                        fontFamily: e.target.value || undefined,
                        label: selectedLiveNode.label,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#111419] border border-[#353c48] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                  >
                    <option value="">Font Bawaan Tema</option>
                    {fontOptions.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                {selectedLiveNode.kind !== 'image' && (
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#aeb6c2] block">Warna Teks</span>
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(activeOv.color ?? '') ? activeOv.color : draft.palette.text}
                      onChange={(e) =>
                        onUpdateLiveNode(selectedLiveNode.id, {
                          color: e.target.value,
                          label: selectedLiveNode.label,
                        })
                      }
                      className="w-full h-9 rounded-xl bg-[#111419] border border-[#353c48] p-0.5 cursor-pointer"
                    />
                  </label>
                )}
                <label className={`space-y-1 ${selectedLiveNode.kind === 'image' ? 'col-span-2' : ''}`}>
                  <span className="text-[11px] text-[#aeb6c2] block">
                    {selectedLiveNode.kind === 'image' ? 'Warna Bingkai' : 'Warna Latar'}
                  </span>
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(activeOv.bgColor ?? '') ? activeOv.bgColor : draft.palette.surface}
                    onChange={(e) =>
                      onUpdateLiveNode(selectedLiveNode.id, {
                        bgColor: e.target.value,
                        label: selectedLiveNode.label,
                      })
                    }
                    className="w-full h-9 rounded-xl bg-[#111419] border border-[#353c48] p-0.5 cursor-pointer"
                  />
                </label>
              </div>

              {(selectedLiveNode.kind === 'image' || selectedLiveNode.kind === 'card') && (
                <div className="space-y-3">
                  <label className="space-y-1 block">
                    <span className="text-[11px] text-[#aeb6c2] flex justify-between">
                      <span>Ukuran</span>
                      <span className="text-white">{Math.round((activeOv.scale ?? 1) * 100)}%</span>
                    </span>
                    <input
                      type="range"
                      min={0.5}
                      max={2}
                      step={0.05}
                      value={activeOv.scale ?? 1}
                      onChange={(e) =>
                        onUpdateLiveNode(selectedLiveNode.id, {
                          scale: Number(e.target.value),
                          label: selectedLiveNode.label,
                        })
                      }
                      className="w-full accent-[#00c4cc]"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[11px] text-[#aeb6c2] flex justify-between">
                      <span>Sudut Bulat</span>
                      <span className="text-white">{activeOv.borderRadius ?? 0}px</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={48}
                      value={activeOv.borderRadius ?? 0}
                      onChange={(e) =>
                        onUpdateLiveNode(selectedLiveNode.id, {
                          borderRadius: Number(e.target.value),
                          label: selectedLiveNode.label,
                        })
                      }
                      className="w-full accent-[#00c4cc]"
                    />
                  </label>
                </div>
              )}

              {/* Collapsible Advanced Tweaks */}
              <details className="rounded-xl bg-[#20242c] border border-[#2f3644] group">
                <summary className="px-3 py-2.5 text-[11px] font-semibold text-[#c7cfd9] cursor-pointer list-none flex items-center justify-between">
                  <span>Posisi, Rotasi &amp; Efek Lainnya</span>
                  <ChevronDown className="w-3.5 h-3.5 transition-transform group-open:rotate-180" />
                </summary>
                <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-[#2f3644]">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#9aa3b0] block">Geser X ({activeOv.x ?? 0}px)</span>
                      <input
                        type="range"
                        min={-140}
                        max={140}
                        value={activeOv.x ?? 0}
                        onChange={(e) =>
                          onUpdateLiveNode(selectedLiveNode.id, { x: Number(e.target.value), label: selectedLiveNode.label })
                        }
                        className="w-full accent-[#00c4cc]"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#9aa3b0] block">Geser Y ({activeOv.y ?? 0}px)</span>
                      <input
                        type="range"
                        min={-140}
                        max={140}
                        value={activeOv.y ?? 0}
                        onChange={(e) =>
                          onUpdateLiveNode(selectedLiveNode.id, { y: Number(e.target.value), label: selectedLiveNode.label })
                        }
                        className="w-full accent-[#00c4cc]"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#9aa3b0] block">Rotasi ({activeOv.rotation ?? 0}°)</span>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={activeOv.rotation ?? 0}
                        onChange={(e) =>
                          onUpdateLiveNode(selectedLiveNode.id, { rotation: Number(e.target.value), label: selectedLiveNode.label })
                        }
                        className="w-full accent-[#00c4cc]"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#9aa3b0] block">Opasitas ({Math.round((activeOv.opacity ?? 1) * 100)}%)</span>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={activeOv.opacity ?? 1}
                        onChange={(e) =>
                          onUpdateLiveNode(selectedLiveNode.id, { opacity: Number(e.target.value), label: selectedLiveNode.label })
                        }
                        className="w-full accent-[#00c4cc]"
                      />
                    </label>
                  </div>
                  <label className="space-y-0.5 block">
                    <span className="text-[10px] text-[#9aa3b0] block">Animasi</span>
                    <select
                      value={activeOv.animation ?? 'none'}
                      onChange={(e) =>
                        onUpdateLiveNode(selectedLiveNode.id, { animation: e.target.value, label: selectedLiveNode.label })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#111419] border border-[#353c48] text-[11px] text-white"
                    >
                      {ELEMENT_ANIMATION_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </details>

              <div className="flex gap-2 pt-2 border-t border-[#2b303a]">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateLiveNode(selectedLiveNode.id, {
                      hidden: !activeOv.hidden,
                      label: selectedLiveNode.label,
                    })
                  }
                  className="flex-1 py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {activeOv.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {activeOv.hidden ? 'Tampilkan' : 'Sembunyikan'}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectLiveNode(null)}
                  className="py-2 px-4 rounded-xl bg-[#252a34] hover:bg-[#313846] text-white text-xs font-medium cursor-pointer"
                >
                  Selesai
                </button>
              </div>
            </>
          ) : selectedElement ? (
            <>
              {selectedElement.type === 'image' ? (
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#00c4cc] hover:bg-[#19d3db] text-[#0b131e] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Ganti Foto
                </button>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-[#d2d8e0] block">Isi Teks</label>
                  <textarea
                    rows={3}
                    value={selectedElement.content}
                    onChange={(e) => onUpdateElement(selectedElement.id, { content: e.target.value }, false)}
                    className="w-full px-3 py-2 rounded-xl bg-[#111419] border border-[#353c48] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                  />
                </div>
              )}

              {selectedElement.type !== 'image' && (
                <div className="space-y-3">
                  <label className="space-y-1 block">
                    <span className="text-[11px] text-[#aeb6c2] flex justify-between">
                      <span>Ukuran</span>
                      <span className="text-white">{selectedElement.fontSize ?? 18}px</span>
                    </span>
                    <input
                      type="range"
                      min={10}
                      max={72}
                      value={selectedElement.fontSize ?? 18}
                      onChange={(e) => onUpdateElement(selectedElement.id, { fontSize: Number(e.target.value) })}
                      className="w-full accent-[#00c4cc]"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[11px] text-[#aeb6c2] block">Warna</span>
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(selectedElement.color ?? '') ? selectedElement.color : draft.palette.text}
                      onChange={(e) => onUpdateElement(selectedElement.id, { color: e.target.value })}
                      className="w-full h-9 rounded-xl bg-[#111419] border border-[#353c48] p-0.5 cursor-pointer"
                    />
                  </label>
                </div>
              )}

              <div className="flex gap-2 pt-2 border-t border-[#2b303a]">
                <button
                  type="button"
                  onClick={() => onDuplicateElement(selectedElement)}
                  className="flex-1 py-2 rounded-xl bg-[#252a34] hover:bg-[#313846] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Duplikat
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteElement(selectedElement.id)}
                  className="flex-1 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#20242d] border border-[#2f3644] space-y-2.5 text-[#cbd2db] leading-relaxed">
                <p className="text-white font-semibold text-xs">Mudah banget caranya:</p>
                <p>1. <strong className="text-[#7df2f7]">Klik sekali</strong> teks, tombol, atau foto di tengah untuk mengeditnya di sini.</p>
                <p>2. <strong className="text-[#7df2f7]">Klik 2×</strong> teks untuk mengetik langsung di atas undangan.</p>
                <p>3. <strong className="text-[#7df2f7]">Tarik kotak</strong> untuk menggeser atau ubah ukuran.</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onAddText}
                  className="py-2.5 px-2 rounded-xl bg-[#252a34] hover:bg-[#303644] text-xs font-medium text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Type className="w-3.5 h-3.5 text-[#00c4cc]" /> + Teks
                </button>
                <button
                  type="button"
                  onClick={() => addPhotoInputRef.current?.click()}
                  className="py-2.5 px-2 rounded-xl bg-[#252a34] hover:bg-[#303644] text-xs font-medium text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#00c4cc]" /> + Foto
                </button>
              </div>

              {hiddenEntries.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[#2b303a]">
                  <p className="text-[11px] font-medium text-amber-300">
                    Elemen Disembunyikan ({hiddenEntries.length})
                  </p>
                  {hiddenEntries.map(([nodeId, ov]) => (
                    <div
                      key={nodeId}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#20242d] border border-[#2f3644]"
                    >
                      <span className="text-[11px] text-[#e5e7eb] truncate">
                        {ov.label || nodeId}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateLiveNode(nodeId, { hidden: false })}
                        className="text-[11px] font-semibold text-[#00c4cc] hover:underline shrink-0 cursor-pointer"
                      >
                        Pulihkan
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
