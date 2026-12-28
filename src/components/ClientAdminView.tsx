import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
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
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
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
  isCloudinaryConfigured,
  isValidRemoteImageUrl,
  uploadImageToCloudinary,
} from '../lib/cloudinary';
import { getPackageDisplayNameForSlot, resolvePackageSlot } from '../lib/packages';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  clientCreateGuestRemote,
  clientDeleteGuestRemote,
  clientSaveGalleryUrls,
  clientUpdateGuestRemote,
  fetchClientEventForAuthUser,
  fetchClientWorkspaceFromApi,
} from '../lib/supabaseEvents';
import type { SiteContent } from '../types';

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
    () => initialGuests ?? (isSupabaseConfigured ? [] : INITIAL_MOCK_GUESTS)
  );
  const [activeTab, setActiveTab] = useState<'guests' | 'generator' | 'gallery' | 'qr'>('guests');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  useEffect(() => {
    if (initialEvent) {
      setEvent(initialEvent);
    } else {
      setEvent(resolveClientEvent(slug, accessToken));
    }
    if (initialGuests) {
      setGuests(initialGuests);
    } else if (!isSupabaseConfigured) {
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
        return;
      }

      if (supabase) {
        const uid = authUserId || (await supabase.auth.getUser()).data.user?.id;
        if (uid) {
          const workspace = await fetchClientEventForAuthUser(uid, slug);
          if (!cancelled && workspace) {
            setEvent(workspace.event);
            setGuests(workspace.guests);
          }
        }
      }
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

  // Filter & Search states
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'Hadir' | 'Tidak Hadir' | 'Belum Konfirmasi'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Add Guest Modal state
  const [showAddGuestModal, setShowAddGuestModal] = useState(false);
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
  useBodyScrollLock(showAddGuestModal || showAddPhotoModal);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');

  // QR Check-in state
  const [qrScanInput, setQrScanInput] = useState('');
  const [qrScanning, setQrScanning] = useState(false);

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

  // Filtered Guests
  const filteredGuests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return guests.filter((g) => {
      const matchStatus = statusFilter === 'all' || g.status === statusFilter;
      const matchSearch =
        !q ||
        g.name.toLowerCase().includes(q) ||
        (g.phone ?? '').toLowerCase().includes(q) ||
        g.group.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [guests, statusFilter, searchQuery]);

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

  // QR Check-in action
  const handleToggleCheckin = async (guestId: string) => {
    const prevGuests = guests;
    const target = guests.find((g) => g.id === guestId);
    if (!target) return;
    const checkedState = !target.checkedIn;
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
      return;
    }

    showToast(checkedState ? 'Tamu berhasil check-in di venue!' : 'Status check-in dibatalkan.');
  };

  // Gallery actions (stores gallery_urls array to Supabase)
  const handleDeletePhoto = async (index: number) => {
    const prevPhotos = event.photos;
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

    showToast('Foto berhasil dihapus dari galeri.');
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    const url =
      newPhotoUrl.trim() ||
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80';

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

    if (isCloudinaryConfigured) {
      setIsUploadingPhoto(true);
      const uploaded = await uploadImageToCloudinary(file);
      setIsUploadingPhoto(false);
      if (uploaded.url) {
        setNewPhotoUrl(uploaded.url);
        showToast('Foto berhasil diunggah ke Cloudinary!');
      } else {
        showToast(uploaded.error || 'Gagal mengunggah ke Cloudinary.');
      }
      return;
    }

    if (isSupabaseConfigured || clientSessionToken) {
      showToast('Atur Cloudinary preset atau tempel URL gambar Cloudinary (https://...).');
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

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-[#FBFBFA] text-[#191919] font-sans antialiased selection:bg-amber-200 pb-24">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#191919] text-white px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg flex items-center gap-2 animate-fade-in pointer-events-none">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Navigation Bar - Clean Notion/Linear Mobile-First */}
      <header className="sticky top-0 z-40 bg-[#FBFBFA]/92 backdrop-blur-md border-b border-[#ECECEB] px-4 sm:px-8 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onNavigateHome}
              className="p-1.5 -ml-1.5 rounded-lg text-[#787774] hover:text-[#191919] hover:bg-[#EFEFEF] transition-colors cursor-pointer shrink-0"
              title="Kembali ke Katalog Publik"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-sm tracking-tight text-[#191919] shrink-0">
                YouthCreative
              </span>
              <span className="text-[#D3D3D1] text-xs">/</span>
              <span className="text-xs text-[#787774] font-medium truncate">
                Workspace Klien · {event.coupleTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {accessToken && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-mono text-emerald-700">
                <KeyRound className="w-3 h-3" /> Magic Session
              </span>
            )}
            <button
              type="button"
              onClick={() =>
                onNavigateInvitation
                  ? onNavigateInvitation(event.slug)
                  : window.history.pushState({}, '', `/${event.slug}`)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCDCDA] bg-white hover:bg-[#F7F7F5] text-xs font-medium text-[#37352F] transition-colors cursor-pointer"
            >
              <span>Lihat Undangan</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#787774]" />
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#ECECEB] text-xs text-[#787774] hover:text-[#191919] hover:bg-[#EFEFEF] transition-colors cursor-pointer"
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
        <section className="bg-white rounded-2xl border border-[#ECECEB] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                {resolvedPkg.active && (
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                      isTopTier
                        ? 'bg-amber-50 text-amber-800 border-amber-200/80'
                        : isMidTier
                        ? 'bg-purple-50 text-purple-800 border-purple-200/80'
                        : 'bg-sky-50 text-sky-800 border-sky-200/80'
                    }`}
                  >
                    Paket {resolvedPkg.name}
                  </span>
                )}
                <span className="text-xs text-[#787774]">{event.themeName}</span>
                <span className="text-[11px] font-mono text-[#9B9A97]">/{event.slug}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#191919]">
                {event.coupleTitle}
              </h1>
              <p className="text-xs text-[#787774] flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {event.weddingDate}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {event.weddingTime}
                </span>
                <span className="flex items-center gap-1 truncate max-w-[260px]">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{event.venueName}</span>
                </span>
              </p>
            </div>

            {/* Countdown Badge */}
            <div className="sm:text-right shrink-0">
              <div className="inline-flex flex-col sm:items-end px-4 py-3 rounded-xl bg-[#F7F7F5] border border-[#EBEBEA]">
                <span className="text-[10px] text-[#787774] font-semibold uppercase tracking-wider">
                  Hitung Mundur Acara
                </span>
                <span className="text-xl sm:text-2xl font-bold text-[#191919] tabular-nums">
                  H-{daysUntilWedding} Hari
                </span>
                <span className="text-[10px] text-emerald-700 font-medium">
                  Menuju Hari Bahagia
                </span>
              </div>
            </div>
          </div>

          {/* 3 Metrik Utama */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-3 border-t border-[#F1F1F0]">
            <div className="p-3 sm:p-4 rounded-xl bg-[#FAFAFA] border border-[#EEEEEC] space-y-0.5">
              <p className="text-[11px] text-[#787774] font-medium truncate">Total Tamu</p>
              <p className="text-xl sm:text-2xl font-bold text-[#191919] tabular-nums">
                {metrics.total}
              </p>
              <p className="text-[10px] text-[#9B9A97] hidden sm:block">Nama dalam database</p>
            </div>

            <div className="p-3 sm:p-4 rounded-xl bg-[#F2FAF4] border border-[#D5EED9] space-y-0.5">
              <p className="text-[11px] text-[#1E7039] font-medium truncate">Hadir</p>
              <p className="text-xl sm:text-2xl font-bold text-[#1E7039] tabular-nums">
                {metrics.hadir}
              </p>
              <p className="text-[10px] text-[#2F854D] hidden sm:block">
                ~{metrics.totalPorsiHadir} Porsi tamu
              </p>
            </div>

            <div className="p-3 sm:p-4 rounded-xl bg-[#FFF9F2] border border-[#FBE3CC] space-y-0.5">
              <p className="text-[11px] text-[#9A5B13] font-medium truncate">Belum Konfirmasi</p>
              <p className="text-xl sm:text-2xl font-bold text-[#9A5B13] tabular-nums">
                {metrics.belum}
              </p>
              <p className="text-[10px] text-[#B06B1B] hidden sm:block">Menunggu respon</p>
            </div>
          </div>
        </section>

        {/* Tab Navigation Menu */}
        <div className="flex items-center gap-1.5 overflow-x-auto overscroll-x-contain pb-2 scrollbar-none border-b border-[#EBEBEA]">
          <button
            type="button"
            onClick={() => setActiveTab('guests')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'guests'
                ? 'bg-[#191919] text-white'
                : 'text-[#5F5E5B] hover:text-[#191919] hover:bg-[#EFEFEF]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Daftar Tamu ({metrics.total})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('generator')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'generator'
                ? 'bg-[#191919] text-white'
                : 'text-[#5F5E5B] hover:text-[#191919] hover:bg-[#EFEFEF]'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Generator Link & WA</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'gallery'
                ? 'bg-[#191919] text-white'
                : 'text-[#5F5E5B] hover:text-[#191919] hover:bg-[#EFEFEF]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Galeri Foto ({event.photos.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('qr')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'qr'
                ? 'bg-amber-500 text-white'
                : 'text-[#5F5E5B] hover:text-[#191919] hover:bg-[#EFEFEF]'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>QR Check-in ({metrics.checkedInCount})</span>
          </button>
        </div>

        {/* TAB 1: DAFTAR TAMU & RSVP */}
        {activeTab === 'guests' && (
          <div className="space-y-4">
            {/* Filter & Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-[#ECECEB]">
              <div className="flex items-center gap-1 overflow-x-auto overscroll-x-contain pb-1 sm:pb-0 scrollbar-none">
                {(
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
                    className={`px-2.5 py-1.5 text-xs rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      statusFilter === tab.key
                        ? 'bg-[#191919] text-white'
                        : 'text-[#5F5E5B] hover:text-[#191919] hover:bg-[#F2F2F0]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-48">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9B9A97]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama tamu..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#DCDCDA] bg-[#FAFAFA] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#191919]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddGuestModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#191919] hover:bg-[#333333] text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              </div>
            </div>

            {/* Guest Items List */}
            {filteredGuests.length === 0 ? (
              <div className="bg-white rounded-xl border border-[#ECECEB] p-8 text-center space-y-2">
                <Users className="w-8 h-8 mx-auto text-[#BDBDBD]" />
                <p className="text-sm font-medium text-[#191919]">Tidak ada data tamu ditemukan</p>
                <p className="text-xs text-[#787774]">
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
                      className="bg-white rounded-xl border border-[#ECECEB] p-3.5 sm:p-4 hover:border-[#D0D0CE] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-semibold text-[#191919] truncate">
                            {guest.name}
                          </h4>
                          <span className="px-1.5 py-0.5 rounded bg-[#F1F1F0] text-[10px] text-[#5F5E5B] font-medium shrink-0">
                            {guest.group}
                          </span>
                          {guest.checkedIn && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-medium shrink-0 flex items-center gap-1">
                              <Check className="w-2.5 h-2.5" /> Checked-in
                            </span>
                          )}
                        </div>

                        {guest.message && (
                          <p className="text-xs text-[#5F5E5B] italic line-clamp-1">
                            "{guest.message}"
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#8C8B88]">
                          {guest.phone && <span>WA: {guest.phone}</span>}
                          {guest.status === 'Hadir' && (
                            <span className="text-emerald-700 font-medium">
                              Konfirmasi {guest.guestCount} Orang
                            </span>
                          )}
                          <span>Diperbarui: {guest.updatedAt}</span>
                        </div>
                      </div>

                      {/* Quick Actions */}
                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <select
                          value={guest.status}
                          onChange={(e) =>
                            handleUpdateStatus(
                              guest.id,
                              e.target.value as 'Hadir' | 'Tidak Hadir' | 'Belum Konfirmasi'
                            )
                          }
                          className={`text-xs px-2 py-1 rounded-md border font-medium cursor-pointer ${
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

                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(personalUrl, `Link untuk ${guest.name} disalin!`)
                          }
                          className="p-1.5 rounded-md border border-[#EBEBEA] hover:bg-[#F2F2F0] text-[#5F5E5B] hover:text-[#191919] transition-colors cursor-pointer"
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
                          className="p-1.5 rounded-md border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-[#1E7039] transition-colors"
                          title="Kirim undangan via WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>

                        <button
                          type="button"
                          onClick={() => handleDeleteGuest(guest.id, guest.name)}
                          className="p-1.5 rounded-md hover:bg-rose-50 text-[#8C8B88] hover:text-rose-600 transition-colors cursor-pointer"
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
          <div className="bg-white rounded-2xl border border-[#ECECEB] p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#191919]">
                Generator Link Undangan (?to=) & Pesan WhatsApp
              </h3>
              <p className="text-xs text-[#787774] leading-relaxed">
                Ketik nama tamu lalu pilih nada Formal atau Santai untuk langsung menyalin pesan beserta tautan personal.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#191919]">Nama Tamu Undangan</label>
                <input
                  type="text"
                  value={genGuestName}
                  onChange={(e) => setGenGuestName(e.target.value)}
                  placeholder="Contoh: Bpk. Bambang & Istri"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCDCDA] focus:outline-none focus:ring-1 focus:ring-[#191919] bg-[#FAFAFA] focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#191919]">Pilihan Nada Pesan</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setGenStyle('formal')}
                    className={`px-3 py-2 text-xs font-medium rounded-xl border transition-all cursor-pointer ${
                      genStyle === 'formal'
                        ? 'bg-[#191919] text-white border-[#191919]'
                        : 'bg-[#FAFAFA] text-[#5F5E5B] border-[#DCDCDA] hover:bg-[#F2F2F0]'
                    }`}
                  >
                    Formal
                  </button>
                  <button
                    type="button"
                    onClick={() => setGenStyle('santai')}
                    className={`px-3 py-2 text-xs font-medium rounded-xl border transition-all cursor-pointer ${
                      genStyle === 'santai'
                        ? 'bg-[#191919] text-white border-[#191919]'
                        : 'bg-[#FAFAFA] text-[#5F5E5B] border-[#DCDCDA] hover:bg-[#F2F2F0]'
                    }`}
                  >
                    Santai
                  </button>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F7F7F5] border border-[#EBEBEA] space-y-1.5">
              <p className="text-[11px] font-semibold text-[#787774] uppercase tracking-wider">
                Tautan Personal (?to=)
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#191919] truncate select-all">
                  {shareCopy.fullUrl}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(shareCopy.fullUrl, 'Tautan personal berhasil disalin!')
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#DCDCDA] hover:bg-[#EFEFEF] text-xs font-medium text-[#191919] shrink-0 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Salin Link</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#191919]">
                  Preview Pesan WhatsApp ({genStyle === 'formal' ? 'Nada Formal' : 'Nada Santai'})
                </label>
                <span className="text-[11px] text-[#787774]">Otomatis terisi link tamu</span>
              </div>
              <textarea
                readOnly
                rows={9}
                value={shareCopy.message}
                className="w-full p-3.5 rounded-xl border border-[#DCDCDA] bg-[#FAFAFA] text-xs font-sans leading-relaxed text-[#191919] focus:outline-none select-all"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#F1F1F0]">
              <button
                type="button"
                onClick={() =>
                  copyToClipboard(shareCopy.message, 'Pesan + Link berhasil disalin!')
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DCDCDA] bg-white hover:bg-[#F2F2F0] text-xs font-semibold text-[#191919] transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Pesan + Link</span>
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareCopy.message)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Kirim via WhatsApp</span>
              </a>
            </div>
          </div>
        )}

        {/* TAB 3: GALLERY UPLOADER */}
        {activeTab === 'gallery' && (
          <div className="bg-white rounded-2xl border border-[#ECECEB] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[#191919]">Gallery Uploader</h3>
                <p className="text-xs text-[#787774]">
                  Pratinjau dan kelola foto prewedding yang ditampilkan pada undangan digital.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPhotoModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#191919] hover:bg-[#333333] text-white text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah Foto</span>
              </button>
            </div>

            {event.photos.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-dashed border-[#DCDCDA] bg-[#FAFAFA] space-y-2">
                <ImageIcon className="w-8 h-8 mx-auto text-[#BDBDBD]" />
                <p className="text-xs text-[#787774]">Belum ada foto di galeri.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {event.photos.map((photoUrl, idx) => (
                  <div
                    key={`${photoUrl.slice(0, 24)}-${idx}`}
                    className="group relative aspect-square rounded-xl overflow-hidden border border-[#ECECEB] bg-[#F7F7F5]"
                  >
                    {photoUrl?.trim() && (
                      <img
                        src={photoUrl.trim()}
                        alt={`Galeri ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(idx)}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                      title="Hapus foto ini"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/65 text-white text-[10px] font-mono-data">
                      #{idx + 1}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 leading-relaxed flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">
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
          <div className="bg-white rounded-2xl border border-[#ECECEB] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  {topPkg.active && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                      Khusus Paket {topPkg.name}
                    </span>
                  )}
                  {isTopTier ? (
                    <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Aktif untuk Venue
                    </span>
                  ) : (
                    <span className="text-xs text-amber-700 font-semibold flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Mode Pratinjau UI
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-[#191919]">
                  QR Check-in Tamu di Lokasi Resepsi
                </h3>
                <p className="text-xs text-[#787774]">
                  Placeholder UI scanner penerima tamu di meja registrasi venue untuk verifikasi kehadiran real-time.
                </p>
              </div>

              <div className="px-3.5 py-2 rounded-xl bg-[#F7F7F5] border border-[#EBEBEA] sm:text-right shrink-0">
                <span className="text-[10px] text-[#787774] font-medium block">Tamu Hadir Venue</span>
                <span className="text-lg font-bold text-emerald-700 tabular-nums">
                  {metrics.checkedInCount} / {metrics.total}
                </span>
              </div>
            </div>

            {!isTopTier && (
              <div className="p-3.5 rounded-xl bg-[#F7F7F5] border border-[#E4E4E1] text-xs text-[#57524A] flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#787774] shrink-0" />
                <span>
                  Fitur QR Check-in aktif penuh pada Paket{' '}
                  <strong>{topPkg.active ? topPkg.name : 'Signature'}</strong>. Berikut adalah
                  pratinjau komponen penerima tamu.
                </span>
              </div>
            )}

            {/* Scanner Viewfinder Placeholder */}
            <div className="relative aspect-video max-h-64 w-full rounded-2xl overflow-hidden bg-[#111115] border border-[#272730] flex flex-col items-center justify-center p-6 text-white text-center space-y-3">
              <div className="w-28 h-28 rounded-2xl border-2 border-dashed border-amber-400 relative flex items-center justify-center">
                <div className="w-full h-0.5 bg-amber-400/80 absolute top-1/2 -translate-y-1/2 animate-pulse" />
                <QrCode className="w-10 h-10 text-amber-300 opacity-70" />
              </div>

              <div className="space-y-1 max-w-sm">
                <p className="text-xs font-semibold text-amber-200">
                  {qrScanning ? 'Memindai Kode Tamu...' : 'Kamera Scanner QR Meja Penerima Tamu'}
                </p>
                <p className="text-[11px] text-[#A0A0AB]">
                  Scan QR e-ticket tamu untuk mencatat waktu kedatangan otomatis.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setQrScanning(true);
                  window.setTimeout(() => {
                    setQrScanning(false);
                    const notCheckedIn = guests.find((g) => !g.checkedIn);
                    if (notCheckedIn) {
                      handleToggleCheckin(notCheckedIn.id);
                    } else {
                      showToast('Semua tamu dalam daftar telah check-in!');
                    }
                  }, 700);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#111115] text-xs font-bold transition-all cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Simulasi Scan QR Tamu</span>
              </button>
            </div>

            {/* Manual Check-in Search */}
            <div className="space-y-3 pt-2 border-t border-[#F1F1F0]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-[#191919]">Check-in Manual Meja Tamu</h4>
                <div className="relative sm:w-56">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9B9A97]" />
                  <input
                    type="text"
                    value={qrScanInput}
                    onChange={(e) => setQrScanInput(e.target.value)}
                    placeholder="Cari nama / ID tamu..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#DCDCDA] bg-[#FAFAFA] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#191919]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                {qrFilteredGuests.slice(0, 6).map((guest) => (
                  <div
                    key={guest.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#ECECEB] bg-[#FAFAFA]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#191919] truncate">{guest.name}</p>
                      <p className="text-[10px] text-[#787774]">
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
                        className="px-3 py-1.5 rounded-lg bg-[#191919] hover:bg-[#333333] text-white text-xs font-medium shrink-0 cursor-pointer"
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
      </main>

      {/* Add Guest Modal */}
      {showAddGuestModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAddGuestModal(false)}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto modal-scroll bg-white rounded-2xl border border-[#ECECEB] p-6 space-y-5 shadow-xl animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#191919]">Tambah Tamu Baru</h3>
              <button
                type="button"
                onClick={() => setShowAddGuestModal(false)}
                className="p-1 rounded-lg text-[#787774] hover:text-[#191919] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddGuest} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#191919]">Nama Lengkap Tamu</label>
                <input
                  type="text"
                  required
                  value={newGuestName}
                  onChange={(e) => setNewGuestName(e.target.value)}
                  placeholder="Contoh: Bpk. Irwan & Partner"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCDCDA] focus:outline-none focus:ring-1 focus:ring-[#191919]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#191919]">
                  Nomor WhatsApp (Opsional)
                </label>
                <input
                  type="tel"
                  value={newGuestPhone}
                  onChange={(e) => setNewGuestPhone(e.target.value)}
                  placeholder="0812xxxxxxx"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCDCDA] focus:outline-none focus:ring-1 focus:ring-[#191919]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#191919]">Kategori Grup</label>
                <select
                  value={newGuestGroup}
                  onChange={(e) =>
                    setNewGuestGroup(
                      e.target.value as 'Keluarga' | 'Teman' | 'Rekan Kerja' | 'VIP'
                    )
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCDCDA] focus:outline-none focus:ring-1 focus:ring-[#191919]"
                >
                  <option value="Keluarga">Keluarga</option>
                  <option value="Teman">Teman</option>
                  <option value="Rekan Kerja">Rekan Kerja</option>
                  <option value="VIP">VIP</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1F1F0]">
                <button
                  type="button"
                  onClick={() => setShowAddGuestModal(false)}
                  className="px-4 py-2 text-xs font-medium text-[#787774] hover:text-[#191919] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#191919] hover:bg-[#333333] text-white text-xs font-semibold cursor-pointer"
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
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAddPhotoModal(false)}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto modal-scroll bg-white rounded-2xl border border-[#ECECEB] p-6 space-y-4 shadow-xl animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#191919]">Unggah Foto Galeri</h3>
              <button
                type="button"
                onClick={() => setShowAddPhotoModal(false)}
                className="p-1 rounded-lg text-[#787774] hover:text-[#191919] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddPhoto} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#191919]">
                  {isCloudinaryConfigured ? 'Unggah ke Cloudinary' : 'Pilih File Foto'}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingPhoto}
                  onChange={handleLocalFileUpload}
                  className="block w-full text-xs text-[#5F5E5B] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#DCDCDA] file:text-xs file:font-medium file:bg-[#FAFAFA] hover:file:bg-[#EFEFEF] cursor-pointer disabled:opacity-60"
                />
                {isUploadingPhoto && (
                  <p className="text-[11px] text-[#787774]">Mengunggah foto ke Cloudinary...</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#191919]">
                  Atau Masukkan URL Foto (Cloudinary HTTPS)
                </label>
                <input
                  type="text"
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/... (atau URL gambar)"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCDCDA] focus:outline-none focus:ring-1 focus:ring-[#191919]"
                />
              </div>

              {newPhotoUrl.trim() && (
                <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#ECECEB] bg-[#F7F7F5]">
                  <img
                    src={newPhotoUrl.trim()}
                    alt="Preview foto unggahan"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1F1F0]">
                <button
                  type="button"
                  onClick={() => setShowAddPhotoModal(false)}
                  className="px-4 py-2 text-xs font-medium text-[#787774] hover:text-[#191919] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUploadingPhoto}
                  className="px-4 py-2 rounded-xl bg-[#191919] hover:bg-[#333333] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {isUploadingPhoto ? 'Mengunggah...' : 'Tambahkan ke Galeri'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
