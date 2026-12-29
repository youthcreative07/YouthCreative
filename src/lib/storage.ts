import { BUSINESS_WHATSAPP, DEFAULT_SITE_CONTENT, deriveFeaturesFromComparisonRows, SEED_DATABASE } from '../data/seed';
import { resolveCoreThemeId, syncThemesWithCore } from '../components/themes/themeRegistry';
import { syncThemesPricingWithPackages } from './packages';
import type { AppDatabase, ComparisonFeatureRow, Invitation, PackageTier, RsvpEntry, SiteContent } from '../types';

export const STORAGE_KEY = 'youthcreative_db_v1';

export function normalizePackageTier(pkg?: string | null): PackageTier {
  const clean = String(pkg ?? '').trim().toLowerCase();
  if (clean.includes('sora') || clean.includes('basic')) return 'Sora';
  if (clean.includes('kintsugi') || clean.includes('eksklusif')) return 'Kintsugi';
  if (clean.includes('dalkom')) return 'Dalkom';
  return 'Dalkom';
}

/**
 * Centralized client repository.
 * Designed around plain typed entities so it can later be swapped directly
 * for Supabase queries against tables: `themes`, `invitations`, `rsvps`.
 */
export function generateClientAccessKey(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function normalizePhoneForWhatsApp(rawPhone?: string): string {
  if (!rawPhone) return '';
  let digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  }
  if (digits.length < 9 || digits.length > 16) return '';
  return digits;
}

export function escapeCsvCell(value: string | number): string {
  const raw = String(value ?? '');
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function mergeSiteContent(raw?: Partial<SiteContent>): SiteContent {
  const base = structuredClone(DEFAULT_SITE_CONTENT);
  if (!raw || typeof raw !== 'object') return base;
  return {
    studioName: raw.studioName?.trim() || base.studioName,
    navTagline: raw.navTagline ?? base.navTagline,
    studioLogoUrl: raw.studioLogoUrl?.trim() || base.studioLogoUrl || '',
    whatsappNumber: raw.whatsappNumber?.trim() || base.whatsappNumber,
    featuredInvitationSlug: raw.featuredInvitationSlug?.trim() || base.featuredInvitationSlug,
    appearance: {
      bgColor: raw.appearance?.bgColor || base.appearance!.bgColor,
      altBgColor: raw.appearance?.altBgColor || base.appearance!.altBgColor,
      surfaceColor: raw.appearance?.surfaceColor || base.appearance!.surfaceColor,
      textColor: raw.appearance?.textColor || base.appearance!.textColor,
      mutedColor: raw.appearance?.mutedColor || base.appearance!.mutedColor,
      accentColor: raw.appearance?.accentColor || base.appearance!.accentColor,
      highlightColor: raw.appearance?.highlightColor || base.appearance!.highlightColor,
    },
    promoBanner: {
      enabled: raw.promoBanner?.enabled ?? base.promoBanner!.enabled,
      badge: raw.promoBanner?.badge ?? base.promoBanner!.badge,
      text: raw.promoBanner?.text ?? base.promoBanner!.text,
      ctaLabel: raw.promoBanner?.ctaLabel ?? base.promoBanner!.ctaLabel,
      ctaAction: raw.promoBanner?.ctaAction ?? base.promoBanner!.ctaAction,
    },
    paymentMethods:
      Array.isArray(raw.paymentMethods) && raw.paymentMethods.length > 0
        ? raw.paymentMethods
        : base.paymentMethods,
    nav: {
      catalogLabel: raw.nav?.catalogLabel ?? base.nav.catalogLabel,
      pricingLabel: raw.nav?.pricingLabel ?? base.nav.pricingLabel,
      demoLabel: raw.nav?.demoLabel ?? base.nav.demoLabel,
      portalLabel: raw.nav?.portalLabel ?? base.nav.portalLabel,
      adminLabel: raw.nav?.adminLabel ?? base.nav.adminLabel,
      ctaLabel: raw.nav?.ctaLabel ?? base.nav.ctaLabel,
    },
    hero: {
      eyebrow: raw.hero?.eyebrow ?? base.hero.eyebrow,
      headline: raw.hero?.headline ?? base.hero.headline,
      subheadline: raw.hero?.subheadline ?? base.hero.subheadline,
      primaryCtaLabel: raw.hero?.primaryCtaLabel ?? base.hero.primaryCtaLabel,
      primaryCtaAction: raw.hero?.primaryCtaAction ?? base.hero.primaryCtaAction,
      secondaryCtaLabel: raw.hero?.secondaryCtaLabel ?? base.hero.secondaryCtaLabel,
      secondaryCtaAction: raw.hero?.secondaryCtaAction ?? base.hero.secondaryCtaAction,
      imageUrl: raw.hero?.imageUrl?.trim() || base.hero.imageUrl,
      imageAlt: raw.hero?.imageAlt ?? base.hero.imageAlt,
      visualMode:
        raw.hero?.visualMode === 'image' ? 'image' : 'latest-mockup',
      mockupThemeId: raw.hero?.mockupThemeId?.trim() || 'latest',
      mockupBadgeLabel: raw.hero?.mockupBadgeLabel ?? base.hero.mockupBadgeLabel,
      mockupPreviewButtonLabel:
        raw.hero?.mockupPreviewButtonLabel ?? base.hero.mockupPreviewButtonLabel,
      showStats: raw.hero?.showStats ?? base.hero.showStats,
      stats: Array.isArray(raw.hero?.stats) && raw.hero.stats.length > 0 ? raw.hero.stats : base.hero.stats,
    },
    catalog: {
      visible: raw.catalog?.visible ?? base.catalog.visible,
      eyebrow: raw.catalog?.eyebrow ?? base.catalog.eyebrow,
      heading: raw.catalog?.heading ?? base.catalog.heading,
      description: raw.catalog?.description ?? base.catalog.description,
      searchPlaceholder: raw.catalog?.searchPlaceholder ?? base.catalog.searchPlaceholder,
      allFilterLabel: raw.catalog?.allFilterLabel ?? base.catalog.allFilterLabel,
      filterCategories:
        Array.isArray(raw.catalog?.filterCategories) && raw.catalog.filterCategories.length > 0
          ? raw.catalog.filterCategories
          : base.catalog.filterCategories,
      defaultBadgeLabel: raw.catalog?.defaultBadgeLabel ?? base.catalog.defaultBadgeLabel,
      previewButtonLabel: raw.catalog?.previewButtonLabel ?? base.catalog.previewButtonLabel,
      orderButtonLabel: raw.catalog?.orderButtonLabel ?? base.catalog.orderButtonLabel,
      emptyMessage: raw.catalog?.emptyMessage ?? base.catalog.emptyMessage,
    },
    pricing: {
      visible: raw.pricing?.visible ?? base.pricing.visible,
      eyebrow: raw.pricing?.eyebrow ?? base.pricing.eyebrow,
      heading: raw.pricing?.heading ?? base.pricing.heading,
      description: raw.pricing?.description ?? base.pricing.description,
      promoNote: raw.pricing?.promoNote ?? base.pricing.promoNote,
      sora: {
        ...base.pricing.sora,
        ...(raw.pricing?.sora ?? {}),
        enabled: raw.pricing?.sora?.enabled ?? base.pricing.sora.enabled ?? true,
        features: Array.isArray(raw.pricing?.sora?.features)
          ? raw.pricing.sora.features
          : base.pricing.sora.features,
      },
      dalkom: {
        ...base.pricing.dalkom,
        ...(raw.pricing?.dalkom ?? {}),
        enabled: raw.pricing?.dalkom?.enabled ?? base.pricing.dalkom.enabled ?? true,
        features: Array.isArray(raw.pricing?.dalkom?.features)
          ? raw.pricing.dalkom.features
          : base.pricing.dalkom.features,
      },
      kintsugi: {
        ...base.pricing.kintsugi,
        ...(raw.pricing?.kintsugi ?? {}),
        enabled: raw.pricing?.kintsugi?.enabled ?? base.pricing.kintsugi.enabled ?? true,
        features: Array.isArray(raw.pricing?.kintsugi?.features)
          ? raw.pricing.kintsugi.features
          : base.pricing.kintsugi.features,
      },
      showComparisonTable: raw.pricing?.showComparisonTable ?? base.pricing.showComparisonTable,
      comparisonFeatureHeading: raw.pricing?.comparisonFeatureHeading ?? base.pricing.comparisonFeatureHeading,
      comparisonHeadingSora: raw.pricing?.comparisonHeadingSora ?? base.pricing.comparisonHeadingSora,
      comparisonHeadingDalkom: raw.pricing?.comparisonHeadingDalkom ?? base.pricing.comparisonHeadingDalkom,
      comparisonHeadingKintSugi: raw.pricing?.comparisonHeadingKintSugi ?? base.pricing.comparisonHeadingKintSugi,
      comparisonRows: (() => {
        const rows = raw.pricing?.comparisonRows;
        const isValid =
          Array.isArray(rows) &&
          rows.every(
            (row): row is ComparisonFeatureRow =>
              typeof row === 'object' &&
              row !== null &&
              typeof row.sora === 'string' &&
              typeof row.dalkom === 'string' &&
              typeof row.kintsugi === 'string'
          );
        if (!isValid) return base.pricing.comparisonRows;
        const isLegacyDefaultSeed =
          rows.length <= 10 &&
          !rows.some((r) => r.label === 'Pilihan Tema Standar') &&
          rows.some(
            (r) =>
              r.label === 'Pilihan Tema' ||
              r.label === 'Masa Aktif' ||
              r.label === 'QR Code Check-in' ||
              r.label === 'Live Streaming & Link Unik'
          );
        return isLegacyDefaultSeed ? base.pricing.comparisonRows : rows;
      })(),
    },
    clientGuide: {
      visible: raw.clientGuide?.visible ?? base.clientGuide!.visible,
      eyebrow: raw.clientGuide?.eyebrow ?? base.clientGuide!.eyebrow,
      heading: raw.clientGuide?.heading ?? base.clientGuide!.heading,
      steps:
        Array.isArray(raw.clientGuide?.steps) && raw.clientGuide.steps.length > 0
          ? raw.clientGuide.steps
          : base.clientGuide!.steps,
      ctaLabel: raw.clientGuide?.ctaLabel ?? base.clientGuide!.ctaLabel,
      helpLabel: raw.clientGuide?.helpLabel ?? base.clientGuide!.helpLabel,
    },
    orderForm: {
      ...base.orderForm!,
      ...(raw.orderForm ?? {}),
      inquiryQuickPrompts:
        Array.isArray(raw.orderForm?.inquiryQuickPrompts) &&
        raw.orderForm.inquiryQuickPrompts.length > 0
          ? raw.orderForm.inquiryQuickPrompts
          : base.orderForm!.inquiryQuickPrompts,
    },
    footer: {
      description: raw.footer?.description ?? base.footer.description,
      copyrightText: raw.footer?.copyrightText ?? base.footer.copyrightText,
      portalLabel: raw.footer?.portalLabel ?? base.footer.portalLabel,
    },
    showFloatingWa: raw.showFloatingWa ?? base.showFloatingWa,
    floatingWaLabel: raw.floatingWaLabel ?? base.floatingWaLabel,
    floatingWaSelectedPrefix:
      raw.floatingWaSelectedPrefix ?? base.floatingWaSelectedPrefix,
    hiddenThemeIds: Array.isArray(raw.hiddenThemeIds)
      ? raw.hiddenThemeIds.filter((id): id is string => typeof id === 'string')
      : (base.hiddenThemeIds ?? []),
  };
}

function hydrateSeedDatabase(): AppDatabase {
  const fresh = structuredClone(SEED_DATABASE);
  fresh.siteContent = mergeSiteContent(fresh.siteContent);
  fresh.invitations = fresh.invitations.map((inv) => ({
    ...inv,
    packageTier: normalizePackageTier(inv.packageTier),
    clientAccessKey:
      typeof inv.clientAccessKey === 'string' && inv.clientAccessKey.trim().length >= 8
        ? inv.clientAccessKey
        : generateClientAccessKey(),
    guestList: Array.isArray(inv.guestList) ? inv.guestList : [],
  }));
  return fresh;
}

export function createInitialDatabase(): AppDatabase {
  return hydrateSeedDatabase();
}

export function loadDatabase(): AppDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return hydrateSeedDatabase();
    }
    const parsed = JSON.parse(raw) as Partial<AppDatabase>;
    if (
      !parsed ||
      !Array.isArray(parsed.themes) ||
      !Array.isArray(parsed.invitations) ||
      !Array.isArray(parsed.rsvps)
    ) {
      return hydrateSeedDatabase();
    }
    let mergedThemes = parsed.themes.length > 0 ? parsed.themes : structuredClone(SEED_DATABASE.themes);
    const savedSchemaVersion = parsed.schemaVersion ?? 1;

    if (savedSchemaVersion < 14) {
      // Replace legacy seed themes with the 6 redesigned core themes while preserving any user-created custom/scratch themes
      const userCreatedThemes = mergedThemes.filter(
        (t) =>
          t &&
          typeof t.id === 'string' &&
          (t.id.startsWith('theme-custom-') ||
            t.id.startsWith('theme-scratch-') ||
            t.id.startsWith('tema-'))
      );
      mergedThemes = syncThemesWithCore([
        ...userCreatedThemes,
        ...structuredClone(SEED_DATABASE.themes),
      ]);
    } else {
      mergedThemes = syncThemesWithCore(mergedThemes);
    }

    const mergedSiteContent = mergeSiteContent(parsed.siteContent);
    if (savedSchemaVersion < 9) {
      mergedSiteContent.pricing = {
        ...mergedSiteContent.pricing,
        comparisonRows: structuredClone(DEFAULT_SITE_CONTENT.pricing.comparisonRows),
      };
    }
    if (savedSchemaVersion < 10) {
      const p = mergedSiteContent.pricing;
      const hasUntouchedLegacySeedPricing =
        p.sora.title === 'Paket Sora' &&
        p.sora.priceLabel === 'Rp 150.000' &&
        p.dalkom.title === 'Paket Dalkom' &&
        p.dalkom.priceLabel === 'Rp 249.000' &&
        (p.kintsugi.title === 'Paket Kintsugi' || p.kintsugi.title === 'Paket KintSugi') &&
        p.kintsugi.priceLabel === 'Rp 399.000';
      if (hasUntouchedLegacySeedPricing) {
        mergedSiteContent.pricing = structuredClone(DEFAULT_SITE_CONTENT.pricing);
      }
      if (
        mergedSiteContent.hero.eyebrow === 'Boutique Digital Wedding Invitation Studio'
      ) {
        mergedSiteContent.hero.eyebrow = DEFAULT_SITE_CONTENT.hero.eyebrow;
      }
    }

    if (savedSchemaVersion < 11) {
      mergedSiteContent.pricing.showComparisonTable = false;
    }

    if (savedSchemaVersion < 13) {
      const p = mergedSiteContent.pricing;
      if (p.kintsugi.title === 'KintSugi') {
        p.kintsugi = {
          ...p.kintsugi,
          title: 'Kintsugi',
          buttonLabel:
            p.kintsugi.buttonLabel === 'Pilih Paket KintSugi'
              ? 'Pilih Paket Kintsugi'
              : p.kintsugi.buttonLabel,
        };
      }
      if (p.comparisonHeadingKintSugi === 'KintSugi') {
        p.comparisonHeadingKintSugi = p.kintsugi.title || 'Kintsugi';
      }
      if (p.description.includes('KintSugi')) {
        p.description = p.description.replaceAll('KintSugi', 'Kintsugi');
      }
      if (p.dalkom.features?.[0]?.includes('Sora') === false) {
        p.dalkom.features = deriveFeaturesFromComparisonRows(p.comparisonRows, 'dalkom');
      }
      if (p.kintsugi.features?.[0]?.includes('Dalkom') === false && p.kintsugi.features?.length) {
        p.kintsugi.features = deriveFeaturesFromComparisonRows(p.comparisonRows, 'kintsugi');
      }
    }

    if (savedSchemaVersion < 14) {
      mergedSiteContent.catalog = {
        ...mergedSiteContent.catalog,
        filterCategories: structuredClone(DEFAULT_SITE_CONTENT.catalog.filterCategories),
        searchPlaceholder: DEFAULT_SITE_CONTENT.catalog.searchPlaceholder,
        description: DEFAULT_SITE_CONTENT.catalog.description,
      };
      if (
        mergedSiteContent.hero.stats?.some((st) => st.value === '50+' && st.label.includes('Adat'))
      ) {
        mergedSiteContent.hero.stats = structuredClone(DEFAULT_SITE_CONTENT.hero.stats);
      }
    }

    if (savedSchemaVersion < 15 && Array.isArray(mergedSiteContent.hero.stats)) {
      mergedSiteContent.hero.stats = mergedSiteContent.hero.stats.map((st) =>
        st.id === 'st-1' && st.value === '6' && st.label.toLowerCase().includes('tema kurasi')
          ? { ...st, value: '9' }
          : st
      );
    }

    const pricingSyncedThemes = syncThemesPricingWithPackages(
      mergedThemes,
      mergedSiteContent.pricing
    );

    return {
      schemaVersion: 15,
      siteContent: mergedSiteContent,
      themes: pricingSyncedThemes,
      invitations: parsed.invitations.map((inv) => {
        const pkg = normalizePackageTier(inv.packageTier);
        const mappedThemeId =
          pricingSyncedThemes.some((t) => t.id === inv.themeId)
            ? inv.themeId
            : resolveCoreThemeId(inv.themeId, pkg);
        return {
          ...inv,
          themeId: mappedThemeId,
          packageTier: pkg,
          clientAccessKey:
            typeof inv.clientAccessKey === 'string' && inv.clientAccessKey.trim().length >= 8
              ? inv.clientAccessKey
              : generateClientAccessKey(),
          guestList: Array.isArray(inv.guestList) ? inv.guestList : [],
        };
      }),
      rsvps: parsed.rsvps,
    };
  } catch {
    return hydrateSeedDatabase();
  }
}

export function saveDatabase(db: AppDatabase): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    return true;
  } catch (err) {
    console.warn('Gagal menyimpan ke localStorage (kemungkinan kuota penuh):', err);
    return false;
  }
}

export function resetDatabase(): AppDatabase {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  return hydrateSeedDatabase();
}

export function validateImportedDatabase(rawText: string): {
  data?: AppDatabase;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText) as Partial<AppDatabase>;
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'Format file JSON tidak valid.' };
    }
    if (!Array.isArray(parsed.invitations) || !Array.isArray(parsed.rsvps)) {
      return { error: 'Struktur JSON harus memiliki array "invitations" dan "rsvps".' };
    }
    const coreThemeIds = new Set(SEED_DATABASE.themes.map((t) => t.id));
    const hasOnlyCoreThemes =
      Array.isArray(parsed.themes) &&
      parsed.themes.length > 0 &&
      parsed.themes.some((t) => coreThemeIds.has(t.id));

    const themes = hasOnlyCoreThemes
      ? syncThemesWithCore(parsed.themes!)
      : syncThemesWithCore([
          ...(Array.isArray(parsed.themes)
            ? parsed.themes.filter(
                (t) =>
                  t &&
                  typeof t.id === 'string' &&
                  (t.id.startsWith('theme-custom-') ||
                    t.id.startsWith('theme-scratch-') ||
                    t.id.startsWith('tema-'))
              )
            : []),
          ...structuredClone(SEED_DATABASE.themes),
        ]);

    // Light integrity check on invitations
    const validInvitations = parsed.invitations
      .filter(
        (item): item is Invitation =>
          Boolean(item && typeof item.slug === 'string' && typeof item.themeId === 'string')
      )
      .map((inv) => ({
        ...inv,
        packageTier: normalizePackageTier(inv.packageTier),
        clientAccessKey:
          typeof inv.clientAccessKey === 'string' && inv.clientAccessKey.trim().length >= 8
            ? inv.clientAccessKey
            : generateClientAccessKey(),
        guestList: Array.isArray(inv.guestList) ? inv.guestList : [],
      }));

    const validRsvps = parsed.rsvps
      .filter(
        (item): item is RsvpEntry =>
          Boolean(item && typeof item.invitationSlug === 'string' && typeof item.guestName === 'string')
      )
      .map((item) => ({
        ...item,
        guestCount: Math.max(0, Number(item.guestCount) || 0),
        message: typeof item.message === 'string' ? item.message : '',
      }));

    return {
      data: {
        schemaVersion: typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 7,
        siteContent: mergeSiteContent(parsed.siteContent),
        themes,
        invitations: validInvitations,
        rsvps: validRsvps,
      },
    };
  } catch {
    return { error: 'Gagal membaca JSON. Pastikan isi file tidak rusak.' };
  }
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function formatIndonesianDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function buildWhatsAppOrderUrl(
  themeName?: string,
  packageName?: string,
  customWhatsapp?: string,
  customStudioName?: string
): string {
  const brand = customStudioName?.trim() || 'YouthCreative';
  const waNumber = normalizePhoneForWhatsApp(customWhatsapp) || BUSINESS_WHATSAPP;
  const parts: string[] = [`Halo ${brand}, saya tertarik memesan undangan digital`];
  if (themeName) {
    parts.push(`tema "${themeName}"`);
  }
  if (packageName) {
    parts.push(`(${packageName})`);
  }
  parts.push('. Boleh minta info pemesanan dan jadwal pengerjaan?');
  const text = parts.join(' ').replace(' .', '.');
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
}

export function buildInvitationUrl(slug: string, guestName?: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const path = `/${encodeURIComponent(slug)}`;
  if (!guestName || !guestName.trim()) {
    return `${origin}${path}`;
  }
  return `${origin}${path}?to=${encodeURIComponent(guestName.trim())}`;
}

export function buildClientDashboardUrl(slug: string, accessKey: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/${encodeURIComponent(slug)}/kelola?key=${encodeURIComponent(accessKey)}`;
}

export function buildGuestWhatsAppUrl(message: string, phone?: string): string {
  const normalizedPhone = normalizePhoneForWhatsApp(phone);
  if (normalizedPhone) {
    return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
  }
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function downloadRsvpsCsv(slug: string, rsvps: RsvpEntry[]): void {
  const headers = ['No', 'Nama Tamu', 'Status Kehadiran', 'Jumlah Tamu', 'Ucapan / Doa', 'Waktu Konfirmasi'];
  const rows = rsvps.map((r, i) => [
    escapeCsvCell(i + 1),
    escapeCsvCell(r.guestName),
    escapeCsvCell(r.status),
    escapeCsvCell(r.guestCount),
    escapeCsvCell(r.message),
    escapeCsvCell(
      Number.isNaN(new Date(r.createdAt).getTime())
        ? r.createdAt
        : new Date(r.createdAt).toLocaleString('id-ID')
    ),
  ]);
  const csvContent = [headers.map((h) => escapeCsvCell(h)).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `daftar-hadir-${slug}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getSafeCalendarRange(invitation: Invitation): { startRaw: string; endRaw: string } {
  const rawDate = /^\d{4}-\d{2}-\d{2}$/.test(invitation.akad.date)
    ? invitation.akad.date.replace(/-/g, '')
    : new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const startHour = /^\d{2}:\d{2}$/.test(invitation.akad.startTime)
    ? invitation.akad.startTime.replace(':', '')
    : '0900';
  const endHour = /^\d{2}:\d{2}$/.test(invitation.resepsi.endTime)
    ? invitation.resepsi.endTime.replace(':', '')
    : '1500';
  return {
    startRaw: `${rawDate}T${startHour}00`,
    endRaw: `${rawDate}T${endHour}00`,
  };
}

export function buildGoogleCalendarUrl(invitation: Invitation): string {
  const { startRaw, endRaw } = getSafeCalendarRange(invitation);
  const title = `Pernikahan ${invitation.groom.nickname} & ${invitation.bride.nickname}`;
  const details = `Undangan pernikahan ${invitation.groom.fullName} & ${invitation.bride.fullName}. Lokasi: ${invitation.akad.venue}, ${invitation.akad.address}.`;
  const location = `${invitation.akad.venue}, ${invitation.akad.address}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startRaw}/${endRaw}`,
    details,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcsCalendar(invitation: Invitation): void {
  const { startRaw, endRaw } = getSafeCalendarRange(invitation);
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//YouthCreative//Wedding Invitation//ID',
    'BEGIN:VEVENT',
    `UID:${invitation.id}@youthcreative.id`,
    `DTSTART:${startRaw}`,
    `DTEND:${endRaw}`,
    `SUMMARY:Pernikahan ${invitation.groom.nickname} & ${invitation.bride.nickname}`,
    `DESCRIPTION:Undangan pernikahan ${invitation.groom.fullName} dan ${invitation.bride.fullName}`,
    `LOCATION:${invitation.akad.venue}, ${invitation.akad.address}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `pernikahan-${invitation.slug}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJsonBackup(db: AppDatabase): void {
  const payload: AppDatabase = {
    ...db,
    exportedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `youthcreative-backup-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function createQrCodePattern(seedText: string): boolean[][] {
  const size = 11;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        grid[r0 + r][c0 + c] = true;
      }
    }
    grid[r0 + 1][c0 + 1] = false;
  };

  drawFinder(0, 0);
  drawFinder(0, size - 3);
  drawFinder(size - 3, 0);

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c >= size - 4;
      const inBottomLeft = r >= size - 4 && c < 4;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      hash ^= (r * 31 + c * 17) >>> 0;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash & 1) === 1;
    }
  }

  return grid;
}
