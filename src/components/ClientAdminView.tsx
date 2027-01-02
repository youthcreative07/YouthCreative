import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileDown,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  QrCode,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { formatIndonesianDate, formatRupiah } from '../lib/storage';
import { downloadPaymentReceiptPdf } from '../lib/receiptPdf';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';
import {
  INITIAL_CLIENT_EVENT,
  INITIAL_MOCK_GUESTS,
  INITIAL_PIPELINE_ORDERS,
  buildClientShareMessage,
  type MockClientEvent,
  type MockClientGuest,
} from '../data/mockData';
import {
  deleteEventImageViaApi,
  isCloudinaryConfigured,
  isValidRemoteImageUrl,
  uploadImageToCloudinary,
} from '../lib/cloudinary';
import { getPackageDisplayNameForSlot, resolvePackageSlot } from '../lib/packages';
import { DEFAULT_PAYMENT_METHODS, STUDIO_NAME } from '../data/seed';
import { allowMockFallback, clientPortalSupabase, isSupabaseConfigured } from '../lib/supabase';
import {
  clientCreateGuestRemote,
  clientDeleteGuestRemote,
  clientSaveEventSettingsRemote,
  clientSaveGalleryUrls,
  clientUpdateGuestRemote,
  fetchClientEventForAuthUser,
  fetchClientWorkspaceFromApi,
} from '../lib/supabaseEvents';
import type { SiteContent } from '../types';
import { ClientThemeSettingsPanel } from './ClientThemeSettingsPanel';
import { QrCodeImage } from './QrCodeImage';
import { QrCheckinScannerPanel } from './admin/QrCheckinScannerPanel';
import { buildGuestQrPayload, downloadQrTicketPng } from '../lib/qrCheckin';

interface ClientAdminViewProps {
  slug?: string;
  accessToken?: string;
  clientSessionToken?: string;
  authUserId?: string;
  initialEvent?: MockClientEvent;
  initialGuests?: MockClientGuest[];
  siteContent?: SiteContent;
  onNavigateHome: () => void;
  onNavigateInvitation?: (slug: string, guestName?: string) => void;
  onLogout?: () => void;
}

type PaymentCelebrationKind = 'paid' | 'dp';

interface PaymentCelebrationState {
  kind: PaymentCelebrationKind;
  method?: string;
}

function normalizeCelebrationStatus(raw: unknown): PaymentCelebrationKind | null {
  const normalized = String(raw ?? '').trim().toLowerCase();
  if (normalized === 'paid' || normalized === 'lunas') return 'paid';
  if (normalized === 'dp' || normalized === 'dp diterima' || normalized === 'down payment') {
    return 'dp';
  }
  return null;
}

function toUiPaymentStatus(raw: unknown): MockClientEvent['paymentStatus'] | null {
  const celebration = normalizeCelebrationStatus(raw);
  if (celebration === 'paid') return 'Lunas';
  if (celebration === 'dp') return 'DP';
  const val = String(raw ?? '').trim().toLowerCase();
  if (val === 'menunggu verifikasi' || val === 'pending_verification') return 'Menunggu Verifikasi';
  if (val === 'belum bayar' || val === 'unpaid' || val === 'pending') return 'Belum Bayar';
  return null;
}

function getPaymentPopupSeenKey(slug: string, kind: PaymentCelebrationKind): string {
  return `yc_payment_popup_seen_${slug}_${kind}`;
}

function hasSeenPaymentPopup(slug: string, kind: PaymentCelebrationKind): boolean {
  if (typeof window === 'undefined' || !slug) return true;
  try {
    return window.localStorage.getItem(getPaymentPopupSeenKey(slug, kind)) === '1';
  } catch {
    return false;
  }
}

function markPaymentPopupSeen(slug: string, kind: PaymentCelebrationKind): void {
  if (typeof window === 'undefined' || !slug) return;
  try {
    window.localStorage.setItem(getPaymentPopupSeenKey(slug, kind), '1');
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function resolveClientEvent(slug?: string, accessToken?: string): MockClientEvent {
  const byToken = accessToken
    ? INITIAL_PIPELINE_ORDERS.find((o) => o.magicToken === accessToken)
    : undefined;
  const targetSlug = slug || byToken?.slug;
  if (!targetSlug) return INITIAL_CLIENT_EVENT;
  if (targetSlug === INITIAL_CLIENT_EVENT.slug) return INITIAL_CLIENT_EVENT;
  const order = byToken ?? INITIAL_PIPELINE_ORDERS.find((o) => o.slug === targetSlug);
  if (!order) return INITIAL_CLIENT_EVENT;
  const parts = order.clientName.split('&').map((p) => p.trim());
  const groomNickname = parts[0]?.split(' ')[0] || 'Mempelai Pria';
  const brideNickname = parts[1]?.split(' ')[0] || 'Mempelai Wanita';
  return {
    ...INITIAL_CLIENT_EVENT,
    id: `ev-${order.slug}`,
    slug: order.slug,
    coupleTitle: `${groomNickname} & ${brideNickname}`,
    groomName: parts[0] || order.clientName,
    groomNickname,
    brideName: parts[1] || 'Pasangan',
    brideNickname,
    weddingDate: order.eventDate,
    packageTier: order.packageName,
    themeName: order.themeName,
    clientEmail: order.email,
    clientPhone: order.phone,
    magicToken: order.magicToken,
    tokenActive: order.tokenActive,
    qrCheckinActive: resolvePackageSlot(order.packageName) === 'kintsugi',
    paymentStatus: order.paymentStatus === 'Lunas' ? 'Lunas' : order.paymentStatus === 'DP' ? 'DP' : 'Belum Bayar',
    paymentMethod: order.paymentMethod ?? 'BCA',
    totalAmount: order.amount,
    paidAmount: order.paymentStatus === 'Lunas' ? order.amount : order.paymentStatus === 'DP' ? Math.round(order.amount / 2) : 0,
  };
}

export const ClientAdminView: React.FC<ClientAdminViewProps> = ({
  slug,
  accessToken,
  clientSessionToken,
  authUserId,
  initialEvent,
  initialGuests,
  siteContent,
  onNavigateHome,
  onNavigateInvitation,
  onLogout,
}) => {
  const [event, setEvent] = useState<MockClientEvent>(
    () => initialEvent ?? resolveClientEvent(slug, accessToken)
  );
  const [guests, setGuests] = useState<MockClientGuest[]>(
    () => initialGuests ?? (allowMockFallback ? INITIAL_MOCK_GUESTS : [])
  );
  const [activeTab, setActiveTab] = useState<'guests' | 'generator' | 'gallery' | 'qr' | 'settings'>('guests');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const [workspaceLoaded, setWorkspaceLoaded] = useState<boolean>(
    () => Boolean(initialEvent) || allowMockFallback || !isSupabaseConfigured
  );

  useEffect(() => {
    setLogoImgFailed(false);
  }, [siteContent?.studioLogoUrl]);

  useEffect(() => {
    if (initialEvent) {
      setEvent(initialEvent);
      setWorkspaceLoaded(true);
    } else if (allowMockFallback) {
      setEvent(resolveClientEvent(slug, accessToken));
      setWorkspaceLoaded(true);
    }
    if (initialGuests) {
      setGuests(initialGuests);
    } else if (allowMockFallback) {
      setGuests(INITIAL_MOCK_GUESTS);
    }
  }, [slug, accessToken, initialEvent, initialGuests]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;

    void (async () => {
      if (clientSessionToken) {
        const res = await fetchClientWorkspaceFromApi(clientSessionToken);
        if (!cancelled && res.ok && res.event) {
          setEvent(res.event);
          if (res.guests) setGuests(res.guests);
        }
        if (!cancelled) setWorkspaceLoaded(true);
        return;
      }

      if (clientPortalSupabase) {
        const userRes = await clientPortalSupabase.auth.getUser();
        const uid = authUserId || userRes.data.user?.id;
        const email = userRes.data.user?.email;
        if (uid) {
          const workspace = await fetchClientEventForAuthUser(uid, slug, email);
          if (!cancelled && workspace) {
            setEvent(workspace.event);
            setGuests(workspace.guests);
          }
        }
      }
      if (!cancelled) setWorkspaceLoaded(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [clientSessionToken, authUserId, slug]);

  const packageSlot = useMemo(
    () => resolvePackageSlot(event.packageTier, siteContent?.pricing),
    [event.packageTier, siteContent?.pricing]
  );
  const resolvedPkg = useMemo(
    () => getPackageDisplayNameForSlot(packageSlot, siteContent?.pricing),
    [packageSlot, siteContent?.pricing]
  );
  const topPkg = useMemo(
    () => getPackageDisplayNameForSlot('kintsugi', siteContent?.pricing),
    [siteContent?.pricing]
  );
  const isTopTier = packageSlot === 'kintsugi';
  const isMidTier = packageSlot === 'dalkom';
  const isBasicTier = packageSlot === 'sora' || (!isTopTier && !isMidTier);

  // Fallback active tab if not supported in current package tier
  useEffect(() => {
    if (isBasicTier && (activeTab === 'gallery' || activeTab === 'qr')) {
      setActiveTab('guests');
    } else if (isMidTier && activeTab === 'qr') {
      setActiveTab('guests');
    }
  }, [isBasicTier, isMidTier, activeTab]);

  // Filter & Search states
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'Hadir' | 'Tidak Hadir' | 'Belum Konfirmasi'
  >('all');
  const [groupFilter, setGroupFilter] = useState<
    'all' | 'Keluarga' | 'Teman' | 'Rekan Kerja' | 'VIP'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Add Guest Modal state
  const [showAddGuestModal, setShowAddGuestModal] = useState(false);
  const [qrModalGuest, setQrModalGuest] = useState<MockClientGuest | null>(null);
  const [downloadingGuestTicket, setDownloadingGuestTicket] = useState(false);
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestPhone, setNewGuestPhone] = useState('');
  const [newGuestGroup, setNewGuestGroup] = useState<'Keluarga' | 'Teman' | 'Rekan Kerja' | 'VIP'>(
    'Teman'
  );

  // Generator Link state
  const [genGuestName, setGenGuestName] = useState('Bpk. Hendra Gunawan & Istri');
  const [genStyle, setGenStyle] = useState<'formal' | 'santai'>('formal');

  // Gallery Uploader state
  const [showAddPhotoModal, setShowAddPhotoModal] = useState(false);
  const [paymentCelebration, setPaymentCelebration] = useState<PaymentCelebrationState | null>(null);
  useBodyScrollLock(showAddGuestModal || showAddPhotoModal || Boolean(paymentCelebration));
  const [newPhotoUrl, setNewPhotoUrl] = useState('');

  // QR Check-in search state
  const [qrScanInput, setQrScanInput] = useState('');

  // Payment Accordion state
  const [showPaymentInstructions, setShowPaymentInstructions] = useState(
    (event.paymentStatus ?? 'DP') !== 'Lunas'
  );

  // Fallback check on mount/reload: if status is already 'paid' (Lunas) or 'dp' and popup wasn't seen yet, show it once
  useEffect(() => {
    const activeSlug = event.slug;
    const celebrationKind = normalizeCelebrationStatus(event.paymentStatus);
    if (!activeSlug || !celebrationKind) return;
    if (!hasSeenPaymentPopup(activeSlug, celebrationKind)) {
      markPaymentPopupSeen(activeSlug, celebrationKind);
      setPaymentCelebration({
        kind: celebrationKind,
        method: event.paymentMethod,
      });
    }
  }, [event.slug, event.paymentStatus, event.paymentMethod]);

  // Supabase Realtime listener on `orders` (and `events`) for instant payment confirmation popup
  useEffect(() => {
    if (!isSupabaseConfigured || !clientPortalSupabase || !event.slug) return;
    let channel: ReturnType<typeof clientPortalSupabase.channel> | null = null;

    const applyRealtimePaymentUpdate = (
      rawStatus: unknown,
      rawMethod: unknown,
      forceShowModal = false
    ) => {
      const uiStatus = toUiPaymentStatus(rawStatus);
      const methodStr =
        typeof rawMethod === 'string' && rawMethod.trim().length > 0 ? rawMethod.trim() : undefined;

      if (uiStatus) {
        setEvent((prev) => {
          const total =
            prev.totalAmount ||
            (prev.packageTier === 'Kintsugi' ? 229000 : prev.packageTier === 'Dalkom' ? 119000 : 59000);
          return {
            ...prev,
            paymentStatus: uiStatus,
            paymentMethod: methodStr ?? prev.paymentMethod,
            paidAmount:
              uiStatus === 'Lunas'
                ? total
                : uiStatus === 'DP'
                ? Math.round(total / 2)
                : 0,
          };
        });
        if (uiStatus === 'Lunas') {
          setShowPaymentInstructions(false);
        }
      }

      const celebrationKind = normalizeCelebrationStatus(rawStatus);
      if (celebrationKind) {
        if (forceShowModal || !hasSeenPaymentPopup(event.slug, celebrationKind)) {
          markPaymentPopupSeen(event.slug, celebrationKind);
          setPaymentCelebration({
            kind: celebrationKind,
            method: methodStr ?? event.paymentMethod,
          });
        }
      }
    };

    try {
      channel = clientPortalSupabase
        .channel(`yc-payment-watch-${event.slug}`)
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'orders' },
          (payload) => {
            const newRow = payload.new as Record<string, unknown> | null;
            if (!newRow) return;

            const rowSlug = typeof newRow.slug === 'string' ? newRow.slug.trim() : '';
            const rowEventId = typeof newRow.event_id === 'string' ? newRow.event_id.trim() : '';
            const rowEmail =
              typeof newRow.client_email === 'string' ? newRow.client_email.trim().toLowerCase() : '';
            const rowPhone =
              typeof newRow.no_wa === 'string' ? newRow.no_wa.replace(/\D/g, '') : '';
            const rowName =
              typeof newRow.nama_klien === 'string' ? newRow.nama_klien.trim().toLowerCase() : '';

            const cleanEventPhone = (event.clientPhone || '').replace(/\D/g, '');
            const matchesSlug = rowSlug && rowSlug === event.slug;
            const matchesEventId = rowEventId && rowEventId === event.id;
            const matchesEmail =
              rowEmail && event.clientEmail && rowEmail === event.clientEmail.trim().toLowerCase();
            const matchesPhone =
              rowPhone && cleanEventPhone && rowPhone.slice(-8) === cleanEventPhone.slice(-8);
            const matchesCouple =
              rowName &&
              event.coupleTitle &&
              (rowName === event.coupleTitle.toLowerCase() ||
                (event.groomNickname &&
                  event.brideNickname &&
                  rowName.includes(event.groomNickname.toLowerCase()) &&
                  rowName.includes(event.brideNickname.toLowerCase())));

            if (!matchesSlug && !matchesEventId && !matchesEmail && !matchesPhone && !matchesCouple) {
              return;
            }

            const oldRow = payload.old as Record<string, unknown> | null;
            const nextKind = normalizeCelebrationStatus(newRow.payment_status);
            const prevKind = oldRow ? normalizeCelebrationStatus(oldRow.payment_status) : null;
            const changedToCelebration = Boolean(nextKind && nextKind !== prevKind);
            applyRealtimePaymentUpdate(
              newRow.payment_status,
              newRow.payment_method,
              changedToCelebration
            );
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'events',
            filter: `slug=eq.${event.slug}`,
          },
          (payload) => {
            const newRow = payload.new as Record<string, unknown> | null;
            if (!newRow) return;
            const oldRow = payload.old as Record<string, unknown> | null;
            const nextKind = normalizeCelebrationStatus(newRow.payment_status);
            const prevKind = oldRow ? normalizeCelebrationStatus(oldRow.payment_status) : null;
            const changedToCelebration = Boolean(nextKind && nextKind !== prevKind);
            applyRealtimePaymentUpdate(
              newRow.payment_status,
              newRow.payment_method,
              changedToCelebration
            );
          }
        )
        .subscribe(() => {
          // Silently handle subscription status so missing Realtime/RLS never breaks the page
        });
    } catch {
      // Safe fallback when Supabase Realtime is unavailable
    }

    return () => {
      if (channel && clientPortalSupabase) {
        try {
          void clientPortalSupabase.removeChannel(channel).catch(() => {});
        } catch {
          // Ignore cleanup failure
        }
      }
    };
  }, [event.slug, event.id, event.clientEmail, event.clientPhone, event.coupleTitle, event.groomNickname, event.brideNickname, event.paymentMethod]);

  const totalBill =
    event.totalAmount ||
    (event.packageTier === 'Kintsugi' ? 229000 : event.packageTier === 'Dalkom' ? 119000 : 59000);
  const paidBill =
    event.paidAmount !== undefined
      ? event.paidAmount
      : event.paymentStatus === 'Lunas'
      ? totalBill
      : event.paymentStatus === 'DP'
      ? Math.round(totalBill / 2)
      : 0;
  const remainingBill = Math.max(0, totalBill - paidBill);

  const handleDownloadClientReceipt = async () => {
    try {
      await downloadPaymentReceiptPdf({
        orderCode: event.slug.toUpperCase(),
        clientName: event.coupleTitle || event.slug,
        coupleTitle: event.coupleTitle,
        slug: event.slug,
        packageName: resolvedPkg.active ? resolvedPkg.name : event.packageTier,
        themeName: event.themeName || '-',
        eventDate: event.weddingDate,
        paidDate: new Date().toISOString(),
        paymentMethod: event.paymentMethod || 'Transfer / Digital Payment',
        paymentStatus: 'Lunas',
        orderStatus: 'Aktif / Lunas',
        totalAmount: totalBill,
        paidAmount: totalBill > 0 ? totalBill : paidBill,
        studioName: siteContent?.studioName || STUDIO_NAME,
        studioWhatsapp: siteContent?.whatsappNumber,
        studioWebsite: typeof window !== 'undefined' ? window.location.origin : undefined,
      });
    } catch (err) {
      console.error('Failed to generate client receipt PDF:', err);
    }
  };

  const paymentConfirmWaUrl = useMemo(() => {
    const rawNumber = siteContent?.whatsappNumber || '081234567890';
    let clean = rawNumber.replace(/\D/g, '');
    if (clean.startsWith('0')) clean = '62' + clean.slice(1);
    const text = `Halo Admin YouthCreative,\n\nSaya ingin konfirmasi pembayaran untuk pesanan undangan digital:\n• Pasangan: ${event.coupleTitle}\n• Link Event: /manage/${event.slug}\n• Paket: ${event.packageTier} (${event.themeName})\n• Status Pembayaran: ${event.paymentStatus || 'DP'}\n• Sisa Tagihan: ${remainingBill === 0 ? 'Rp 0 (Lunas)' : formatRupiah(remainingBill)}\n\nMohon diverifikasi. Terima kasih!`;
    return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
  }, [siteContent?.whatsappNumber, event.coupleTitle, event.slug, event.packageTier, event.themeName, event.paymentStatus, remainingBill]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage((prev) => (prev === msg ? null : prev)), 2600);
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      showToast('Teks berhasil disalin');
    }
  };

  // Metrics
  const metrics = useMemo(() => {
    const total = guests.length;
    const hadir = guests.filter((g) => g.status === 'Hadir').length;
    const totalPorsiHadir = guests
      .filter((g) => g.status === 'Hadir')
      .reduce((sum, g) => sum + g.guestCount, 0);
    const tidakHadir = guests.filter((g) => g.status === 'Tidak Hadir').length;
    const belum = guests.filter((g) => g.status === 'Belum Konfirmasi').length;
    const checkedInCount = guests.filter((g) => g.checkedIn).length;
    return { total, hadir, totalPorsiHadir, tidakHadir, belum, checkedInCount };
  }, [guests]);

  // Days until wedding countdown
  const daysUntilWedding = useMemo(() => {
    const now = new Date();
    const target = new Date(event.weddingDate);
    const diffTime = target.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  }, [event.weddingDate]);

  // Group Counts for Quick Filter
  const guestGroupCounts = useMemo(() => {
    const counts = {
      Keluarga: 0,
      Teman: 0,
      'Rekan Kerja': 0,
      VIP: 0,
    };
    for (const g of guests) {
      if (g.group in counts) {
        counts[g.group as keyof typeof counts]++;
      }
    }
    return counts;
  }, [guests]);

  // Filtered Guests
  const filteredGuests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return guests.filter((g) => {
      const matchStatus =
        isBasicTier || statusFilter === 'all' || g.status === statusFilter;
      const matchGroup = groupFilter === 'all' || g.group === groupFilter;
      const matchSearch =
        !q ||
        g.name.toLowerCase().includes(q) ||
        (g.phone ?? '').toLowerCase().includes(q) ||
        g.group.toLowerCase().includes(q);
      return matchStatus && matchGroup && matchSearch;
    });
  }, [guests, isBasicTier, statusFilter, groupFilter, searchQuery]);

  // Filtered QR Guests
  const qrFilteredGuests = useMemo(() => {
    const q = qrScanInput.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.id.toLowerCase().includes(q) ||
        g.group.toLowerCase().includes(q)
    );
  }, [guests, qrScanInput]);

  // Handle Add Guest
  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuestName.trim()) return;

    const draftGuest: Omit<MockClientGuest, 'id' | 'updatedAt'> = {
      name: newGuestName.trim(),
      phone: newGuestPhone.trim() || undefined,
      group: newGuestGroup,
      status: 'Belum Konfirmasi',
      guestCount: 1,
      checkedIn: false,
    };

    const res = await clientCreateGuestRemote({
      eventId: event.id,
      slug: event.slug,
      guest: draftGuest,
      clientToken: clientSessionToken,
    });

    if (!res.ok) {
      showToast(res.error || 'Gagal menyimpan tamu baru.');
      return;
    }

    const createdGuest: MockClientGuest = res.guest ?? {
      ...draftGuest,
      id: `g-${Date.now()}`,
      updatedAt: 'Baru saja',
    };

    setGuests((prev) => [createdGuest, ...prev]);
    setNewGuestName('');
    setNewGuestPhone('');
    setShowAddGuestModal(false);
    showToast(`Tamu "${createdGuest.name}" berhasil ditambahkan.`);
  };

  // Toggle status
  const handleUpdateStatus = async (
    id: string,
    newStatus: 'Hadir' | 'Tidak Hadir' | 'Belum Konfirmasi'
  ) => {
    const prevGuests = guests;
    const targetGuest = guests.find((g) => g.id === id);
    const nextGuestCount = newStatus === 'Tidak Hadir' ? 0 : targetGuest?.guestCount || 1;

    setGuests((curr) =>
      curr.map((g) =>
        g.id === id
          ? {
              ...g,
              status: newStatus,
              guestCount: nextGuestCount,
              updatedAt: 'Baru saja diubah',
            }
          : g
      )
    );

    const res = await clientUpdateGuestRemote({
      eventId: event.id,
      guestId: id,
      patch: { status: newStatus, guestCount: nextGuestCount },
      clientToken: clientSessionToken,
    });

    if (!res.ok) {
      setGuests(prevGuests);
      showToast(res.error || 'Gagal memperbarui status tamu.');
      return;
    }

    showToast('Status kehadiran tamu diperbarui.');
  };

  // Delete guest
  const handleDeleteGuest = async (id: string, name: string) => {
    const prevGuests = guests;
    setGuests((curr) => curr.filter((g) => g.id !== id));

    const res = await clientDeleteGuestRemote({
      eventId: event.id,
      guestId: id,
      clientToken: clientSessionToken,
    });

    if (!res.ok) {
      setGuests(prevGuests);
      showToast(res.error || 'Gagal menghapus tamu.');
      return;
    }

    showToast(`Tamu "${name}" telah dihapus.`);
  };

  // QR Check-in action (returns boolean for scanner confirmation card)
  const handleToggleCheckin = async (guestId: string, forceChecked?: boolean): Promise<boolean> => {
    const prevGuests = guests;
    const target = guests.find((g) => g.id === guestId);
    if (!target) return false;
    const checkedState = typeof forceChecked === 'boolean' ? forceChecked : !target.checkedIn;
    const checkedTime = checkedState
      ? new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }) + ' WIB'
      : undefined;

    setGuests((curr) =>
      curr.map((g) =>
        g.id === guestId
          ? {
              ...g,
              checkedIn: checkedState,
              checkedInAt: checkedTime,
            }
          : g
      )
    );

    const res = await clientUpdateGuestRemote({
      eventId: event.id,
      guestId,
      patch: { checkedIn: checkedState, checkedInAt: checkedTime ?? null },
      clientToken: clientSessionToken,
    });

    if (!res.ok) {
      setGuests(prevGuests);
      showToast(res.error || 'Gagal memperbarui status check-in.');
      return false;
    }

    showToast(checkedState ? 'Tamu berhasil check-in di venue!' : 'Status check-in dibatalkan.');
    return true;
  };

  const handleCreateAndCheckinWalkin = async (guestName: string): Promise<boolean> => {
    const cleanName = guestName.trim();
    if (!cleanName) return false;
    const checkedTime =
      new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB';

    const draftGuest: Omit<MockClientGuest, 'id' | 'updatedAt'> = {
      name: cleanName,
      group: 'Teman',
      status: 'Hadir',
      guestCount: 1,
      checkedIn: true,
      checkedInAt: checkedTime,
    };

    const res = await clientCreateGuestRemote({
      eventId: event.id,
      slug: event.slug,
      guest: draftGuest,
      clientToken: clientSessionToken,
    });

    if (!res.ok) {
      showToast(res.error || 'Gagal mencatat tamu baru.');
      return false;
    }

    const createdGuest: MockClientGuest = res.guest ?? {
      ...draftGuest,
      id: `g-${Date.now()}`,
      updatedAt: 'Baru saja',
    };

    setGuests((prev) => [
      { ...createdGuest, checkedIn: true, checkedInAt: createdGuest.checkedInAt || checkedTime },
      ...prev,
    ]);

    if (res.guest?.id && !res.guest.checkedIn) {
      await clientUpdateGuestRemote({
        eventId: event.id,
        guestId: res.guest.id,
        patch: { checkedIn: true, checkedInAt: checkedTime },
        clientToken: clientSessionToken,
      });
    }

    showToast(`Tamu "${cleanName}" dicatat & langsung check-in!`);
    return true;
  };

  // Gallery actions (stores gallery_urls array to Supabase and deletes removed Cloudinary asset)
  const handleDeletePhoto = async (index: number) => {
    const prevPhotos = event.photos;
    const deletedUrl = prevPhotos[index];
    const updated = event.photos.filter((_, i) => i !== index);
    setEvent((curr) => ({ ...curr, photos: updated }));

    const res = await clientSaveGalleryUrls({
      eventId: event.id,
      photos: updated,
      clientToken: clientSessionToken,
    });

    if (!res.ok) {
      setEvent((curr) => ({ ...curr, photos: prevPhotos }));
      showToast(res.error || 'Gagal menghapus foto dari Supabase.');
      return;
    }

    // For Magic Link sessions, PATCH /api/client/event/gallery already deletes the removed asset server-side.
    // For Supabase Auth JWT sessions, invoke the authenticated media delete endpoint best-effort.
    if (!clientSessionToken && deletedUrl && clientPortalSupabase) {
      void clientPortalSupabase.auth.getSession().then(({ data }) => {
        const jwt = data.session?.access_token;
        if (!jwt) return;
        void deleteEventImageViaApi(deletedUrl, {
          supabaseAccessToken: jwt,
          eventId: event.id,
          slug: event.slug,
        });
      });
    }

    showToast('Foto berhasil dihapus dari galeri.');
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = newPhotoUrl.trim();
    if (!url) {
      showToast('Masukkan tautan URL foto HTTPS terlebih dahulu.');
      return;
    }

    if ((isSupabaseConfigured || clientSessionToken) && !isValidRemoteImageUrl(url)) {
      showToast('Masukkan tautan URL gambar HTTPS yang valid dari Cloudinary.');
      return;
    }

    const prevPhotos = event.photos;
    const updated = [url, ...event.photos];
    setEvent((curr) => ({ ...curr, photos: updated }));

    const res = await clientSaveGalleryUrls({
      eventId: event.id,
      photos: updated,
      clientToken: clientSessionToken,
    });

    if (!res.ok) {
      setEvent((curr) => ({ ...curr, photos: prevPhotos }));
      showToast(res.error || 'Gagal menyimpan foto ke Supabase.');
      return;
    }

    setNewPhotoUrl('');
    setShowAddPhotoModal(false);
    showToast('Foto baru berhasil disimpan ke galeri.');
  };

  const handleLocalFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    let supabaseAccessToken: string | undefined;
    if (!clientSessionToken && clientPortalSupabase) {
      const { data } = await clientPortalSupabase.auth.getSession();
      supabaseAccessToken = data.session?.access_token;
    }

    if (clientSessionToken || supabaseAccessToken || isCloudinaryConfigured) {
      setIsUploadingPhoto(true);
      const uploaded = await uploadImageToCloudinary(file, {
        clientToken: clientSessionToken,
        supabaseAccessToken,
        eventId: event.id,
        slug: event.slug,
      });
      setIsUploadingPhoto(false);
      if (uploaded.url) {
        setNewPhotoUrl(uploaded.url);
        showToast('Foto berhasil diunggah ke Cloudinary!');
      } else {
        showToast(uploaded.error || 'Gagal mengunggah ke Cloudinary.');
      }
      return;
    }

    if (!allowMockFallback) {
      showToast('Atur Cloudinary di server atau tempel URL gambar HTTPS yang valid.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Generated share copy
  const shareCopy = useMemo(() => {
    return buildClientShareMessage(genGuestName, event, genStyle);
  }, [genGuestName, event, genStyle]);

  // Fully accessible across Sora, Dalkom, and Kintsugi packages

  return (
    <div className="min-h-[100dvh] overflow-x-clip yc-hero-ambient text-[#0F1B3D] font-sans antialiased selection:bg-[#2352C4]/20 pb-24">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#0F1B3D] text-white px-4 py-2.5 rounded-xl text-xs font-medium shadow-[0_12px_28px_-6px_rgba(15,27,61,0.38)] border border-white/15 flex items-center gap-2 animate-fade-in pointer-events-none">
          <CheckCircle2 className="w-4 h-4 text-[#89B0FF]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Navigation Bar - Glassmorphic Mobile-First */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-[#DCE5F4] px-4 sm:px-8 py-3 shadow-[0_4px_20px_-6px_rgba(25,45,115,0.08)]">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onNavigateHome}
              className="p-1.5 -ml-1.5 rounded-lg text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB] transition-colors cursor-pointer shrink-0"
              title="Kembali ke Katalog Publik"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              {siteContent?.studioLogoUrl?.trim() && !logoImgFailed && (
                <img
                  src={siteContent.studioLogoUrl.trim()}
                  alt={`Logo ${siteContent.studioName || 'YouthCreative'}`}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoImgFailed(true)}
                  className="h-6 w-auto max-w-[32px] object-contain rounded shrink-0"
                />
              )}
              <span className="font-semibold text-sm tracking-[-0.01em] text-[#0F1B3D] shrink-0">
                {siteContent?.studioName || 'YouthCreative'}
              </span>
              <span className="text-[#DCE5F4] text-xs">/</span>
              <span className="text-xs text-[#52607D] font-medium truncate">
                Workspace Klien · {event.coupleTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {accessToken && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EEF3FB] border border-[#DCE5F4] text-[10px] font-mono text-[#192D73] font-medium">
                <KeyRound className="w-3 h-3 text-[#2352C4]" /> Magic Session
              </span>
            )}
            <button
              type="button"
              onClick={() =>
                onNavigateInvitation
                  ? onNavigateInvitation(event.slug)
                  : window.history.pushState({}, '', `/${event.slug}`)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] hover:border-[#2352C4]/40 text-xs font-medium text-[#0F1B3D] transition-all duration-200 cursor-pointer shadow-[0_2px_8px_-2px_rgba(25,45,115,0.05)]"
            >
              <span>Lihat Undangan</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#2352C4]" />
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
                title="Keluar dari Client Portal"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-4xl mx-auto px-4 sm:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
        {/* Header Mempelai + Countdown Card */}
        <section className="rounded-2xl yc-elevated-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                {resolvedPkg.active && (
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                      isTopTier
                        ? 'bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white shadow-[0_2px_8px_-2px_rgba(25,45,115,0.3)]'
                        : isMidTier
                        ? 'bg-[#EEF3FB] text-[#192D73] border border-[#2352C4]/30'
                        : 'bg-[#EEF3FB] text-[#52607D] border border-[#DCE5F4]'
                    }`}
                  >
                    Paket {resolvedPkg.name} ({isTopTier ? 'Eksklusif & Lengkap' : isMidTier ? 'Populer' : 'Dasar'})
                  </span>
                )}
                <span className="text-xs text-[#52607D]">{event.themeName}</span>
                <span className="text-[11px] font-mono text-[#52607D]/70">/{event.slug}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0F1B3D]">
                {event.coupleTitle}
              </h1>
              <p className="text-xs text-[#52607D] flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#2352C4]" />
                  {event.weddingDate}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#2352C4]" />
                  {event.weddingTime}
                </span>
                <span className="flex items-center gap-1 truncate max-w-[260px]">
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-[#2352C4]" />
                  <span className="truncate">{event.venueName}</span>
                </span>
              </p>
            </div>

            {/* Countdown Badge */}
            <div className="sm:text-right shrink-0">
              <div className="inline-flex flex-col sm:items-end px-4 py-3 rounded-xl bg-[#EEF3FB] border border-[#DCE5F4] shadow-[0_2px_10px_-3px_rgba(25,45,115,0.08)]">
                <span className="text-[10px] text-[#52607D] font-semibold uppercase tracking-wider">
                  Hitung Mundur Acara
                </span>
                <span className="text-xl sm:text-2xl font-bold text-[#192D73] tabular-nums tracking-[-0.01em]">
                  H-{daysUntilWedding} Hari
                </span>
                <span className="text-[10px] text-[#2352C4] font-medium">
                  Menuju Hari Bahagia
                </span>
              </div>
            </div>
          </div>

          {/* 3 Metrik Utama disesuaikan per Paket */}
          {isBasicTier ? (
            /* Paket Sora Metrics: Fokus Tamu & Link Personal */
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 pt-3 border-t border-[#DCE5F4]/80">
              <div className="p-3 sm:p-4 rounded-xl bg-[#EEF3FB]/70 border border-[#DCE5F4] space-y-0.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2352C4]/35">
                <p className="text-[11px] text-[#52607D] font-medium truncate">Total Tamu</p>
                <p className="text-xl sm:text-2xl font-bold text-[#0F1B3D] tabular-nums">
                  {metrics.total}
                </p>
                <p className="text-[10px] text-[#52607D]/80">Nama dalam database</p>
              </div>

              <div className="p-3 sm:p-4 rounded-xl bg-[#F2FAF4] border border-[#CBEAD1] space-y-0.5 transition-all duration-200 hover:-translate-y-0.5">
                <p className="text-[11px] text-[#1E7039] font-medium truncate">Tautan Siap Kirim</p>
                <p className="text-xl sm:text-2xl font-bold text-[#1E7039] tabular-nums">
                  {metrics.total}
                </p>
                <p className="text-[10px] text-[#2F854D]">Link personal (?to=) aktif</p>
              </div>

              <div className="p-3 sm:p-4 rounded-xl bg-[#FFF9F2] border border-[#F6DFC4] space-y-0.5 transition-all duration-200 hover:-translate-y-0.5">
                <p className="text-[11px] text-[#9A5B13] font-medium truncate">Fasilitas Paket Sora</p>
                <p className="text-sm sm:text-base font-bold text-[#9A5B13] truncate">
                  Link &amp; WA Unlimited
                </p>
                <p className="text-[10px] text-[#B06B1B]">RSVP online mulai Paket Dalkom</p>
              </div>
            </div>
          ) : isMidTier ? (
            /* Paket Dalkom Metrics: Tamu + RSVP Realtime */
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-3 border-t border-[#DCE5F4]/80">
              <div className="p-3 sm:p-4 rounded-xl bg-[#EEF3FB]/70 border border-[#DCE5F4] space-y-0.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2352C4]/35">
                <p className="text-[11px] text-[#52607D] font-medium truncate">Total Tamu</p>
                <p className="text-xl sm:text-2xl font-bold text-[#0F1B3D] tabular-nums">
                  {metrics.total}
                </p>
                <p className="text-[10px] text-[#52607D]/80 hidden sm:block">Nama dalam database</p>
              </div>

              <div className="p-3 sm:p-4 rounded-xl bg-[#F2FAF4] border border-[#CBEAD1] space-y-0.5 transition-all duration-200 hover:-translate-y-0.5">
                <p className="text-[11px] text-[#1E7039] font-medium truncate">Hadir</p>
                <p className="text-xl sm:text-2xl font-bold text-[#1E7039] tabular-nums">
                  {metrics.hadir}
                </p>
                <p className="text-[10px] text-[#2F854D] hidden sm:block">
                  ~{metrics.totalPorsiHadir} Porsi tamu
                </p>
              </div>

              <div className="p-3 sm:p-4 rounded-xl bg-[#FFF9F2] border border-[#F6DFC4] space-y-0.5 transition-all duration-200 hover:-translate-y-0.5">
                <p className="text-[11px] text-[#9A5B13] font-medium truncate">Belum Konfirmasi</p>
                <p className="text-xl sm:text-2xl font-bold text-[#9A5B13] tabular-nums">
                  {metrics.belum}
                </p>
                <p className="text-[10px] text-[#B06B1B] hidden sm:block">Menunggu respon RSVP</p>
              </div>
            </div>
          ) : (
            /* Paket Kintsugi Metrics: Tamu + RSVP + Check-in Venue */
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-3 border-t border-[#DCE5F4]/80">
              <div className="p-3 sm:p-4 rounded-xl bg-[#EEF3FB]/70 border border-[#DCE5F4] space-y-0.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2352C4]/35">
                <p className="text-[11px] text-[#52607D] font-medium truncate">Total Tamu</p>
                <p className="text-xl sm:text-2xl font-bold text-[#0F1B3D] tabular-nums">
                  {metrics.total}
                </p>
                <p className="text-[10px] text-[#52607D]/80 hidden sm:block">Nama dalam database</p>
              </div>

              <div className="p-3 sm:p-4 rounded-xl bg-[#F2FAF4] border border-[#CBEAD1] space-y-0.5 transition-all duration-200 hover:-translate-y-0.5">
                <p className="text-[11px] text-[#1E7039] font-medium truncate">Hadir</p>
                <p className="text-xl sm:text-2xl font-bold text-[#1E7039] tabular-nums">
                  {metrics.hadir}
                </p>
                <p className="text-[10px] text-[#2F854D] hidden sm:block">
                  ~{metrics.totalPorsiHadir} Porsi tamu
                </p>
              </div>

              <div className="p-3 sm:p-4 rounded-xl bg-[#F0F5FF] border border-[#C5D7FA] space-y-0.5 transition-all duration-200 hover:-translate-y-0.5">
                <p className="text-[11px] text-[#192D73] font-medium truncate">Check-in Venue (QR)</p>
                <p className="text-xl sm:text-2xl font-bold text-[#192D73] tabular-nums">
                  {metrics.checkedInCount}{' '}
                  <span className="text-xs font-normal text-[#52607D]">/ {metrics.total}</span>
                </p>
                <p className="text-[10px] text-[#2352C4] hidden sm:block">Scanner kamera aktif</p>
              </div>
            </div>
          )}
        </section>

        {/* Status & Instruksi Pembayaran */}
        <section className="yc-elevated-card p-4 sm:p-5 rounded-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#2352C4]" />
                <h2 className="text-sm font-semibold text-[#0F1B3D]">Status Pembayaran</h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    event.paymentStatus === 'Lunas'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : event.paymentStatus === 'DP'
                      ? 'bg-sky-50 text-sky-800 border-sky-300'
                      : event.paymentStatus === 'Menunggu Verifikasi'
                      ? 'bg-purple-50 text-purple-800 border-purple-300'
                      : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}
                >
                  {event.paymentStatus ?? 'DP'}
                </span>
              </div>
              <p className="text-xs text-[#52607D]">
                Paket {event.packageTier} • Total Tagihan:{' '}
                <strong className="text-[#0F1B3D]">{formatRupiah(totalBill)}</strong>
                {remainingBill > 0 ? (
                  <>
                    {' '}
                    • Sisa:{' '}
                    <span className="font-semibold text-amber-700">
                      {formatRupiah(remainingBill)}
                    </span>
                  </>
                ) : (
                  <>
                    {' '}
                    • <span className="font-semibold text-emerald-700">Lunas</span>
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPaymentInstructions((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-xs font-medium text-[#0F1B3D] transition-colors cursor-pointer"
              >
                <span>{showPaymentInstructions ? 'Tutup Instruksi' : 'Lihat Instruksi Pembayaran'}</span>
                {showPaymentInstructions ? (
                  <ChevronUp className="w-3.5 h-3.5 text-[#52607D]" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-[#52607D]" />
                )}
              </button>
              {remainingBill > 0 ? (
                <a
                  href={paymentConfirmWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg yc-brand-btn text-white text-xs font-semibold hover:opacity-95 transition-opacity"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Konfirmasi WA</span>
                </a>
              ) : (
                event.paymentStatus === 'Lunas' && (
                  <button
                    type="button"
                    onClick={() => void handleDownloadClientReceipt()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#2352C4]/35 bg-[#EEF3FB] hover:bg-[#DCE5F4] text-[#192D73] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-[#2352C4]" />
                    <span>Unduh Kwitansi PDF</span>
                  </button>
                )
              )}
            </div>
          </div>

          {/* Accordion Content */}
          {showPaymentInstructions && (
            <div className="pt-3 border-t border-[#DCE5F4] space-y-3 animate-fade-in">
              <p className="text-xs text-[#52607D]">
                Silakan transfer pembayaran (DP atau Pelunasan) melalui rekening resmi {siteContent?.studioName || STUDIO_NAME} di bawah ini:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(siteContent?.paymentMethods?.length
                  ? siteContent.paymentMethods
                  : DEFAULT_PAYMENT_METHODS
                )
                  .filter((pm) => pm.active !== false && pm.name.trim().length > 0)
                  .map((pm) => {
                    const cleanCopyValue = pm.accountNumber.replace(/\s+/g, '');
                    return (
                      <div
                        key={pm.id || pm.name}
                        className="p-3 rounded-xl bg-[#EEF3FB]/70 border border-[#DCE5F4] flex flex-col justify-between gap-2.5"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs text-[#192D73]">{pm.name}</span>
                            <span className="text-[10px] text-[#52607D]">{pm.category}</span>
                          </div>
                          <p className="font-mono-data text-sm font-semibold text-[#0F1B3D] tracking-wider break-all">
                            {pm.accountNumber || '-'}
                          </p>
                          <p className="text-[11px] text-[#52607D]">
                            {pm.accountHolder ? `a.n ${pm.accountHolder}` : 'YouthCreative Studio'}
                          </p>
                        </div>
                        {cleanCopyValue && (
                          <button
                            type="button"
                            onClick={() =>
                              copyToClipboard(
                                cleanCopyValue,
                                `Nomor ${pm.name} disalin!`
                              )
                            }
                            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-[11px] font-medium text-[#0F1B3D] transition-colors cursor-pointer"
                          >
                            <Copy className="w-3 h-3 text-[#2352C4]" />
                            <span>Salin Nomor</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 p-3 rounded-xl bg-white border border-[#DCE5F4]">
                <p className="text-xs text-[#52607D]">
                  Setelah melakukan pembayaran, konfirmasi via WhatsApp untuk verifikasi instan oleh tim studio.
                </p>
                <a
                  href={paymentConfirmWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors shrink-0 shadow-xs"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Kirim Bukti Pembayaran</span>
                </a>
              </div>
            </div>
          )}
        </section>

        {/* Tab Navigation Menu Disesuaikan per Paket */}
        <div className="flex items-center gap-1.5 overflow-x-auto overscroll-x-contain pb-2 scrollbar-none border-b border-[#DCE5F4]">
          <button
            type="button"
            onClick={() => setActiveTab('guests')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer whitespace-nowrap ${
              activeTab === 'guests'
                ? 'yc-brand-btn'
                : 'text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>
              {isBasicTier
                ? `Daftar Tamu (${metrics.total})`
                : `Daftar Tamu & RSVP (${metrics.total})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('generator')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer whitespace-nowrap ${
              activeTab === 'generator'
                ? 'yc-brand-btn'
                : 'text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB]'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Generator Link & WA</span>
          </button>

          {/* Galeri Foto: Dalkom & Kintsugi Only */}
          {!isBasicTier && (
            <button
              type="button"
              onClick={() => setActiveTab('gallery')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer whitespace-nowrap ${
                activeTab === 'gallery'
                  ? 'yc-brand-btn'
                  : 'text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>
                {isMidTier
                  ? `Galeri Foto (${event.photos.length}/15)`
                  : `Galeri Foto & Video (${event.photos.length})`}
              </span>
            </button>
          )}

          {/* QR Check-in: Kintsugi Exclusive Only */}
          {isTopTier && (
            <button
              type="button"
              onClick={() => setActiveTab('qr')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer whitespace-nowrap ${
                activeTab === 'qr'
                  ? 'yc-brand-btn'
                  : 'text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB]'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>QR Check-in Venue ({metrics.checkedInCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer whitespace-nowrap ${
              activeTab === 'settings'
                ? 'yc-brand-btn'
                : 'text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>
              {isBasicTier
                ? 'Pengaturan Bagikan'
                : isMidTier
                ? 'Gaya & Musik Latar'
                : 'Gaya, Font & Musik'}
            </span>
          </button>
        </div>

        {/* TAB 1: DAFTAR TAMU & RSVP */}
        {activeTab === 'guests' && (
          <div className="space-y-4">
            {/* Filter & Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 yc-elevated-card p-3.5 rounded-xl">
              <div className="flex items-center gap-1 overflow-x-auto overscroll-x-contain pb-1 sm:pb-0 scrollbar-none">
                {isBasicTier ? (
                  /* Sora: Filter by Group */
                  (
                    [
                      { key: 'all', label: `Semua (${metrics.total})` },
                      { key: 'Keluarga', label: `Keluarga (${guestGroupCounts.Keluarga})` },
                      { key: 'Teman', label: `Teman (${guestGroupCounts.Teman})` },
                      { key: 'Rekan Kerja', label: `Rekan (${guestGroupCounts['Rekan Kerja']})` },
                      { key: 'VIP', label: `VIP (${guestGroupCounts.VIP})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setGroupFilter(tab.key)}
                      className={`px-2.5 py-1.5 text-xs rounded-md font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                        groupFilter === tab.key
                          ? 'bg-[#EEF3FB] text-[#192D73] border border-[#2352C4]/30 font-semibold'
                          : 'text-[#52607D] border border-transparent hover:text-[#0F1B3D] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))
                ) : (
                  /* Dalkom & Kintsugi: Filter by RSVP status */
                  (
                    [
                      { key: 'all', label: `Semua (${metrics.total})` },
                      { key: 'Hadir', label: `Hadir (${metrics.hadir})` },
                      { key: 'Tidak Hadir', label: `Tidak Hadir (${metrics.tidakHadir})` },
                      { key: 'Belum Konfirmasi', label: `Belum Konfirmasi (${metrics.belum})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-2.5 py-1.5 text-xs rounded-md font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                        statusFilter === tab.key
                          ? 'bg-[#EEF3FB] text-[#192D73] border border-[#2352C4]/30 font-semibold'
                          : 'text-[#52607D] border border-transparent hover:text-[#0F1B3D] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-48">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#52607D]/70" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama tamu..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#DCE5F4] bg-[#F8FAFC] text-[#0F1B3D] placeholder-[#52607D]/60 focus:bg-white focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 transition-all"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddGuestModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg yc-brand-btn text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              </div>
            </div>

            {/* Guest Items List */}
            {filteredGuests.length === 0 ? (
              <div className="yc-elevated-card rounded-xl p-8 text-center space-y-2">
                <Users className="w-8 h-8 mx-auto text-[#52607D]/45" />
                <p className="text-sm font-medium text-[#0F1B3D]">Tidak ada data tamu ditemukan</p>
                <p className="text-xs text-[#52607D]">
                  Coba ubah filter pencarian atau tambahkan nama tamu baru.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredGuests.map((guest) => {
                  const personalUrl = `${window.location.origin}/${event.slug}?to=${encodeURIComponent(
                    guest.name
                  )}`;
                  return (
                    <div
                      key={guest.id}
                      className="yc-elevated-card yc-elevated-card-interactive rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-semibold text-[#0F1B3D] truncate">
                            {guest.name}
                          </h4>
                          <span className="px-2 py-0.5 rounded-md bg-[#EEF3FB] border border-[#DCE5F4] text-[10px] text-[#192D73] font-medium shrink-0">
                            {guest.group}
                          </span>
                          {/* Checked-in badge only for Kintsugi tier with QR */}
                          {isTopTier && guest.checkedIn && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-medium shrink-0 flex items-center gap-1">
                              <Check className="w-2.5 h-2.5" /> Checked-in
                            </span>
                          )}
                        </div>

                        {/* Guest RSVP Message (Dalkom & Kintsugi) */}
                        {!isBasicTier && guest.message && (
                          <p className="text-xs text-[#52607D] italic line-clamp-1">
                            "{guest.message}"
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#52607D]/80">
                          {guest.phone && <span>WA: {guest.phone}</span>}
                          {!isBasicTier && guest.status === 'Hadir' && (
                            <span className="text-emerald-700 font-medium">
                              Konfirmasi {guest.guestCount} Orang
                            </span>
                          )}
                          <span>Diperbarui: {guest.updatedAt}</span>
                        </div>
                      </div>

                      {/* Quick Actions */}
                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        {!isBasicTier ? (
                          /* Dalkom & Kintsugi: RSVP Status Dropdown */
                          <select
                            value={guest.status}
                            onChange={(e) =>
                              handleUpdateStatus(
                                guest.id,
                                e.target.value as 'Hadir' | 'Tidak Hadir' | 'Belum Konfirmasi'
                              )
                            }
                            className={`text-xs px-2 py-1 rounded-md border font-medium cursor-pointer transition-colors ${
                              guest.status === 'Hadir'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : guest.status === 'Tidak Hadir'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            <option value="Hadir">Hadir</option>
                            <option value="Belum Konfirmasi">Belum Konfirmasi</option>
                            <option value="Tidak Hadir">Tidak Hadir</option>
                          </select>
                        ) : (
                          /* Sora: Ready Link Badge */
                          <span className="text-[11px] px-2 py-1 rounded-md bg-[#EEF3FB] text-[#192D73] font-medium border border-[#DCE5F4]">
                            Tautan Siap
                          </span>
                        )}

                        {/* QR Code & E-Ticket Modal: Exclusive to Kintsugi */}
                        {isTopTier && (
                          <button
                            type="button"
                            onClick={() => setQrModalGuest(guest)}
                            className="p-1.5 rounded-md border border-[#DCE5F4] bg-[#EEF3FB] hover:bg-[#2352C4] text-[#192D73] hover:text-white transition-colors cursor-pointer"
                            title="Lihat QR & Kode Check-in tamu (E-Ticket)"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(personalUrl, `Link untuk ${guest.name} disalin!`)
                          }
                          className="p-1.5 rounded-md border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] hover:border-[#2352C4]/40 text-[#52607D] hover:text-[#192D73] transition-colors cursor-pointer"
                          title="Salin tautan personal tamu"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        <a
                          href={(() => {
                            const { message } = buildClientShareMessage(guest.name, event, genStyle);
                            const phone = guest.phone?.replace(/\D/g, '') || '';
                            return phone
                              ? `https://wa.me/${
                                  phone.startsWith('0') ? '62' + phone.slice(1) : phone
                                }?text=${encodeURIComponent(message)}`
                              : `https://wa.me/?text=${encodeURIComponent(message)}`;
                          })()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-md border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 text-[#1E7039] transition-colors"
                          title="Kirim undangan via WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>

                        <button
                          type="button"
                          onClick={() => handleDeleteGuest(guest.id, guest.name)}
                          className="p-1.5 rounded-md hover:bg-rose-50 text-[#52607D]/70 hover:text-rose-600 transition-colors cursor-pointer"
                          title="Hapus tamu"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: GENERATOR LINK & WHATSAPP OTOMATIS */}
        {activeTab === 'generator' && (
          <div className="yc-elevated-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <h3 className="text-lg font-bold tracking-[-0.01em] text-[#0F1B3D]">
                Generator Link Undangan (?to=) & Pesan WhatsApp
              </h3>
              <p className="text-xs text-[#52607D] leading-relaxed">
                Ketik nama tamu lalu pilih nada Formal atau Santai untuk langsung menyalin pesan beserta tautan personal.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F1B3D]">Nama Tamu Undangan</label>
                <input
                  type="text"
                  value={genGuestName}
                  onChange={(e) => setGenGuestName(e.target.value)}
                  placeholder="Contoh: Bpk. Bambang & Istri"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE5F4] text-[#0F1B3D] placeholder-[#52607D]/55 focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 bg-[#F8FAFC] focus:bg-white transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F1B3D]">Pilihan Nada Pesan</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setGenStyle('formal')}
                    className={`px-3 py-2 text-xs font-medium rounded-xl border transition-all duration-200 cursor-pointer ${
                      genStyle === 'formal'
                        ? 'yc-brand-btn border-transparent'
                        : 'bg-[#F8FAFC] text-[#52607D] border-[#DCE5F4] hover:bg-[#EEF3FB] hover:text-[#192D73]'
                    }`}
                  >
                    Formal
                  </button>
                  <button
                    type="button"
                    onClick={() => setGenStyle('santai')}
                    className={`px-3 py-2 text-xs font-medium rounded-xl border transition-all duration-200 cursor-pointer ${
                      genStyle === 'santai'
                        ? 'yc-brand-btn border-transparent'
                        : 'bg-[#F8FAFC] text-[#52607D] border-[#DCE5F4] hover:bg-[#EEF3FB] hover:text-[#192D73]'
                    }`}
                  >
                    Santai
                  </button>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#EEF3FB] border border-[#DCE5F4] space-y-1.5">
              <p className="text-[11px] font-semibold text-[#192D73] uppercase tracking-wider">
                Tautan Personal (?to=)
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#0F1B3D] truncate select-all">
                  {shareCopy.fullUrl}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(shareCopy.fullUrl, 'Tautan personal berhasil disalin!')
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#DCE5F4] hover:bg-[#F8FAFC] hover:border-[#2352C4]/40 text-xs font-medium text-[#192D73] shrink-0 cursor-pointer transition-colors"
                >
                  <Copy className="w-3 h-3" />
                  <span>Salin Link</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#0F1B3D]">
                  Preview Pesan WhatsApp ({genStyle === 'formal' ? 'Nada Formal' : 'Nada Santai'})
                </label>
                <span className="text-[11px] text-[#52607D]">Otomatis terisi link tamu</span>
              </div>
              <textarea
                readOnly
                rows={9}
                value={shareCopy.message}
                className="w-full p-3.5 rounded-xl border border-[#DCE5F4] bg-[#F8FAFC] text-xs font-sans leading-relaxed text-[#0F1B3D] focus:outline-none select-all"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#DCE5F4]/80">
              <button
                type="button"
                onClick={() =>
                  copyToClipboard(shareCopy.message, 'Pesan + Link berhasil disalin!')
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] hover:border-[#2352C4]/40 text-xs font-semibold text-[#0F1B3D] transition-all duration-200 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[#2352C4]" />
                <span>Copy Pesan + Link</span>
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareCopy.message)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-[0_6px_16px_-4px_rgba(5,150,105,0.3)]"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Kirim via WhatsApp</span>
              </a>
            </div>
          </div>
        )}

        {/* TAB 3: GALLERY UPLOADER */}
        {activeTab === 'gallery' && (
          <div className="yc-elevated-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-lg font-bold tracking-[-0.01em] text-[#0F1B3D]">
                  Gallery Uploader
                </h3>
                <p className="text-xs text-[#52607D]">
                  Pratinjau dan kelola foto prewedding yang ditampilkan pada undangan digital.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPhotoModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl yc-brand-btn text-xs font-semibold cursor-pointer self-start sm:self-auto"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah Foto</span>
              </button>
            </div>

            {event.photos.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-dashed border-[#DCE5F4] bg-[#F8FAFC] space-y-2">
                <ImageIcon className="w-8 h-8 mx-auto text-[#52607D]/45" />
                <p className="text-xs text-[#52607D]">Belum ada foto di galeri.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {event.photos.map((photoUrl, idx) => (
                  <div
                    key={`${photoUrl.slice(0, 24)}-${idx}`}
                    className="group relative aspect-square rounded-xl overflow-hidden border border-[#DCE5F4] bg-[#EEF3FB] shadow-[0_2px_10px_-3px_rgba(25,45,115,0.08)]"
                  >
                    {photoUrl?.trim() && (
                      <img
                        src={photoUrl.trim()}
                        alt={`Galeri ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(idx)}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#0F1B3D]/75 hover:bg-rose-600 text-white transition-colors cursor-pointer backdrop-blur-xs"
                      title="Hapus foto ini"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#0F1B3D]/70 text-white text-[10px] font-mono-data backdrop-blur-xs">
                      #{idx + 1}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-[#EEF3FB] border border-[#DCE5F4] text-xs text-[#0F1B3D] leading-relaxed flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#2352C4] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-[#192D73]">
                  Kapasitas {resolvedPkg.active ? `Paket ${resolvedPkg.name}` : 'Galeri Foto'}:
                </span>{' '}
                {isTopTier
                  ? 'Mendukung 20+ foto galeri resolusi tinggi dan embed video prewedding.'
                  : isMidTier
                  ? 'Mendukung hingga 15 foto galeri terbaik Anda.'
                  : 'Tampilkan foto utama sampul undangan.'}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: QR CHECK-IN VENUE (KHUSUS PAKET TERTINGGI) */}
        {activeTab === 'qr' && (
          <div className="yc-elevated-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  {topPkg.active && (
                    <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white text-[10px] font-bold">
                      Khusus Paket {topPkg.name}
                    </span>
                  )}
                  {isTopTier ? (
                    <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Aktif untuk Venue
                    </span>
                  ) : (
                    <span className="text-xs text-[#2352C4] font-semibold flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Mode Pratinjau UI
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-bold tracking-[-0.01em] text-[#0F1B3D]">
                  QR Check-in Tamu di Lokasi Resepsi
                </h3>
                <p className="text-xs text-[#52607D]">
                  Scan kode QR E-Ticket tamu dengan kamera HP, unggah screenshot QR, atau masukkan nama/kode secara manual.
                </p>
              </div>

              <div className="px-3.5 py-2 rounded-xl bg-[#EEF3FB] border border-[#DCE5F4] sm:text-right shrink-0">
                <span className="text-[10px] text-[#52607D] font-medium block">Tamu Hadir Venue</span>
                <span className="text-lg font-bold text-[#192D73] tabular-nums">
                  {metrics.checkedInCount} / {metrics.total}
                </span>
              </div>
            </div>

            {/* Real Live Camera, Image Upload & Manual Code QR Scanner */}
            <QrCheckinScannerPanel
              eventSlug={event.slug}
              guests={guests}
              onCheckinGuest={(guest) => handleToggleCheckin(guest.id, true)}
              onCreateAndCheckinWalkin={handleCreateAndCheckinWalkin}
            />

            {/* Manual Check-in Search */}
            <div className="space-y-3 pt-2 border-t border-[#DCE5F4]/80">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-[#0F1B3D]">Check-in Manual Meja Tamu</h4>
                <div className="relative sm:w-56">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#52607D]/70" />
                  <input
                    type="text"
                    value={qrScanInput}
                    onChange={(e) => setQrScanInput(e.target.value)}
                    placeholder="Cari nama / ID tamu..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#DCE5F4] bg-[#F8FAFC] text-[#0F1B3D] placeholder-[#52607D]/60 focus:bg-white focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                {qrFilteredGuests.slice(0, 6).map((guest) => (
                  <div
                    key={guest.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#DCE5F4] bg-[#F8FAFC] hover:bg-[#EEF3FB] hover:border-[#2352C4]/35 transition-all"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F1B3D] truncate">{guest.name}</p>
                      <p className="text-[10px] text-[#52607D]">
                        {guest.group} · {guest.status}
                      </p>
                    </div>

                    {guest.checkedIn ? (
                      <button
                        type="button"
                        onClick={() => handleToggleCheckin(guest.id)}
                        className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                        title="Klik untuk batalkan check-in"
                      >
                        <Check className="w-3.5 h-3.5" /> Masuk ({guest.checkedInAt})
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleCheckin(guest.id)}
                        className="px-3 py-1.5 rounded-lg yc-brand-btn text-xs font-medium shrink-0 cursor-pointer"
                      >
                        Check-in
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: GAYA, AUTO SCROLL & BAGIKAN */}
        {activeTab === 'settings' && (
          <ClientThemeSettingsPanel
            slug={event.slug}
            coupleTitle={event.coupleTitle}
            themeName={event.themeName}
            packageTier={event.packageTier}
            isTopTier={isTopTier}
            isMidTier={isMidTier}
            isBasicTier={isBasicTier}
            initialAccentColor={event.features?.accentColor}
            initialFontId={event.features?.fontId}
            initialMusicPreset={event.musicPreset}
            initialAutoScrollEnabled={event.features?.enableAutoScroll ?? true}
            initialAutoScrollSpeed={event.features?.autoScrollSpeed ?? 'sedang'}
            initialShareEnabled={event.features?.showShareButton ?? true}
            initialShareTemplate={event.features?.shareMessageTemplate}
            onChangePrefs={(next) => {
              setEvent((prev) => ({
                ...prev,
                musicPreset: next.musicPreset ?? prev.musicPreset,
                features: {
                  ...prev.features,
                  accentColor: next.accentColor ?? prev.features?.accentColor,
                  fontId: next.fontId ?? prev.features?.fontId,
                  enableAutoScroll: next.enableAutoScroll ?? prev.features?.enableAutoScroll,
                  autoScrollSpeed: next.autoScrollSpeed ?? prev.features?.autoScrollSpeed,
                  showShareButton: next.showShareButton ?? prev.features?.showShareButton,
                  shareMessageTemplate:
                    next.shareMessageTemplate ?? prev.features?.shareMessageTemplate,
                },
              }));
              void clientSaveEventSettingsRemote({
                eventId: event.id,
                prefs: next,
                clientToken: clientSessionToken,
              }).then((res) => {
                if (!res.ok) {
                  showToast(res.error || 'Gagal menyimpan pengaturan tema ke database Supabase.');
                }
              });
            }}
            onNotify={showToast}
            onOpenInvitation={
              onNavigateInvitation ? () => onNavigateInvitation(event.slug) : undefined
            }
          />
        )}
      </main>

      {/* Add Guest Modal */}
      {showAddGuestModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1B3D]/40 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowAddGuestModal(false)}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto modal-scroll bg-white/95 backdrop-blur-md rounded-2xl border border-[#DCE5F4] p-6 space-y-5 shadow-[0_20px_50px_-12px_rgba(15,27,61,0.22)] animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold tracking-[-0.01em] text-[#0F1B3D]">
                Tambah Tamu Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowAddGuestModal(false)}
                className="p-1 rounded-lg text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddGuest} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0F1B3D]">Nama Lengkap Tamu</label>
                <input
                  type="text"
                  required
                  value={newGuestName}
                  onChange={(e) => setNewGuestName(e.target.value)}
                  placeholder="Contoh: Bpk. Irwan & Partner"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE5F4] text-[#0F1B3D] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0F1B3D]">
                  Nomor WhatsApp (Opsional)
                </label>
                <input
                  type="tel"
                  value={newGuestPhone}
                  onChange={(e) => setNewGuestPhone(e.target.value)}
                  placeholder="0812xxxxxxx"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE5F4] text-[#0F1B3D] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0F1B3D]">Kategori Grup</label>
                <select
                  value={newGuestGroup}
                  onChange={(e) =>
                    setNewGuestGroup(
                      e.target.value as 'Keluarga' | 'Teman' | 'Rekan Kerja' | 'VIP'
                    )
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE5F4] text-[#0F1B3D] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 transition-all"
                >
                  <option value="Keluarga">Keluarga</option>
                  <option value="Teman">Teman</option>
                  <option value="Rekan Kerja">Rekan Kerja</option>
                  <option value="VIP">VIP</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DCE5F4]/80">
                <button
                  type="button"
                  onClick={() => setShowAddGuestModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl yc-brand-btn text-xs font-semibold cursor-pointer"
                >
                  Simpan Tamu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Photo Modal */}
      {showAddPhotoModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1B3D]/40 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowAddPhotoModal(false)}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto modal-scroll bg-white/95 backdrop-blur-md rounded-2xl border border-[#DCE5F4] p-6 space-y-4 shadow-[0_20px_50px_-12px_rgba(15,27,61,0.22)] animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold tracking-[-0.01em] text-[#0F1B3D]">
                Unggah Foto Galeri
              </h3>
              <button
                type="button"
                onClick={() => setShowAddPhotoModal(false)}
                className="p-1 rounded-lg text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddPhoto} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F1B3D]">
                  {isCloudinaryConfigured ? 'Unggah ke Cloudinary' : 'Pilih File Foto'}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingPhoto}
                  onChange={handleLocalFileUpload}
                  className="block w-full text-xs text-[#52607D] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#DCE5F4] file:text-xs file:font-medium file:bg-[#EEF3FB] file:text-[#192D73] hover:file:bg-[#DCE5F4]/70 cursor-pointer disabled:opacity-60"
                />
                {isUploadingPhoto && (
                  <p className="text-[11px] text-[#2352C4]">Mengunggah foto ke Cloudinary...</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0F1B3D]">
                  Atau Masukkan URL Foto (Cloudinary HTTPS)
                </label>
                <input
                  type="text"
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/... (atau URL gambar)"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE5F4] text-[#0F1B3D] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 transition-all"
                />
              </div>

              {newPhotoUrl.trim() && (
                <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#DCE5F4] bg-[#EEF3FB]">
                  <img
                    src={newPhotoUrl.trim()}
                    alt="Preview foto unggahan"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DCE5F4]/80">
                <button
                  type="button"
                  onClick={() => setShowAddPhotoModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUploadingPhoto}
                  className="px-4 py-2 rounded-xl yc-brand-btn text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {isUploadingPhoto ? 'Mengunggah...' : 'Tambahkan ke Galeri'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Success Celebration Modal */}
      {paymentCelebration && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1B3D]/45 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPaymentCelebration(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-celebration-title"
        >
          <div
            className="relative w-full max-w-md bg-white/95 backdrop-blur-md rounded-2xl border border-[#DCE5F4] p-6 sm:p-7 text-center space-y-5 shadow-[0_24px_60px_-15px_rgba(15,27,61,0.28)] animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPaymentCelebration(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
              aria-label="Tutup pemberitahuan pembayaran"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#192D73]/15 to-[#2352C4]/25 animate-pulse" />
              <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-[#192D73] to-[#2352C4] text-white flex items-center justify-center shadow-[0_12px_28px_-6px_rgba(35,82,196,0.55)]">
                <Check className="w-8 h-8 stroke-[2.75]" />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2352C4]">
                Pembayaran Terverifikasi
              </p>
              <h3
                id="payment-celebration-title"
                className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#0F1B3D]"
              >
                {paymentCelebration.kind === 'paid'
                  ? 'Pembayaran Lunas Diterima!'
                  : 'Pembayaran DP Diterima!'}
              </h3>
              <p className="text-sm text-[#52607D] leading-relaxed">
                {paymentCelebration.kind === 'paid'
                  ? `Pelunasan untuk undangan ${event.coupleTitle} (/${event.slug}) telah dikonfirmasi. Seluruh fitur undangan digital Anda kini aktif sepenuhnya.`
                  : `Pembayaran DP untuk undangan ${event.coupleTitle} (/${event.slug}) telah diterima. Akses kelola daftar tamu, galeri foto, dan undangan digital Anda sudah aktif.`}
              </p>
            </div>

            <div className="rounded-xl bg-[#EEF3FB]/80 border border-[#DCE5F4] p-3.5 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#52607D]">Event / Slug</span>
                <span className="font-semibold text-[#0F1B3D] truncate">
                  {event.coupleTitle} (/{event.slug})
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#52607D]">Paket &amp; Tema</span>
                <span className="font-medium text-[#0F1B3D] truncate">
                  {resolvedPkg.active ? resolvedPkg.name : event.packageTier} • {event.themeName}
                </span>
              </div>
              {(paymentCelebration.method || event.paymentMethod) && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#52607D]">Metode Bayar</span>
                  <span className="font-semibold text-[#192D73]">
                    {paymentCelebration.method || event.paymentMethod}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-[#DCE5F4]/80">
                <span className="text-[#52607D]">Status Pembayaran</span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    paymentCelebration.kind === 'paid'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-sky-50 text-sky-800 border-sky-300'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {paymentCelebration.kind === 'paid' ? 'Lunas' : 'DP Diterima'}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              {paymentCelebration.kind === 'paid' && (
                <button
                  type="button"
                  onClick={() => void handleDownloadClientReceipt()}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#2352C4]/35 bg-[#EEF3FB] hover:bg-[#DCE5F4] text-[#192D73] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <FileDown className="w-3.5 h-3.5 text-[#2352C4]" />
                  <span>Unduh Kwitansi PDF</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setPaymentCelebration(null)}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white text-sm font-semibold hover:opacity-95 transition-opacity shadow-sm cursor-pointer"
              >
                Lanjut Kelola Undangan
              </button>
              {onNavigateInvitation && (
                <button
                  type="button"
                  onClick={() => {
                    const targetSlug = event.slug;
                    setPaymentCelebration(null);
                    onNavigateInvitation(targetSlug);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-xs font-semibold text-[#192D73] transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Lihat Undangan</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Guest QR & Check-in Code Modal */}
      {qrModalGuest && (() => {
        const guestPayload = buildGuestQrPayload(event.slug, qrModalGuest.name, qrModalGuest.id);
        const guestPersonalUrl = `${window.location.origin}/?slug=${encodeURIComponent(
          event.slug
        )}&to=${encodeURIComponent(qrModalGuest.name)}`;
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B3D]/55 backdrop-blur-sm p-4"
            onClick={() => setQrModalGuest(null)}
          >
            <div
              className="w-full max-w-sm bg-white rounded-2xl border border-[#DCE5F4] shadow-2xl p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2352C4]">
                    QR & Kode Check-in Tamu
                  </p>
                  <h4 className="text-base font-bold text-[#0F1B3D] truncate">
                    {qrModalGuest.name}
                  </h4>
                  <p className="text-[11px] text-[#52607D]">
                    {qrModalGuest.group} · {qrModalGuest.status}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setQrModalGuest(null)}
                  className="p-1.5 rounded-lg hover:bg-[#EEF3FB] text-[#52607D] cursor-pointer"
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex justify-center p-4 rounded-xl bg-[#F8FAFC] border border-[#DCE5F4]">
                <div className="p-2.5 bg-white rounded-xl border border-[#DCE5F4] shadow-sm">
                  <QrCodeImage
                    value={guestPayload}
                    size={168}
                    darkColor="#0F1B3D"
                    lightColor="#FFFFFF"
                    alt={`QR Check-in ${qrModalGuest.name}`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-[#0F1B3D]">
                  Kode Check-in (untuk tempel manual di scanner)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={guestPayload}
                    className="flex-1 min-w-0 px-2.5 py-2 text-[11px] font-mono rounded-lg border border-[#DCE5F4] bg-[#F8FAFC] text-[#0F1B3D]"
                  />
                  <button
                    type="button"
                    onClick={() => copyToClipboard(guestPayload, 'Kode check-in QR disalin!')}
                    className="px-3 py-2 rounded-lg yc-brand-btn text-xs font-semibold shrink-0 cursor-pointer inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Salin
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={downloadingGuestTicket}
                  onClick={() => {
                    setDownloadingGuestTicket(true);
                    void downloadQrTicketPng({
                      payload: guestPayload,
                      guestName: qrModalGuest.name,
                      coupleTitle: event.coupleTitle,
                      eventDate: event.weddingDate ? formatIndonesianDate(event.weddingDate) : undefined,
                      venueName: event.venueName,
                      slug: event.slug,
                    }).finally(() => setDownloadingGuestTicket(false));
                  }}
                  className="py-2 px-3 rounded-xl bg-[#EEF3FB] border border-[#DCE5F4] hover:border-[#2352C4] text-[#192D73] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloadingGuestTicket ? 'Menyiapkan...' : 'Unduh E-Ticket'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(guestPersonalUrl, `Link undangan ${qrModalGuest.name} disalin!`)
                  }
                  className="py-2 px-3 rounded-xl bg-white border border-[#DCE5F4] hover:bg-[#EEF3FB] text-[#192D73] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Salin Link
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
