import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Menu,
  MessageCircle,
  Search,
  X,
} from 'lucide-react';
import { buildWhatsAppOrderUrl, formatRupiah, normalizePhoneForWhatsApp } from '../lib/storage';
import {
  getDefaultPackageName,
  getPackageDisplayNameForSlot,
  resolveActivePackagesFromSiteContent,
  resolvePackageSlot,
  resolveThemePricing,
  type ResolvedPackageItem,
} from '../lib/packages';
import { BUSINESS_WHATSAPP, DEFAULT_PAYMENT_METHODS } from '../data/seed';
import type { HeroCtaAction, Invitation, SiteContent, ThemeCategory, ThemeTemplate } from '../types';
import { ScrollReveal } from './ScrollReveal';
const OrderModal = lazy(() =>
  import('./OrderModal').then((m) => ({ default: m.OrderModal }))
);
import { ResilientImage } from './ResilientImage';
import {
  HeroLatestMockupShowcase,
  resolveHeroMockupTheme,
  resolveThemeInvitation,
  ThemeMockupSpread,
} from './ThemeMockupSpread';
import { getThemeTierKey } from './themes/themeRegistry';
import { PublicHero3DBackdrop, Theme3DTiltCard } from './themes/ThemeMotion3D';

interface ThemeTierCardStyle {
  cardBorder: string;
  cardShadow: string;
  cardHoverBorder: string;
  cardHoverShadow: string;
  cardHoverRing: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  orderBtnClasses: string;
  previewBtnClasses: string;
}

const THEME_TIER_STYLES: Record<'sora' | 'dalkom' | 'kintsugi', ThemeTierCardStyle> = {
  sora: {
    cardBorder: 'border-[#D8E2F0]',
    cardShadow: 'shadow-[0_8px_24px_-6px_rgba(25,45,115,0.07)]',
    cardHoverBorder: 'hover:border-[#6B97E0]',
    cardHoverShadow: 'hover:shadow-[0_20px_42px_-10px_rgba(35,82,196,0.18)]',
    cardHoverRing: 'hover:ring-2 hover:ring-[#3B82F6]/20',
    badgeBg: 'bg-[#EEF4FD]',
    badgeText: 'text-[#1E4D9C]',
    badgeBorder: 'border-[#CADBFA]',
    orderBtnClasses: 'yc-brand-btn text-white',
    previewBtnClasses: 'border-[#DCE5F4] bg-white text-[#0F1B3D] hover:bg-[#EEF4FD] hover:border-[#6B97E0]/50',
  },
  dalkom: {
    cardBorder: 'border-[#E8DDD1]',
    cardShadow: 'shadow-[0_8px_24px_-6px_rgba(82,48,32,0.08)]',
    cardHoverBorder: 'hover:border-[#B86B49]',
    cardHoverShadow: 'hover:shadow-[0_20px_42px_-10px_rgba(128,68,44,0.18)]',
    cardHoverRing: 'hover:ring-2 hover:ring-[#B86B49]/20',
    badgeBg: 'bg-[#FAF2EC]',
    badgeText: 'text-[#8F3E22]',
    badgeBorder: 'border-[#E8CDBF]',
    orderBtnClasses: 'bg-gradient-to-r from-[#9D4329] to-[#BA5A3D] text-white hover:brightness-105 shadow-[0_2px_8px_rgba(157,67,41,0.22)]',
    previewBtnClasses: 'border-[#E8DDD1] bg-white text-[#361F17] hover:bg-[#FAF2EC] hover:border-[#B86B49]/50',
  },
  kintsugi: {
    cardBorder: 'border-[#D4AF37]/45',
    cardShadow: 'shadow-[0_8px_26px_-6px_rgba(20,16,8,0.12),0_0_12px_-4px_rgba(212,175,55,0.12)]',
    cardHoverBorder: 'hover:border-[#D4AF37]',
    cardHoverShadow: 'hover:shadow-[0_22px_44px_-10px_rgba(20,16,8,0.22),0_0_24px_-2px_rgba(212,175,55,0.30)]',
    cardHoverRing: 'hover:ring-2 hover:ring-[#D4AF37]/35',
    badgeBg: 'bg-[#FAF6EC]',
    badgeText: 'text-[#7A5B18]',
    badgeBorder: 'border-[#DFC379]',
    orderBtnClasses: 'bg-gradient-to-r from-[#241C10] via-[#1A140B] to-[#120E08] text-[#FCE7A6] border border-[#D4AF37]/65 hover:border-[#D4AF37] shadow-[0_2px_10px_rgba(0,0,0,0.35)]',
    previewBtnClasses: 'border-[#DFC379]/70 bg-white text-[#2B2010] hover:bg-[#FAF6EC] hover:border-[#D4AF37]',
  },
};

interface LandingPageProps {
  siteContent: SiteContent;
  themes: ThemeTemplate[];
  invitations: Invitation[];
  selectedThemeName: string | null;
  hiddenThemeNames?: string[];
  initialSection?: 'katalog' | 'harga';
  onSelectThemeName: (name: string) => void;
  onOpenPreview: (theme: ThemeTemplate, guestName?: string) => void;
  onNavigateInvitation: (slug: string, guestName?: string) => void;
  onNavigateClientPortal?: () => void;
}

const DEFAULT_FILTER_CATEGORIES: ThemeCategory[] = ['Sora', 'Dalkom', 'Kintsugi'];

export const LandingPage: React.FC<LandingPageProps> = ({
  siteContent,
  themes,
  invitations,
  selectedThemeName,
  hiddenThemeNames = [],
  initialSection,
  onSelectThemeName,
  onOpenPreview,
  onNavigateInvitation,
  onNavigateClientPortal,
}) => {
  const [activeCategory, setActiveCategory] = useState<'Semua' | ThemeCategory>('Semua');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const heroEyebrowRef = useRef<HTMLParagraphElement | null>(null);
  const heroTitleRef = useRef<HTMLHeadingElement | null>(null);
  const heroVisualRef = useRef<HTMLDivElement | null>(null);

  const activePackages = useMemo(
    () => resolveActivePackagesFromSiteContent(siteContent.pricing),
    [siteContent.pricing]
  );
  const defaultPackageName = useMemo(
    () => getDefaultPackageName(siteContent.pricing),
    [siteContent.pricing]
  );

  // Order modal & pricing feature expansion state
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderModalTheme, setOrderModalTheme] = useState(selectedThemeName ?? themes[0]?.name ?? 'Sora Minimal');
  const [orderModalPackage, setOrderModalPackage] = useState(defaultPackageName);
  const [orderModalSource, setOrderModalSource] = useState<'theme' | 'pricing'>('theme');
  const [expandedPricingCards, setExpandedPricingCards] = useState<Record<string, boolean>>({});

  const resolvePackageNameForTheme = (themeName: string): string => {
    const matchedTheme = themes.find(
      (t) => t.name.trim().toLowerCase() === themeName.trim().toLowerCase()
    );
    const tierKey = matchedTheme
      ? getThemeTierKey(matchedTheme)
      : resolvePackageSlot(themeName, siteContent.pricing);
    const tierPkg = getPackageDisplayNameForSlot(tierKey, siteContent.pricing);
    return tierPkg.active ? tierPkg.name : defaultPackageName;
  };

  const openOrderModalForTheme = (themeName?: string | null) => {
    const targetThemeName = themeName ?? selectedThemeName ?? themes[0]?.name ?? 'Sora Minimal';
    setOrderModalTheme(targetThemeName);
    setOrderModalPackage(resolvePackageNameForTheme(targetThemeName));
    setOrderModalSource('theme');
    setOrderModalOpen(true);
  };

  const openOrderModalForPackage = (pkg: ResolvedPackageItem) => {
    const matchingThemeForSlot = themes.find((t) => getThemeTierKey(t) === pkg.slot);
    setOrderModalTheme(
      selectedThemeName ?? matchingThemeForSlot?.name ?? themes[0]?.name ?? 'Sora Minimal'
    );
    setOrderModalPackage(pkg.name);
    setOrderModalSource('pricing');
    setOrderModalOpen(true);
  };

  useEffect(() => {
    if (initialSection) {
      window.setTimeout(() => {
        document.getElementById(initialSection)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }
  }, [initialSection]);

  useEffect(() => {
    setLogoImgFailed(false);
  }, [siteContent.studioLogoUrl]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    setPrefersReducedMotion(media.matches);
    const handler = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    media.addEventListener?.('change', handler);
    return () => media.removeEventListener?.('change', handler);
  }, []);

  useEffect(() => {
    let rafId: number | null = null;
    let lastScrolled = false;

    const updateMetrics = () => {
      rafId = null;
      const top = window.scrollY || document.documentElement.scrollTop;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, top / maxScroll));

      const isScrolled = top > 24;
      if (isScrolled !== lastScrolled && headerRef.current) {
        lastScrolled = isScrolled;
        headerRef.current.dataset.scrolled = isScrolled ? 'true' : 'false';
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
        progressBarRef.current.style.opacity = progress > 0.008 ? '0.9' : '0';
      }

      const depth = prefersReducedMotion ? 0 : Math.min(1, top / 600);
      if (heroEyebrowRef.current) {
        heroEyebrowRef.current.style.transform = `translate3d(0, ${(-depth * 16).toFixed(2)}px, 0)`;
      }
      if (heroTitleRef.current) {
        heroTitleRef.current.style.transform = `translate3d(0, ${(-depth * 8).toFixed(2)}px, 0)`;
      }
      if (heroVisualRef.current) {
        heroVisualRef.current.style.transform = `translate3d(0, ${(depth * 14).toFixed(2)}px, 0) scale(${(1 - depth * 0.015).toFixed(4)})`;
      }
    };

    const handleScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateMetrics);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    updateMetrics();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const featuredSlug =
    siteContent.featuredInvitationSlug &&
    invitations.some((inv) => inv.slug === siteContent.featuredInvitationSlug)
      ? siteContent.featuredInvitationSlug
      : (invitations[0]?.slug ?? 'dimas-nadia');
  const resolvedHeroTheme = resolveHeroMockupTheme(themes, siteContent.hero.mockupThemeId);
  const resolvedHeroInvitation = resolveThemeInvitation(resolvedHeroTheme, invitations);

  const activeFilterOptions = useMemo<Array<'Semua' | ThemeCategory>>(() => {
    const cats =
      Array.isArray(siteContent.catalog.filterCategories) && siteContent.catalog.filterCategories.length > 0
        ? siteContent.catalog.filterCategories
        : DEFAULT_FILTER_CATEGORIES;
    return ['Semua', ...cats];
  }, [siteContent.catalog.filterCategories]);

  useEffect(() => {
    if (activeCategory !== 'Semua' && !activeFilterOptions.includes(activeCategory)) {
      setActiveCategory('Semua');
    }
  }, [activeCategory, activeFilterOptions]);

  const filteredThemes = useMemo(() => {
    const hiddenSet = new Set(hiddenThemeNames.map((n) => n.toLowerCase()));
    return themes.filter((t) => {
      if (hiddenSet.has(t.name.toLowerCase())) return false;
      const matchCat = activeCategory === 'Semua' || t.category === activeCategory;
      const matchSearch =
        !catalogSearch.trim() ||
        t.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
        t.category.toLowerCase().includes(catalogSearch.toLowerCase()) ||
        (t.regionLabel ?? '').toLowerCase().includes(catalogSearch.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [themes, hiddenThemeNames, activeCategory, catalogSearch]);

  const themeStyle = {
    '--yc-bg': '#F8FAFC',
    '--yc-alt': '#EEF3FB',
    '--yc-surface': '#FFFFFF',
    '--yc-text': '#0F1B3D',
    '--yc-muted': '#52607D',
    '--yc-accent': '#192D73',
    '--yc-highlight': '#2352C4',
  } as React.CSSProperties;

  const waDirectUrl = buildWhatsAppOrderUrl(
    selectedThemeName ?? themes[0]?.name ?? 'Undangan Digital',
    undefined,
    siteContent.whatsappNumber,
    siteContent.studioName
  );

  const normalizedAdminWa =
    normalizePhoneForWhatsApp(siteContent.whatsappNumber) || BUSINESS_WHATSAPP;
  const waAccessHelpUrl = `https://wa.me/${normalizedAdminWa}?text=${encodeURIComponent(
    `Halo Admin ${siteContent.studioName}, saya sudah memesan undangan tetapi lupa tautan / belum mendapatkan akses Client Portal.`
  )}`;

  const runHeroAction = (action: HeroCtaAction | undefined) => {
    switch (action) {
      case 'harga':
        scrollToSection('harga');
        break;
      case 'demo':
        onNavigateInvitation(featuredSlug);
        break;
      case 'order':
        openOrderModalForTheme(selectedThemeName);
        break;
      case 'katalog':
      default:
        scrollToSection('katalog');
        break;
    }
  };

  return (
    <div
      style={themeStyle}
      className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F1B3D] flex flex-col selection:bg-[#2352C4]/20 relative overflow-x-clip"
    >
      {/* Optional Top Promo Announcement Bar */}
      {siteContent.promoBanner?.enabled && siteContent.promoBanner.text?.trim() && (
        <div className="bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white border-b border-white/15 px-3 sm:px-6 py-2">
          <div className="max-w-[1380px] mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs">
            {siteContent.promoBanner.badge?.trim() && (
              <span className="px-2 py-0.5 rounded bg-white/18 border border-white/25 font-mono-data text-[10px] font-semibold tracking-wider uppercase">
                {siteContent.promoBanner.badge}
              </span>
            )}
            <span className="font-medium text-white/95">{siteContent.promoBanner.text}</span>
            {siteContent.promoBanner.ctaLabel?.trim() && (
              siteContent.promoBanner.ctaAction === 'whatsapp' ? (
                <a
                  href={waDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 underline underline-offset-4 decoration-white/60 hover:decoration-white font-semibold whitespace-nowrap"
                >
                  {siteContent.promoBanner.ctaLabel}
                  <ArrowRight className="w-3 h-3" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => runHeroAction(siteContent.promoBanner?.ctaAction ?? 'harga')}
                  className="inline-flex items-center gap-1 underline underline-offset-4 decoration-white/60 hover:decoration-white font-semibold whitespace-nowrap cursor-pointer"
                >
                  {siteContent.promoBanner.ctaLabel}
                  <ArrowRight className="w-3 h-3" />
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Navbar — Floating Glass Editorial Bar */}
      <header
        ref={headerRef}
        data-scrolled="false"
        className="group/nav sticky top-0 z-40 px-3 sm:px-6 lg:px-8 pt-2 sm:pt-2.5 pointer-events-none animate-slide-down"
      >
        <div className="pointer-events-auto relative max-w-[1380px] w-full mx-auto rounded-2xl border border-[#DCE5F4]/90 bg-white/80 backdrop-blur-md ring-1 ring-inset ring-white/80 shadow-[0_8px_28px_-10px_rgba(25,45,115,0.12),0_2px_6px_-1px_rgba(25,45,115,0.05)] transition-[background-color,border-color,box-shadow] duration-300 group-data-[scrolled=true]/nav:bg-white/90 group-data-[scrolled=true]/nav:border-[#2352C4]/25 group-data-[scrolled=true]/nav:shadow-[0_14px_34px_-12px_rgba(25,45,115,0.18),0_4px_10px_-2px_rgba(35,82,196,0.08)] overflow-hidden">
        <div className="w-full px-4 sm:px-6 lg:px-7 h-14 sm:h-[60px] flex items-center justify-between gap-5">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="group flex items-center gap-3 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            {siteContent.studioLogoUrl?.trim() && !logoImgFailed ? (
              <img
                src={siteContent.studioLogoUrl.trim()}
                alt={`Logo ${siteContent.studioName}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgFailed(true)}
                className="h-8 w-auto max-w-[84px] object-contain shrink-0"
              />
            ) : null}
            <div className="flex flex-col leading-none">
              <span className="font-display text-xl sm:text-2xl font-medium tracking-tight text-[var(--yc-text)]">
                {siteContent.studioName}
              </span>
              {siteContent.navTagline?.trim() && (
                <span className="text-[10px] tracking-[0.08em] text-[var(--yc-muted)] mt-0.5 truncate max-w-[200px]">
                  {siteContent.navTagline}
                </span>
              )}
            </div>
          </button>

          {/* Zone 2: Public Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#52607D]">
            {siteContent.catalog.visible !== false && (
              <button
                type="button"
                onClick={() => scrollToSection('katalog')}
                className="hover:text-[#192D73] hover:underline decoration-[#2352C4]/50 underline-offset-4 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {siteContent.nav.catalogLabel}
              </button>
            )}
            {siteContent.pricing.visible !== false && (
              <button
                type="button"
                onClick={() => scrollToSection('harga')}
                className="hover:text-[#192D73] hover:underline decoration-[#2352C4]/50 underline-offset-4 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {siteContent.nav.pricingLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateInvitation(featuredSlug)}
              className="hover:text-[#192D73] hover:underline decoration-[#2352C4]/50 underline-offset-4 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {siteContent.nav.demoLabel}
            </button>
          </nav>

          {/* Zone 3: Subtle Client Portal link + Primary CTA */}
          <div className="flex items-center gap-4 shrink-0">
            <a
              href="/client-admin"
              onClick={(e) => {
                if (onNavigateClientPortal && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onNavigateClientPortal();
                }
              }}
              className="hidden sm:inline-flex items-center text-xs font-medium tracking-wide text-[#52607D] hover:text-[#192D73] transition-colors duration-200 whitespace-nowrap shrink-0"
            >
              {siteContent.nav.portalLabel || 'Portal Klien'}
            </a>
            <button
              type="button"
              onClick={() => openOrderModalForTheme(selectedThemeName)}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg yc-brand-btn text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {siteContent.nav.ctaLabel}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-[#0F1B3D] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#DCE5F4] bg-white/95 backdrop-blur-md px-5 py-1.5 flex flex-col divide-y divide-[#EEF3FB] animate-fade-in">
            {siteContent.catalog.visible !== false && (
              <button
                type="button"
                onClick={() => scrollToSection('katalog')}
                className="text-left py-2.5 text-sm font-medium text-[#0F1B3D] cursor-pointer"
              >
                {siteContent.nav.catalogLabel}
              </button>
            )}
            {siteContent.pricing.visible !== false && (
              <button
                type="button"
                onClick={() => scrollToSection('harga')}
                className="text-left py-2.5 text-sm font-medium text-[#0F1B3D] cursor-pointer"
              >
                {siteContent.nav.pricingLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigateInvitation(featuredSlug);
              }}
              className="text-left py-2.5 text-sm font-medium text-[#0F1B3D] cursor-pointer"
            >
              {siteContent.nav.demoLabel}
            </button>
            <a
              href="/client-admin"
              onClick={(e) => {
                if (onNavigateClientPortal && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  onNavigateClientPortal();
                }
              }}
              className="text-left py-2.5 text-sm text-[#52607D] hover:text-[#192D73]"
            >
              {siteContent.nav.portalLabel || 'Portal Klien'}
            </a>
            <div className="pt-2.5 pb-1.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openOrderModalForTheme(selectedThemeName);
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl yc-brand-btn text-xs font-semibold cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {siteContent.nav.ctaLabel}
              </button>
            </div>
          </div>
        )}

        {/* Scroll reading progress hairline */}
        <div
          ref={progressBarRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left"
          style={{
            background: 'linear-gradient(90deg, #192D73 0%, #2352C4 100%)',
            transform: 'scaleX(0)',
            opacity: 0,
            transition: 'opacity 220ms ease',
          }}
        />
        </div>
      </header>

      {/* Hero Section — Ambient Navy/Cobalt Depth */}
      <section className="relative overflow-hidden yc-hero-ambient border-b border-[#DCE5F4]">
        <PublicHero3DBackdrop reducedMotion={prefersReducedMotion} />
        <div className="relative z-10 max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 lg:pt-8 lg:pb-11">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col justify-center space-y-4 animate-hero-left">
              <p
                ref={heroEyebrowRef}
                className="text-xs font-mono-data tracking-[0.22em] uppercase text-[#2352C4]"
              >
                {siteContent.hero.eyebrow}
              </p>

              <h1
                ref={heroTitleRef}
                className="font-display text-4xl sm:text-5xl lg:text-[52px] font-normal leading-[1.06] tracking-[-0.02em] text-[#0F1B3D]"
                style={{ textWrap: 'balance' }}
              >
                {siteContent.hero.headline}
              </h1>

              <p className="text-sm sm:text-base text-[#52607D] leading-relaxed max-w-lg">
                {siteContent.hero.subheadline}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {siteContent.hero.primaryCtaAction === 'whatsapp' ? (
                  <a
                    href={waDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg yc-brand-btn text-sm font-medium whitespace-nowrap"
                  >
                    {siteContent.hero.primaryCtaLabel}
                    <ArrowRight className="w-4 h-4" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => runHeroAction(siteContent.hero.primaryCtaAction ?? 'katalog')}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg yc-brand-btn text-sm font-medium whitespace-nowrap cursor-pointer"
                  >
                    {siteContent.hero.primaryCtaLabel}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {siteContent.hero.secondaryCtaAction === 'whatsapp' ? (
                  <a
                    href={waDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-[#DCE5F4] bg-white/90 text-[#0F1B3D] text-sm font-medium hover:bg-[#EEF3FB] hover:border-[#2352C4]/40 transition-all duration-200 whitespace-nowrap shadow-[0_2px_10px_-2px_rgba(25,45,115,0.06)]"
                  >
                    {siteContent.hero.secondaryCtaLabel}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => runHeroAction(siteContent.hero.secondaryCtaAction ?? 'demo')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-[#DCE5F4] bg-white/90 text-[#0F1B3D] text-sm font-medium hover:bg-[#EEF3FB] hover:border-[#2352C4]/40 transition-all duration-200 whitespace-nowrap cursor-pointer shadow-[0_2px_10px_-2px_rgba(25,45,115,0.06)]"
                  >
                    {siteContent.hero.secondaryCtaLabel}
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 animate-hero-right" style={{ perspective: '1400px' }}>
              <div
                ref={heroVisualRef}
                className="w-full yc-3d-hero-breathe"
              >
                <Theme3DTiltCard
                  accent="#2352C4"
                  maxTilt={7}
                  gentle
                  className="rounded-2xl"
                >
                <div className="w-full h-[270px] sm:h-[360px] lg:h-[420px] rounded-2xl overflow-hidden border border-[#DCE5F4] bg-[#EEF3FB] shadow-[0_22px_52px_-12px_rgba(25,45,115,0.22)]">
                  {siteContent.hero.visualMode === 'image' ? (
                    <ResilientImage
                      src={siteContent.hero.imageUrl}
                      alt={siteContent.hero.imageAlt}
                      loading="eager"
                      className="w-full h-full object-cover"
                      fallbackLabel={siteContent.studioName}
                    />
                  ) : (
                    resolvedHeroTheme &&
                    resolvedHeroInvitation && (
                      <HeroLatestMockupShowcase
                        theme={resolvedHeroTheme}
                        invitation={resolvedHeroInvitation}
                        badgeLabel={siteContent.hero.mockupBadgeLabel}
                        previewButtonLabel={siteContent.hero.mockupPreviewButtonLabel}
                        onOpenPreview={() => onOpenPreview(resolvedHeroTheme)}
                      />
                    )
                  )}
                </div>
                </Theme3DTiltCard>
              </div>
            </div>
          </div>

          {siteContent.hero.showStats !== false && siteContent.hero.stats.length > 0 && (
            <div className="mt-6 pt-5 border-t border-[#DCE5F4]/80 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {siteContent.hero.stats.map((stat, idx) => (
                <ScrollReveal
                  key={`${stat.label}-${idx}`}
                  variant={idx === 0 ? 'fade-left' : idx === 3 ? 'fade-right' : 'fade-up'}
                  delay={idx * 100}
                  duration={780}
                  distance={44}
                  bidirectional
                >
                  <Theme3DTiltCard accent="#2352C4" maxTilt={8} gentle className="h-full rounded-xl">
                  <div className="group relative h-full rounded-xl yc-elevated-card yc-elevated-card-interactive px-4 py-3 sm:px-5 sm:py-3.5 bg-gradient-to-b from-white to-[#F4F7FC]">
                    <span
                      aria-hidden="true"
                      className="block h-[2.5px] w-7 rounded-full bg-gradient-to-r from-[#192D73] to-[#2352C4] mb-2 transition-all duration-200 group-hover:w-10"
                    />
                    <p className="font-display text-2xl sm:text-[28px] leading-none font-semibold tracking-[-0.02em] text-[#0F1B3D] tabular-nums">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs leading-snug text-[#52607D]">
                      {stat.label}
                    </p>
                  </div>
                  </Theme3DTiltCard>
                </ScrollReveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Theme Catalog Section */}
      {siteContent.catalog.visible !== false && (
      <section id="katalog" className="scroll-mt-24 overflow-x-clip border-t border-[#DCE5F4] bg-[#EEF3FB]/70">
        <div className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-9 lg:py-12 space-y-5">
          <ScrollReveal variant="fade-down" duration={820} distance={42} bidirectional>
            <div className="relative overflow-hidden rounded-2xl border border-[#DCE5F4] bg-gradient-to-br from-white via-white to-[#EEF3FB]/75 p-5 sm:p-6 lg:p-7 shadow-[0_16px_38px_-14px_rgba(25,45,115,0.13),0_4px_12px_-4px_rgba(35,82,196,0.07)] ring-1 ring-inset ring-white/90">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[#2352C4]/[0.05] blur-2xl"
              />
              <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <p className="text-xs font-mono-data uppercase tracking-[0.22em] text-[#2352C4] font-semibold">
                    {siteContent.catalog.eyebrow || 'Katalog Pilihan'}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#0F1B3D]">
                    {siteContent.catalog.heading}
                  </h2>
                  <p className="text-sm text-[#52607D] leading-relaxed">
                    {siteContent.catalog.description}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#52607D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder={siteContent.catalog.searchPlaceholder || 'Cari tema, gaya, adat...'}
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#DCE5F4] bg-[#F8FAFC] text-xs text-[#0F1B3D] placeholder-[#52607D]/65 transition-all focus:outline-none focus:bg-white focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 shadow-xs"
                    />
                  </div>

                  <div
                    className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF3FB]/90 border border-[#DCE5F4] self-start sm:self-auto overflow-x-auto overscroll-x-contain max-w-full"
                    role="tablist"
                  >
                    {activeFilterOptions.map((cat) => {
                      const active = activeCategory === cat;
                      const displayLabel =
                        cat === 'Semua' ? siteContent.catalog.allFilterLabel || 'Semua' : cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveCategory(cat)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white shadow-[0_3px_10px_-2px_rgba(25,45,115,0.3)]'
                              : 'text-[#52607D] hover:text-[#0F1B3D] hover:bg-white/80'
                          }`}
                        >
                          {displayLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {filteredThemes.length === 0 ? (
            <div className="py-10 text-center rounded-xl yc-elevated-card">
              <p className="text-sm text-[#52607D]">
                {siteContent.catalog.emptyMessage ||
                  'Tidak ada tema yang cocok dengan pencarian atau kategori ini.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6 items-stretch">
              {filteredThemes.map((theme, idx) => {
                const isSelected = Boolean(selectedThemeName && selectedThemeName === theme.name);
                const themePricing = resolveThemePricing(theme, siteContent.pricing);
                const autoBadge =
                  theme.customDesign?.badgeLabel?.trim() ||
                  (themePricing.hasPromo
                    ? `Promo ${themePricing.discountPercent}%`
                    : siteContent.catalog.defaultBadgeLabel ?? 'Baru');

                const tierKey = getThemeTierKey(theme);
                const isJawa =
                  theme.id?.includes('jawa') ||
                  theme.regionLabel?.toLowerCase().includes('jawa') ||
                  theme.name?.toLowerCase().includes('pendopo') ||
                  theme.name?.toLowerCase().includes('joglo') ||
                  theme.name?.toLowerCase().includes('keraton') ||
                  theme.adatRegion === 'jawa';

                const tierStyle = THEME_TIER_STYLES[tierKey];
                const tierDisplayName =
                  theme.category || (tierKey === 'kintsugi' ? 'Kintsugi' : tierKey === 'dalkom' ? 'Dalkom' : 'Sora');

                return (
                  <ScrollReveal
                    key={theme.id}
                    variant={idx % 3 === 0 ? 'fade-left' : idx % 3 === 1 ? 'fade-up' : 'fade-right'}
                    delay={(idx % 3) * 110}
                    duration={820}
                    distance={48}
                    bidirectional
                    className="h-full"
                  >
                    <article
                      className={`group flex flex-col justify-between w-full h-full rounded-2xl bg-white p-3 sm:p-3.5 transition-all duration-300 ease-out border ${
                        isSelected
                          ? 'border-[#2352C4] ring-2 ring-[#2352C4]/30 shadow-[0_16px_36px_-8px_rgba(25,45,115,0.25)]'
                          : `${tierStyle.cardBorder} ${tierStyle.cardShadow} ${tierStyle.cardHoverBorder} ${tierStyle.cardHoverShadow} ${tierStyle.cardHoverRing}`
                      }`}
                    >
                      {/* Top: 3D Mockup Stage */}
                      <ThemeMockupSpread
                        theme={theme}
                        invitation={resolveThemeInvitation(theme, invitations)}
                        badgeLabel={autoBadge}
                        isActive={isSelected}
                        variantIndex={idx}
                        onOpenPreview={() => {
                          onSelectThemeName(theme.name);
                          onOpenPreview(theme);
                        }}
                      />

                      {/* Bottom: Structured Info & Fixed-Size Action Row */}
                      <div className="flex flex-col gap-2 pt-3">
                        {/* Line 1: Title & Badges */}
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <h3 className="font-display text-base sm:text-lg font-semibold tracking-[-0.01em] text-[#0F1B3D] truncate">
                            {theme.name}
                          </h3>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isJawa && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#8F5E34]/10 text-[#6F4624] border border-[#8F5E34]/25">
                                Adat Jawa
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold border ${tierStyle.badgeBg} ${tierStyle.badgeText} ${tierStyle.badgeBorder}`}
                            >
                              {tierDisplayName}
                            </span>
                          </div>
                        </div>

                        {/* Line 2: Pricing details (Single-line, robust, no wrapping collision) */}
                        <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                          <div className="flex items-baseline gap-1.5 min-w-0">
                            <span className="font-bold text-sm sm:text-base text-[#192D73]">
                              {formatRupiah(themePricing.basic.finalPrice)}
                            </span>
                            {themePricing.hasPromo && (
                              <span className="line-through text-[#52607D]/65 text-[11px] sm:text-xs">
                                {formatRupiah(themePricing.basic.normalPrice)}
                              </span>
                            )}
                          </div>
                          {themePricing.hasPromo && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200/60 shrink-0">
                              Hemat {themePricing.discountPercent}%
                            </span>
                          )}
                        </div>

                        {/* Line 3: Symmetrical, uniformly-sized Action Buttons */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectThemeName(theme.name);
                              onOpenPreview(theme);
                            }}
                            className={`h-9 w-full inline-flex items-center justify-center rounded-lg border text-xs font-medium transition-all duration-200 whitespace-nowrap cursor-pointer shadow-sm ${tierStyle.previewBtnClasses}`}
                            title={`Live Preview tema ${theme.name}`}
                          >
                            {siteContent.catalog.previewButtonLabel || 'Preview'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectThemeName(theme.name);
                              openOrderModalForTheme(theme.name);
                            }}
                            className={`h-9 w-full inline-flex items-center justify-center rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer shadow-sm transition-all duration-200 ${tierStyle.orderBtnClasses}`}
                          >
                            {siteContent.catalog.orderButtonLabel || 'Pesan Tema'}
                          </button>
                        </div>
                      </div>
                    </article>
                  </ScrollReveal>
                );
              })}
            </div>
          )}
        </div>
      </section>
      )}

      {/* Pricing Section — Driven Live by siteContent.pricing */}
      {siteContent.pricing.visible !== false && activePackages.length > 0 && (
      <section id="harga" className="scroll-mt-24 overflow-x-clip border-t border-[#DCE5F4] bg-[#F8FAFC]">
        <div className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-9 lg:py-12">
          <ScrollReveal variant="fade-down" duration={820} distance={42} bidirectional>
            <div className="relative overflow-hidden rounded-2xl border border-[#DCE5F4] bg-gradient-to-br from-white via-white to-[#EEF3FB]/75 p-5 sm:p-6 lg:p-7 mb-6 lg:mb-8 shadow-[0_16px_38px_-14px_rgba(25,45,115,0.13),0_4px_12px_-4px_rgba(35,82,196,0.07)] ring-1 ring-inset ring-white/90">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[#2352C4]/[0.05] blur-2xl"
              />
              <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <p className="text-xs font-mono-data uppercase tracking-[0.22em] text-[#2352C4] font-semibold">
                    {siteContent.pricing.eyebrow || 'Pilihan Paket Undangan'}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#0F1B3D]">
                    {siteContent.pricing.heading}
                  </h2>
                  <p className="text-sm text-[#52607D] leading-relaxed">
                    {siteContent.pricing.description}
                  </p>
                </div>
                {siteContent.pricing.promoNote?.trim() && (
                  <div className="shrink-0">
                    <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#EEF3FB] border border-[#2352C4]/25 text-xs font-semibold text-[#192D73] shadow-xs">
                      {siteContent.pricing.promoNote}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </ScrollReveal>

          <div
            className={`grid gap-4 lg:gap-6 mx-auto items-start ${
              activePackages.length === 1
                ? 'grid-cols-1 max-w-md'
                : activePackages.length === 2
                ? 'grid-cols-1 md:grid-cols-2 max-w-4xl'
                : 'grid-cols-1 lg:grid-cols-3 w-full'
            }`}
          >
            {activePackages.map((pkg, idx) => {
              const displayBadge = pkg.badge.trim();
              const displayNormalPrice = pkg.normalPriceLabel.trim();
              const PREVIEW_LIMIT = 5;
              const isExpanded = Boolean(expandedPricingCards[pkg.slot]);
              const initialFeatures = pkg.features.slice(0, PREVIEW_LIMIT);
              const extraFeatures = pkg.features.slice(PREVIEW_LIMIT);
              const hasExtraFeatures = extraFeatures.length > 0;

              return (
                <ScrollReveal
                  key={pkg.slot}
                  variant={idx === 0 ? 'fade-left' : idx === 2 ? 'fade-right' : 'zoom-soft'}
                  delay={idx * 120}
                  duration={850}
                  distance={54}
                  bidirectional
                >
                  <Theme3DTiltCard
                    accent={pkg.isDarkLuxury ? '#89B0FF' : '#2352C4'}
                    maxTilt={6}
                    gentle
                    isDark={pkg.isDarkLuxury}
                    className="rounded-2xl"
                  >
                  <div
                    className={`rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5 transition-all duration-200 relative ${
                      pkg.isDarkLuxury
                        ? 'bg-gradient-to-b from-[#0F1B3D] to-[#192D73] text-white border border-[#2352C4]/35 shadow-[0_18px_40px_-8px_rgba(15,27,61,0.38)]'
                        : pkg.isBestSeller
                        ? 'bg-gradient-to-b from-white to-[#EEF3FB] text-[#0F1B3D] border border-[#2352C4]/45 shadow-[0_14px_34px_-6px_rgba(35,82,196,0.18)]'
                        : 'yc-elevated-card yc-elevated-card-interactive text-[#0F1B3D]'
                    }`}
                  >
                    {/* Top Package Details */}
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs h-7">
                          <span
                            className={`font-mono-data tracking-wider truncate ${
                              pkg.isDarkLuxury ? 'text-[#9DBBF8]' : 'text-[#2352C4]'
                            }`}
                          >
                            {pkg.eyebrow}
                          </span>
                          {displayBadge && (
                            <span
                              className={`px-2 py-0.5 rounded-md font-semibold tracking-wide whitespace-nowrap shrink-0 ${
                                pkg.isDarkLuxury
                                  ? 'bg-white/12 text-[#DCE8FF] border border-white/15'
                                  : 'bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white'
                              }`}
                            >
                              {displayBadge}
                            </span>
                          )}
                        </div>

                        <h3 className="font-display text-3xl font-medium tracking-[-0.02em] leading-tight">
                          {pkg.name}
                        </h3>

                        <div className="pt-1 space-y-1 tabular-nums min-h-[62px]">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-mono-data text-2xl xl:text-[28px] font-semibold tracking-tight whitespace-nowrap">
                              {pkg.priceLabel}
                            </span>
                            {displayNormalPrice && (
                              <span
                                className={`font-mono-data text-xs line-through whitespace-nowrap ${
                                  pkg.isDarkLuxury ? 'text-[#95A7CB]' : 'text-[#52607D]/65'
                                }`}
                              >
                                {displayNormalPrice}
                              </span>
                            )}
                            {pkg.hasPromo && pkg.discountPercent > 0 && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wide whitespace-nowrap ${
                                  pkg.isDarkLuxury
                                    ? 'bg-white/15 text-[#DCE8FF]'
                                    : 'bg-[#EEF3FB] text-[#2352C4] border border-[#2352C4]/20'
                                }`}
                              >
                                -{pkg.discountPercent}%
                              </span>
                            )}
                          </div>
                          {pkg.hasPromo && pkg.savings > 0 && (
                            <p
                              className={`text-[11px] font-medium leading-tight ${
                                pkg.isDarkLuxury ? 'text-[#9DBBF8]' : 'text-[#2352C4]'
                              }`}
                            >
                              Hemat {formatRupiah(pkg.savings)}
                            </p>
                          )}
                        </div>
                      </div>

                      <p
                        className={`text-sm leading-[22px] min-h-[46px] ${
                          pkg.isDarkLuxury ? 'text-[#CBD7F0]' : 'text-[#52607D]'
                        }`}
                      >
                        {pkg.description}
                      </p>

                      <div
                        className={`border-t pt-3.5 space-y-2.5 ${
                          pkg.isDarkLuxury ? 'border-white/15' : 'border-[#DCE5F4]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 h-5">
                          <span
                            className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${
                              pkg.isDarkLuxury ? 'text-[#9DBBF8]' : 'text-[#2352C4]'
                            }`}
                          >
                            Termasuk Fitur
                          </span>
                          <span
                            className={`text-[11px] font-mono-data whitespace-nowrap ${
                              pkg.isDarkLuxury ? 'text-[#CBD7F0]/80' : 'text-[#52607D]'
                            }`}
                          >
                            {pkg.features.length} fitur
                          </span>
                        </div>

                        <ul className="space-y-2 text-[13px] leading-snug">
                          {initialFeatures.map((feat, fIdx) => (
                            <li key={`${feat}-${fIdx}`} className="flex items-start gap-2.5">
                              <Check
                                className={`w-4 h-4 mt-0.5 shrink-0 ${
                                  pkg.isDarkLuxury ? 'text-[#89B0FF]' : 'text-[#2352C4]'
                                }`}
                              />
                              <span
                                className={
                                  pkg.isDarkLuxury ? 'text-[#EEF3FB]' : 'text-[#0F1B3D]'
                                }
                              >
                                {feat}
                              </span>
                            </li>
                          ))}
                          {isExpanded &&
                            hasExtraFeatures &&
                            extraFeatures.map((feat, fIdx) => (
                              <li
                                key={`${feat}-extra-${fIdx}`}
                                className="flex items-start gap-2.5 animate-fade-in"
                              >
                                <Check
                                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                                    pkg.isDarkLuxury ? 'text-[#89B0FF]' : 'text-[#2352C4]'
                                  }`}
                                />
                                <span
                                  className={
                                    pkg.isDarkLuxury ? 'text-[#EEF3FB]' : 'text-[#0F1B3D]'
                                  }
                                >
                                  {feat}
                                </span>
                              </li>
                            ))}
                        </ul>

                        <div className="pt-1 lg:min-h-[38px] flex items-center">
                          {hasExtraFeatures ? (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPricingCards((prev) => ({
                                  ...prev,
                                  [pkg.slot]: !prev[pkg.slot],
                                }))
                              }
                              aria-expanded={isExpanded}
                              className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer border ${
                                pkg.isDarkLuxury
                                  ? 'border-white/15 bg-white/8 text-[#DCE8FF] hover:bg-white/15'
                                  : 'border-[#DCE5F4] bg-[#F8FAFC] text-[#192D73] hover:bg-[#EEF3FB] hover:border-[#2352C4]/35'
                              }`}
                            >
                              <span>
                                {isExpanded
                                  ? 'Tutup fitur lainnya'
                                  : `Lihat ${extraFeatures.length} fitur lainnya`}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                              )}
                            </button>
                          ) : (
                            <span
                              className={`text-[11px] font-medium ${
                                pkg.isDarkLuxury ? 'text-[#9DBBF8]/75' : 'text-[#52607D]/80'
                              }`}
                            >
                              Semua fitur utama sudah tercantum
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Bottom CTA Button */}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => openOrderModalForPackage(pkg)}
                        className={`w-full py-3 px-5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer ${
                          pkg.isDarkLuxury
                            ? 'bg-white text-[#0F1B3D] hover:bg-[#EEF3FB] shadow-[0_6px_18px_-4px_rgba(0,0,0,0.22)]'
                            : pkg.isBestSeller
                            ? 'yc-brand-btn'
                            : 'border border-[#DCE5F4] bg-white text-[#0F1B3D] hover:bg-[#EEF3FB] hover:border-[#2352C4]/45'
                        }`}
                      >
                        {pkg.buttonLabel || `Pilih Paket ${pkg.name}`}
                      </button>
                    </div>
                  </div>
                  </Theme3DTiltCard>
                </ScrollReveal>
              );
            })}
          </div>

          {/* Payment Trust Strip */}
          <ScrollReveal variant="fade-up" duration={800} distance={40} delay={120} bidirectional>
            <div className="mt-6 rounded-2xl border border-[#DCE5F4] bg-gradient-to-br from-white via-white to-[#EEF3FB]/75 px-4 py-3.5 sm:px-5 sm:py-4 shadow-[0_12px_30px_-12px_rgba(25,45,115,0.12),0_3px_10px_-3px_rgba(35,82,196,0.06)] ring-1 ring-inset ring-white/90 flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 text-center sm:text-left">
                <span className="text-xs font-semibold text-[#0F1B3D] tracking-wide uppercase whitespace-nowrap">
                  Metode Pembayaran
                </span>
                <span className="hidden sm:inline text-[#DCE5F4]" aria-hidden="true">
                  •
                </span>
                <p className="text-xs text-[#52607D] leading-snug">
                  Tersedia sistem DP &amp; Pelunasan • Konfirmasi cepat via WhatsApp
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center md:justify-end gap-1.5">
                {(siteContent.paymentMethods?.length ? siteContent.paymentMethods : DEFAULT_PAYMENT_METHODS)
                  .filter((m) => m.active !== false && m.name.trim().length > 0)
                  .map((m) => (
                    <div
                      key={m.id || m.name}
                      className="px-2.5 py-1 rounded-lg border border-[#DCE5F4] bg-[#F8FAFC] text-[#52607D] text-xs font-semibold tracking-wide hover:text-[#2352C4] hover:border-[#2352C4]/40 hover:bg-[#EEF3FB] transition-all duration-200 select-none"
                    >
                      {m.name}
                    </div>
                  ))}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
      )}

      {/* Section: Post-Order Client Guide ("Sudah Memesan? Kelola Undangan Anda") */}
      {siteContent.clientGuide?.visible !== false && (
      <section className="overflow-x-clip border-t border-[#DCE5F4] bg-[#EEF3FB]/85">
        <div className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-9 lg:py-12">
          <ScrollReveal variant="fade-left" duration={800} distance={46} bidirectional>
            <div className="max-w-2xl space-y-1.5 mb-5 lg:mb-6">
              <p className="text-[11px] font-mono-data uppercase tracking-[0.22em] text-[#2352C4]">
                {siteContent.clientGuide?.eyebrow || 'Sudah Memesan? Kelola Undangan Anda'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-normal tracking-[-0.02em] text-[#0F1B3D] leading-[1.14]">
                {siteContent.clientGuide?.heading || 'Sudah Memesan? Atur Tamu dengan Mudah.'}
              </h2>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
            {(siteContent.clientGuide?.steps && siteContent.clientGuide.steps.length > 0
              ? siteContent.clientGuide.steps
              : [
                  {
                    id: 'cg-1',
                    num: '01',
                    title: 'Terima Akses via WhatsApp',
                    desc: 'Setelah undangan aktif, admin mengirimkan akun login atau Magic Link pribadi.',
                  },
                  {
                    id: 'cg-2',
                    num: '02',
                    title: 'Sebar Link Personal',
                    desc: 'Masuk ke panel untuk menambah nama tamu otomatis (?to=) dan salin pesan WhatsApp.',
                  },
                  {
                    id: 'cg-3',
                    num: '03',
                    title: 'Pantau RSVP Real-Time',
                    desc: 'Lihat konfirmasi kehadiran, doa restu, dan akses QR check-in di hari H.',
                  },
                ]
            ).map((step, idx) => (
              <ScrollReveal
                key={step.id || step.num}
                variant={idx % 3 === 0 ? 'fade-left' : idx % 3 === 1 ? 'fade-up' : 'fade-right'}
                delay={idx * 120}
                duration={820}
                distance={48}
                bidirectional
              >
                <Theme3DTiltCard accent="#2352C4" maxTilt={7} gentle className="h-full rounded-xl">
                <div className="group relative h-full rounded-xl yc-elevated-card yc-elevated-card-interactive bg-gradient-to-b from-white to-[#F4F7FC] p-4 sm:p-5 space-y-2">
                  <span
                    aria-hidden="true"
                    className="block h-[2.5px] w-7 rounded-full bg-gradient-to-r from-[#192D73] to-[#2352C4] mb-1 transition-all duration-200 group-hover:w-10"
                  />
                  <span className="font-mono-data text-xs tracking-[0.18em] text-[#2352C4] font-semibold block">
                    {step.num}
                  </span>
                  <h3 className="font-display text-xl font-medium tracking-[-0.01em] text-[#0F1B3D]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#52607D] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
                </Theme3DTiltCard>
              </ScrollReveal>
            ))}
          </div>

          <ScrollReveal variant="fade-up" duration={780} distance={34} delay={160} bidirectional>
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
              <a
                href="/client-admin"
                onClick={(e) => {
                  if (onNavigateClientPortal && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    onNavigateClientPortal();
                  }
                }}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-lg yc-brand-btn text-xs sm:text-sm font-medium w-full sm:w-auto"
              >
                <span>{siteContent.clientGuide?.ctaLabel || 'Masuk ke Client Portal'}</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href={waAccessHelpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs sm:text-sm text-[#52607D] hover:text-[#192D73] underline underline-offset-4 decoration-[#DCE5F4] hover:decoration-[#2352C4] transition-colors text-center sm:text-left"
              >
                {siteContent.clientGuide?.helpLabel || 'Lupa link / belum dapat akses? Hubungi Admin'}
              </a>
            </div>
          </ScrollReveal>
        </div>
      </section>
      )}

      {/* Footer — Strictly client navigation (no admin links) */}
      <footer className="overflow-x-clip border-t border-[#DCE5F4] bg-white">
        <ScrollReveal variant="fade-up" duration={760} distance={32} bidirectional>
        <div className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-5 sm:py-6 flex flex-col md:flex-row items-center justify-between gap-2.5 md:gap-4 text-center md:text-left">
          <div className="w-full md:w-auto flex flex-col md:flex-row items-center justify-center md:justify-start gap-1.5 md:gap-3 md:max-w-md min-w-0">
            {siteContent.studioLogoUrl?.trim() && !logoImgFailed ? (
              <img
                src={siteContent.studioLogoUrl.trim()}
                alt={`Logo ${siteContent.studioName}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgFailed(true)}
                className="h-7 sm:h-8 w-auto max-w-[64px] sm:max-w-[72px] object-contain shrink-0"
              />
            ) : (
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-[#192D73] to-[#2352C4] text-white font-display font-semibold flex items-center justify-center text-xs sm:text-sm shrink-0 shadow-[0_4px_12px_-2px_rgba(25,45,115,0.3)]">
                {(siteContent.studioName || 'YC')[0]}
              </span>
            )}
            <div className="min-w-0 text-center md:text-left">
              <p className="font-display text-base sm:text-lg font-medium tracking-[-0.01em] text-[#0F1B3D] leading-tight">
                {siteContent.studioName}
              </p>
              {siteContent.footer.description && (
                <p className="text-[11px] sm:text-xs text-[#52607D] leading-snug mt-0.5 line-clamp-1 sm:line-clamp-2 max-w-[260px] md:max-w-none mx-auto md:mx-0">
                  {siteContent.footer.description}
                </p>
              )}
            </div>
          </div>

          <div className="w-full md:w-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs font-medium text-[#52607D]">
            {siteContent.catalog.visible !== false && (
              <button
                type="button"
                onClick={() => scrollToSection('katalog')}
                className="hover:text-[#192D73] transition-colors cursor-pointer whitespace-nowrap"
              >
                {siteContent.nav.catalogLabel}
              </button>
            )}
            {siteContent.pricing.visible !== false && (
              <button
                type="button"
                onClick={() => scrollToSection('harga')}
                className="hover:text-[#192D73] transition-colors cursor-pointer whitespace-nowrap"
              >
                {siteContent.nav.pricingLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateInvitation(featuredSlug)}
              className="hover:text-[#192D73] transition-colors cursor-pointer whitespace-nowrap"
            >
              {siteContent.nav.demoLabel}
            </button>
          </div>

          <div className="w-full md:w-auto pt-2 md:pt-0 border-t border-[#EEF3FB] md:border-t-0 flex flex-col sm:flex-row items-center justify-center md:justify-end gap-y-0.5 sm:gap-x-3 text-[11px] sm:text-xs text-[#52607D] text-center">
            <span className="max-w-[240px] sm:max-w-none">{siteContent.footer.copyrightText}</span>
            <span className="hidden sm:inline text-[#DCE5F4]" aria-hidden="true">·</span>
            <a
              href="/client-admin"
              onClick={(e) => {
                if (onNavigateClientPortal && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onNavigateClientPortal();
                }
              }}
              className="text-[#52607D] hover:text-[#192D73] transition-colors underline underline-offset-4 decoration-[#DCE5F4] hover:decoration-[#2352C4] whitespace-nowrap"
            >
              {siteContent.footer.portalLabel || 'Client Portal'}
            </a>
          </div>
        </div>
        </ScrollReveal>
      </footer>

      {/* Floating Order Button — compact circle on mobile, full pill on tablet/desktop */}
      {siteContent.showFloatingWa !== false && (
      <button
        type="button"
        onClick={() => openOrderModalForTheme(selectedThemeName)}
        className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-30 inline-flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:h-auto sm:px-4 sm:py-3 rounded-full yc-brand-btn border border-white/20 backdrop-blur-md shadow-[0_10px_28px_-6px_rgba(25,45,115,0.4)] cursor-pointer hover:-translate-y-0.5"
        aria-label={
          selectedThemeName
            ? `Pesan tema ${selectedThemeName}`
            : siteContent.floatingWaLabel
        }
        title={
          selectedThemeName
            ? `Pesan tema ${selectedThemeName}`
            : siteContent.floatingWaLabel
        }
      >
        <MessageCircle className="w-5 h-5 sm:w-4 sm:h-4 shrink-0 text-[#DCE8FF]" />
        <span className="hidden sm:inline text-xs font-medium truncate max-w-[200px]">
          {selectedThemeName
            ? `${siteContent.floatingWaSelectedPrefix ?? 'Pesan: '}${selectedThemeName}`
            : siteContent.floatingWaLabel}
        </span>
      </button>
      )}

      {/* Public Order Modal */}
      {orderModalOpen && (
        <Suspense fallback={null}>
          <OrderModal
            isOpen={orderModalOpen}
            onClose={() => setOrderModalOpen(false)}
            defaultTheme={orderModalTheme}
            defaultPackage={orderModalPackage}
            orderSource={orderModalSource}
            whatsappNumber={siteContent.whatsappNumber}
            studioName={siteContent.studioName}
            orderForm={siteContent.orderForm}
            pricing={siteContent.pricing}
            themes={themes}
          />
        </Suspense>
      )}
    </div>
  );
};
