import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Menu,
  MessageCircle,
  Search,
  X,
} from 'lucide-react';
import { buildWhatsAppOrderUrl, formatRupiah, normalizePhoneForWhatsApp } from '../lib/storage';
import {
  getDefaultPackageName,
  resolveActivePackagesFromSiteContent,
} from '../lib/packages';
import { BUSINESS_WHATSAPP } from '../data/seed';
import type { HeroCtaAction, Invitation, SiteContent, ThemeCategory, ThemeTemplate } from '../types';
import { ScrollReveal } from './ScrollReveal';
import { OrderModal } from './OrderModal';
import { ResilientImage } from './ResilientImage';
import {
  HeroLatestMockupShowcase,
  resolveHeroMockupTheme,
  resolveThemeInvitation,
  ThemeMockupSpread,
} from './ThemeMockupSpread';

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

const DEFAULT_FILTER_CATEGORIES: ThemeCategory[] = ['Minimalis', 'Adat', 'Animasi'];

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

  // Order modal state
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderModalTheme, setOrderModalTheme] = useState(selectedThemeName ?? themes[0]?.name ?? 'Modern Minimalis');
  const [orderModalPackage, setOrderModalPackage] = useState(defaultPackageName);
  const [dummyGuestName, setDummyGuestName] = useState('Budi Santoso');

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

  const colors = siteContent.appearance;
  const themeStyle = {
    '--yc-bg': colors?.bgColor || '#FAF9F6',
    '--yc-alt': colors?.altBgColor || '#F5F3EE',
    '--yc-surface': colors?.surfaceColor || '#FFFFFF',
    '--yc-text': colors?.textColor || '#181715',
    '--yc-muted': colors?.mutedColor || '#57524A',
    '--yc-accent': colors?.accentColor || '#8F713D',
    '--yc-highlight': colors?.highlightColor || '#C5A880',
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
        onNavigateInvitation(featuredSlug, dummyGuestName);
        break;
      case 'order':
        setOrderModalTheme(selectedThemeName ?? themes[0]?.name ?? 'Modern Minimalis');
        setOrderModalPackage(defaultPackageName);
        setOrderModalOpen(true);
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
      className="min-h-[100dvh] bg-[var(--yc-bg)] text-[var(--yc-text)] flex flex-col selection:bg-[var(--yc-highlight)]/30 relative overflow-x-clip"
    >
      {/* Navbar — Seoul Lookbook Editorial (3 zones, 1px hairline border) */}
      <header
        ref={headerRef}
        data-scrolled="false"
        className="sticky top-0 z-40 backdrop-blur-md border-b border-[#E5DFD5] transition-colors duration-300 bg-[var(--yc-bg)]/85 data-[scrolled=true]:bg-[var(--yc-bg)]/95"
      >
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 h-20 flex items-center justify-between gap-8">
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
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#3E3A34]">
            {siteContent.catalog.visible !== false && (
              <button
                type="button"
                onClick={() => scrollToSection('katalog')}
                className="hover:text-[var(--yc-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {siteContent.nav.catalogLabel}
              </button>
            )}
            {siteContent.pricing.visible !== false && (
              <button
                type="button"
                onClick={() => scrollToSection('harga')}
                className="hover:text-[var(--yc-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {siteContent.nav.pricingLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateInvitation(featuredSlug, dummyGuestName)}
              className="hover:text-[var(--yc-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
              className="hidden sm:inline-flex items-center text-xs font-normal tracking-wide text-[#6B655B] hover:text-[var(--yc-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Portal Klien
            </a>
            <button
              type="button"
              onClick={() => {
                setOrderModalTheme(selectedThemeName ?? themes[0]?.name ?? 'Modern Minimalis');
                setOrderModalPackage(defaultPackageName);
                setOrderModalOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {siteContent.nav.ctaLabel}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg hover:bg-[#EFECE5] transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E5DFD5] bg-[var(--yc-bg)] px-5 py-4 flex flex-col gap-3 animate-fade-in">
            {siteContent.catalog.visible !== false && (
              <button
                type="button"
                onClick={() => scrollToSection('katalog')}
                className="text-left py-2 text-sm text-[#3E3A34] border-b border-[#EFECE5] cursor-pointer"
              >
                {siteContent.nav.catalogLabel}
              </button>
            )}
            {siteContent.pricing.visible !== false && (
              <button
                type="button"
                onClick={() => scrollToSection('harga')}
                className="text-left py-2 text-sm text-[#3E3A34] border-b border-[#EFECE5] cursor-pointer"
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
              className="text-left py-2 text-sm text-[#3E3A34] border-b border-[#EFECE5] cursor-pointer"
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
              className="text-left py-2 text-sm text-[#6B655B] hover:text-[var(--yc-text)]"
            >
              Portal Klien
            </a>
          </div>
        )}

        {/* Scroll reading progress hairline */}
        <div
          ref={progressBarRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left"
          style={{
            background: 'linear-gradient(90deg, #7D6540 0%, #C5A880 65%, #181715 100%)',
            transform: 'scaleX(0)',
            opacity: 0,
            transition: 'opacity 220ms ease',
          }}
        />
      </header>

      {/* Hero Section — Seoul Creative Studio Lookbook */}
      <section className="relative overflow-hidden bg-[var(--yc-bg)] border-b border-[#E5DFD5]">
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 pt-12 pb-20 lg:pt-24 lg:pb-32">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <div className="lg:col-span-5 flex flex-col justify-center space-y-6 animate-fade-up">
              <p
                ref={heroEyebrowRef}
                className="text-xs font-mono-data tracking-[0.22em] uppercase text-[var(--yc-accent)]"
              >
                {siteContent.hero.eyebrow}
              </p>

              <h1
                ref={heroTitleRef}
                className="font-display text-4xl sm:text-5xl lg:text-[56px] font-normal leading-[1.06] tracking-tight text-[var(--yc-text)]"
                style={{ textWrap: 'balance' }}
              >
                {siteContent.hero.headline}
              </h1>

              <p className="text-base sm:text-lg text-[var(--yc-muted)] leading-relaxed max-w-lg">
                {siteContent.hero.subheadline}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                {siteContent.hero.primaryCtaAction === 'whatsapp' ? (
                  <a
                    href={waDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-sm font-medium hover:bg-[#2F2D29] transition-colors duration-200 whitespace-nowrap"
                  >
                    {siteContent.hero.primaryCtaLabel}
                    <ArrowRight className="w-4 h-4" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => runHeroAction(siteContent.hero.primaryCtaAction ?? 'katalog')}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-sm font-medium hover:bg-[#2F2D29] transition-colors duration-200 whitespace-nowrap cursor-pointer"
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
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-[#C9C1B3] text-[var(--yc-text)] text-sm font-medium hover:bg-[#EFECE5] transition-colors whitespace-nowrap"
                  >
                    {siteContent.hero.secondaryCtaLabel}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => runHeroAction(siteContent.hero.secondaryCtaAction ?? 'demo')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-[#C9C1B3] text-[var(--yc-text)] text-sm font-medium hover:bg-[#EFECE5] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {siteContent.hero.secondaryCtaLabel}
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 animate-fade-in">
              <div
                ref={heroVisualRef}
                className="w-full"
              >
                <div className="w-full h-[300px] sm:h-[400px] lg:h-[480px] rounded-2xl overflow-hidden border border-[#E5DFD5] bg-[#EFECE5]">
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
                        onOpenPreview={() => onOpenPreview(resolvedHeroTheme, dummyGuestName)}
                      />
                    )
                  )}
                </div>
              </div>
            </div>
          </div>

          {siteContent.hero.showStats !== false && siteContent.hero.stats.length > 0 && (
            <div className="mt-12 pt-8 border-t border-[#E5DFD5] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              {siteContent.hero.stats.map((stat, idx) => (
                <div key={`${stat.label}-${idx}`} className="space-y-1">
                  <p className="font-display text-2xl sm:text-3xl font-semibold text-[var(--yc-text)]">
                    {stat.value}
                  </p>
                  <p className="text-xs text-[#736C62]">{stat.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Theme Catalog Section */}
      {siteContent.catalog.visible !== false && (
      <section id="katalog" className="border-t border-[#E5DFD5] bg-[var(--yc-alt)]/70">
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-16 lg:py-24 space-y-10">
          <ScrollReveal variant="fade-up" duration={720} distance={26} bidirectional>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E5DFD5]">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-mono-data uppercase tracking-[0.22em] text-[var(--yc-accent)]">
                  {siteContent.catalog.eyebrow || 'Katalog Pilihan'}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-medium text-[var(--yc-text)]">
                  {siteContent.catalog.heading}
                </h2>
                <p className="text-sm text-[var(--yc-muted)]">{siteContent.catalog.description}</p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                {/* Dummy Guest Name Input for Interactive Live Preview */}
                <div
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D1C6] bg-[var(--yc-surface)] text-xs text-[var(--yc-text)] shadow-2xs"
                  title="Simulasi Nama Tamu untuk Live Preview (?to=...)"
                >
                  <span className="font-mono text-[#8C8375] font-semibold text-[11px]">?to=</span>
                  <input
                    type="text"
                    value={dummyGuestName}
                    onChange={(e) => setDummyGuestName(e.target.value)}
                    placeholder="Nama Tamu Dummy..."
                    className="w-32 sm:w-40 text-xs bg-transparent text-[var(--yc-text)] placeholder-[#9E988D] focus:outline-none"
                  />
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-[#8C8375] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder={siteContent.catalog.searchPlaceholder || 'Cari tema, gaya, adat...'}
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#D8D1C6] bg-[var(--yc-surface)] text-xs text-[var(--yc-text)] focus:outline-none focus:border-[var(--yc-accent)]"
                  />
                </div>

                <div
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EAE6DC] border border-[#DDD7CB] self-start sm:self-auto overflow-x-auto overscroll-x-contain max-w-full"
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
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[var(--yc-surface)] text-[var(--yc-text)] shadow-xs'
                            : 'text-[#5C574E] hover:text-[var(--yc-text)]'
                        }`}
                      >
                        {displayLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </ScrollReveal>

          {filteredThemes.length === 0 ? (
            <div className="py-16 text-center border border-[#E5DFD5] rounded-xl bg-[var(--yc-surface)]">
              <p className="text-sm text-[#665F55]">
                {siteContent.catalog.emptyMessage ||
                  'Tidak ada tema yang cocok dengan pencarian atau kategori ini.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
              {filteredThemes.map((theme, idx) => {
                const isSelected = selectedThemeName
                  ? selectedThemeName === theme.name
                  : filteredThemes.length >= 3
                    ? idx === 1
                    : idx === 0;
                return (
                  <ScrollReveal
                    key={theme.id}
                    variant="fade-up"
                    delay={(idx % 3) * 85}
                    duration={720}
                    distance={28}
                    bidirectional
                  >
                    <article className="flex flex-col gap-3 w-full">
                      <ThemeMockupSpread
                        theme={theme}
                        badgeLabel={
                          theme.customDesign?.badgeLabel ??
                          siteContent.catalog.defaultBadgeLabel ??
                          'Baru'
                        }
                        isActive={isSelected}
                        variantIndex={idx}
                        onOpenPreview={() => {
                          onSelectThemeName(theme.name);
                          onOpenPreview(theme, dummyGuestName);
                        }}
                      />

                      <div className="flex items-center justify-between gap-3 px-0.5 pt-1">
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-medium text-[var(--yc-text)] truncate">
                            {theme.name}
                          </h3>
                          <p className="text-xs text-[#665F55] flex items-center gap-1.5 mt-0.5 tabular-nums">
                            <span>{theme.regionLabel ?? theme.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[var(--yc-text)]">
                              {formatRupiah(theme.priceBasic)}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectThemeName(theme.name);
                              onOpenPreview(theme, dummyGuestName);
                            }}
                            className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg border border-[#D8D1C6] bg-white text-[#181715] text-xs font-medium hover:bg-[#EFECE5] transition-colors whitespace-nowrap cursor-pointer"
                            title={`Live Preview dengan ?to=${dummyGuestName || 'Tamu Undangan'}`}
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectThemeName(theme.name);
                              setOrderModalTheme(theme.name);
                              setOrderModalPackage(defaultPackageName);
                              setOrderModalOpen(true);
                            }}
                            className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] transition-colors whitespace-nowrap cursor-pointer"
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
      <section id="harga" className="border-t border-[#E5DFD5] bg-[var(--yc-bg)]">
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-16 lg:py-24">
          <ScrollReveal variant="fade-up" duration={700} distance={24} bidirectional>
            <div className="max-w-2xl space-y-2.5 mb-14">
              <p className="text-xs font-mono-data uppercase tracking-[0.22em] text-[var(--yc-accent)]">
                {siteContent.pricing.eyebrow || 'Pilihan Paket Undangan'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[var(--yc-text)]">
                {siteContent.pricing.heading}
              </h2>
              <p className="text-sm text-[var(--yc-muted)] leading-relaxed">
                {siteContent.pricing.description}
              </p>
            </div>
          </ScrollReveal>

          <div
            className={`grid gap-6 lg:gap-8 mx-auto items-stretch ${
              activePackages.length === 1
                ? 'grid-cols-1 max-w-md'
                : activePackages.length === 2
                ? 'grid-cols-1 md:grid-cols-2 max-w-4xl'
                : 'grid-cols-1 lg:grid-cols-3 max-w-6xl'
            }`}
          >
            {activePackages.map((pkg, idx) => {
              const displayBadge = pkg.badge.trim();
              const displayNormalPrice = pkg.normalPriceLabel.trim();

              return (
                <ScrollReveal
                  key={pkg.slot}
                  variant="fade-up"
                  delay={idx * 75}
                  duration={720}
                  distance={28}
                  bidirectional
                >
                  <div
                    className={`h-full rounded-2xl p-8 flex flex-col justify-between space-y-6 transition-colors duration-200 relative ${
                      pkg.isDarkLuxury
                        ? 'bg-[#181715] text-[#FAF9F6] border border-[#2C2A26]'
                        : pkg.isBestSeller
                        ? 'bg-[var(--yc-alt)] text-[var(--yc-text)] border border-[var(--yc-accent)]'
                        : 'bg-[var(--yc-surface)] text-[var(--yc-text)] border border-[#E5DFD5]'
                    }`}
                  >
                    {/* Top Package Details */}
                    <div className="space-y-5">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className={`font-mono-data tracking-wider ${
                              pkg.isDarkLuxury
                                ? 'text-[var(--yc-highlight)]'
                                : 'text-[var(--yc-accent)]'
                            }`}
                          >
                            {pkg.eyebrow}
                          </span>
                          {displayBadge && (
                            <span
                              className={`font-semibold tracking-wide ${
                                pkg.isDarkLuxury ? 'text-amber-300' : 'text-[var(--yc-accent)]'
                              }`}
                            >
                              · {displayBadge}
                            </span>
                          )}
                        </div>

                        <h3 className="font-display text-3xl font-medium tracking-tight">
                          {pkg.name}
                        </h3>

                        <div className="pt-1 flex items-baseline gap-2.5 tabular-nums">
                          <span className="font-mono-data text-3xl font-semibold tracking-tight">
                            {pkg.priceLabel}
                          </span>
                          {displayNormalPrice && (
                            <span
                              className={`font-mono-data text-xs line-through ${
                                pkg.isDarkLuxury ? 'text-[#7D776C]' : 'text-[#8F887E]'
                              }`}
                            >
                              {displayNormalPrice}
                            </span>
                          )}
                        </div>
                      </div>

                      <p
                        className={`text-sm leading-relaxed ${
                          pkg.isDarkLuxury ? 'text-[#C9C3B8]' : 'text-[var(--yc-muted)]'
                        }`}
                      >
                        {pkg.description}
                      </p>

                      <div
                        className={`border-t pt-5 space-y-3 ${
                          pkg.isDarkLuxury ? 'border-white/12' : 'border-[#E5DFD5]'
                        }`}
                      >
                        <ul className="space-y-2.5 text-[13px] leading-snug">
                          {pkg.features.map((feat, fIdx) => (
                            <li key={`${feat}-${fIdx}`} className="flex items-start gap-2.5">
                              <Check
                                className={`w-4 h-4 mt-0.5 shrink-0 ${
                                  pkg.isDarkLuxury ? 'text-amber-300' : 'text-[var(--yc-accent)]'
                                }`}
                              />
                              <span
                                className={
                                  pkg.isDarkLuxury ? 'text-[#EFECE5]' : 'text-[var(--yc-text)]'
                                }
                              >
                                {feat}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Bottom CTA Button */}
                    <div className="pt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setOrderModalTheme(
                            selectedThemeName ?? themes[0]?.name ?? 'Modern Minimalis'
                          );
                          setOrderModalPackage(pkg.name);
                          setOrderModalOpen(true);
                        }}
                        className={`w-full py-3 px-5 rounded-xl text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
                          pkg.isDarkLuxury
                            ? 'bg-[#FAF9F6] text-[#181715] hover:bg-white'
                            : pkg.isBestSeller
                            ? 'bg-[var(--yc-accent)] text-white hover:opacity-90'
                            : 'border border-[var(--yc-text)] text-[var(--yc-text)] hover:bg-[#181715] hover:text-white'
                        }`}
                      >
                        {pkg.buttonLabel || `Pilih Paket ${pkg.name}`}
                      </button>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* Section: Post-Order Client Guide ("Sudah Memesan? Kelola Undangan Anda") */}
      <section className="border-t border-[#E5DFD5] bg-[#F4F2EC]">
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-16 lg:py-24">
          <ScrollReveal variant="fade-up" duration={680} distance={22} bidirectional>
            <div className="max-w-2xl space-y-3 mb-12 lg:mb-14">
              <p className="text-[11px] font-mono-data uppercase tracking-[0.22em] text-[#8F713D]">
                Sudah Memesan? Kelola Undangan Anda
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-[#181715] leading-[1.14]">
                Sudah Memesan? Atur Tamu dengan Mudah.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-[#DED7CB]">
              <div className="py-7 md:py-9 md:pr-8 border-b md:border-b-0 md:border-r border-[#DED7CB] space-y-3">
                <span className="font-mono-data text-xs tracking-[0.18em] text-[#8F713D] block">
                  01
                </span>
                <h3 className="font-display text-xl font-medium text-[#181715]">
                  Terima Akses via WhatsApp
                </h3>
                <p className="text-sm text-[#57524A] leading-relaxed">
                  Setelah undangan aktif, admin mengirimkan akun login atau Magic Link pribadi.
                </p>
              </div>

              <div className="py-7 md:py-9 md:px-8 border-b md:border-b-0 md:border-r border-[#DED7CB] space-y-3">
                <span className="font-mono-data text-xs tracking-[0.18em] text-[#8F713D] block">
                  02
                </span>
                <h3 className="font-display text-xl font-medium text-[#181715]">
                  Sebar Link Personal
                </h3>
                <p className="text-sm text-[#57524A] leading-relaxed">
                  Masuk ke panel untuk menambah nama tamu otomatis (?to=) dan salin pesan WhatsApp.
                </p>
              </div>

              <div className="py-7 md:py-9 md:pl-8 space-y-3">
                <span className="font-mono-data text-xs tracking-[0.18em] text-[#8F713D] block">
                  03
                </span>
                <h3 className="font-display text-xl font-medium text-[#181715]">
                  Pantau RSVP Real-Time
                </h3>
                <p className="text-sm text-[#57524A] leading-relaxed">
                  Lihat konfirmasi kehadiran, doa restu, dan akses QR check-in di hari H.
                </p>
              </div>
            </div>

            <div className="mt-10 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-7">
              <a
                href="/client-admin"
                onClick={(e) => {
                  if (onNavigateClientPortal && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    onNavigateClientPortal();
                  }
                }}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs sm:text-sm font-medium hover:bg-[#2F2D29] transition-colors w-full sm:w-auto"
              >
                <span>Masuk ke Client Portal</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href={waAccessHelpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs sm:text-sm text-[#57524A] hover:text-[#181715] underline underline-offset-4 decoration-[#C9C1B3] hover:decoration-[#181715] transition-colors text-center sm:text-left"
              >
                Lupa link / belum dapat akses? Hubungi Admin
              </a>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Footer — Strictly client navigation (no admin links) */}
      <footer className="border-t border-[#E5DFD5] bg-[var(--yc-alt)]">
        <ScrollReveal variant="fade-up" duration={680} distance={20} bidirectional>
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3 max-w-md">
            {siteContent.studioLogoUrl?.trim() && !logoImgFailed ? (
              <img
                src={siteContent.studioLogoUrl.trim()}
                alt={`Logo ${siteContent.studioName}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgFailed(true)}
                className="h-8 w-auto max-w-[72px] object-contain shrink-0"
              />
            ) : (
              <span className="w-8 h-8 rounded-lg bg-[#181715] text-[#FAF9F6] font-display font-semibold flex items-center justify-center text-sm shrink-0">
                {(siteContent.studioName || 'YC')[0]}
              </span>
            )}
            <div className="min-w-0">
              <p className="font-display text-lg font-medium text-[var(--yc-text)]">
                {siteContent.studioName}
              </p>
              {siteContent.footer.description && (
                <p className="text-xs text-[#665F55] leading-relaxed mt-0.5 line-clamp-2">
                  {siteContent.footer.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[var(--yc-muted)]">
            {siteContent.catalog.visible !== false && (
              <button
                type="button"
                onClick={() => scrollToSection('katalog')}
                className="hover:text-[var(--yc-text)] cursor-pointer"
              >
                {siteContent.nav.catalogLabel}
              </button>
            )}
            {siteContent.pricing.visible !== false && (
              <button
                type="button"
                onClick={() => scrollToSection('harga')}
                className="hover:text-[var(--yc-text)] cursor-pointer"
              >
                {siteContent.nav.pricingLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateInvitation(featuredSlug)}
              className="hover:text-[var(--yc-text)] cursor-pointer"
            >
              {siteContent.nav.demoLabel}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-3.5 text-xs text-[#736C62]">
            <span>{siteContent.footer.copyrightText}</span>
            <span className="text-[#D2CBC0]" aria-hidden="true">·</span>
            <a
              href="/client-admin"
              onClick={(e) => {
                if (onNavigateClientPortal && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onNavigateClientPortal();
                }
              }}
              className="text-[#736C62] hover:text-[var(--yc-text)] transition-colors underline underline-offset-4 decoration-[#D8D1C6] hover:decoration-[var(--yc-text)]"
            >
              Client Portal
            </a>
          </div>
        </div>
        </ScrollReveal>
      </footer>

      {/* Floating Order Button */}
      {siteContent.showFloatingWa !== false && (
      <button
        type="button"
        onClick={() => {
          setOrderModalTheme(selectedThemeName ?? themes[0]?.name ?? 'Modern Minimalis');
          setOrderModalPackage(defaultPackageName);
          setOrderModalOpen(true);
        }}
        className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#181715] text-[#FAF9F6] border border-white/15 hover:bg-[#2F2D29] transition-colors duration-200 max-w-[calc(100vw-2.5rem)] cursor-pointer"
        title={
          selectedThemeName
            ? `Pesan tema ${selectedThemeName}`
            : siteContent.floatingWaLabel
        }
      >
        <MessageCircle className="w-4 h-4 shrink-0 text-[var(--yc-highlight)]" />
        <span className="text-xs font-medium truncate max-w-[200px]">
          {selectedThemeName ? `Pesan: ${selectedThemeName}` : siteContent.floatingWaLabel}
        </span>
      </button>
      )}

      {/* Public Order Modal */}
      <OrderModal
        isOpen={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        defaultTheme={orderModalTheme}
        defaultPackage={orderModalPackage}
        whatsappNumber={siteContent.whatsappNumber}
        studioName={siteContent.studioName}
        orderForm={siteContent.orderForm}
        pricing={siteContent.pricing}
        themes={themes}
      />
    </div>
  );
};
