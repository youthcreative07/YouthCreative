import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  HelpCircle,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { STUDIO_NAME } from '../data/seed';
import {
  buildGuestWhatsAppUrl,
  buildInvitationUrl,
  copyTextToClipboard,
  downloadRsvpsCsv,
  formatShortDate,
} from '../lib/storage';
import { resolvePackageSlot } from '../lib/packages';
import type { AttendanceStatus, GuestGroup, GuestItem, Invitation, RsvpEntry } from '../types';
import { ClientThemeSettingsPanel } from './ClientThemeSettingsPanel';

interface ClientDashboardProps {
  studioName?: string;
  invitation: Invitation;
  rsvps: RsvpEntry[];
  onUpdateInvitation: (inv: Invitation) => void;
  onNavigateInvitation: (slug: string, guestName?: string) => void;
  onNavigateHome: () => void;
}

type DashboardTab = 'rsvp' | 'guests' | 'settings';

const GUEST_GROUPS: GuestGroup[] = ['Keluarga', 'Teman', 'Rekan Kerja', 'VIP', 'Lainnya'];

const DEFAULT_CLIENT_WA_TEMPLATE = `Kepada Yth.
Bapak/Ibu/Saudara/i {nama_tamu}

Tanpa mengurangi rasa hormat, perkenankan kami mengundang Anda untuk menghadiri acara pernikahan kami:

{mempelai}
Tanggal: {tanggal}

Berikut tautan undangan digital kami:
{link}

Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.

Terima kasih.`;

export const ClientDashboard: React.FC<ClientDashboardProps> = ({
  studioName,
  invitation,
  rsvps,
  onUpdateInvitation,
  onNavigateInvitation,
  onNavigateHome,
}) => {
  const packageSlot = useMemo(
    () => resolvePackageSlot(invitation.packageTier),
    [invitation.packageTier]
  );
  const isTopTier = packageSlot === 'kintsugi';
  const isMidTier = packageSlot === 'dalkom';
  const isBasicTier = packageSlot === 'sora' || (!isTopTier && !isMidTier);

  const [activeTab, setActiveTab] = useState<DashboardTab>(() =>
    isBasicTier ? 'guests' : 'rsvp'
  );

  useEffect(() => {
    if (isBasicTier && activeTab === 'rsvp') {
      setActiveTab('guests');
    }
  }, [isBasicTier, activeTab]);

  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // RSVP filters
  const [rsvpSearch, setRsvpSearch] = useState('');
  const [rsvpStatusFilter, setRsvpStatusFilter] = useState<'all' | AttendanceStatus>('all');

  // Guest add forms
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestPhone, setNewGuestPhone] = useState('');
  const [newGuestGroup, setNewGuestGroup] = useState<GuestGroup>('Teman');
  const [showBulkForm, setShowBulkForm] = useState(false);
  const [bulkNames, setBulkNames] = useState('');
  const [bulkGroup, setBulkGroup] = useState<GuestGroup>('Teman');
  const [guestSearch, setGuestSearch] = useState('');
  const [guestGroupFilter, setGuestGroupFilter] = useState<'all' | GuestGroup>('all');
  const [showTemplateEditor, setShowTemplateEditor] = useState(false);

  const guestList = useMemo(() => invitation.guestList ?? [], [invitation.guestList]);
  const externalWaTemplate =
    invitation.waTemplate !== undefined
      ? invitation.waTemplate
      : DEFAULT_CLIENT_WA_TEMPLATE;
  const [draftWaTemplate, setDraftWaTemplate] = useState<string>(externalWaTemplate);
  const isEditingTemplateRef = useRef(false);
  const templateDebounceRef = useRef<number | null>(null);
  const latestInvitationRef = useRef(invitation);
  latestInvitationRef.current = invitation;
  const latestDraftTemplateRef = useRef(draftWaTemplate);
  latestDraftTemplateRef.current = draftWaTemplate;
  const onUpdateInvitationRef = useRef(onUpdateInvitation);
  onUpdateInvitationRef.current = onUpdateInvitation;

  useEffect(() => {
    if (isEditingTemplateRef.current) return;
    setDraftWaTemplate(externalWaTemplate);
  }, [externalWaTemplate]);

  useEffect(() => {
    return () => {
      if (templateDebounceRef.current !== null) {
        window.clearTimeout(templateDebounceRef.current);
      }
    };
  }, []);

  const waTemplate = draftWaTemplate;

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2600);
  };

  const handleCopy = async (key: string, text: string, label: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      showToast(label);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    }
  };

  // All RSVPs for this invitation slug
  const invitationRsvps = useMemo(() => {
    return rsvps
      .filter((r) => r.invitationSlug === invitation.slug)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [rsvps, invitation.slug]);

  const rsvpStats = useMemo(() => {
    const attending = invitationRsvps.filter((r) => r.status === 'Hadir');
    const totalSeats = attending.reduce((sum, item) => sum + (Number(item.guestCount) || 0), 0);
    return {
      totalResponses: invitationRsvps.length,
      hadir: attending.length,
      totalSeats,
      ragu: invitationRsvps.filter((r) => r.status === 'Masih Ragu').length,
      tidakHadir: invitationRsvps.filter((r) => r.status === 'Tidak Hadir').length,
    };
  }, [invitationRsvps]);

  const filteredRsvps = useMemo(() => {
    const q = rsvpSearch.trim().toLowerCase();
    return invitationRsvps.filter((entry) => {
      if (rsvpStatusFilter !== 'all' && entry.status !== rsvpStatusFilter) return false;
      if (!q) return true;
      return (
        entry.guestName.toLowerCase().includes(q) ||
        entry.message.toLowerCase().includes(q)
      );
    });
  }, [invitationRsvps, rsvpSearch, rsvpStatusFilter]);

  // Fast case-insensitive lookup of latest RSVP status by guest name
  const rsvpByGuestName = useMemo(() => {
    const map = new Map<string, RsvpEntry>();
    for (const r of invitationRsvps) {
      const normalized = r.guestName.trim().toLowerCase();
      if (normalized && !map.has(normalized)) {
        map.set(normalized, r);
      }
    }
    return map;
  }, [invitationRsvps]);

  const filteredGuests = useMemo(() => {
    const q = guestSearch.trim().toLowerCase();
    return guestList.filter((g) => {
      if (guestGroupFilter !== 'all' && g.group !== guestGroupFilter) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        (g.phone ?? '').toLowerCase().includes(q) ||
        g.group.toLowerCase().includes(q)
      );
    });
  }, [guestList, guestSearch, guestGroupFilter]);

  const sentCount = useMemo(() => guestList.filter((g) => g.sent).length, [guestList]);

  const persistGuestList = (nextList: GuestItem[]) => {
    onUpdateInvitation({
      ...invitation,
      guestList: nextList,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddSingleGuest = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newGuestName.trim();
    if (!trimmedName) return;

    const alreadyExists = guestList.some(
      (g) => g.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (alreadyExists) {
      showToast(`Nama "${trimmedName}" sudah ada di daftar tamu.`);
      return;
    }

    const newItem: GuestItem = {
      id: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      phone: newGuestPhone.trim() || undefined,
      group: newGuestGroup,
      sent: false,
      createdAt: new Date().toISOString(),
    };

    persistGuestList([newItem, ...guestList]);
    setNewGuestName('');
    setNewGuestPhone('');
    showToast(`Tamu "${trimmedName}" ditambahkan.`);
  };

  const handleAddBulkGuests = () => {
    const rawLines = bulkNames
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (rawLines.length === 0) return;

    const existingNames = new Set(guestList.map((g) => g.name.trim().toLowerCase()));
    const created: GuestItem[] = [];
    const now = new Date().toISOString();

    for (const name of rawLines) {
      const key = name.toLowerCase();
      if (existingNames.has(key)) continue;
      existingNames.add(key);
      created.push({
        id: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        group: bulkGroup,
        sent: false,
        createdAt: now,
      });
    }

    if (created.length === 0) {
      showToast('Semua nama yang dimasukkan sudah ada di daftar.');
      return;
    }

    persistGuestList([...created, ...guestList]);
    setBulkNames('');
    setShowBulkForm(false);
    showToast(`${created.length} tamu baru berhasil ditambahkan.`);
  };

  const handleToggleSent = (id: string) => {
    persistGuestList(
      guestList.map((g) => (g.id === id ? { ...g, sent: !g.sent } : g))
    );
  };

  const handleDeleteGuest = (id: string) => {
    const target = guestList.find((g) => g.id === id);
    persistGuestList(guestList.filter((g) => g.id !== id));
    if (target) {
      showToast(`"${target.name}" dihapus dari daftar tamu.`);
    }
  };

  const handleUpdateTemplate = (nextTemplate: string, immediate = false) => {
    isEditingTemplateRef.current = !immediate;
    setDraftWaTemplate(nextTemplate);
    if (templateDebounceRef.current !== null) {
      window.clearTimeout(templateDebounceRef.current);
      templateDebounceRef.current = null;
    }
    if (immediate) {
      onUpdateInvitationRef.current({
        ...latestInvitationRef.current,
        waTemplate: nextTemplate,
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    templateDebounceRef.current = window.setTimeout(() => {
      templateDebounceRef.current = null;
      onUpdateInvitationRef.current({
        ...latestInvitationRef.current,
        waTemplate: latestDraftTemplateRef.current,
        updatedAt: new Date().toISOString(),
      });
    }, 450);
  };

  const flushTemplateUpdate = () => {
    isEditingTemplateRef.current = false;
    if (templateDebounceRef.current !== null) {
      window.clearTimeout(templateDebounceRef.current);
      templateDebounceRef.current = null;
      onUpdateInvitationRef.current({
        ...latestInvitationRef.current,
        waTemplate: latestDraftTemplateRef.current,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const coupleTitle = `${invitation.groom.nickname} & ${invitation.bride.nickname}`;
  const eventDateText = formatShortDate(invitation.akad.date);
  const publicInviteUrl = buildInvitationUrl(invitation.slug);

  const buildGuestMessage = (name: string, link: string) => {
    const activeTpl = waTemplate.trim() ? waTemplate : DEFAULT_CLIENT_WA_TEMPLATE;
    return activeTpl
      .replace(/\{nama_tamu\}/g, name)
      .replace(/\{mempelai\}/g, coupleTitle)
      .replace(/\{tanggal\}/g, eventDateText)
      .replace(/\{link\}/g, link);
  };

  const handleExportCsv = () => {
    if (invitationRsvps.length === 0) {
      showToast('Belum ada data kehadiran untuk diekspor.');
      return;
    }
    downloadRsvpsCsv(invitation.slug, invitationRsvps);
    showToast('File CSV daftar hadir berhasil diunduh.');
  };

  const renderStatusBadge = (status: AttendanceStatus) => {
    if (status === 'Hadir') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-medium whitespace-nowrap">
          <CheckCircle2 className="w-3 h-3" />
          Hadir
        </span>
      );
    }
    if (status === 'Masih Ragu') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-medium whitespace-nowrap">
          <HelpCircle className="w-3 h-3" />
          Masih Ragu
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200 text-[11px] font-medium whitespace-nowrap">
        <XCircle className="w-3 h-3" />
        Tidak Hadir
      </span>
    );
  };

  return (
    <div className="min-h-[100dvh] overflow-x-clip yc-hero-ambient bg-[#F8FAFC] text-[#0F1B3D]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-[#DCE5F4]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <button
              type="button"
              onClick={onNavigateHome}
              className="text-[11px] uppercase tracking-[0.22em] text-[#2352C4] font-medium hover:underline cursor-pointer"
            >
              {studioName || STUDIO_NAME} · Dashboard Mempelai
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-medium leading-tight truncate">
              {coupleTitle}
            </h1>
            <p className="text-xs text-[#52607D] font-mono-data">
              {eventDateText} · /{invitation.slug}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                void handleCopy('public-link', publicInviteUrl, 'Link undangan umum tersalin.')
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-medium text-[#0F1B3D] hover:bg-[#EEF3FB] cursor-pointer whitespace-nowrap"
            >
              {copiedKey === 'public-link' ? (
                <Check className="w-3.5 h-3.5 text-[#2352C4]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              Salin Link Tamu
            </button>
            <button
              type="button"
              onClick={() => onNavigateInvitation(invitation.slug)}
              className="yc-brand-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Lihat Undangan
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Toast notification */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-lg bg-[#0F1B3D] text-white text-xs font-medium shadow-[0_10px_28px_-6px_rgba(15,27,61,0.45)] animate-fade-in">
            {toast}
          </div>
        )}

        {/* KPI summary row disesuaikan per Paket */}
        {isBasicTier ? (
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] rounded-xl border border-[#DCE5F4] p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#52607D]">Total Tamu</p>
              <p className="font-mono-data text-2xl font-semibold text-[#0F1B3D]">
                {guestList.length}
              </p>
              <p className="text-[10px] text-[#52607D]">Nama terdaftar</p>
            </div>
            <div className="bg-white shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] rounded-xl border border-[#DCE5F4] p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-emerald-700">Terkirim</p>
              <p className="font-mono-data text-2xl font-semibold text-emerald-800">
                {sentCount}
              </p>
              <p className="text-[10px] text-emerald-600">Undangan dibagikan</p>
            </div>
            <div className="bg-white shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] rounded-xl border border-[#DCE5F4] p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#2352C4]">Siap Kirim</p>
              <p className="font-mono-data text-2xl font-semibold text-[#2352C4]">
                {Math.max(guestList.length - sentCount, 0)}
              </p>
              <p className="text-[10px] text-[#2352C4]">Link ?to= personal</p>
            </div>
            <div className="bg-white shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] rounded-xl border border-[#DCE5F4] p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-amber-700">Paket Layanan</p>
              <p className="text-base font-bold text-[#0F1B3D] truncate">
                Paket Sora (Dasar)
              </p>
              <p className="text-[10px] text-amber-700">Link &amp; WA Unlimited</p>
            </div>
          </section>
        ) : (
          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            <div className="bg-white shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] rounded-xl border border-[#DCE5F4] p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#52607D]">Total Respons</p>
              <p className="font-mono-data text-2xl font-semibold text-[#0F1B3D]">
                {rsvpStats.totalResponses}
              </p>
            </div>
            <div className="bg-white shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] rounded-xl border border-[#DCE5F4] p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-emerald-700">Hadir</p>
              <p className="font-mono-data text-2xl font-semibold text-emerald-800">
                {rsvpStats.hadir}
              </p>
            </div>
            <div className="bg-white shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] rounded-xl border border-[#DCE5F4] p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#2352C4]">Estimasi Kursi</p>
              <p className="font-mono-data text-2xl font-semibold text-[#2352C4]">
                {rsvpStats.totalSeats}
              </p>
            </div>
            <div className="bg-white shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] rounded-xl border border-[#DCE5F4] p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-amber-700">Masih Ragu</p>
              <p className="font-mono-data text-2xl font-semibold text-amber-800">
                {rsvpStats.ragu}
              </p>
            </div>
            <div className="bg-white shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] rounded-xl border border-[#DCE5F4] p-4 space-y-1 col-span-2 sm:col-span-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-rose-700">Tidak Hadir</p>
              <p className="font-mono-data text-2xl font-semibold text-rose-800">
                {rsvpStats.tidakHadir}
              </p>
            </div>
          </section>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE5F4]">
          <div className="flex items-center gap-1">
            {!isBasicTier && (
              <button
                type="button"
                onClick={() => setActiveTab('rsvp')}
                className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'rsvp'
                    ? 'border-[#192D73] text-[#0F1B3D]'
                    : 'border-transparent text-[#52607D] hover:text-[#0F1B3D]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                Daftar Hadir &amp; Ucapan
                <span className="font-mono-data text-xs px-2 py-0.5 rounded-full bg-[#EEF3FB] text-[#52607D]">
                  {invitationRsvps.length}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('guests')}
              className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                activeTab === 'guests'
                  ? 'border-[#192D73] text-[#0F1B3D]'
                  : 'border-transparent text-[#52607D] hover:text-[#0F1B3D]'
              }`}
            >
              <Users className="w-4 h-4" />
              Kelola Tamu &amp; Link
              <span className="font-mono-data text-xs px-2 py-0.5 rounded-full bg-[#EEF3FB] text-[#52607D]">
                {guestList.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'border-[#192D73] text-[#0F1B3D]'
                  : 'border-transparent text-[#52607D] hover:text-[#0F1B3D]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {isBasicTier
                ? 'Pengaturan Bagikan'
                : isMidTier
                ? 'Gaya & Musik Latar'
                : 'Gaya, Font & Musik'}
            </button>
          </div>

          {activeTab === 'guests' && guestList.length > 0 && (
            <p className="text-xs text-[#52607D] pb-2 sm:pb-0">
              <span className="font-mono-data font-semibold text-[#0F1B3D]">{sentCount}</span> /{' '}
              <span className="font-mono-data">{guestList.length}</span> undangan ditandai terkirim
            </p>
          )}
        </div>

        {/* TAB 1: RSVP & UCAPAN */}
        {activeTab === 'rsvp' && (
          <section className="bg-white shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] rounded-xl border border-[#DCE5F4] overflow-hidden">
            <div className="p-5 border-b border-[#DCE5F4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-4 h-4 text-[#52607D] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={rsvpSearch}
                    onChange={(e) => setRsvpSearch(e.target.value)}
                    placeholder="Cari nama atau ucapan..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm focus:outline-none focus:border-[#2352C4]"
                  />
                </div>
                <select
                  value={rsvpStatusFilter}
                  onChange={(e) =>
                    setRsvpStatusFilter(e.target.value as 'all' | AttendanceStatus)
                  }
                  className="px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                >
                  <option value="all">Semua Status</option>
                  <option value="Hadir">Hadir</option>
                  <option value="Masih Ragu">Masih Ragu</option>
                  <option value="Tidak Hadir">Tidak Hadir</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-medium text-[#0F1B3D] hover:bg-[#EEF3FB] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>

            {filteredRsvps.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <p className="font-display text-2xl text-[#0F1B3D]">Belum ada konfirmasi</p>
                <p className="text-xs text-[#52607D] max-w-md mx-auto">
                  {invitationRsvps.length === 0
                    ? 'Bagikan link undangan kepada tamu Anda agar konfirmasi kehadiran dan doa restu langsung muncul di sini.'
                    : 'Tidak ada data yang cocok dengan kata kunci atau filter status saat ini.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="border-b border-[#DCE5F4] bg-[#EEF3FB]/80 text-[11px] uppercase tracking-[0.12em] text-[#52607D]">
                      <th className="py-3 px-5 font-medium">Nama Tamu</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-center">Jumlah</th>
                      <th className="py-3 px-4 font-medium">Ucapan &amp; Doa</th>
                      <th className="py-3 px-5 font-medium text-right">Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3FB] text-sm">
                    {filteredRsvps.map((entry) => (
                      <tr key={entry.id} className="hover:bg-[#EEF3FB]/70 transition-colors">
                        <td className="py-3.5 px-5 font-medium text-[#0F1B3D] whitespace-nowrap">
                          {entry.guestName}
                        </td>
                        <td className="py-3.5 px-4">{renderStatusBadge(entry.status)}</td>
                        <td className="py-3.5 px-4 text-center font-mono-data text-xs text-[#52607D]">
                          {entry.status === 'Hadir' ? `${entry.guestCount} orang` : '-'}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#52607D] max-w-sm leading-relaxed">
                          {entry.message || <span className="italic text-[#52607D]">Tanpa ucapan</span>}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono-data text-[11px] text-[#52607D] whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(entry.createdAt).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: KELOLA TAMU & LINK */}
        {activeTab === 'guests' && (
          <div className="space-y-6">
            {/* Add Guest Panel */}
            <section className="bg-white shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] rounded-xl border border-[#DCE5F4] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-medium">Tambah Nama Tamu</h2>
                  <p className="text-xs text-[#52607D]">
                    Setiap tamu otomatis mendapatkan link undangan personal dan pesan WhatsApp siap kirim.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTemplateEditor((v) => !v)}
                    className="px-3 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-medium text-[#52607D] hover:bg-[#EEF3FB] cursor-pointer"
                  >
                    {showTemplateEditor ? 'Tutup Template WA' : 'Edit Template WA'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBulkForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2352C4]/30 bg-[#EEF3FB] text-xs font-medium text-[#192D73] hover:bg-[#DCE5F4]/70 transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {showBulkForm ? 'Tutup Tambah Massal' : 'Tambah Banyak Sekaligus'}
                  </button>
                </div>
              </div>

              {/* Single Add Form */}
              <form
                onSubmit={handleAddSingleGuest}
                className="grid sm:grid-cols-[1fr_180px_150px_auto] gap-3 items-end"
              >
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[#52607D]">
                    Nama Tamu *
                  </label>
                  <input
                    type="text"
                    required
                    value={newGuestName}
                    onChange={(e) => setNewGuestName(e.target.value)}
                    placeholder="Contoh: Budi Santoso & Partner"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-sm focus:outline-none focus:border-[#2352C4]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[#52607D]">
                    No. WA (Opsional)
                  </label>
                  <input
                    type="tel"
                    value={newGuestPhone}
                    onChange={(e) => setNewGuestPhone(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-sm font-mono-data focus:outline-none focus:border-[#2352C4]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[#52607D]">
                    Grup
                  </label>
                  <select
                    value={newGuestGroup}
                    onChange={(e) => setNewGuestGroup(e.target.value as GuestGroup)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-sm focus:outline-none focus:border-[#2352C4]"
                  >
                    {GUEST_GROUPS.map((grp) => (
                      <option key={grp} value={grp}>
                        {grp}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="yc-brand-btn inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Tambah
                </button>
              </form>

              {/* Bulk Add Form */}
              {showBulkForm && (
                <div className="pt-4 border-t border-[#DCE5F4] space-y-3 animate-fade-in">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-medium text-[#52607D]">
                      Masukkan banyak nama tamu (satu nama per baris)
                    </label>
                    <select
                      value={bulkGroup}
                      onChange={(e) => setBulkGroup(e.target.value as GuestGroup)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs"
                    >
                      {GUEST_GROUPS.map((grp) => (
                        <option key={grp} value={grp}>
                          Grup: {grp}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={4}
                    value={bulkNames}
                    onChange={(e) => setBulkNames(e.target.value)}
                    placeholder={'Keluarga Besar Bapak Hendra\nRina Putri & Suami\nDimas Prasetyo'}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-sm focus:outline-none focus:border-[#2352C4]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowBulkForm(false)}
                      className="px-4 py-2 rounded-lg border border-[#DCE5F4] text-xs font-medium hover:bg-[#EEF3FB] cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleAddBulkGuests}
                      className="yc-brand-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Simpan Daftar Tamu
                    </button>
                  </div>
                </div>
              )}

              {/* WA Template Editor */}
              {showTemplateEditor && (
                <div className="pt-4 border-t border-[#DCE5F4] space-y-2.5 animate-fade-in">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-medium text-[#52607D]">
                      Template Pesan Pengantar WhatsApp (otomatis tersimpan)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        handleUpdateTemplate(DEFAULT_CLIENT_WA_TEMPLATE, true);
                        showToast('Template WA dikembalikan ke standar.');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] text-[#2352C4] hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset Default
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={waTemplate}
                    onChange={(e) => handleUpdateTemplate(e.target.value)}
                    onBlur={flushTemplateUpdate}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-xs leading-relaxed focus:outline-none focus:border-[#2352C4]"
                  />
                  <p className="text-[11px] text-[#52607D]">
                    Variabel otomatis:{' '}
                    <code className="font-mono-data px-1 py-0.5 rounded bg-[#EEF3FB]">{'{nama_tamu}'}</code>{' '}
                    <code className="font-mono-data px-1 py-0.5 rounded bg-[#EEF3FB]">{'{mempelai}'}</code>{' '}
                    <code className="font-mono-data px-1 py-0.5 rounded bg-[#EEF3FB]">{'{tanggal}'}</code>{' '}
                    <code className="font-mono-data px-1 py-0.5 rounded bg-[#EEF3FB]">{'{link}'}</code>
                  </p>
                </div>
              )}
            </section>

            {/* Guest List Table */}
            <section className="bg-white shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] rounded-xl border border-[#DCE5F4] overflow-hidden">
              <div className="p-5 border-b border-[#DCE5F4] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search className="w-4 h-4 text-[#52607D] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={guestSearch}
                      onChange={(e) => setGuestSearch(e.target.value)}
                      placeholder="Cari nama atau nomor WA..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm focus:outline-none focus:border-[#2352C4]"
                    />
                  </div>
                  <select
                    value={guestGroupFilter}
                    onChange={(e) => setGuestGroupFilter(e.target.value as 'all' | GuestGroup)}
                    className="px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm focus:outline-none focus:border-[#2352C4]"
                  >
                    <option value="all">Semua Grup</option>
                    {GUEST_GROUPS.map((grp) => (
                      <option key={grp} value={grp}>
                        {grp}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-[#52607D]">
                  Menampilkan <span className="font-mono-data font-medium">{filteredGuests.length}</span> tamu
                </p>
              </div>

              {filteredGuests.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <p className="font-display text-2xl text-[#0F1B3D]">Daftar tamu masih kosong</p>
                  <p className="text-xs text-[#52607D]">
                    Tambahkan nama tamu di formulir atas untuk langsung membuat link personal dan pesan WhatsApp.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto overscroll-x-contain">
                  <table className="w-full text-left border-collapse min-w-[780px]">
                    <thead>
                      <tr className="border-b border-[#DCE5F4] bg-[#EEF3FB]/80 text-[11px] uppercase tracking-[0.12em] text-[#52607D]">
                        <th className="py-3 px-5 font-medium">Nama Tamu</th>
                        <th className="py-3 px-4 font-medium">Grup</th>
                        <th className="py-3 px-4 font-medium">
                          {isBasicTier ? 'Tautan Tamu' : 'Status RSVP'}
                        </th>
                        <th className="py-3 px-4 font-medium">Status Kirim</th>
                        <th className="py-3 px-5 font-medium text-right">Aksi Link &amp; WA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF3FB] text-sm">
                      {filteredGuests.map((guest) => {
                        const inviteLink = buildInvitationUrl(invitation.slug, guest.name);
                        const waText = buildGuestMessage(guest.name, inviteLink);
                        const waUrl = buildGuestWhatsAppUrl(waText, guest.phone);
                        const matchedRsvp = rsvpByGuestName.get(guest.name.trim().toLowerCase());

                        return (
                          <tr key={guest.id} className="hover:bg-[#EEF3FB]/70 transition-colors">
                            <td className="py-3.5 px-5">
                              <p className="font-medium text-[#0F1B3D]">{guest.name}</p>
                              {guest.phone && (
                                <p className="text-[11px] font-mono-data text-[#52607D]">
                                  {guest.phone}
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#52607D]">{guest.group}</td>
                            <td className="py-3.5 px-4">
                              {isBasicTier ? (
                                <span className="text-xs text-[#2352C4] font-medium">
                                  Tautan Siap (?to=)
                                </span>
                              ) : matchedRsvp ? (
                                renderStatusBadge(matchedRsvp.status)
                              ) : (
                                <span className="text-xs text-[#52607D]">Belum konfirmasi</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <button
                                type="button"
                                onClick={() => handleToggleSent(guest.id)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer transition-colors ${
                                  guest.sent
                                    ? 'bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white border-[#192D73]'
                                    : 'bg-white text-[#52607D] border-[#DCE5F4] hover:bg-[#EEF3FB]'
                                }`}
                              >
                                <Send className="w-3 h-3" />
                                {guest.sent ? 'Terkirim' : 'Belum'}
                              </button>
                            </td>
                            <td className="py-3.5 px-5">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onNavigateInvitation(invitation.slug, guest.name)}
                                  className="px-2.5 py-1.5 rounded-md border border-[#DCE5F4] bg-white text-xs hover:bg-[#EEF3FB] cursor-pointer"
                                  title="Buka undangan dengan nama tamu ini"
                                >
                                  Buka
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopy(
                                      `guest-link-${guest.id}`,
                                      inviteLink,
                                      `Link untuk ${guest.name} tersalin.`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#DCE5F4] bg-white text-xs hover:bg-[#EEF3FB] cursor-pointer"
                                  title="Salin link personal"
                                >
                                  {copiedKey === `guest-link-${guest.id}` ? (
                                    <Check className="w-3.5 h-3.5 text-[#2352C4]" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  Salin
                                </button>
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => {
                                    if (!guest.sent) handleToggleSent(guest.id);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 whitespace-nowrap"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  Kirim WA
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteGuest(guest.id)}
                                  className="p-1.5 rounded-md border border-[#DCE5F4] text-rose-700 hover:bg-rose-50 cursor-pointer"
                                  title="Hapus tamu"
                                  aria-label={`Hapus ${guest.name}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: GAYA, AUTO SCROLL & BAGIKAN */}
        {activeTab === 'settings' && (
          <ClientThemeSettingsPanel
            slug={invitation.slug}
            coupleTitle={coupleTitle}
            themeName={invitation.themeId}
            packageTier={invitation.packageTier}
            isTopTier={isTopTier}
            isMidTier={isMidTier}
            isBasicTier={isBasicTier}
            initialAccentColor={invitation.features?.accentColor}
            initialFontId={invitation.features?.fontId}
            initialMusicPreset={invitation.music.preset}
            initialAutoScrollEnabled={invitation.features?.enableAutoScroll ?? true}
            initialAutoScrollSpeed={invitation.features?.autoScrollSpeed ?? 'sedang'}
            initialShareEnabled={invitation.features?.showShareButton ?? true}
            initialShareTemplate={invitation.features?.shareMessageTemplate}
            onChangePrefs={(next) => {
              onUpdateInvitation({
                ...invitation,
                music: {
                  ...invitation.music,
                  preset: next.musicPreset ?? invitation.music.preset,
                },
                features: {
                  ...invitation.features,
                  accentColor: next.accentColor ?? invitation.features?.accentColor,
                  fontId: next.fontId ?? invitation.features?.fontId,
                  enableAutoScroll: next.enableAutoScroll ?? invitation.features?.enableAutoScroll,
                  autoScrollSpeed: next.autoScrollSpeed ?? invitation.features?.autoScrollSpeed,
                  showShareButton: next.showShareButton ?? invitation.features?.showShareButton,
                  shareMessageTemplate:
                    next.shareMessageTemplate ?? invitation.features?.shareMessageTemplate,
                },
                updatedAt: new Date().toISOString(),
              });
            }}
            onNotify={showToast}
            onOpenInvitation={() => onNavigateInvitation(invitation.slug)}
          />
        )}
      </main>
    </div>
  );
};
