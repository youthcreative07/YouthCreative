import type { MockClientEvent, MockClientGuest, MockOrderPipelineItem } from '../data/mockData';
import { INITIAL_CLIENT_EVENT } from '../data/mockData';
import { SEED_DATABASE } from '../data/seed';
import type { AttendanceStatus, Invitation, RsvpEntry, SiteContent } from '../types';
import { resolveCatalogTheme } from '../components/themes/themeRegistry';
import { normalizePackageTierToCanonical, resolveSelectedPackageItem } from './packages';
import { formatRupiah } from './storage';
import {
  clientPortalSupabase,
  isProductionBuild,
  isSupabaseConfigured,
  supabase,
  type OrderItem,
  type OrderPaymentMethod,
  type OrderPaymentStatus,
} from './supabase';

import { runAdaptiveEventMutation, runAdaptiveEventSelect } from './supabaseSchema';
import type { ClientThemePrefs } from './clientThemePrefs';
import { escapePostgresLikePattern, extractOrderDisplayCode } from './orderCodes';
import { hydrateOrderRecord, mergeOrderAdminMetaIntoCatatan } from './orderPayload';

const PUBLIC_EVENT_COLUMNS =
  'id, slug, status, package_tier, package_name, theme_id, theme_name, couple_title, couple_names, groom_name, groom_nickname, bride_name, bride_nickname, wedding_date, event_date, wedding_time, venue_name, venue_address, maps_url, gallery_urls, qr_checkin_active, invitation_data, updated_at';

const PUBLIC_GUEST_COLUMNS =
  'id, event_id, name, rsvp_status, checked_in, checked_in_at, created_at';

const CLIENT_EVENT_COLUMNS =
  'id, slug, status, package_tier, package_name, theme_id, theme_name, couple_title, couple_names, groom_name, groom_nickname, bride_name, bride_nickname, wedding_date, event_date, wedding_time, venue_name, venue_address, maps_url, gallery_urls, owner_user_id, client_email, client_phone, token_enabled, qr_checkin_active, amount, payment_status, order_code, invitation_data, created_at, updated_at';

const SUPABASE_UNCONFIGURED_ERROR = 'Konfigurasi Supabase belum aktif di lingkungan production.';

export interface SupabaseEventRow {
  id: string;
  slug: string;
  status?: string | null;
  package_tier?: string | null;
  package_name?: string | null;
  theme_id?: string | null;
  theme_name?: string | null;
  couple_title?: string | null;
  couple_names?: string | null;
  groom_name?: string | null;
  groom_nickname?: string | null;
  bride_name?: string | null;
  bride_nickname?: string | null;
  wedding_date?: string | null;
  event_date?: string | null;
  wedding_time?: string | null;
  venue_name?: string | null;
  venue_address?: string | null;
  maps_url?: string | null;
  gallery_urls?: string[] | null;
  owner_user_id?: string | null;
  client_email?: string | null;
  client_phone?: string | null;
  access_token?: string | null;
  token_enabled?: boolean | null;
  qr_checkin_active?: boolean | null;
  amount?: number | null;
  payment_status?: string | null;
  payment_method?: string | null;
  order_code?: string | null;
  invitation_data?: (Partial<Invitation> & {
    previousSlug?: string;
    clientEmail?: string;
    ownerUserId?: string;
    clientAccount?: { userId?: string; email?: string; updatedAt?: string };
  }) | null;
  created_at?: string | null;
  updated_at?: string | null;
}

function getEventLinkedClientMeta(row: SupabaseEventRow): { userId: string; email: string } {
  const extra =
    row.invitation_data && typeof row.invitation_data === 'object' ? row.invitation_data : {};
  const meta =
    extra.clientAccount && typeof extra.clientAccount === 'object' ? extra.clientAccount : {};
  const userId = String(row.owner_user_id || meta.userId || extra.ownerUserId || '').trim();
  const email = String(row.client_email || meta.email || extra.clientEmail || '')
    .trim()
    .toLowerCase();
  return { userId, email };
}

export interface SupabaseGuestRow {
  id: string;
  event_id?: string | null;
  invitation_slug?: string | null;
  name?: string | null;
  guest_name?: string | null;
  phone?: string | null;
  guest_group?: string | null;
  group_name?: string | null;
  group?: string | null;
  status?: string | null;
  rsvp_status?: string | null;
  guest_count?: number | null;
  message?: string | null;
  sticker?: string | null;
  checked_in?: boolean | null;
  checked_in_at?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
}

export interface SupabaseProfileRow {
  id: string;
  role?: string | null;
  full_name?: string | null;
  email?: string | null;
}

function getPackagePriceByTier(pkg: string, sitePricing?: SiteContent['pricing']): number {
  if (sitePricing) {
    const resolved = resolveSelectedPackageItem(pkg, sitePricing);
    if (resolved && resolved.finalPrice > 0) {
      return resolved.finalPrice;
    }
  }
  const canonical = normalizePackageTierToCanonical(pkg);
  if (canonical === 'Sora') return 59000;
  if (canonical === 'Kintsugi') return 229000;
  return 119000;
}

function normalizePipelineStatus(raw?: string | null): MockOrderPipelineItem['status'] {
  const clean = String(raw ?? '').trim().toLowerCase();
  if (clean === 'live' || clean === 'published') return 'Live';
  if (clean === 'proses' || clean === 'diproses') return 'Proses';
  if (clean === 'selesai' || clean === 'done') return 'Selesai';
  return 'Baru';
}

function normalizeClientGuestStatus(raw?: string | null): MockClientGuest['status'] {
  const clean = String(raw ?? '').trim().toLowerCase();
  if (clean === 'hadir') return 'Hadir';
  if (clean === 'tidak hadir') return 'Tidak Hadir';
  return 'Belum Konfirmasi';
}

function normalizeGuestGroup(raw?: string | null): MockClientGuest['group'] {
  const clean = String(raw ?? '').trim().toLowerCase();
  if (clean === 'keluarga') return 'Keluarga';
  if (clean === 'rekan kerja') return 'Rekan Kerja';
  if (clean === 'vip') return 'VIP';
  return 'Teman';
}

function normalizeRsvpAttendance(raw?: string | null): AttendanceStatus {
  const clean = String(raw ?? '').trim().toLowerCase();
  if (clean === 'hadir') return 'Hadir';
  if (clean === 'tidak hadir') return 'Tidak Hadir';
  return 'Masih Ragu';
}

function sanitizeGalleryUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
    .map((u) => u.trim());
}

function splitCoupleNames(row: SupabaseEventRow) {
  const fallbackCouple = row.couple_title?.trim() || row.couple_names?.trim() || 'Mempelai';
  const parts = fallbackCouple.split('&').map((p) => p.trim());
  const groomNick =
    row.groom_nickname?.trim() || parts[0]?.split(' ')[0] || 'Mempelai Pria';
  const brideNick =
    row.bride_nickname?.trim() || parts[1]?.split(' ')[0] || 'Mempelai Wanita';
  const groomName = row.groom_name?.trim() || parts[0] || groomNick;
  const brideName = row.bride_name?.trim() || parts[1] || brideNick;
  const coupleTitle =
    row.couple_title?.trim() || row.couple_names?.trim() || `${groomNick} & ${brideNick}`;
  return { coupleTitle, groomName, groomNick, brideName, brideNick };
}

export function mapEventRowToClientEvent(row: SupabaseEventRow): MockClientEvent {
  const names = splitCoupleNames(row);
  const pkg = normalizePackageTierToCanonical(row.package_tier ?? row.package_name);
  const photos = sanitizeGalleryUrls(row.gallery_urls);
  const extra =
    row.invitation_data && typeof row.invitation_data === 'object' ? row.invitation_data : {};
  const totalAmount =
    typeof row.amount === 'number' && row.amount > 0 ? row.amount : getPackagePriceByTier(pkg);
  const rawPayStatus = String(row.payment_status ?? '').trim();
  const paymentStatus: MockClientEvent['paymentStatus'] =
    rawPayStatus === 'Lunas'
      ? 'Lunas'
      : rawPayStatus === 'DP'
      ? 'DP'
      : rawPayStatus === 'Menunggu Verifikasi'
      ? 'Menunggu Verifikasi'
      : 'Belum Bayar';
  const paidAmount =
    paymentStatus === 'Lunas'
      ? totalAmount
      : paymentStatus === 'DP'
      ? Math.round(totalAmount / 2)
      : 0;

  return {
    id: row.id,
    slug: row.slug,
    coupleTitle: names.coupleTitle,
    groomName: names.groomName,
    groomNickname: names.groomNick,
    brideName: names.brideName,
    brideNickname: names.brideNick,
    weddingDate: row.wedding_date || row.event_date || INITIAL_CLIENT_EVENT.weddingDate,
    weddingTime: row.wedding_time || INITIAL_CLIENT_EVENT.weddingTime,
    venueName: row.venue_name || INITIAL_CLIENT_EVENT.venueName,
    venueAddress: row.venue_address || INITIAL_CLIENT_EVENT.venueAddress,
    mapsUrl: row.maps_url || INITIAL_CLIENT_EVENT.mapsUrl,
    packageTier: pkg,
    themeName: row.theme_name || row.theme_id || INITIAL_CLIENT_EVENT.themeName,
    clientEmail: getEventLinkedClientMeta(row).email,
    clientPhone: row.client_phone || '',
    magicToken: row.access_token || '',
    tokenActive: Boolean(row.token_enabled),
    qrCheckinActive: row.qr_checkin_active ?? pkg === 'Kintsugi',
    photos,
    paymentStatus,
    paymentMethod: (row.payment_method as OrderPaymentMethod) || 'BCA',
    totalAmount,
    paidAmount,
    musicPreset: extra.music?.preset,
    features: extra.features,
  };
}

export function mapEventRowToInvitation(
  row: SupabaseEventRow,
  availableThemes?: Array<{ id: string; name: string }>,
  baseSeedInvitation?: Invitation
): Invitation {
  const base = structuredClone(baseSeedInvitation ?? SEED_DATABASE.invitations[0]);
  const extra =
    row.invitation_data && typeof row.invitation_data === 'object'
      ? row.invitation_data
      : {};
  const names = splitCoupleNames(row);
  const pkg = normalizePackageTierToCanonical(row.package_tier ?? row.package_name);
  const galleryFromRow = sanitizeGalleryUrls(row.gallery_urls);
  const matchedTheme = resolveCatalogTheme(
    row.theme_id || row.theme_name || extra.themeId,
    availableThemes,
    pkg
  );

  const eventDate =
    row.wedding_date || row.event_date || extra.akad?.date || base.akad.date;
  const venue = row.venue_name || extra.akad?.venue || base.akad.venue;
  const address = row.venue_address || extra.akad?.address || base.akad.address;
  const mapsUrl = row.maps_url || extra.akad?.mapsUrl || base.akad.mapsUrl;

  const photos =
    galleryFromRow.length > 0
      ? galleryFromRow
      : Array.isArray(extra.galleryPhotos) && extra.galleryPhotos.length > 0
      ? extra.galleryPhotos
      : base.galleryPhotos;

  const linkedClient = getEventLinkedClientMeta(row);
  return {
    ...base,
    ...extra,
    id: row.id,
    slug: row.slug,
    themeId: matchedTheme.id,
    packageTier: pkg,
    isPublished: normalizePipelineStatus(row.status) === 'Live',
    ...(linkedClient.email ? { clientEmail: linkedClient.email } : {}),
    ...(linkedClient.userId ? { ownerUserId: linkedClient.userId } : {}),
    heroPhoto: extra.heroPhoto || photos[0] || base.heroPhoto,
    galleryPhotos: photos,
    groom: {
      ...base.groom,
      ...(extra.groom ?? {}),
      fullName: row.groom_name || extra.groom?.fullName || names.groomName,
      nickname: row.groom_nickname || extra.groom?.nickname || names.groomNick,
    },
    bride: {
      ...base.bride,
      ...(extra.bride ?? {}),
      fullName: row.bride_name || extra.bride?.fullName || names.brideName,
      nickname: row.bride_nickname || extra.bride?.nickname || names.brideNick,
    },
    akad: {
      ...base.akad,
      ...(extra.akad ?? {}),
      date: eventDate,
      venue,
      address,
      mapsUrl,
    },
    resepsi: {
      ...base.resepsi,
      ...(extra.resepsi ?? {}),
      date: eventDate,
      venue,
      address,
      mapsUrl,
    },
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

export function mapEventRowToPipelineOrder(
  row: SupabaseEventRow,
  linkedOrder?: OrderItem | null,
  sitePricing?: SiteContent['pricing']
): MockOrderPipelineItem {
  const pkg = normalizePackageTierToCanonical(
    row.package_tier ?? row.package_name ?? linkedOrder?.paket_pilihan
  );
  const amount =
    typeof row.amount === 'number' && row.amount > 0
      ? row.amount
      : getPackagePriceByTier(linkedOrder?.paket_pilihan || pkg, sitePricing);
  const names = splitCoupleNames(row);

  const resolvedPaymentStatus = (() => {
    const candidate = row.payment_status || linkedOrder?.payment_status;
    if (candidate === 'Lunas') return 'Lunas';
    if (candidate === 'DP') return 'DP';
    if (candidate === 'Belum Bayar') return 'Belum Bayar';
    if (candidate === 'Pending Payment' || linkedOrder?.status === 'Menunggu DP') {
      return 'DP';
    }
    return 'Belum Bayar';
  })() as MockOrderPipelineItem['paymentStatus'];

  const linkedClient = getEventLinkedClientMeta(row);
  return {
    id:
      row.order_code ||
      extractOrderDisplayCode(linkedOrder) ||
      (typeof row.invitation_data?.orderCode === 'string' && row.invitation_data.orderCode) ||
      row.id,
    eventId: row.id,
    ownerUserId: linkedClient.userId || undefined,
    clientName: linkedOrder?.nama_klien || names.coupleTitle,
    slug: row.slug,
    phone: row.client_phone || linkedOrder?.no_wa || '-',
    email: linkedClient.email || '-',
    packageName: pkg,
    themeName: resolveCatalogTheme(
      row.theme_name || row.theme_id || linkedOrder?.tema_pilihan,
      undefined,
      pkg
    ).name,
    eventDate:
      row.wedding_date || row.event_date || linkedOrder?.tanggal_acara || '2027-11-20',
    amount,
    amountFormatted: formatRupiah(amount),
    status: normalizePipelineStatus(row.status),
    paymentStatus: resolvedPaymentStatus,
    paymentMethod:
      (row.payment_method as OrderPaymentMethod | undefined) ||
      linkedOrder?.payment_method ||
      'BCA',
    createdAt: row.created_at
      ? new Date(row.created_at).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : 'Baru saja',
    magicToken: row.access_token || '',
    tokenActive: Boolean(row.token_enabled),
    clientAccountMode: linkedClient.userId ? 'email' : 'magic_link',
  } as MockOrderPipelineItem & { eventId?: string; ownerUserId?: string };
}

export function mapGuestRowToClientGuest(row: SupabaseGuestRow): MockClientGuest {
  const guestName = (row.name || row.guest_name || 'Tamu Undangan').trim();
  const status = normalizeClientGuestStatus(row.status || row.rsvp_status);
  const countRaw = typeof row.guest_count === 'number' ? row.guest_count : status === 'Hadir' ? 1 : 0;
  const timestamp = row.updated_at || row.created_at;
  return {
    id: row.id,
    name: guestName,
    phone: row.phone || undefined,
    group: normalizeGuestGroup(row.guest_group || row.group_name || row.group),
    status,
    guestCount: status === 'Tidak Hadir' ? 0 : Math.max(0, countRaw),
    message: row.message || undefined,
    checkedIn: Boolean(row.checked_in),
    checkedInAt: row.checked_in_at || undefined,
    updatedAt: timestamp
      ? new Date(timestamp).toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'Baru saja',
  };
}

export function mapGuestRowToRsvpEntry(row: SupabaseGuestRow, fallbackSlug: string): RsvpEntry {
  return {
    id: row.id,
    invitationSlug: row.invitation_slug || fallbackSlug,
    guestName: (row.name || row.guest_name || 'Tamu Undangan').trim(),
    status: normalizeRsvpAttendance(row.status || row.rsvp_status),
    guestCount: typeof row.guest_count === 'number' ? Math.max(0, row.guest_count) : 1,
    message: row.message || '',
    sticker: row.sticker || undefined,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export function generateCryptoAccessToken(): string {
  if (typeof crypto === 'undefined' || typeof crypto.getRandomValues !== 'function') {
    throw new Error('Secure random generator is unavailable in this environment.');
  }
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return `sec_tok_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export async function fetchLivePublicEventBySlug(
  slug: string,
  availableThemes?: Array<{ id: string; name: string }>
): Promise<{ eventId: string; invitation: Invitation; rsvps: RsvpEntry[] } | null> {
  if (!isSupabaseConfigured || !supabase || !slug.trim()) return null;
  const sb = supabase;

  const cleanSlug = slug.trim();
  const exactRes = await runAdaptiveEventSelect<unknown>(
    PUBLIC_EVENT_COLUMNS,
    null,
    (cols) => sb.from('events').select(cols).eq('slug', cleanSlug).eq('status', 'Live').maybeSingle()
  );

  let eventRow: unknown = exactRes.data;
  if (!eventRow) {
    const normalized = cleanSlug.toLowerCase();
    const ilikeRes = await runAdaptiveEventSelect<unknown[]>(
      PUBLIC_EVENT_COLUMNS,
      null,
      (cols) =>
        sb
          .from('events')
          .select(cols)
          .ilike('slug', escapePostgresLikePattern(normalized))
          .eq('status', 'Live')
          .limit(2)
    );
    if (Array.isArray(ilikeRes.data) && ilikeRes.data.length > 0) {
      eventRow = ilikeRes.data[0];
    } else {
      // Legacy fallback: check previousSlug stored inside invitation_data for Live events
      const allLiveRes = await runAdaptiveEventSelect<unknown[]>(
        PUBLIC_EVENT_COLUMNS,
        null,
        (cols) => sb.from('events').select(cols).eq('status', 'Live')
      );
      if (Array.isArray(allLiveRes.data)) {
        eventRow =
          allLiveRes.data.find((item) => {
            const candidate = item as SupabaseEventRow;
            const rowSlug = String(candidate?.slug || '').trim().toLowerCase();
            const prevSlug = String(candidate?.invitation_data?.previousSlug || '').trim().toLowerCase();
            return rowSlug === normalized || (Boolean(prevSlug) && prevSlug === normalized);
          }) || null;
      }
    }
  }

  if (!eventRow) return null;

  const typedEvent = eventRow as unknown as SupabaseEventRow;
  const { data: guestRows } = await runAdaptiveEventSelect<unknown>(
    PUBLIC_GUEST_COLUMNS,
    'created_at',
    (cols, orderCol) => {
      let query = sb.from('guests').select(cols).eq('event_id', typedEvent.id);
      if (orderCol) query = query.order(orderCol, { ascending: false });
      return query;
    }
  );

  const rsvps: RsvpEntry[] = Array.isArray(guestRows)
    ? (guestRows as SupabaseGuestRow[])
        .filter((g) => {
          const st = g.status || g.rsvp_status;
          return Boolean(g.message?.trim()) || st === 'Hadir' || st === 'Tidak Hadir' || st === 'Masih Ragu';
        })
        .map((g) => mapGuestRowToRsvpEntry(g, typedEvent.slug))
    : [];

  return {
    eventId: typedEvent.id,
    invitation: mapEventRowToInvitation(typedEvent, availableThemes),
    rsvps,
  };
}

export async function fetchRecentRsvpsFromSupabase(
  slugByEventId: Map<string, string>
): Promise<RsvpEntry[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const sb = supabase;
  const { data: guestRows } = await runAdaptiveEventSelect<unknown>(
    PUBLIC_GUEST_COLUMNS,
    'created_at',
    (cols, orderCol) => {
      let query = sb.from('guests').select(cols).limit(200);
      if (orderCol) query = query.order(orderCol, { ascending: false });
      return query;
    }
  );

  if (!Array.isArray(guestRows)) return [];
  return (guestRows as SupabaseGuestRow[])
    .filter((g) => {
      const st = g.status || g.rsvp_status;
      return (
        Boolean(g.message?.trim()) ||
        st === 'Hadir' ||
        st === 'Tidak Hadir' ||
        st === 'Masih Ragu'
      );
    })
    .map((g) => {
      const slug = g.invitation_slug || (g.event_id ? slugByEventId.get(g.event_id) : '') || '';
      return mapGuestRowToRsvpEntry(g, slug);
    })
    .filter((entry) => Boolean(entry.invitationSlug));
}

async function insertGuestRowWithAdaptiveColumns(
  payload: {
    event_id: string;
    invitation_slug?: string;
    name: string;
    phone?: string;
    guest_group?: string;
    status: string;
    guest_count: number;
    message?: string;
    sticker?: string;
    checked_in: boolean;
  },
  isPublicRsvp = false
): Promise<SupabaseGuestRow | null> {
  if (!supabase) return null;
  const sb = supabase;

  const initialPayload: Record<string, unknown> = {
    event_id: payload.event_id,
    ...(payload.invitation_slug ? { invitation_slug: payload.invitation_slug } : {}),
    name: payload.name,
    ...(payload.phone ? { phone: payload.phone } : {}),
    ...(payload.guest_group ? { guest_group: payload.guest_group } : {}),
    status: payload.status,
    guest_count: payload.guest_count,
    ...(payload.message !== undefined ? { message: payload.message } : {}),
    ...(payload.sticker ? { sticker: payload.sticker } : {}),
    checked_in: payload.checked_in,
  };

  const selectCols = isPublicRsvp
    ? 'id, event_id, status, guest_count, message, created_at'
    : '*';

  const result = await runAdaptiveEventMutation<unknown>({
    initialPayload,
    aliasValues: {
      guest_name: payload.name,
      ...(payload.guest_group ? { group_name: payload.guest_group } : {}),
    },
    notNullDefaults: {
      event_id: payload.event_id,
      name: payload.name,
      guest_name: payload.name,
      status: payload.status,
      guest_count: payload.guest_count,
    },
    requiredColumns: new Set(['event_id', 'status']),
    executor: (mutPayload) =>
      sb.from('guests').insert([mutPayload]).select(selectCols).single(),
  });

  if (!result.error && result.data) {
    const row = result.data as unknown as SupabaseGuestRow;
    return {
      ...row,
      name: row.name || row.guest_name || payload.name,
      sticker: row.sticker || payload.sticker,
      invitation_slug: row.invitation_slug || payload.invitation_slug,
    };
  }

  return null;
}

export async function submitGuestRsvpToSupabase(params: {
  eventId?: string | null;
  slug: string;
  entry: Omit<RsvpEntry, 'id' | 'createdAt'>;
}): Promise<RsvpEntry | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  let resolvedEventId = params.eventId ?? null;
  if (!resolvedEventId) {
    const { data } = await supabase
      .from('events')
      .select('id')
      .eq('slug', params.slug)
      .eq('status', 'Live')
      .maybeSingle();
    resolvedEventId = (data as { id?: string } | null)?.id ?? null;
  }

  if (!resolvedEventId) return null;

  const inserted = await insertGuestRowWithAdaptiveColumns(
    {
      event_id: resolvedEventId,
      invitation_slug: params.slug,
      name: params.entry.guestName,
      status: params.entry.status,
      guest_count: params.entry.guestCount,
      message: params.entry.message,
      sticker: params.entry.sticker,
      checked_in: false,
    },
    true
  );

  return inserted ? mapGuestRowToRsvpEntry(inserted, params.slug) : null;
}

export type ClientWorkspaceAuthResult =
  | { ok: true; event: MockClientEvent; guests: MockClientGuest[] }
  | { ok: false; code?: 'KINTSUGI_REQUIRED' | 'NOT_FOUND'; error: string };

export async function fetchClientEventForAuthUserDetailed(
  userId: string,
  preferredSlug?: string,
  userEmail?: string
): Promise<ClientWorkspaceAuthResult> {
  const sb = clientPortalSupabase || supabase;
  if (!isSupabaseConfigured || !sb || !userId) {
    return { ok: false, code: 'NOT_FOUND', error: 'Layanan autentikasi belum tersedia.' };
  }

  try {
    const { data: sessionData } = await sb.auth.getSession();
    const jwt = sessionData?.session?.access_token;
    if (jwt) {
      const qs = preferredSlug ? `?slug=${encodeURIComponent(preferredSlug)}` : '';
      const res = await fetch(`/api/client/my-event${qs}`, {
        headers: { Authorization: `Bearer ${jwt}` },
      });
      if (res.ok) {
        const apiData = (await res.json().catch(() => null)) as {
          event?: SupabaseEventRow;
          guests?: SupabaseGuestRow[];
        } | null;
        if (apiData?.event) {
          return {
            ok: true,
            event: mapEventRowToClientEvent(apiData.event),
            guests: Array.isArray(apiData.guests)
              ? apiData.guests.map(mapGuestRowToClientGuest)
              : [],
          };
        }
      }
    }
  } catch {
    // Fallback to direct Supabase query
  }

  let { data: eventsData, error } = await runAdaptiveEventSelect<unknown>(
    CLIENT_EVENT_COLUMNS,
    'created_at',
    (cols, orderCol) => {
      let query = sb.from('events').select(cols).eq('owner_user_id', userId);
      if (orderCol) {
        query = query.order(orderCol, { ascending: false });
      }
      return query;
    }
  );

  const cleanEmail = userEmail?.trim();
  if ((!Array.isArray(eventsData) || eventsData.length === 0) && cleanEmail) {
    const emailRes = await runAdaptiveEventSelect<unknown>(
      CLIENT_EVENT_COLUMNS,
      'created_at',
      (cols, orderCol) => {
        let query = sb.from('events').select(cols).ilike('client_email', cleanEmail);
        if (orderCol) {
          query = query.order(orderCol, { ascending: false });
        }
        return query;
      }
    );
    if (!emailRes.error && Array.isArray(emailRes.data) && emailRes.data.length > 0) {
      eventsData = emailRes.data;
      error = null;
    }
  }

  if (!Array.isArray(eventsData) || eventsData.length === 0) {
    const allRes = await runAdaptiveEventSelect<unknown>(
      CLIENT_EVENT_COLUMNS,
      'created_at',
      (cols, orderCol) => {
        let query = sb.from('events').select(cols).neq('slug', '_site_config_');
        if (orderCol) {
          query = query.order(orderCol, { ascending: false });
        }
        return query;
      }
    );
    if (!allRes.error && Array.isArray(allRes.data)) {
      const normalizedEmail = (cleanEmail || '').toLowerCase();
      const matched = (allRes.data as unknown as SupabaseEventRow[]).filter((ev) => {
        const linked = getEventLinkedClientMeta(ev);
        if (linked.userId && linked.userId === userId) return true;
        if (!linked.userId && normalizedEmail && linked.email === normalizedEmail) return true;
        return false;
      });
      if (matched.length > 0) {
        eventsData = matched;
        error = null;
      }
    }
  }

  if (error || !Array.isArray(eventsData) || eventsData.length === 0) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      error: 'Akun ini belum terhubung ke acara undangan. Hubungi Admin atau masuk lewat Magic Link WhatsApp.',
    };
  }

  const typedEvents = eventsData as unknown as SupabaseEventRow[];
  const chosen =
    (preferredSlug ? typedEvents.find((e) => e.slug === preferredSlug) : undefined) ??
    typedEvents[0];

  const mappedEvent = mapEventRowToClientEvent(chosen);

  const { data: guestRows } = await runAdaptiveEventSelect<unknown>(
    '*',
    'created_at',
    (cols, orderCol) => {
      let gq = sb.from('guests').select(cols).eq('event_id', chosen.id);
      if (orderCol) gq = gq.order(orderCol, { ascending: false });
      return gq;
    }
  );

  return {
    ok: true,
    event: mappedEvent,
    guests: Array.isArray(guestRows)
      ? (guestRows as SupabaseGuestRow[]).map(mapGuestRowToClientGuest)
      : [],
  };
}

export async function fetchClientEventForAuthUser(
  userId: string,
  preferredSlug?: string,
  userEmail?: string
): Promise<{ event: MockClientEvent; guests: MockClientGuest[] } | null> {
  const res = await fetchClientEventForAuthUserDetailed(userId, preferredSlug, userEmail);
  return res.ok ? { event: res.event, guests: res.guests } : null;
}

export async function verifyMagicTokenViaApi(
  token: string,
  targetSlug?: string
): Promise<{
  ok: boolean;
  unconfigured?: boolean;
  clientToken?: string;
  event?: MockClientEvent;
  guests?: MockClientGuest[];
  error?: string;
}> {
  try {
    const res = await fetch('/api/client/verify-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, ...(targetSlug ? { slug: targetSlug } : {}) }),
    });
    const data = (await res.json().catch(() => null)) as {
      unconfigured?: boolean;
      clientToken?: string;
      event?: SupabaseEventRow;
      guests?: SupabaseGuestRow[];
      error?: string;
    } | null;

    if (!res.ok) {
      return {
        ok: false,
        unconfigured: Boolean(data?.unconfigured),
        error: data?.error || 'Tautan akses pribadi tidak valid atau sudah dinonaktifkan.',
      };
    }

    if (!data?.clientToken || !data.event) {
      return { ok: false, error: 'Respon verifikasi tidak lengkap.' };
    }

    return {
      ok: true,
      clientToken: data.clientToken,
      event: mapEventRowToClientEvent(data.event),
      guests: Array.isArray(data.guests)
        ? data.guests.map(mapGuestRowToClientGuest)
        : [],
    };
  } catch {
    return {
      ok: false,
      error: 'Gagal terhubung ke server verifikasi tautan.',
    };
  }
}

export async function fetchClientWorkspaceFromApi(clientToken: string): Promise<{
  ok: boolean;
  event?: MockClientEvent;
  guests?: MockClientGuest[];
}> {
  try {
    const res = await fetch('/api/client/event', {
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json().catch(() => null)) as {
      event?: SupabaseEventRow;
      guests?: SupabaseGuestRow[];
    } | null;
    if (!data?.event) return { ok: false };
    return {
      ok: true,
      event: mapEventRowToClientEvent(data.event),
      guests: Array.isArray(data.guests)
        ? data.guests.map(mapGuestRowToClientGuest)
        : [],
    };
  } catch {
    return { ok: false };
  }
}

async function resolveClientBearerToken(clientToken?: string): Promise<string> {
  if (clientToken?.trim()) return clientToken.trim();
  const sb = clientPortalSupabase;
  if (!sb) return '';
  try {
    const { data } = await sb.auth.getSession();
    return data?.session?.access_token?.trim() || '';
  } catch {
    return '';
  }
}

export async function clientSaveGalleryUrls(params: {
  eventId: string;
  photos: string[];
  clientToken?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const bearer = await resolveClientBearerToken(params.clientToken);
  if (bearer) {
    try {
      const res = await fetch('/api/client/event/gallery', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearer}`,
        },
        body: JSON.stringify({ eventId: params.eventId, gallery_urls: params.photos }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (res.ok) return { ok: true };
      if (params.clientToken || (res.status !== 404 && res.status !== 503)) {
        return { ok: false, error: data?.error || 'Gagal menyimpan galeri.' };
      }
    } catch {
      if (params.clientToken) {
        return { ok: false, error: 'Gagal menyimpan galeri ke server.' };
      }
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    return isProductionBuild ? { ok: false, error: SUPABASE_UNCONFIGURED_ERROR } : { ok: true };
  }
  const sb = supabase;

  const { error } = await runAdaptiveEventMutation<unknown>({
    initialPayload: { gallery_urls: params.photos, updated_at: new Date().toISOString() },
    requiredColumns: new Set(['gallery_urls']),
    executor: (payload) => sb.from('events').update(payload).eq('id', params.eventId),
  });

  return error ? { ok: false, error: error.message || 'Gagal menyimpan galeri ke Supabase.' } : { ok: true };
}

export async function clientSaveEventSettingsRemote(params: {
  eventId: string;
  prefs: ClientThemePrefs;
  clientToken?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (params.clientToken) {
    headers.Authorization = `Bearer ${params.clientToken}`;
  } else if (clientPortalSupabase) {
    try {
      const { data } = await clientPortalSupabase.auth.getSession();
      const jwt = data?.session?.access_token;
      if (jwt) headers.Authorization = `Bearer ${jwt}`;
    } catch {
      // ignore
    }
  }

  if (headers.Authorization) {
    try {
      const res = await fetch('/api/client/event/settings', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ eventId: params.eventId, prefs: params.prefs }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (res.ok && data?.ok) return { ok: true };
      if (!data?.error || res.status === 404) {
        // fallback below if route unavailable
      } else if (params.clientToken) {
        return { ok: false, error: data.error };
      }
    } catch {
      if (params.clientToken) {
        return { ok: false, error: 'Gagal menyimpan pengaturan tema ke server.' };
      }
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    return isProductionBuild ? { ok: false, error: SUPABASE_UNCONFIGURED_ERROR } : { ok: true };
  }
  const sb = supabase;

  const { data: existingRow } = await sb
    .from('events')
    .select('id, invitation_data')
    .eq('id', params.eventId)
    .maybeSingle();

  const existingData =
    (existingRow as { invitation_data?: Partial<Invitation> | null } | null)?.invitation_data ?? {};
  const nextInvitationData = {
    ...existingData,
    music: {
      ...(existingData.music ?? {}),
      ...(params.prefs.musicPreset ? { preset: params.prefs.musicPreset } : {}),
    },
    features: {
      ...(existingData.features ?? {}),
      ...(params.prefs.accentColor ? { accentColor: params.prefs.accentColor } : {}),
      ...(params.prefs.fontId ? { fontId: params.prefs.fontId } : {}),
      ...(params.prefs.enableAutoScroll !== undefined
        ? { enableAutoScroll: params.prefs.enableAutoScroll }
        : {}),
      ...(params.prefs.autoScrollSpeed ? { autoScrollSpeed: params.prefs.autoScrollSpeed } : {}),
      ...(params.prefs.showShareButton !== undefined
        ? { showShareButton: params.prefs.showShareButton }
        : {}),
      ...(params.prefs.shareMessageTemplate !== undefined
        ? { shareMessageTemplate: params.prefs.shareMessageTemplate }
        : {}),
    },
    updatedAt: new Date().toISOString(),
  };

  const { error } = await runAdaptiveEventMutation<unknown>({
    initialPayload: { invitation_data: nextInvitationData, updated_at: new Date().toISOString() },
    requiredColumns: new Set(['invitation_data']),
    executor: (payload) => sb.from('events').update(payload).eq('id', params.eventId),
  });

  return error ? { ok: false, error: error.message || 'Gagal menyimpan pengaturan tema ke Supabase.' } : { ok: true };
}

export async function fetchKelolaEventRemote(
  slug: string,
  accessKey: string,
  availableThemes?: Array<{ id: string; name: string }>
): Promise<{ ok: boolean; invitation?: Invitation; rsvps?: RsvpEntry[]; error?: string }> {
  try {
    const res = await fetch(
      `/api/client/kelola/event?slug=${encodeURIComponent(slug)}&key=${encodeURIComponent(accessKey)}`
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      event?: SupabaseEventRow;
      guests?: SupabaseGuestRow[];
      error?: string;
    } | null;
    if (!res.ok || !data?.event) {
      return { ok: false, error: data?.error || 'Gagal memuat dashboard klien.' };
    }
    const rsvps = Array.isArray(data.guests)
      ? data.guests
          .filter(
            (g) =>
              Boolean(g.message?.trim()) ||
              g.status === 'Hadir' ||
              g.status === 'Tidak Hadir' ||
              g.status === 'Masih Ragu'
          )
          .map((g) => mapGuestRowToRsvpEntry(g, data.event!.slug))
      : [];
    return {
      ok: true,
      invitation: mapEventRowToInvitation(data.event, availableThemes),
      rsvps,
    };
  } catch {
    return { ok: false, error: 'Gagal terhubung ke server dashboard klien.' };
  }
}

export async function saveKelolaInvitationRemote(
  slug: string,
  accessKey: string,
  invitation: Invitation
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/client/kelola/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, key: accessKey, invitation }),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    return res.ok && data?.ok
      ? { ok: true }
      : { ok: false, error: data?.error || 'Gagal menyimpan perubahan dashboard klien.' };
  } catch {
    return { ok: false, error: 'Gagal terhubung ke server untuk menyimpan.' };
  }
}

export async function clientCreateGuestRemote(params: {
  eventId: string;
  slug: string;
  guest: Omit<MockClientGuest, 'id' | 'updatedAt'>;
  clientToken?: string;
}): Promise<{ ok: boolean; guest?: MockClientGuest; error?: string }> {
  const bearer = await resolveClientBearerToken(params.clientToken);
  if (bearer) {
    try {
      const res = await fetch('/api/client/guests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearer}`,
        },
        body: JSON.stringify({
          eventId: params.eventId,
          name: params.guest.name,
          phone: params.guest.phone,
          group: params.guest.group,
          status: params.guest.status,
          guestCount: params.guest.guestCount,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        guest?: SupabaseGuestRow;
        error?: string;
      } | null;
      if (res.ok && data?.guest) {
        return { ok: true, guest: mapGuestRowToClientGuest(data.guest) };
      }
      if (params.clientToken || (res.status !== 404 && res.status !== 503)) {
        return { ok: false, error: data?.error || 'Gagal menambah tamu.' };
      }
    } catch {
      if (params.clientToken) {
        return { ok: false, error: 'Gagal menghubungi server.' };
      }
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    return isProductionBuild ? { ok: false, error: SUPABASE_UNCONFIGURED_ERROR } : { ok: true };
  }

  const inserted = await insertGuestRowWithAdaptiveColumns({
    event_id: params.eventId,
    invitation_slug: params.slug,
    name: params.guest.name,
    phone: params.guest.phone,
    guest_group: params.guest.group,
    status: params.guest.status,
    guest_count: params.guest.guestCount,
    checked_in: params.guest.checkedIn,
  });

  if (!inserted) return { ok: false, error: 'Gagal menyimpan data tamu ke Supabase.' };
  return { ok: true, guest: mapGuestRowToClientGuest(inserted) };
}

export async function clientUpdateGuestRemote(params: {
  eventId: string;
  guestId: string;
  patch: {
    status?: MockClientGuest['status'];
    guestCount?: number;
    checkedIn?: boolean;
    checkedInAt?: string | null;
  };
  clientToken?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const bearer = await resolveClientBearerToken(params.clientToken);
  if (bearer) {
    try {
      const res = await fetch(`/api/client/guests/${encodeURIComponent(params.guestId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearer}`,
        },
        body: JSON.stringify({ ...params.patch, eventId: params.eventId }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (res.ok) return { ok: true };
      if (params.clientToken || (res.status !== 404 && res.status !== 503)) {
        return { ok: false, error: data?.error || 'Gagal memperbarui tamu.' };
      }
    } catch {
      if (params.clientToken) {
        return { ok: false, error: 'Gagal menghubungi server.' };
      }
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    return isProductionBuild ? { ok: false, error: SUPABASE_UNCONFIGURED_ERROR } : { ok: true };
  }
  const sb = supabase;

  const updateBody: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (params.patch.status !== undefined) updateBody.status = params.patch.status;
  if (params.patch.guestCount !== undefined) updateBody.guest_count = params.patch.guestCount;
  if (params.patch.checkedIn !== undefined) updateBody.checked_in = params.patch.checkedIn;
  if (params.patch.checkedInAt !== undefined) updateBody.checked_in_at = params.patch.checkedInAt;

  const { error } = await runAdaptiveEventMutation<unknown>({
    initialPayload: updateBody,
    requiredColumns: new Set(),
    executor: (payload) =>
      Object.keys(payload).length === 0
        ? Promise.resolve({ data: null, error: null })
        : sb
            .from('guests')
            .update(payload)
            .eq('id', params.guestId)
            .eq('event_id', params.eventId),
  });

  return error ? { ok: false, error: error.message || 'Gagal memperbarui tamu di Supabase.' } : { ok: true };
}

export async function clientDeleteGuestRemote(params: {
  eventId: string;
  guestId: string;
  clientToken?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const bearer = await resolveClientBearerToken(params.clientToken);
  if (bearer) {
    try {
      const res = await fetch(
        `/api/client/guests/${encodeURIComponent(params.guestId)}?eventId=${encodeURIComponent(params.eventId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${bearer}` },
        }
      );
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (res.ok) return { ok: true };
      if (params.clientToken || (res.status !== 404 && res.status !== 503)) {
        return { ok: false, error: data?.error || 'Gagal menghapus tamu.' };
      }
    } catch {
      if (params.clientToken) {
        return { ok: false, error: 'Gagal menghubungi server.' };
      }
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    return isProductionBuild ? { ok: false, error: SUPABASE_UNCONFIGURED_ERROR } : { ok: true };
  }

  const { error } = await supabase
    .from('guests')
    .delete()
    .eq('id', params.guestId)
    .eq('event_id', params.eventId);

  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function verifyOwnerAuthProfile(): Promise<{
  authenticated: boolean;
  isOwner: boolean;
  isClient?: boolean;
  email?: string;
  fullName?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { authenticated: false, isOwner: false };
  }

  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user;
  if (!user) {
    return { authenticated: false, isOwner: false };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role, full_name')
    .eq('id', user.id)
    .maybeSingle();

  const typedProfile = profile as SupabaseProfileRow | null;
  const role = String(typedProfile?.role || '').trim().toLowerCase();
  return {
    authenticated: true,
    isOwner: role === 'owner',
    isClient: role === 'client',
    email: user.email || undefined,
    fullName: typedProfile?.full_name || undefined,
  };
}

async function getOptionalOwnerAuthHeaders(withJson = false): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (withJson) headers['Content-Type'] = 'application/json';
  if (supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      let activeSession = data?.session ?? null;
      const expiresAtMs = activeSession?.expires_at ? activeSession.expires_at * 1000 : 0;
      if (!activeSession?.access_token || (expiresAtMs > 0 && expiresAtMs <= Date.now() + 60_000)) {
        const { data: refreshed } = await supabase.auth
          .refreshSession()
          .catch(() => ({ data: null }));
        if (refreshed?.session?.access_token) {
          activeSession = refreshed.session;
        }
      }
      const token = activeSession?.access_token;
      if (token) headers.Authorization = `Bearer ${token}`;
    } catch {
      // ignore
    }
  }
  return headers;
}

export async function fetchOwnerConsoleData(): Promise<{
  events: SupabaseEventRow[];
  orders: OrderItem[];
  error?: string;
}> {
  let apiOrders: OrderItem[] | null = null;
  try {
    const res = await fetch('/api/admin/orders', {
      headers: await getOptionalOwnerAuthHeaders(false),
    });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.ok && Array.isArray(data.orders)) {
        apiOrders = data.orders;
      }
    }
  } catch {}

  if (!isSupabaseConfigured || !supabase) {
    return { events: [], orders: apiOrders ?? [] };
  }
  const sb = supabase;

  const [eventsRes, ordersRes] = await Promise.all([
    runAdaptiveEventSelect<unknown>('*', 'updated_at', (cols, orderCol) => {
      let query = sb.from('events').select(cols);
      if (orderCol) {
        query = query.order(orderCol, { ascending: false });
      }
      return query;
    }),
    apiOrders
      ? Promise.resolve({ data: apiOrders, error: null })
      : runAdaptiveEventSelect<unknown>('*', 'created_at', (cols, orderCol) => {
          let query = sb.from('orders').select(cols);
          if (orderCol) {
            query = query.order(orderCol, { ascending: false });
          }
          return query;
        }),
  ]);

  const combinedErr = eventsRes.error?.message || (ordersRes as { error?: { message?: string } | null }).error?.message;
  const rawOrders = Array.isArray(ordersRes.data)
    ? (ordersRes.data as OrderItem[])
    : (apiOrders ?? []);

  return {
    events: Array.isArray(eventsRes.data) ? (eventsRes.data as SupabaseEventRow[]) : [],
    orders: rawOrders.map((row) => hydrateOrderRecord(row)),
    ...(combinedErr ? { error: combinedErr } : {}),
  };
}

export async function ownerUpdateEventRow(
  eventId: string,
  patch: Partial<{
    status: MockOrderPipelineItem['status'];
    payment_status: string;
    payment_method: OrderPaymentMethod;
    token_enabled: boolean;
    access_token: string;
  }>
): Promise<{ ok: boolean; error?: string; columnMissing?: boolean }> {
  if (!isSupabaseConfigured || !supabase) {
    return isProductionBuild ? { ok: false, error: SUPABASE_UNCONFIGURED_ERROR } : { ok: true };
  }
  const sb = supabase;

  const { error } = await runAdaptiveEventMutation<unknown>({
    initialPayload: { ...patch, updated_at: new Date().toISOString() },
    requiredColumns: new Set(),
    executor: (payload) =>
      Object.keys(payload).length === 0
        ? Promise.resolve({ data: null, error: null })
        : sb.from('events').update(payload).eq('id', eventId),
  });

  if (error) {
    const msg = (error.message || '').toLowerCase();
    if (msg.includes('column') && (msg.includes('payment_method') || msg.includes('payment_status'))) {
      return { ok: true, columnMissing: true };
    }
    return { ok: false, error: error.message || 'Gagal memperbarui event di Supabase.' };
  }

  return { ok: true };
}

export async function ownerManageEventTokenViaApi(
  eventId: string,
  action: 'revoke' | 'enable' | 'reset',
  supabaseAccessToken: string
): Promise<{
  ok: boolean;
  unconfigured?: boolean;
  tokenEnabled?: boolean;
  accessToken?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`/api/owner/events/${encodeURIComponent(eventId)}/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supabaseAccessToken}`,
      },
      body: JSON.stringify({ action }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      unconfigured?: boolean;
      tokenEnabled?: boolean;
      token_enabled?: boolean;
      accessToken?: string;
      access_token?: string;
      error?: string;
    } | null;

    if (!res.ok) {
      return {
        ok: false,
        unconfigured: Boolean(data?.unconfigured),
        error: data?.error || 'Gagal memperbarui status Magic Link di server.',
      };
    }

    const resolvedEnabled =
      typeof data?.tokenEnabled === 'boolean'
        ? data.tokenEnabled
        : typeof data?.token_enabled === 'boolean'
        ? data.token_enabled
        : undefined;
    const resolvedToken =
      typeof data?.accessToken === 'string'
        ? data.accessToken
        : typeof data?.access_token === 'string'
        ? data.access_token
        : undefined;

    return {
      ok: true,
      tokenEnabled: resolvedEnabled,
      accessToken: resolvedToken,
    };
  } catch {
    return { ok: false, error: 'Gagal menghubungi server untuk mengelola Magic Link.' };
  }
}

export async function clientLogoutViaApi(clientToken: string): Promise<void> {
  if (!clientToken) return;
  try {
    await fetch('/api/client/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clientToken}` },
    });
  } catch {
    // Best-effort revocation of in-memory client session token
  }
}

function isOrderConstraintOrTypeError(error?: { code?: string | null; message?: string | null } | null): boolean {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '');
  return (
    code === '23514' ||
    code === '22P02' ||
    code === '22001' ||
    code === '42804' ||
    /check constraint|invalid input value|value too long|cannot cast/i.test(msg)
  );
}

export async function adaptiveClientUpdateOrderRow(
  orderId: string,
  patch: Partial<{
    status: OrderItem['status'];
    payment_status: OrderPaymentStatus;
    payment_method: OrderPaymentMethod;
    total_amount: number;
    paid_amount: number;
  }>
): Promise<{ ok: boolean; order?: OrderItem; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return isProductionBuild ? { ok: false, error: SUPABASE_UNCONFIGURED_ERROR } : { ok: true };
  }
  const sb = supabase;
  const cleanId = String(orderId || '').trim();
  if (!cleanId) {
    return { ok: false, error: 'ID pesanan tidak valid.' };
  }

  const { data: existingOrder, error: fetchErr } = await sb
    .from('orders')
    .select('id, catatan')
    .eq('id', cleanId)
    .maybeSingle();

  if (fetchErr) {
    return { ok: false, error: fetchErr.message || 'Gagal membaca data pesanan di Supabase.' };
  }
  if (!existingOrder) {
    return {
      ok: false,
      error: 'Pesanan tidak ditemukan atau akses ditolak kebijakan RLS Supabase.',
    };
  }

  const nowIso = new Date().toISOString();
  const nextCatatan = mergeOrderAdminMetaIntoCatatan(existingOrder.catatan as string | null, {
    ...patch,
    updated_at: nowIso,
  });

  let updateRes = await runAdaptiveEventMutation<unknown>({
    initialPayload: { ...patch, catatan: nextCatatan, updated_at: nowIso },
    requiredColumns: new Set(['catatan']),
    executor: (payload) => sb.from('orders').update(payload).eq('id', cleanId).select(),
  });

  if (updateRes.error && isOrderConstraintOrTypeError(updateRes.error)) {
    updateRes = await runAdaptiveEventMutation<unknown>({
      initialPayload: { catatan: nextCatatan, updated_at: nowIso },
      requiredColumns: new Set(['catatan']),
      executor: (payload) => sb.from('orders').update(payload).eq('id', cleanId).select(),
    });
  }

  if (updateRes.error) {
    return {
      ok: false,
      error: updateRes.error.message || 'Gagal memperbarui data pesanan di Supabase.',
    };
  }

  let updatedRow = Array.isArray(updateRes.data)
    ? (updateRes.data[0] as OrderItem | undefined)
    : (updateRes.data as OrderItem | null);

  if (!updatedRow) {
    const plainRes = await runAdaptiveEventMutation<unknown>({
      initialPayload: { catatan: nextCatatan, updated_at: nowIso },
      requiredColumns: new Set(['catatan']),
      executor: (payload) => sb.from('orders').update(payload).eq('id', cleanId),
    });
    if (!plainRes.error) {
      const { data: reRead } = await sb
        .from('orders')
        .select('*')
        .eq('id', cleanId)
        .maybeSingle();
      if (reRead && String((reRead as OrderItem).catatan || '').includes(nowIso)) {
        updatedRow = reRead as OrderItem;
      }
    }
  }

  if (!updatedRow) {
    return {
      ok: false,
      error:
        'Perubahan tidak tersimpan ke database karena kebijakan akses RLS menolak UPDATE pada tabel orders. Pastikan role akun Anda di tabel profiles adalah owner atau SUPABASE_SERVICE_ROLE_KEY aktif di server.',
    };
  }

  return { ok: true, order: hydrateOrderRecord(updatedRow) };
}

export async function ownerUpdateOrderStatusRow(
  orderId: string,
  status: OrderItem['status']
): Promise<{ ok: boolean; order?: OrderItem; error?: string }> {
  let apiErrorMsg = '';
  try {
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: await getOptionalOwnerAuthHeaders(true),
      body: JSON.stringify({ status }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      return { ok: true, order: data.order ? hydrateOrderRecord(data.order as OrderItem) : undefined };
    }
    if (data?.error) apiErrorMsg = String(data.error);
  } catch (err) {
    apiErrorMsg = err instanceof Error ? err.message : '';
  }

  if (!isSupabaseConfigured || !supabase) {
    return isProductionBuild
      ? { ok: false, error: apiErrorMsg || SUPABASE_UNCONFIGURED_ERROR }
      : { ok: true };
  }

  const fallbackRes = await adaptiveClientUpdateOrderRow(orderId, { status });
  if (!fallbackRes.ok && apiErrorMsg && !fallbackRes.error) {
    return { ok: false, error: apiErrorMsg };
  }
  return fallbackRes;
}

export async function ownerUpdateOrderPaymentRow(
  orderId: string,
  patch: Partial<{
    status: OrderItem['status'];
    payment_status: OrderPaymentStatus;
    payment_method: OrderPaymentMethod;
    total_amount: number;
    paid_amount: number;
  }>
): Promise<{ ok: boolean; order?: OrderItem; error?: string; columnMissing?: boolean }> {
  let apiErrorMsg = '';
  try {
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: await getOptionalOwnerAuthHeaders(true),
      body: JSON.stringify(patch),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      return { ok: true, order: data.order ? hydrateOrderRecord(data.order as OrderItem) : undefined };
    }
    if (data?.error) apiErrorMsg = String(data.error);
  } catch (err) {
    apiErrorMsg = err instanceof Error ? err.message : '';
  }

  if (!isSupabaseConfigured || !supabase) {
    return isProductionBuild
      ? { ok: false, error: apiErrorMsg || SUPABASE_UNCONFIGURED_ERROR }
      : { ok: true };
  }

  const fallbackRes = await adaptiveClientUpdateOrderRow(orderId, patch);
  if (!fallbackRes.ok && apiErrorMsg && !fallbackRes.error) {
    return { ok: false, error: apiErrorMsg };
  }
  return fallbackRes;
}

export interface ProvisionClientAccountParams {
  eventId?: string;
  slug: string;
  email: string;
  password: string;
  fullName?: string;
  headers?: Record<string, string>;
}

export interface ProvisionClientAccountResult {
  ok: boolean;
  userId?: string;
  email?: string;
  eventId?: string;
  slug?: string;
  createdNewUser?: boolean;
  updatedPassword?: boolean;
  hasSavedPassword?: boolean;
  savedPassword?: string;
  vaultPersisted?: boolean;
  unconfigured?: boolean;
  error?: string;
}

export interface FetchClientAccountResult {
  ok: boolean;
  linked?: boolean;
  userId?: string;
  email?: string;
  hasSavedPassword?: boolean;
  savedPassword?: string;
  unconfigured?: boolean;
  error?: string;
}

export async function fetchClientAccountViaApi(params: {
  eventId?: string;
  slug?: string;
  email?: string;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}): Promise<FetchClientAccountResult> {
  try {
    const rawHeaders = params.headers ?? (await getOptionalOwnerAuthHeaders(false));
    const authHeaders: Record<string, string> = {};
    for (const [key, val] of Object.entries(rawHeaders)) {
      if (key.toLowerCase() !== 'content-type') {
        authHeaders[key] = val;
      }
    }
    const qs = new URLSearchParams();
    if (params.eventId) qs.set('eventId', params.eventId);
    if (params.slug) qs.set('slug', params.slug);
    if (params.email) qs.set('email', params.email);
    const res = await fetch(`/api/admin/client-account?${qs.toString()}`, {
      method: 'GET',
      headers: authHeaders,
      cache: 'no-store',
      signal: params.signal,
    });
    const data = (await res.json().catch(() => null)) as FetchClientAccountResult | null;
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        unconfigured: Boolean(data?.unconfigured),
        error: data?.error || 'Gagal memuat info akun portal klien.',
      };
    }
    return {
      ok: true,
      linked: Boolean(data.linked),
      userId: data.userId || '',
      email: data.email || '',
      hasSavedPassword: Boolean(data.hasSavedPassword),
      savedPassword: typeof data.savedPassword === 'string' ? data.savedPassword : '',
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, error: 'aborted' };
    }
    return {
      ok: false,
      error: 'Gagal menghubungi server untuk memuat akun portal klien.',
    };
  }
}

export async function provisionClientAccountViaApi(
  params: ProvisionClientAccountParams
): Promise<ProvisionClientAccountResult> {
  try {
    const authHeaders = params.headers ?? (await getOptionalOwnerAuthHeaders(true));
    if (!authHeaders['Content-Type']) {
      authHeaders['Content-Type'] = 'application/json';
    }
    const res = await fetch('/api/admin/client-account', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        eventId: params.eventId,
        slug: params.slug,
        email: params.email,
        password: params.password,
        fullName: params.fullName,
      }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      userId?: string;
      email?: string;
      eventId?: string;
      slug?: string;
      createdNewUser?: boolean;
      updatedPassword?: boolean;
      hasSavedPassword?: boolean;
      savedPassword?: string;
      vaultPersisted?: boolean;
      unconfigured?: boolean;
      error?: string;
    } | null;

    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        unconfigured: Boolean(data?.unconfigured),
        error: data?.error || 'Gagal membuat akun portal klien di server.',
      };
    }

    return {
      ok: true,
      userId: data.userId,
      email: data.email,
      eventId: data.eventId,
      slug: data.slug,
      createdNewUser: Boolean(data.createdNewUser),
      updatedPassword: Boolean(data.updatedPassword),
      hasSavedPassword: Boolean(data.hasSavedPassword),
      savedPassword: typeof data.savedPassword === 'string' ? data.savedPassword : '',
      vaultPersisted: Boolean(data.vaultPersisted),
    };
  } catch {
    return {
      ok: false,
      error: 'Gagal menghubungi server untuk membuat akun portal klien.',
    };
  }
}

