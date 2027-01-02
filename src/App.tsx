import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import type { AdminSession } from './components/AdminLoginGate';
import type { ClientPortalSession } from './components/ClientPortalLogin';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';

const AdminLoginGate = lazy(() =>
  import('./components/AdminLoginGate').then((m) => ({ default: m.AdminLoginGate }))
);
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);
const ClientAdminView = lazy(() =>
  import('./components/ClientAdminView').then((m) => ({ default: m.ClientAdminView }))
);
const ClientDashboard = lazy(() =>
  import('./components/ClientDashboard').then((m) => ({ default: m.ClientDashboard }))
);
const ClientPortalLogin = lazy(() =>
  import('./components/ClientPortalLogin').then((m) => ({ default: m.ClientPortalLogin }))
);
const InvitationView = lazy(() =>
  import('./components/InvitationView').then((m) => ({ default: m.InvitationView }))
);
const LivePreviewModal = lazy(() =>
  import('./components/LivePreviewModal').then((m) => ({ default: m.LivePreviewModal }))
);
const OwnerDashboardView = lazy(() =>
  import('./components/OwnerDashboardView').then((m) => ({ default: m.OwnerDashboardView }))
);
const ThemeDesignerStudio = lazy(() =>
  import('./components/ThemeDesignerStudio').then((m) => ({ default: m.ThemeDesignerStudio }))
);
import { type MockCatalogThemeItem } from './data/mockData';
import { SEED_DATABASE } from './data/seed';
import { audioEngine } from './lib/audio';
import {
  allowMockFallback,
  clientPortalSupabase,
  isProductionBuild,
  isSupabaseConfigured,
  supabase,
} from './lib/supabase';
import {
  clientLogoutViaApi,
  fetchKelolaEventRemote,
  fetchLivePublicEventBySlug,
  fetchRecentRsvpsFromSupabase,
  mapEventRowToInvitation,
  saveKelolaInvitationRemote,
  submitGuestRsvpToSupabase,
} from './lib/supabaseEvents';
import {
  buildSiteConfigWriteConfig,
  isUniqueViolationError,
  runAdaptiveEventMutation,
  runAdaptiveEventSelect,
} from './lib/supabaseSchema';
import {
  buildInvitationSeoMetadata,
  buildPrivateSeoMetadata,
  buildPublicHomeSeoMetadata,
  getClientSiteUrl,
  isPrivateNoindexRoute,
  type SeoMetadataPayload,
} from './lib/seo';
import { resolvePackageSlot, resolveThemePricing, syncThemesPricingWithPackages } from './lib/packages';
import { createInitialDatabase, formatRupiah, mergeSiteContent, resetDatabase } from './lib/storage';
import { resolveCatalogTheme, syncThemesWithCore } from './components/themes/themeRegistry';
import { applyThemeOverrideToTheme } from './lib/studioDraftApproval';
import type { AppDatabase, Invitation, RsvpEntry, RsvpReply, SiteContent, ThemeTemplate } from './types';

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function applySeoToDocument(seo: SeoMetadataPayload): void {
  document.title = seo.title;
  upsertCanonicalLink(seo.url);
  upsertMetaTag('name', 'description', seo.description);
  upsertMetaTag('name', 'robots', seo.robots);
  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:site_name', seo.siteName);
  upsertMetaTag('property', 'og:title', seo.title);
  upsertMetaTag('property', 'og:description', seo.description);
  upsertMetaTag('property', 'og:url', seo.url);
  upsertMetaTag('property', 'og:image', seo.image);
  upsertMetaTag('property', 'og:image:width', String(seo.imageWidth));
  upsertMetaTag('property', 'og:image:height', String(seo.imageHeight));
  upsertMetaTag('name', 'twitter:card', seo.twitterCard);
  upsertMetaTag('name', 'twitter:title', seo.title);
  upsertMetaTag('name', 'twitter:description', seo.description);
  upsertMetaTag('name', 'twitter:image', seo.image);
}

interface RouteState {
  pathname: string;
  guestName: string;
  accessKey: string;
  token: string;
}

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function readRouteFromWindow(): RouteState {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const rawTo = params.get('to') ?? '';
  const rawKey = params.get('key') ?? '';
  const rawToken = params.get('token') ?? '';
  return {
    pathname,
    guestName: rawTo.trim(),
    accessKey: rawKey.trim(),
    token: rawToken.trim(),
  };
}

const PUBLIC_EVENT_COLUMNS =
  'id, slug, status, package_tier, package_name, theme_id, theme_name, couple_title, couple_names, groom_name, groom_nickname, bride_name, bride_nickname, wedding_date, event_date, wedding_time, venue_name, venue_address, maps_url, gallery_urls, qr_checkin_active, invitation_data, updated_at';

function buildAdminAuthHeaders(token?: string | null): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token && token.split('.').length === 3) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function isUuidLike(val?: string | null): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(val ?? '').trim()
  );
}

export default function App() {
  const [db, setDb] = useState<AppDatabase>(() => createInitialDatabase());
  const dbRef = useRef<AppDatabase>(db);
  dbRef.current = db;
  const [route, setRoute] = useState<RouteState>(() => readRouteFromWindow());
  const [selectedThemeName, setSelectedThemeName] = useState<string | null>(null);
  const [previewTheme, setPreviewTheme] = useState<ThemeTemplate | null>(null);
  const [previewGuestName, setPreviewGuestName] = useState<string>('');
  // Session token is kept strictly in JS/React memory (never in localStorage/sessionStorage)
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const [clientSession, setClientSession] = useState<ClientPortalSession | null>(null);
  const [remotePublicEvent, setRemotePublicEvent] = useState<{
    slug: string;
    loading: boolean;
    eventId: string | null;
    invitation: Invitation | null;
    rsvps: RsvpEntry[];
  }>({
    slug: '',
    loading: false,
    eventId: null,
    invitation: null,
    rsvps: [],
  });
  const [remoteKelolaState, setRemoteKelolaState] = useState<{
    slug: string;
    key: string;
    loading: boolean;
    error: string;
    invitation: Invitation | null;
    rsvps: RsvpEntry[];
  }>({
    slug: '',
    key: '',
    loading: false,
    error: '',
    invitation: null,
    rsvps: [],
  });

  // Load site content, themes, invitations, and RSVPs from Supabase (/api/site-content or RLS-safe query)
  useEffect(() => {
    let isCancelled = false;
    async function loadFromRemote() {
      const headers: Record<string, string> = {};
      if (adminSession?.token && adminSession.token.split('.').length === 3) {
        headers.Authorization = `Bearer ${adminSession.token}`;
      }
      try {
        const res = await fetch('/api/site-content', { headers });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (!isCancelled && data?.ok) {
            setDb((prev) => {
              const nextThemes =
                Array.isArray(data.themes) && data.themes.length > 0
                  ? syncThemesWithCore(data.themes)
                  : prev.themes;
              const nextEvents = Array.isArray(data.events)
                ? data.events.map((row: any) => mapEventRowToInvitation(row, nextThemes))
                : prev.invitations;
              return {
                ...prev,
                siteContent: data.siteContent ? mergeSiteContent(data.siteContent) : prev.siteContent,
                themes: nextThemes,
                invitations: nextEvents,
                rsvps: Array.isArray(data.rsvps) && data.rsvps.length > 0 ? data.rsvps : prev.rsvps,
              };
            });
            return;
          }
        }
      } catch {
        // Fallback to direct supabase client
      }

      if (isSupabaseConfigured && supabase) {
        const sb = supabase;
        try {
          const [configRes, eventsRes] = await Promise.all([
            runAdaptiveEventSelect(PUBLIC_EVENT_COLUMNS, null, (cols) =>
              sb.from('events').select(cols).eq('slug', '_site_config_').maybeSingle()
            ),
            runAdaptiveEventSelect(PUBLIC_EVENT_COLUMNS, 'updated_at', (cols, orderCol) => {
              let query = sb.from('events').select(cols).neq('slug', '_site_config_');
              if (orderCol) {
                query = query.order(orderCol, { ascending: false });
              }
              return query;
            }),
          ]);
          if (isCancelled) return;
          const siteData = (configRes.data as { invitation_data?: { siteContent?: Partial<SiteContent>; themes?: ThemeTemplate[] } } | null)
            ?.invitation_data;
          const eventsData = Array.isArray(eventsRes.data) ? (eventsRes.data as any[]) : [];
          const slugByEventId = new Map<string, string>(
            eventsData.map((row) => [String(row.id), String(row.slug || '')])
          );
          const remoteRsvps = await fetchRecentRsvpsFromSupabase(slugByEventId).catch(() => []);
          if (isCancelled) return;
          setDb((prev) => {
            const nextThemes =
              Array.isArray(siteData?.themes) && siteData.themes.length > 0
                ? syncThemesWithCore(siteData.themes)
                : prev.themes;
            const nextEvents = !eventsRes.error
              ? eventsData.map((row) => mapEventRowToInvitation(row, nextThemes))
              : prev.invitations;
            return {
              ...prev,
              siteContent: siteData?.siteContent ? mergeSiteContent(siteData.siteContent) : prev.siteContent,
              themes: nextThemes,
              invitations: nextEvents,
              rsvps: remoteRsvps.length > 0 ? remoteRsvps : prev.rsvps,
            };
          });
        } catch {
          // ignore
        }
      }
    }
    void loadFromRemote();
    return () => {
      isCancelled = true;
    };
  }, [adminSession?.token]);

  // Listen to browser back/forward
  useEffect(() => {
    const onPopState = () => {
      audioEngine.stop();
      setRoute(readRouteFromWindow());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string, guestName?: string) => {
    audioEngine.stop();
    setPreviewTheme(null);
    const [rawPath, rawSearch = ''] = path.split('?');
    const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    const params = new URLSearchParams(rawSearch);
    if (guestName && guestName.trim()) {
      params.set('to', guestName.trim());
    }
    const queryStr = params.toString();
    const query = queryStr ? `?${queryStr}` : '';
    const fullUrl = `${normalizedPath}${query}`;
    if (window.location.pathname + window.location.search !== fullUrl) {
      window.history.pushState({}, '', fullUrl);
    }
    setRoute({
      pathname: normalizedPath.replace(/\/+$/, '') || '/',
      guestName: params.get('to')?.trim() ?? '',
      accessKey: params.get('key')?.trim() ?? '',
      token: params.get('token')?.trim() ?? '',
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Silent keyboard shortcuts to switch views (Cmd/Ctrl + Shift + 1 / 2 / 3)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || !e.shiftKey || e.altKey) return;
      const { code, key } = e;
      if (code === 'Digit1' || key === '1' || key === '!') {
        e.preventDefault();
        navigate('/');
      } else if (code === 'Digit2' || key === '2' || key === '@') {
        e.preventDefault();
        navigate('/client-admin');
      } else if (code === 'Digit3' || key === '3' || key === '#') {
        e.preventDefault();
        navigate('/dashboard');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  const isPublicSlugPath = useMemo(() => {
    const p = route.pathname;
    if (
      p === '/' ||
      p === '/catalog' ||
      p === '/client-admin' ||
      p === '/client-admin/dashboard' ||
      p === '/dashboard' ||
      p === '/admin' ||
      p.startsWith('/admin/') ||
      p.startsWith('/manage/') ||
      /^\/[^/]+\/kelola$/.test(p)
    ) {
      return false;
    }
    return p.length > 1;
  }, [route.pathname]);

  useEffect(() => {
    if (!isSupabaseConfigured || !isPublicSlugPath) return;
    const activeSlug = safeDecodeURIComponent(route.pathname.slice(1));
    let cancelled = false;

    setRemotePublicEvent({
      slug: activeSlug,
      loading: true,
      eventId: null,
      invitation: null,
      rsvps: [],
    });

    void fetchLivePublicEventBySlug(activeSlug, db.themes).then((res) => {
      if (cancelled) return;
      if (res) {
        setRemotePublicEvent({
          slug: activeSlug,
          loading: false,
          eventId: res.eventId,
          invitation: res.invitation,
          rsvps: res.rsvps,
        });
      } else {
        setRemotePublicEvent({
          slug: activeSlug,
          loading: false,
          eventId: null,
          invitation: null,
          rsvps: [],
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isPublicSlugPath, route.pathname, db.themes]);

  // Synchronize document title, robots (noindex on private routes), and dynamic OG/WhatsApp tags
  useEffect(() => {
    const siteUrl = getClientSiteUrl();
    const pathname = route.pathname || '/';

    if (isPrivateNoindexRoute(pathname)) {
      applySeoToDocument(buildPrivateSeoMetadata(pathname, siteUrl));
      return;
    }

    if (pathname === '/' || pathname === '/catalog') {
      applySeoToDocument(buildPublicHomeSeoMetadata(pathname, siteUrl));
      return;
    }

    const activeSlug = safeDecodeURIComponent(pathname.slice(1));
    const remoteInv =
      remotePublicEvent.slug === activeSlug ? remotePublicEvent.invitation : null;
    const matchedInvitation =
      remoteInv ?? db.invitations.find((inv) => inv.slug === activeSlug) ?? null;

    const coupleNames = matchedInvitation
      ? [matchedInvitation.groom?.nickname, matchedInvitation.bride?.nickname]
          .filter(Boolean)
          .join(' & ') || 'Mempelai'
      : activeSlug
          .split('-')
          .filter(Boolean)
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' & ');

    const venueName =
      matchedInvitation?.resepsi?.venue || matchedInvitation?.akad?.venue || '';
    const coverImageUrl =
      matchedInvitation?.heroPhoto || matchedInvitation?.galleryPhotos?.[0] || '';

    applySeoToDocument(
      buildInvitationSeoMetadata({
        slug: activeSlug,
        coupleNames,
        venueName,
        coverImageUrl,
        guestName: route.guestName,
        siteUrl,
      })
    );
  }, [
    route.pathname,
    route.guestName,
    remotePublicEvent.slug,
    remotePublicEvent.invitation,
    db.invitations,
  ]);

  const handleSubmitRsvp = useCallback(
    (entry: Omit<RsvpEntry, 'id' | 'createdAt'>) => {
      const optimisticCreated: RsvpEntry = {
        ...entry,
        id: `rsvp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        rsvps: [optimisticCreated, ...prev.rsvps],
      }));

      if (remotePublicEvent.slug === entry.invitationSlug && remotePublicEvent.invitation) {
        setRemotePublicEvent((prev) => ({
          ...prev,
          rsvps: [optimisticCreated, ...prev.rsvps],
        }));
      }

      if (isSupabaseConfigured) {
        void submitGuestRsvpToSupabase({
          eventId:
            remotePublicEvent.slug === entry.invitationSlug ? remotePublicEvent.eventId : null,
          slug: entry.invitationSlug,
          entry,
        }).then((saved) => {
          if (!saved) return;
          setRemotePublicEvent((prev) =>
            prev.slug === entry.invitationSlug
              ? {
                  ...prev,
                  rsvps: prev.rsvps.map((r) => (r.id === optimisticCreated.id ? saved : r)),
                }
              : prev
          );
        });
      }
    },
    [remotePublicEvent.slug, remotePublicEvent.eventId, remotePublicEvent.invitation]
  );

  const handleReplyRsvp = useCallback(
    (rsvpId: string, reply: Omit<RsvpReply, 'id' | 'createdAt'>) => {
      const createdReply: RsvpReply = {
        ...reply,
        id: `reply-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        rsvps: prev.rsvps.map((item) =>
          item.id === rsvpId
            ? { ...item, replies: [...(item.replies ?? []), createdReply] }
            : item
        ),
      }));
    },
    []
  );

  const handleSaveInvitation = useCallback(
    async (inv: Invitation, previousSlug?: string): Promise<boolean> => {
      let persistedId = inv.id;
      let savedViaApi = false;
      let lastErrorMsg = '';

      try {
        const res = await fetch('/api/admin/invitations', {
          method: 'POST',
          headers: buildAdminAuthHeaders(adminSession?.token),
          body: JSON.stringify({ ...inv, previousSlug }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          savedViaApi = true;
          if (typeof data.id === 'string' && data.id.trim()) {
            persistedId = data.id.trim();
          }
        } else {
          lastErrorMsg = data?.error || `HTTP ${res.status}`;
        }
      } catch (e) {
        lastErrorMsg = e instanceof Error ? e.message : 'Gagal menghubungi server.';
      }

      if (!savedViaApi && isSupabaseConfigured && supabase) {
        const sb = supabase;
        try {
          const coupleLabel = `${inv.groom.nickname} & ${inv.bride.nickname}`;
          const nowIso = new Date().toISOString();
          const baseFields: Record<string, unknown> = {
            slug: inv.slug,
            ...(inv.orderCode ? { order_code: inv.orderCode } : {}),
            status: inv.isPublished ? 'Live' : 'Draft',
            package_tier: inv.packageTier,
            theme_id: inv.themeId,
            couple_title: coupleLabel,
            groom_name: inv.groom.fullName,
            groom_nickname: inv.groom.nickname,
            bride_name: inv.bride.fullName,
            bride_nickname: inv.bride.nickname,
            wedding_date: inv.akad.date,
            wedding_time: inv.akad.startTime,
            venue_name: inv.akad.venue,
            venue_address: inv.akad.address,
            maps_url: inv.akad.mapsUrl,
            gallery_urls: inv.galleryPhotos,
            invitation_data:
              previousSlug && previousSlug !== inv.slug
                ? { ...inv, previousSlug }
                : inv,
            updated_at: nowIso,
          };
          const aliasValues: Record<string, unknown> = {
            couple_names: coupleLabel,
            package_name: inv.packageTier || 'Sora',
            theme_name: inv.themeId || 'Custom Theme',
            event_date: inv.akad.date,
          };
          const notNullDefaults: Record<string, unknown> = {
            ...aliasValues,
            status: inv.isPublished ? 'Live' : 'Draft',
            couple_title: coupleLabel,
            package_tier: inv.packageTier || 'Sora',
            theme_id: inv.themeId || 'custom',
            wedding_date: inv.akad.date || '2027-01-01',
            wedding_time: inv.akad.startTime || '09:00',
            venue_name: inv.akad.venue || 'Venue Acara',
            venue_address: inv.akad.address || '',
            maps_url: inv.akad.mapsUrl || '',
            gallery_urls: [],
            updated_at: nowIso,
          };
          const lookupSlug = previousSlug?.trim() || inv.slug;
          let { data: existing } = await sb
            .from('events')
            .select('id')
            .eq('slug', lookupSlug)
            .maybeSingle();
          if (!existing?.id && lookupSlug !== inv.slug) {
            const retryLookup = await sb
              .from('events')
              .select('id')
              .eq('slug', inv.slug)
              .maybeSingle();
            existing = retryLookup.data;
          }

          if (existing?.id) {
            const updateRes = await runAdaptiveEventMutation({
              initialPayload: baseFields,
              aliasValues,
              notNullDefaults,
              executor: (payload) => sb.from('events').update(payload).eq('id', existing.id),
            });
            if (updateRes.error) throw new Error(updateRes.error.message || 'Gagal memperbarui undangan.');
            persistedId = existing.id;
            savedViaApi = true;
          } else {
            const insertBody = isUuidLike(inv.id) ? { id: inv.id, ...baseFields } : baseFields;
            const insertRes = await runAdaptiveEventMutation<{ id?: string } | null>({
              initialPayload: insertBody,
              aliasValues,
              notNullDefaults,
              executor: (payload) => sb.from('events').insert(payload).select('id').maybeSingle(),
            });
            if (insertRes.error) throw new Error(insertRes.error.message || 'Gagal membuat undangan.');
            if (insertRes.data?.id) persistedId = insertRes.data.id;
            savedViaApi = true;
          }
        } catch (err) {
          lastErrorMsg = err instanceof Error ? err.message : 'Gagal menyimpan undangan ke Supabase.';
        }
      }

      if (!savedViaApi) {
        throw new Error(lastErrorMsg || 'Gagal menyimpan undangan ke database Supabase.');
      }

      const finalInv: Invitation = { ...inv, id: persistedId };
      setDb((prev) => {
        const idx = prev.invitations.findIndex(
          (i) => i.id === inv.id || i.id === persistedId || (previousSlug && i.slug === previousSlug) || i.slug === inv.slug
        );
        const nextRsvps =
          previousSlug && previousSlug !== inv.slug
            ? prev.rsvps.map((r) =>
                r.invitationSlug === previousSlug ? { ...r, invitationSlug: inv.slug } : r
              )
            : prev.rsvps;
        if (idx >= 0) {
          const next = [...prev.invitations];
          next[idx] = finalInv;
          return { ...prev, invitations: next, rsvps: nextRsvps };
        }
        return { ...prev, invitations: [finalInv, ...prev.invitations], rsvps: nextRsvps };
      });
      return true;
    },
    [adminSession?.token]
  );

  const persistSiteConfigRemote = useCallback(
    async (siteContentPayload: SiteContent, themesPayload: ThemeTemplate[]): Promise<void> => {
      let saved = false;
      let lastErrorMsg = '';

      try {
        const res = await fetch('/api/site-content', {
          method: 'POST',
          headers: buildAdminAuthHeaders(adminSession?.token),
          body: JSON.stringify({
            siteContent: siteContentPayload,
            themes: themesPayload,
          }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          saved = true;
        } else {
          lastErrorMsg = data?.error || `Server mengembalikan status ${res.status}`;
        }
      } catch (err) {
        lastErrorMsg = err instanceof Error ? err.message : 'Gagal terhubung ke server.';
      }

      if (!saved && isSupabaseConfigured && supabase) {
        const sb = supabase;
        try {
          const writeCfg = buildSiteConfigWriteConfig(siteContentPayload, themesPayload);
          const { data: existing } = await sb
            .from('events')
            .select('id')
            .eq('slug', '_site_config_')
            .maybeSingle();

          if (existing?.id) {
            const updateRes = await runAdaptiveEventMutation({
              ...writeCfg,
              executor: (payload) => sb.from('events').update(payload).eq('id', existing.id),
            });
            if (updateRes.error) throw new Error(updateRes.error.message || 'Gagal memperbarui konfigurasi.');
            saved = true;
          } else {
            const insertRes = await runAdaptiveEventMutation({
              ...writeCfg,
              executor: (payload) => sb.from('events').insert(payload).select('id').maybeSingle(),
            });
            if (insertRes.error && isUniqueViolationError(insertRes.error)) {
              const retryRes = await runAdaptiveEventMutation({
                ...writeCfg,
                executor: (payload) => sb.from('events').update(payload).eq('slug', '_site_config_'),
              });
              if (retryRes.error) throw new Error(retryRes.error.message || 'Gagal memperbarui konfigurasi.');
              saved = true;
            } else if (insertRes.error) {
              throw new Error(insertRes.error.message || 'Gagal menyimpan konfigurasi.');
            } else {
              saved = true;
            }
          }
        } catch (err) {
          lastErrorMsg = err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi ke Supabase.';
        }
      }

      if (!saved) {
        throw new Error(lastErrorMsg || 'Koneksi Supabase belum terkonfigurasi.');
      }
    },
    [adminSession?.token]
  );

  const handleSaveTheme = useCallback(
    async (theme: ThemeTemplate): Promise<boolean> => {
      const nowIso = new Date().toISOString();
      const stamped: ThemeTemplate = {
        ...theme,
        updatedAt: nowIso,
      };
      const currentDb = dbRef.current;
      const idx = currentDb.themes.findIndex((t) => t.id === stamped.id);
      const nextThemes =
        idx >= 0
          ? currentDb.themes.map((t, i) => (i === idx ? stamped : t))
          : [stamped, ...currentDb.themes];

      await persistSiteConfigRemote(mergeSiteContent(currentDb.siteContent), nextThemes);
      const updatedDb = { ...currentDb, themes: nextThemes };
      dbRef.current = updatedDb;
      setDb(updatedDb);
      return true;
    },
    [persistSiteConfigRemote]
  );

  const handleDeleteTheme = useCallback(
    async (themeId: string): Promise<boolean> => {
      const currentDb = dbRef.current;
      const nextThemes = currentDb.themes.filter((t) => t.id !== themeId);
      await persistSiteConfigRemote(mergeSiteContent(currentDb.siteContent), nextThemes);
      const updatedDb = { ...currentDb, themes: nextThemes };
      dbRef.current = updatedDb;
      setDb(updatedDb);
      return true;
    },
    [persistSiteConfigRemote]
  );

  const handleSaveSiteContent = useCallback(
    async (content: SiteContent): Promise<boolean> => {
      const currentDb = dbRef.current;
      const nextThemes = syncThemesPricingWithPackages(currentDb.themes, content.pricing);
      const nextDb: AppDatabase = {
        ...currentDb,
        siteContent: content,
        themes: nextThemes,
      };
      await persistSiteConfigRemote(content, nextThemes);
      dbRef.current = nextDb;
      setDb(nextDb);
      return true;
    },
    [persistSiteConfigRemote]
  );

  const handleDeleteInvitation = useCallback(
    async (slug: string): Promise<boolean> => {
      let deleted = false;
      let lastErrorMsg = '';

      try {
        const res = await fetch(`/api/admin/invitations/${encodeURIComponent(slug)}`, {
          method: 'DELETE',
          headers: buildAdminAuthHeaders(adminSession?.token),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          deleted = true;
        } else {
          lastErrorMsg = data?.error || `HTTP ${res.status}`;
        }
      } catch (e) {
        lastErrorMsg = e instanceof Error ? e.message : 'Gagal menghubungi server.';
      }

      if (!deleted && isSupabaseConfigured && supabase) {
        try {
          const { error } = await supabase.from('events').delete().eq('slug', slug);
          if (error) throw new Error(error.message);
          deleted = true;
        } catch (err) {
          lastErrorMsg = err instanceof Error ? err.message : 'Gagal menghapus undangan di Supabase.';
        }
      }

      if (!deleted) {
        throw new Error(lastErrorMsg || 'Gagal menghapus undangan dari database Supabase.');
      }

      setDb((prev) => ({
        ...prev,
        invitations: prev.invitations.filter((i) => i.slug !== slug),
        rsvps: prev.rsvps.filter((r) => r.invitationSlug !== slug),
      }));
      return true;
    },
    [adminSession?.token]
  );

  const handleReplaceDatabase = useCallback((nextDb: AppDatabase) => {
    setDb(nextDb);
  }, []);

  const handleResetDatabase = useCallback(() => {
    setDb(resetDatabase());
  }, []);

  // Listen to Supabase Auth state changes (only hydrate adminSession for non-client roles)
  useEffect(() => {
    if (!supabase) return;
    const sb = supabase;
    let ignore = false;

    const hydrateAdminSessionIfAllowed = async (session: {
      access_token: string;
      expires_at?: number;
      user?: { id?: string; email?: string };
    } | null) => {
      if (!session) return;
      try {
        if (session.user?.id) {
          const { data: profile } = await sb
            .from('profiles')
            .select('role')
            .eq('id', session.user.id)
            .maybeSingle();
          if (ignore) return;
          if ((profile as { role?: string | null } | null)?.role === 'client') {
            return;
          }
        }
      } catch {
        // Proceed with session if profiles lookup is unavailable
      }
      if (ignore) return;
      setAdminSession({
        token: session.access_token,
        email: session.user?.email || 'admin',
        expiresAt: session.expires_at ? session.expires_at * 1000 : Date.now() + 24 * 3600 * 1000,
        configuredViaEnv: true,
      });
    };

    void sb.auth
      .getSession()
      .then(({ data }) => hydrateAdminSessionIfAllowed(data.session))
      .catch(() => {});

    const { data: authListener } = sb.auth.onAuthStateChange((_event, session) => {
      if (session) {
        void hydrateAdminSessionIfAllowed(session);
      } else {
        setAdminSession((prev) =>
          _event !== 'SIGNED_OUT' && prev && !prev.configuredViaEnv ? prev : null
        );
      }
    });

    return () => {
      ignore = true;
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const handleAdminLogout = useCallback(async () => {
    setAdminSession(null);
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {}
    }
  }, []);

  // Re-verify session expiry when entering /admin or /admin/studio-desain
  useEffect(() => {
    if ((route.pathname !== '/admin' && route.pathname !== '/admin/studio-desain') || !adminSession) return;
    if (adminSession.expiresAt <= Date.now()) {
      setAdminSession(null);
    }
  }, [route.pathname, adminSession]);

  // Resolve sample invitation for live preview modal
  const previewInvitation = useMemo(() => {
    if (!previewTheme) return null;
    const bySample = db.invitations.find((inv) => inv.slug === previewTheme.sampleSlug);
    if (bySample) return bySample;
    const byTheme = db.invitations.find((inv) => inv.themeId === previewTheme.id);
    if (byTheme) return byTheme;
    return db.invitations[0] ?? SEED_DATABASE.invitations[0] ?? null;
  }, [previewTheme, db.invitations]);

  const siteContent = useMemo(() => mergeSiteContent(db.siteContent), [db.siteContent]);

  const hiddenThemeIds = useMemo<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const id of siteContent.hiddenThemeIds ?? []) {
      map[id] = true;
    }
    return map;
  }, [siteContent.hiddenThemeIds]);

  const syncedCatalogThemes = useMemo<MockCatalogThemeItem[]>(() => {
    return db.themes.map((t, index) => {
      const tp = resolveThemePricing(t, siteContent.pricing);
      return {
        id: t.id,
        name: t.name,
        category: t.category,
        price: tp.basic.finalPrice,
        priceFormatted: formatRupiah(tp.basic.finalPrice),
        thumbnail: t.thumbnail,
        activeInCatalog: !hiddenThemeIds[t.id],
        featured: index < 2,
        tag: t.regionLabel ?? t.animationLabel ?? t.category,
      };
    });
  }, [db.themes, hiddenThemeIds, siteContent.pricing]);

  const hiddenThemeNames = useMemo(() => {
    return db.themes.filter((t) => hiddenThemeIds[t.id]).map((t) => t.name);
  }, [db.themes, hiddenThemeIds]);

  const handleToggleCatalogTheme = useCallback(
    async (themeId: string): Promise<boolean> => {
      const currentHidden = siteContent.hiddenThemeIds ?? [];
      const exists = currentHidden.includes(themeId);
      const nextHidden = exists
        ? currentHidden.filter((id) => id !== themeId)
        : [...currentHidden, themeId];
      return handleSaveSiteContent({
        ...siteContent,
        hiddenThemeIds: nextHidden,
      });
    },
    [siteContent, handleSaveSiteContent]
  );

  // Load private /:slug/kelola?key=... directly from Supabase API when needed
  useEffect(() => {
    const match = route.pathname.match(/^\/([^/]+)\/kelola$/);
    if (!match || !route.accessKey) return;
    const kelolaSlug = safeDecodeURIComponent(match[1]);
    let cancelled = false;

    setRemoteKelolaState({
      slug: kelolaSlug,
      key: route.accessKey,
      loading: true,
      error: '',
      invitation: null,
      rsvps: [],
    });

    void fetchKelolaEventRemote(kelolaSlug, route.accessKey, db.themes).then((res) => {
      if (cancelled) return;
      if (res.ok && res.invitation) {
        setRemoteKelolaState({
          slug: kelolaSlug,
          key: route.accessKey,
          loading: false,
          error: '',
          invitation: res.invitation,
          rsvps: res.rsvps ?? [],
        });
      } else {
        setRemoteKelolaState({
          slug: kelolaSlug,
          key: route.accessKey,
          loading: false,
          error: res.error || '',
          invitation: null,
          rsvps: [],
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [route.pathname, route.accessKey, db.themes]);

  const handleClientPortalLoginSuccess = useCallback(
    (session: ClientPortalSession) => {
      setClientSession(session);
      navigate('/client-admin/dashboard');
    },
    [navigate]
  );

  const handleClientMagicVerifySuccess = useCallback((session: ClientPortalSession) => {
    setClientSession(session);
  }, []);

  const handleClientPortalLogout = useCallback(() => {
    const activeToken = clientSession?.clientToken;
    setClientSession(null);
    if (activeToken) {
      void clientLogoutViaApi(activeToken);
    }
    if (clientPortalSupabase) {
      void clientPortalSupabase.auth.signOut().catch(() => {});
    }
    navigate('/client-admin');
  }, [clientSession?.clientToken, navigate]);

  const handleNavigateHomeFromClient = useCallback(() => {
    navigate('/');
  }, [navigate]);

  const renderPageContent = () => {
    // Route 1: Landing & Theme Catalog (`/` and `/catalog`)
    if (route.pathname === '/' || route.pathname === '/catalog') {
      const publicInvitations =
        db.invitations.length > 0 ? db.invitations : SEED_DATABASE.invitations;
      return (
        <>
          <LandingPage
            siteContent={siteContent}
            themes={db.themes}
            invitations={publicInvitations}
            selectedThemeName={selectedThemeName}
            hiddenThemeNames={hiddenThemeNames}
            initialSection={route.pathname === '/catalog' ? 'katalog' : undefined}
            onSelectThemeName={setSelectedThemeName}
            onOpenPreview={(theme, guestName) => {
              setPreviewTheme(theme);
              setPreviewGuestName(guestName ?? '');
            }}
            onNavigateInvitation={(slug, guestName) => navigate(`/${slug}`, guestName)}
            onNavigateClientPortal={() => navigate('/client-admin')}
          />
          {previewTheme && (
            <ErrorBoundary
              key={previewTheme.id}
              contextLabel="Pratinjau Tema"
              onReset={() => setPreviewTheme(null)}
            >
              <Suspense fallback={null}>
                <LivePreviewModal
                  theme={previewTheme}
                  invitation={previewInvitation}
                  rsvps={db.rsvps}
                  pricing={siteContent.pricing}
                  whatsappNumber={siteContent.whatsappNumber}
                  studioName={siteContent.studioName}
                  initialGuestName={previewGuestName}
                  onSubmitRsvp={handleSubmitRsvp}
                  onClose={() => setPreviewTheme(null)}
                  onOpenFullPage={(slug, guestName) => navigate(`/${slug}`, guestName)}
                  onSelectThemeForOrder={(name) => setSelectedThemeName(name)}
                />
              </Suspense>
            </ErrorBoundary>
          )}
        </>
      );
    }

    // Route 1.5: Client Portal Login (`/client-admin`) & Authenticated Workspace (`/client-admin/dashboard`, `/manage/:slug`)
    if (route.pathname === '/client-admin') {
      return (
        <ClientPortalLogin
          studioName={siteContent.studioName}
          studioLogoUrl={siteContent.studioLogoUrl}
          whatsappNumber={siteContent.whatsappNumber}
          magicToken={route.token || undefined}
          onSuccess={handleClientPortalLoginSuccess}
          onNavigateHome={handleNavigateHomeFromClient}
        />
      );
    }

    if (route.pathname === '/client-admin/dashboard') {
      if (!clientSession) {
        return (
          <ClientPortalLogin
            studioName={siteContent.studioName}
            studioLogoUrl={siteContent.studioLogoUrl}
            whatsappNumber={siteContent.whatsappNumber}
            magicToken={route.token || undefined}
            onSuccess={handleClientPortalLoginSuccess}
            onNavigateHome={handleNavigateHomeFromClient}
          />
        );
      }
      return (
        <ClientAdminView
          slug={clientSession.slug}
          accessToken={clientSession.viaToken}
          clientSessionToken={clientSession.clientToken}
          authUserId={clientSession.authUserId}
          initialEvent={clientSession.initialEvent}
          initialGuests={clientSession.initialGuests}
          siteContent={siteContent}
          onNavigateHome={handleNavigateHomeFromClient}
          onNavigateInvitation={(slug, guestName) => navigate(`/${slug}`, guestName)}
          onLogout={handleClientPortalLogout}
        />
      );
    }

    const manageMatch = route.pathname.match(/^\/manage\/([^/]+)$/);
    if (manageMatch) {
      const targetSlug = safeDecodeURIComponent(manageMatch[1]);
      if (route.token && clientSession?.viaToken !== route.token) {
        return (
          <ClientPortalLogin
            studioName={siteContent.studioName}
            studioLogoUrl={siteContent.studioLogoUrl}
            whatsappNumber={siteContent.whatsappNumber}
            magicToken={route.token}
            targetSlug={targetSlug}
            onSuccess={handleClientMagicVerifySuccess}
            onNavigateHome={handleNavigateHomeFromClient}
          />
        );
      }
      if ((isSupabaseConfigured || isProductionBuild) && !route.token && clientSession?.slug !== targetSlug) {
        return (
          <ClientPortalLogin
            studioName={siteContent.studioName}
            studioLogoUrl={siteContent.studioLogoUrl}
            whatsappNumber={siteContent.whatsappNumber}
            targetSlug={targetSlug}
            onSuccess={handleClientPortalLoginSuccess}
            onNavigateHome={handleNavigateHomeFromClient}
          />
        );
      }
      return (
        <ClientAdminView
          slug={targetSlug}
          accessToken={route.token || clientSession?.viaToken || undefined}
          clientSessionToken={clientSession?.clientToken}
          authUserId={clientSession?.authUserId}
          initialEvent={clientSession?.initialEvent}
          initialGuests={clientSession?.initialGuests}
          siteContent={siteContent}
          onNavigateHome={handleNavigateHomeFromClient}
          onNavigateInvitation={(slug, guestName) => navigate(`/${slug}`, guestName)}
          onLogout={clientSession ? handleClientPortalLogout : undefined}
        />
      );
    }

    // Route 1.8: Owner SaaS Command Center (`/dashboard`)
    if (route.pathname === '/dashboard') {
      return (
        <OwnerDashboardView
          onNavigateHome={() => navigate('/')}
          onNavigateClientAdmin={(slug) => navigate(`/manage/${encodeURIComponent(slug)}`)}
          onNavigateAdminPanel={() => navigate('/admin')}
          catalogThemes={syncedCatalogThemes}
          onToggleCatalogTheme={handleToggleCatalogTheme}
          siteContent={siteContent}
          onSaveSiteContent={handleSaveSiteContent}
        />
      );
    }

  // Route 2: Studio Desain Standalone (`/admin/studio-desain`) — Protected full-viewport studio
  if (route.pathname === '/admin/studio-desain') {
    if (!adminSession) {
      return (
        <AdminLoginGate
          studioName={siteContent.studioName}
          studioLogoUrl={siteContent.studioLogoUrl}
          onAuthenticated={(session) => setAdminSession(session)}
          onNavigateHome={() => navigate('/')}
        />
      );
    }
    return (
      <ThemeDesignerStudio
        fullViewport
        existingThemes={syncThemesWithCore(db.themes)}
        existingInvitations={db.invitations.length > 0 ? db.invitations : SEED_DATABASE.invitations}
        adminAuthToken={adminSession.token}
        onSaveTheme={handleSaveTheme}
        onSaveInvitation={handleSaveInvitation}
        onSetAsHeroMockup={async (theme) => {
          try {
            await handleSaveTheme(theme);
            await handleSaveSiteContent({
              ...siteContent,
              hero: {
                ...siteContent.hero,
                visualMode: 'latest-mockup',
                mockupThemeId: 'latest',
              },
            });
          } catch (err) {
            console.warn('Failed to set hero mockup:', err);
          }
        }}
        onBackToAdmin={() => navigate('/admin')}
        onNavigateHome={() => navigate('/')}
      />
    );
  }

  // Route 2: Admin Panel (`/admin`) — Protected by server-verified login gate
  if (route.pathname === '/admin') {
    if (!adminSession) {
      return (
        <AdminLoginGate
          studioName={siteContent.studioName}
          studioLogoUrl={siteContent.studioLogoUrl}
          onAuthenticated={(session) => setAdminSession(session)}
          onNavigateHome={() => navigate('/')}
        />
      );
    }
    return (
      <AdminPanel
        db={db}
        onSaveSiteContent={handleSaveSiteContent}
        onSaveInvitation={handleSaveInvitation}
        onSaveTheme={handleSaveTheme}
        onDeleteTheme={handleDeleteTheme}
        onDeleteInvitation={handleDeleteInvitation}
        onReplaceDatabase={handleReplaceDatabase}
        onResetDatabase={handleResetDatabase}
        onNavigateHome={() => navigate('/')}
        onNavigateInvitation={(slug) => navigate(`/${slug}`)}
        onNavigateClientDashboard={(slug, accessKey) =>
          navigate(`/${encodeURIComponent(slug)}/kelola?key=${encodeURIComponent(accessKey)}`)
        }
        onNavigateClientManage={(slug) => navigate(`/manage/${encodeURIComponent(slug)}`)}
        onNavigateOwnerDashboard={() => navigate('/dashboard')}
        onNavigateDesignStudio={() => navigate('/admin/studio-desain')}
        adminSession={adminSession}
        onUpdateSession={setAdminSession}
        onLogout={handleAdminLogout}
      />
    );
  }

  // Route 2.5: Private Client Dashboard (`/:slug/kelola?key=...`)
  const clientDashMatch = route.pathname.match(/^\/([^/]+)\/kelola$/);
  if (clientDashMatch) {
    const dashSlug = safeDecodeURIComponent(clientDashMatch[1]);
    const normalizedDashSlug = dashSlug.trim().toLowerCase();
    const localInvitation =
      db.invitations.find((inv) => inv.slug === dashSlug) ??
      db.invitations.find((inv) => inv.slug.trim().toLowerCase() === normalizedDashSlug);
    const kelolaMatched =
      remoteKelolaState.slug === dashSlug && remoteKelolaState.key === route.accessKey
        ? remoteKelolaState
        : null;

    if (kelolaMatched?.loading && !localInvitation) {
      return (
        <div className="min-h-screen yc-hero-ambient text-[#0F1B3D] flex flex-col items-center justify-center p-6 text-center space-y-3">
          <p className="font-display text-2xl font-medium tracking-tight text-[#0F1B3D]">
            {siteContent.studioName}
          </p>
          <p className="text-xs text-[#52607D]">Memuat dashboard kelola klien...</p>
        </div>
      );
    }

    const targetInvitation = kelolaMatched?.invitation ?? localInvitation;

    if (!targetInvitation) {
      return (
        <div className="min-h-screen yc-hero-ambient text-[#0F1B3D] flex flex-col items-center justify-center p-6 text-center space-y-5">
          <p className="text-xs text-[#2352C4] font-mono-data">/{dashSlug}/kelola</p>
          <h1 className="font-display text-4xl font-medium text-[#0F1B3D]">Undangan Tidak Ditemukan</h1>
          <p className="text-sm text-[#52607D] max-w-md leading-relaxed">
            {kelolaMatched?.error ||
              'Dashboard klien yang Anda buka belum tersedia atau tautan undangan telah berubah.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl yc-brand-btn text-sm font-medium cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke {siteContent.studioName}
          </button>
        </div>
      );
    }

    const expectedKey = targetInvitation.clientAccessKey ?? '';
    const hasValidKey =
      Boolean(kelolaMatched?.invitation) ||
      (expectedKey.length >= 8 &&
        route.accessKey.length === expectedKey.length &&
        route.accessKey === expectedKey);

    if (!hasValidKey) {
      return (
        <div className="min-h-screen yc-hero-ambient text-[#0F1B3D] flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#EEF3FB] border border-[#DCE5F4] flex items-center justify-center">
            <Lock className="w-5 h-5 text-[#2352C4]" />
          </div>
          <div className="space-y-2 max-w-md">
            <p className="text-[11px] font-mono-data uppercase tracking-[0.2em] text-[#2352C4] font-semibold">
              Akses Dashboard Terbatas
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#0F1B3D]">
              Kode Akses Diperlukan
            </h1>
            <p className="text-sm text-[#52607D] leading-relaxed">
              Halaman pengelolaan daftar hadir dan tamu bersifat privat untuk mempelai. Silakan
              buka menggunakan link lengkap dari admin {siteContent.studioName}.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/${dashSlug}`)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl yc-brand-btn text-sm font-medium cursor-pointer"
            >
              Lihat Undangan Publik
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#DCE5F4] bg-white text-[#0F1B3D] text-sm font-medium hover:bg-[#EEF3FB] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Beranda
            </button>
          </div>
        </div>
      );
    }

    const kelolaRsvps = kelolaMatched?.invitation ? kelolaMatched.rsvps : db.rsvps;

    const handleKelolaUpdate = async (updatedInv: Invitation) => {
      if (route.accessKey) {
        const res = await saveKelolaInvitationRemote(dashSlug, route.accessKey, updatedInv);
        if (res.ok) {
          setRemoteKelolaState((prev) =>
            prev.slug === dashSlug ? { ...prev, invitation: updatedInv } : prev
          );
          setDb((prev) => ({
            ...prev,
            invitations: prev.invitations.map((item) =>
              item.slug === updatedInv.slug ? updatedInv : item
            ),
          }));
          return;
        }
      }
      if (adminSession || allowMockFallback) {
        await handleSaveInvitation(updatedInv).catch(() => {});
      }
    };

    return (
      <ClientDashboard
        studioName={siteContent.studioName}
        invitation={targetInvitation}
        rsvps={kelolaRsvps}
        onUpdateInvitation={(inv) => void handleKelolaUpdate(inv)}
        onNavigateInvitation={(slug, guestName) => navigate(`/${slug}`, guestName)}
        onNavigateHome={() => navigate('/')}
      />
    );
  }

  // Route 3: Dynamic Client Invitation (`/:slug`)
  const activeSlug = safeDecodeURIComponent(route.pathname.slice(1));
  const isFetchingRemoteSlug =
    isSupabaseConfigured &&
    remotePublicEvent.slug === activeSlug &&
    remotePublicEvent.loading;

  if (isFetchingRemoteSlug) {
    return (
      <div className="min-h-screen yc-hero-ambient text-[#0F1B3D] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="font-display text-2xl font-medium tracking-tight text-[#0F1B3D]">
          {siteContent.studioName}
        </p>
        <p className="text-xs text-[#52607D]">Memuat undangan digital...</p>
      </div>
    );
  }

  const normalizedActiveSlug = activeSlug.trim().toLowerCase();
  const remoteInv =
    remotePublicEvent.slug === activeSlug ? remotePublicEvent.invitation : null;
  const matchedDemoTheme = syncThemesWithCore(db.themes).find(
    (t) =>
      (t.sampleSlug?.trim().toLowerCase() === normalizedActiveSlug) ||
      (`${t.id.toLowerCase()}-demo` === normalizedActiveSlug)
  );
  const demoFallbackInvitation =
    matchedDemoTheme && SEED_DATABASE.invitations[0]
      ? {
          ...SEED_DATABASE.invitations[0],
          id: `demo-${matchedDemoTheme.id}`,
          slug: matchedDemoTheme.sampleSlug || `${matchedDemoTheme.id}-demo`,
          themeId: matchedDemoTheme.id,
          packageTier: matchedDemoTheme.category,
        }
      : undefined;
  const invitation =
    remoteInv ??
    db.invitations.find((inv) => inv.slug === activeSlug) ??
    db.invitations.find((inv) => inv.slug.trim().toLowerCase() === normalizedActiveSlug) ??
    SEED_DATABASE.invitations.find((inv) => inv.slug === activeSlug) ??
    SEED_DATABASE.invitations.find((inv) => inv.slug.trim().toLowerCase() === normalizedActiveSlug) ??
    demoFallbackInvitation;

  if (!invitation) {
    return (
      <div className="min-h-screen yc-hero-ambient text-[#0F1B3D] flex flex-col items-center justify-center p-6 text-center space-y-5">
        <p className="text-xs text-[#2352C4] font-mono-data">/{activeSlug}</p>
        <h1 className="font-display text-4xl font-medium text-[#0F1B3D]">Undangan Tidak Ditemukan</h1>
        <p className="text-sm text-[#52607D] max-w-md leading-relaxed">
          Tautan undangan yang Anda buka belum tersedia atau telah diubah oleh pemilik acara.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl yc-brand-btn text-sm font-medium cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Katalog {siteContent.studioName}
        </button>
      </div>
    );
  }

  if (!invitation.isPublished && !demoFallbackInvitation && !adminSession) {
    return (
      <div className="min-h-screen yc-hero-ambient text-[#0F1B3D] flex flex-col items-center justify-center p-6 text-center space-y-5">
        <div className="w-12 h-12 rounded-full bg-[#FFF7ED] border border-[#FDBA74] flex items-center justify-center">
          <Lock className="w-5 h-5 text-[#C2410C]" />
        </div>
        <div className="space-y-2 max-w-md">
          <p className="text-[11px] font-mono-data uppercase tracking-[0.2em] text-[#C2410C] font-semibold">
            Menunggu Persetujuan
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#0F1B3D]">
            Undangan Belum Ditayangkan
          </h1>
          <p className="text-sm text-[#52607D] leading-relaxed">
            Undangan ini masih dalam tahap draft dan belum disetujui untuk tayang ke publik.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl yc-brand-btn text-sm font-medium cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </button>
      </div>
    );
  }

  const baseTheme =
    resolveCatalogTheme(invitation.themeId, db.themes, invitation.packageTier) ?? db.themes[0] ?? null;
  // Public visitors ONLY see approved live theme & customThemeOverride (never pendingDraft)
  const theme = baseTheme
    ? applyThemeOverrideToTheme(baseTheme, invitation.customThemeOverride)
    : null;

  if (!theme) {
    return (
      <div className="min-h-screen yc-hero-ambient text-[#0F1B3D] flex flex-col items-center justify-center p-6 text-center space-y-5">
        <p className="text-xs text-[#2352C4] font-mono-data">/{activeSlug}</p>
        <h1 className="font-display text-4xl font-medium text-[#0F1B3D]">Tema Belum Tersedia</h1>
        <p className="text-sm text-[#52607D] max-w-md leading-relaxed">
          Tema untuk undangan ini sedang tidak tersedia. Silakan kembali ke beranda atau pilih tema
          di panel admin.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl yc-brand-btn text-sm font-medium cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </button>
      </div>
    );
  }

  const activeRsvps = remoteInv ? remotePublicEvent.rsvps : db.rsvps;

    return (
      <InvitationView
        invitation={invitation}
        theme={theme}
        guestName={route.guestName || 'Tamu Undangan'}
        rsvps={activeRsvps}
        onSubmitRsvp={handleSubmitRsvp}
        onReplyRsvp={handleReplyRsvp}
        onNavigateHome={() => navigate('/')}
      />
    );
  };

  return (
    <div key={route.pathname} className="animate-fade-in">
      <ErrorBoundary key={route.pathname} contextLabel={route.pathname}>
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#F8FAFC] text-[#52607D] flex flex-col items-center justify-center p-6 text-center space-y-2">
              <p className="font-display text-2xl font-medium tracking-tight text-[#0F1B3D]">
                {siteContent.studioName}
              </p>
              <p className="text-xs">Memuat halaman...</p>
            </div>
          }
        >
          {renderPageContent()}
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
