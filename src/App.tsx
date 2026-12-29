import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { AdminLoginGate } from './components/AdminLoginGate';
import type { AdminSession } from './components/AdminLoginGate';
import { AdminPanel } from './components/AdminPanel';
import { ClientAdminView } from './components/ClientAdminView';
import { ClientDashboard } from './components/ClientDashboard';
import { ClientPortalLogin, type ClientPortalSession } from './components/ClientPortalLogin';
import { InvitationView } from './components/InvitationView';
import { LandingPage } from './components/LandingPage';
import { LivePreviewModal } from './components/LivePreviewModal';
import { OwnerDashboardView } from './components/OwnerDashboardView';
import { ThemeDesignerStudio } from './components/ThemeDesignerStudio';
import { type MockCatalogThemeItem } from './data/mockData';
import { audioEngine } from './lib/audio';
import { isProductionBuild, isSupabaseConfigured, supabase } from './lib/supabase';
import {
  clientLogoutViaApi,
  fetchLivePublicEventBySlug,
  mapEventRowToInvitation,
  submitGuestRsvpToSupabase,
} from './lib/supabaseEvents';
import {
  buildInvitationSeoMetadata,
  buildPrivateSeoMetadata,
  buildPublicHomeSeoMetadata,
  getClientSiteUrl,
  isPrivateNoindexRoute,
  type SeoMetadataPayload,
} from './lib/seo';
import { resolveThemePricing, syncThemesPricingWithPackages } from './lib/packages';
import { formatRupiah, loadDatabase, mergeSiteContent, resetDatabase, saveDatabase, STORAGE_KEY } from './lib/storage';
import { resolveCatalogTheme } from './components/themes/themeRegistry';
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

export default function App() {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [route, setRoute] = useState<RouteState>(() => readRouteFromWindow());
  const [selectedThemeName, setSelectedThemeName] = useState<string | null>(null);
  const [previewTheme, setPreviewTheme] = useState<ThemeTemplate | null>(null);
  const [previewGuestName, setPreviewGuestName] = useState<string>('');
  const [hiddenThemeIds, setHiddenThemeIds] = useState<Record<string, boolean>>({});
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

  // Sync DB to localStorage
  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  // Load from Supabase if configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let isCancelled = false;
    async function loadFromSupabase() {
      if (!supabase) return;
      try {
        const { data: eventsData } = await supabase
          .from('events')
          .select('*')
          .order('created_at', { ascending: false });
        if (isCancelled) return;
        if (Array.isArray(eventsData) && eventsData.length > 0) {
          const remoteInvitations = eventsData.map((row) => mapEventRowToInvitation(row));
          setDb((prev) => ({
            ...prev,
            invitations: remoteInvitations,
          }));
        }
      } catch (err) {
        console.warn('Supabase load error:', err);
      }
    }
    void loadFromSupabase();
    return () => {
      isCancelled = true;
    };
  }, []);

  // Keep open tabs (e.g. / and /admin) synced live via storage event
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setDb(loadDatabase());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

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

  const handleSaveInvitation = useCallback(async (inv: Invitation, previousSlug?: string) => {
    setDb((prev) => {
      const idx = prev.invitations.findIndex((i) => i.id === inv.id);
      const nextRsvps =
        previousSlug && previousSlug !== inv.slug
          ? prev.rsvps.map((r) =>
              r.invitationSlug === previousSlug ? { ...r, invitationSlug: inv.slug } : r
            )
          : prev.rsvps;
      if (idx >= 0) {
        const next = [...prev.invitations];
        next[idx] = inv;
        return { ...prev, invitations: next, rsvps: nextRsvps };
      }
      return { ...prev, invitations: [inv, ...prev.invitations], rsvps: nextRsvps };
    });

    if (isSupabaseConfigured && supabase) {
      try {
        const payload = {
          id: inv.id,
          slug: inv.slug,
          status: inv.isPublished ? 'Live' : 'Draft',
          package_tier: inv.packageTier,
          theme_id: inv.themeId,
          couple_title: `${inv.groom.nickname} & ${inv.bride.nickname}`,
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
          invitation_data: inv,
          updated_at: new Date().toISOString(),
        };
        await supabase.from('events').upsert(payload);
      } catch (err) {
        console.warn('Supabase save invitation error:', err);
      }
    }
  }, []);

  const handleSaveTheme = useCallback((theme: ThemeTemplate) => {
    const stamped: ThemeTemplate = {
      ...theme,
      updatedAt: theme.updatedAt ?? new Date().toISOString(),
    };
    setDb((prev) => {
      const idx = prev.themes.findIndex((t) => t.id === stamped.id);
      if (idx >= 0) {
        const next = [...prev.themes];
        next[idx] = { ...stamped, updatedAt: new Date().toISOString() };
        return { ...prev, themes: next };
      }
      return { ...prev, themes: [stamped, ...prev.themes] };
    });
  }, []);

  const handleDeleteTheme = useCallback((themeId: string) => {
    setDb((prev) => ({
      ...prev,
      themes: prev.themes.filter((t) => t.id !== themeId),
    }));
  }, []);

  const handleSaveSiteContent = useCallback(
    (content: SiteContent): boolean => {
      const nextThemes = syncThemesPricingWithPackages(db.themes, content.pricing);
      const nextDb: AppDatabase = {
        ...db,
        siteContent: content,
        themes: nextThemes,
      };
      const savedOk = saveDatabase(nextDb);
      setDb(nextDb);
      return savedOk;
    },
    [db]
  );

  const handleDeleteInvitation = useCallback((slug: string) => {
    setDb((prev) => ({
      ...prev,
      invitations: prev.invitations.filter((i) => i.slug !== slug),
      rsvps: prev.rsvps.filter((r) => r.invitationSlug !== slug),
    }));
  }, []);

  const handleReplaceDatabase = useCallback((nextDb: AppDatabase) => {
    setDb(nextDb);
  }, []);

  const handleResetDatabase = useCallback(() => {
    setDb(resetDatabase());
  }, []);

  // Listen to Supabase Auth state changes
  useEffect(() => {
    if (!supabase) return;
    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (data.session) {
          setAdminSession({
            token: data.session.access_token,
            email: data.session.user?.email || 'admin',
            expiresAt: data.session.expires_at ? data.session.expires_at * 1000 : Date.now() + 24 * 3600 * 1000,
            configuredViaEnv: true,
          });
        }
      })
      .catch(() => {});

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setAdminSession({
          token: session.access_token,
          email: session.user?.email || 'admin',
          expiresAt: session.expires_at ? session.expires_at * 1000 : Date.now() + 24 * 3600 * 1000,
          configuredViaEnv: true,
        });
      } else {
        setAdminSession((prev) =>
          _event !== 'SIGNED_OUT' && prev && !prev.configuredViaEnv ? prev : null
        );
      }
    });

    return () => {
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
    return db.invitations[0] ?? null;
  }, [previewTheme, db.invitations]);

  const siteContent = useMemo(() => mergeSiteContent(db.siteContent), [db.siteContent]);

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

  const handleToggleCatalogTheme = useCallback((themeId: string) => {
    setHiddenThemeIds((prev) => ({
      ...prev,
      [themeId]: !prev[themeId],
    }));
  }, []);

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
    if (supabase) {
      void supabase.auth.signOut().catch(() => {});
    }
    navigate('/client-admin');
  }, [clientSession?.clientToken, navigate]);

  const handleNavigateHomeFromClient = useCallback(() => {
    navigate('/');
  }, [navigate]);

  const renderPageContent = () => {
    // Route 1: Landing & Theme Catalog (`/` and `/catalog`)
    if (route.pathname === '/' || route.pathname === '/catalog') {
      return (
        <>
          <LandingPage
            siteContent={siteContent}
            themes={db.themes}
            invitations={db.invitations}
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
        existingThemes={db.themes}
        existingInvitations={db.invitations}
        onSaveTheme={handleSaveTheme}
        onSaveInvitation={handleSaveInvitation}
        onSetAsHeroMockup={(theme) => {
          handleSaveTheme(theme);
          handleSaveSiteContent({
            ...siteContent,
            hero: {
              ...siteContent.hero,
              visualMode: 'latest-mockup',
              mockupThemeId: 'latest',
            },
          });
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
    const targetInvitation = db.invitations.find((inv) => inv.slug === dashSlug);

    if (!targetInvitation) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] text-[#181715] flex flex-col items-center justify-center p-6 text-center space-y-5">
          <p className="text-xs text-[#7D6540] font-mono-data">/{dashSlug}/kelola</p>
          <h1 className="font-display text-4xl font-medium">Undangan Tidak Ditemukan</h1>
          <p className="text-sm text-[#57524A] max-w-md leading-relaxed">
            Dashboard klien yang Anda buka belum tersedia atau tautan undangan telah berubah.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-sm font-medium hover:bg-[#2F2D29] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke YouthCreative
          </button>
        </div>
      );
    }

    const expectedKey = targetInvitation.clientAccessKey ?? '';
    const hasValidKey =
      expectedKey.length >= 8 &&
      route.accessKey.length === expectedKey.length &&
      route.accessKey === expectedKey;

    if (!hasValidKey) {
      return (
        <div className="min-h-screen bg-[#F5F3EE] text-[#181715] flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#181715]/5 border border-[#E5DFD5] flex items-center justify-center">
            <Lock className="w-5 h-5 text-[#7D6540]" />
          </div>
          <div className="space-y-2 max-w-md">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#7D6540] font-medium">
              Akses Dashboard Terbatas
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium">
              Kode Akses Diperlukan
            </h1>
            <p className="text-sm text-[#57524A] leading-relaxed">
              Halaman pengelolaan daftar hadir dan tamu bersifat privat untuk mempelai. Silakan
              buka menggunakan link lengkap dari admin YouthCreative.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/${dashSlug}`)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-sm font-medium hover:bg-[#2F2D29] cursor-pointer"
            >
              Lihat Undangan Publik
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#D8D1C6] bg-white text-sm font-medium hover:bg-[#EFECE5] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Beranda
            </button>
          </div>
        </div>
      );
    }

    return (
      <ClientDashboard
        studioName={siteContent.studioName}
        invitation={targetInvitation}
        rsvps={db.rsvps}
        onUpdateInvitation={handleSaveInvitation}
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
      <div className="min-h-screen bg-[#FAF9F6] text-[#181715] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="font-display text-2xl font-medium tracking-tight text-[#181715]">
          {siteContent.studioName}
        </p>
        <p className="text-xs text-[#7D6540]">Memuat undangan digital...</p>
      </div>
    );
  }

  const remoteInv =
    remotePublicEvent.slug === activeSlug ? remotePublicEvent.invitation : null;
  const invitation =
    remoteInv ?? db.invitations.find((inv) => inv.slug === activeSlug);

  if (!invitation) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-[#181715] flex flex-col items-center justify-center p-6 text-center space-y-5">
        <p className="text-xs text-[#7D6540] font-mono-data">/{activeSlug}</p>
        <h1 className="font-display text-4xl font-medium">Undangan Tidak Ditemukan</h1>
        <p className="text-sm text-[#57524A] max-w-md leading-relaxed">
          Tautan undangan yang Anda buka belum tersedia atau telah diubah oleh pemilik acara.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-sm font-medium hover:bg-[#2F2D29] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Katalog YouthCreative
        </button>
      </div>
    );
  }

  const theme =
    resolveCatalogTheme(invitation.themeId, db.themes, invitation.packageTier) ?? db.themes[0] ?? null;

  if (!theme) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-[#181715] flex flex-col items-center justify-center p-6 text-center space-y-5">
        <p className="text-xs text-[#7D6540] font-mono-data">/{activeSlug}</p>
        <h1 className="font-display text-4xl font-medium">Tema Belum Tersedia</h1>
        <p className="text-sm text-[#57524A] max-w-md leading-relaxed">
          Tema untuk undangan ini sedang tidak tersedia. Silakan kembali ke beranda atau pilih tema
          di panel admin.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-sm font-medium hover:bg-[#2F2D29] cursor-pointer"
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
      {renderPageContent()}
    </div>
  );
}
