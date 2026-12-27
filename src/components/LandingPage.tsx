import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Menu,
  MessageCircle,
  Minus,
  Search,
  X,
} from 'lucide-react';
import { LAYOUT_ARCHETYPE_LABELS } from '../data/seed';
import { buildWhatsAppOrderUrl, formatRupiah } from '../lib/storage';
import type { Invitation, SiteContent, ThemeCategory, ThemeTemplate } from '../types';
import { ResilientImage } from './ResilientImage';
import { ScrollReveal } from './ScrollReveal';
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
  onSelectThemeName: (name: string) => void;
  onOpenPreview: (theme: ThemeTemplate) => void;
  onNavigateInvitation: (slug: string) => void;
  onNavigateAdmin: () => void;
}

const FILTER_OPTIONS: Array<'Semua' | ThemeCategory> = ['Semua', 'Minimalis', 'Adat', 'Animasi'];

export const LandingPage: React.FC<LandingPageProps> = ({
  siteContent,
  themes,
  invitations,
  selectedThemeName,
  onSelectThemeName,
  onOpenPreview,
  onNavigateInvitation,
  onNavigateAdmin,
}) => {
  const [activeCategory, setActiveCategory] = useState<'Semua' | ThemeCategory>('Semua');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);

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
    const updateMetrics = () => {
      rafId = null;
      const top = window.scrollY || document.documentElement.scrollTop || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      setScrollY(top);
      setScrollProgress(Math.min(1, Math.max(0, top / maxScroll)));
    };
    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateMetrics);
      }
    };
    updateMetrics();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [activeCategory, catalogSearch, themes.length]);

  const isScrolled = scrollY > 18;
  const heroDepth = prefersReducedMotion ? 0 : Math.min(1, scrollY / 560);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { Semua: themes.length };
    for (const t of themes) {
      counts[t.category] = (counts[t.category] ?? 0) + 1;
    }
    return counts;
  }, [themes]);

  const filteredThemes = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return themes.filter((t) => {
      if (activeCategory !== 'Semua' && t.category !== activeCategory) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.regionLabel ?? '').toLowerCase().includes(q) ||
        (t.animationLabel ?? '').toLowerCase().includes(q) ||
        (t.layoutArchetype ? LAYOUT_ARCHETYPE_LABELS[t.layoutArchetype].toLowerCase().includes(q) : false)
      );
    });
  }, [themes, activeCategory, catalogSearch]);

  const featuredSlug = invitations[0]?.slug ?? 'dimas-nadia';
  const heroMockupTheme = useMemo(
    () =>
      siteContent.hero.visualMode === 'latest-mockup'
        ? resolveHeroMockupTheme(themes, siteContent.hero.mockupThemeId)
        : null,
    [siteContent.hero.visualMode, siteContent.hero.mockupThemeId, themes]
  );
  const heroMockupInvitation = useMemo(
    () => resolveThemeInvitation(heroMockupTheme, invitations),
    [heroMockupTheme, invitations]
  );
  const buildWa = (themeName?: string, packageName?: string) =>
    buildWhatsAppOrderUrl(
      themeName,
      packageName,
      siteContent.whatsappNumber,
      siteContent.studioName
    );
  const activeWaUrl = buildWa(selectedThemeName ?? undefined);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#181715]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header
        className={`sticky top-0 z-40 backdrop-blur-md border-b border-[#E5DFD5] transition-all duration-300 ${
          isScrolled
            ? 'bg-[#FAF9F6]/96 shadow-[0_8px_28px_rgba(24,23,21,0.06)]'
            : 'bg-[#FAF9F6]/90'
        }`}
      >
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand logo (optional) + wordmark */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group"
          >
            {siteContent.studioLogoUrl && !logoImgFailed && (
              <img
                src={siteContent.studioLogoUrl}
                alt={`Logo ${siteContent.studioName}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgFailed(true)}
                className="h-8 sm:h-9 w-auto max-w-[84px] object-contain shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
              />
            )}
            <span className="font-display text-2xl font-semibold tracking-tight text-[#181715]">
              {siteContent.studioName}
            </span>
          </button>

          {/* Zone 2: 4 single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm text-[#57524A]">
            <button
              type="button"
              onClick={() => scrollToSection('katalog')}
              className="hover:text-[#181715] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {siteContent.nav.catalogLabel}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('harga')}
              className="hover:text-[#181715] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {siteContent.nav.pricingLabel}
            </button>
            <button
              type="button"
              onClick={() => onNavigateInvitation(featuredSlug)}
              className="hover:text-[#181715] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {siteContent.nav.demoLabel}
            </button>
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="hover:text-[#181715] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {siteContent.nav.adminLabel}
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA (plus mobile menu trigger) */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={activeWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {siteContent.nav.ctaLabel}
            </a>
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
          <div className="md:hidden border-t border-[#E5DFD5] bg-[#FAF9F6] px-5 py-4 flex flex-col gap-3 animate-fade-in">
            <button
              type="button"
              onClick={() => scrollToSection('katalog')}
              className="text-left py-2 text-sm text-[#3E3A34] border-b border-[#EFECE5] cursor-pointer"
            >
              {siteContent.nav.catalogLabel}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('harga')}
              className="text-left py-2 text-sm text-[#3E3A34] border-b border-[#EFECE5] cursor-pointer"
            >
              {siteContent.nav.pricingLabel}
            </button>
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
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigateAdmin();
              }}
              className="text-left py-2 text-sm text-[#3E3A34] cursor-pointer"
            >
              {siteContent.nav.adminLabel}
            </button>
          </div>
        )}
        {/* Scroll-linked reading progress hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left will-change-transform"
          style={{
            background: 'linear-gradient(90deg, #7D6540 0%, #C5A880 65%, #181715 100%)',
            transform: `scaleX(${scrollProgress.toFixed(4)})`,
            opacity: scrollProgress > 0.008 ? 0.9 : 0,
            transition: 'opacity 220ms ease',
          }}
        />
      </header>

      <main>
        {/* Hero Section */}
        <section className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 pt-8 pb-14 lg:pt-12 lg:pb-18">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div
              className="lg:col-span-5 flex flex-col justify-center space-y-6 animate-fade-up will-change-transform"
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      transform: `translate3d(0, ${(-heroDepth * 16).toFixed(2)}px, 0)`,
                      opacity: Math.max(0.84, 1 - heroDepth * 0.16),
                    }
              }
            >
              <p className="text-xs text-[#7D6540] tracking-wide">
                {siteContent.hero.eyebrow}
              </p>

              <h1
                className="font-display font-medium text-[#181715] leading-[1.06] tracking-tight"
                style={{ fontSize: 'clamp(2.4rem, 4.4vw, 3.75rem)' }}
              >
                {siteContent.hero.headline}
              </h1>

              <p className="text-base text-[#57524A] leading-relaxed max-w-md">
                {siteContent.hero.subheadline}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => scrollToSection('katalog')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#181715] text-[#FAF9F6] text-sm font-medium hover:bg-[#2F2D29] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {siteContent.hero.primaryCtaLabel}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={activeWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#C9C1B3] text-[#181715] text-sm font-medium hover:bg-[#EFECE5] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  {siteContent.hero.secondaryCtaLabel}
                </a>
              </div>
            </div>

            <div
              className="lg:col-span-7 animate-fade-in will-change-transform"
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      transform: `translate3d(0, ${(heroDepth * 14).toFixed(2)}px, 0) scale(${(1 - heroDepth * 0.015).toFixed(4)})`,
                    }
              }
            >
              <div className="w-full h-[300px] sm:h-[400px] lg:h-full lg:min-h-[460px] rounded-2xl overflow-hidden border border-[#E5DFD5] bg-[#EFECE5] shadow-[0_14px_38px_rgba(24,23,21,0.06)]">
                {siteContent.hero.visualMode === 'latest-mockup' && heroMockupTheme ? (
                  <HeroLatestMockupShowcase
                    theme={heroMockupTheme}
                    invitation={heroMockupInvitation}
                    onOpenPreview={() => onOpenPreview(heroMockupTheme)}
                  />
                ) : (
                  <ResilientImage
                    src={siteContent.hero.imageUrl}
                    alt={siteContent.hero.imageAlt}
                    className="w-full h-full object-cover"
                    fallbackLabel={siteContent.studioName}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Quiet Proof Strip below hero split */}
          <div className="mt-12 pt-8 border-t border-[#E5DFD5] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {siteContent.hero.stats.map((item, idx) => (
              <ScrollReveal
                key={item.id}
                variant="fade-up"
                delay={idx * 70}
                duration={650}
                distance={20}
                bidirectional
              >
                <div className="space-y-1">
                  <p className="font-display text-2xl sm:text-3xl font-medium text-[#181715] tabular-nums">
                    {item.value}
                  </p>
                  <p className="text-xs sm:text-sm text-[#665F55]">{item.label}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* Catalog Section */}
        <section id="katalog" className="border-t border-[#E5DFD5] bg-[#F5F3EE]/60">
          <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-14 lg:py-20">
            <ScrollReveal variant="fade-up" duration={700} distance={24} bidirectional>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
              <div className="space-y-2 max-w-xl">
                <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#181715]">
                  {siteContent.catalog.heading}
                </h2>
                <p className="text-sm text-[#57524A]">
                  {siteContent.catalog.description}
                </p>
              </div>

              {/* Segmented Filter Control + Search */}
              <div className="flex flex-col sm:items-end gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[#8B8376] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Cari nama tema, daerah adat, animasi..."
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#D8D1C6] bg-white text-xs text-[#181715] focus:outline-none focus:border-[#7D6540]"
                  />
                </div>
                <div
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EAE6DC] border border-[#DDD7CB] self-start sm:self-auto overflow-x-auto max-w-full"
                  role="tablist"
                  aria-label="Filter kategori tema"
                >
                  {FILTER_OPTIONS.map((category) => {
                    const active = activeCategory === category;
                    const count = categoryCounts[category] ?? 0;
                    return (
                      <button
                        key={category}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveCategory(category)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white text-[#181715] shadow-xs'
                            : 'text-[#5C574E] hover:text-[#181715]'
                        }`}
                      >
                        {category}{' '}
                        <span className="font-mono-data text-[10px] opacity-70">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            </ScrollReveal>

            {filteredThemes.length === 0 ? (
              <div className="py-16 text-center border border-[#E5DFD5] rounded-xl bg-white">
                <p className="text-sm text-[#665F55]">
                  Tidak ada tema yang cocok dengan pencarian atau kategori ini.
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
                  const orderUrl = buildWa(theme.name);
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
                          badgeLabel={theme.customDesign?.badgeLabel ?? 'Baru'}
                          isActive={isSelected}
                          variantIndex={idx}
                          onOpenPreview={() => {
                            onSelectThemeName(theme.name);
                            onOpenPreview(theme);
                          }}
                        />

                        <div className="flex items-center justify-between gap-3 px-0.5">
                          <div className="min-w-0">
                            <h3 className="font-display text-lg font-medium text-[#181715] truncate">
                              {theme.name}
                            </h3>
                            <p className="text-xs text-[#665F55] flex items-center gap-1.5 mt-0.5 tabular-nums">
                              <span>{theme.regionLabel ?? theme.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-[#181715]">
                                {formatRupiah(theme.priceBasic)}
                              </span>
                            </p>
                          </div>

                          <a
                            href={orderUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onSelectThemeName(theme.name)}
                            className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] transition-colors whitespace-nowrap shrink-0"
                          >
                            Pesan Tema
                          </a>
                        </div>
                      </article>
                    </ScrollReveal>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Pricing Section */}
        <section id="harga" className="border-t border-[#E5DFD5] bg-[#FAF9F6]">
          <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-14 lg:py-20">
            <ScrollReveal variant="fade-up" duration={700} distance={24} bidirectional>
              <div className="max-w-xl space-y-2 mb-12">
                <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#181715]">
                  {siteContent.pricing.heading}
                </h2>
                <p className="text-sm text-[#57524A]">{siteContent.pricing.description}</p>
              </div>
            </ScrollReveal>

            <div className="grid lg:grid-cols-2 gap-6 mb-12">
              {/* Paket Basic */}
              <ScrollReveal variant="fade-up" delay={0} duration={740} distance={30} bidirectional className="h-full">
              <div className="h-full bg-white rounded-2xl border border-[#E5DFD5] p-7 sm:p-8 flex flex-col justify-between space-y-8 luxury-card hover:shadow-[0_14px_34px_rgba(24,23,21,0.06)]">
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#665F55]">{siteContent.pricing.basic.eyebrow}</p>
                    <h3 className="font-display text-3xl font-medium text-[#181715]">
                      {siteContent.pricing.basic.title}
                    </h3>
                    <p className="font-mono-data text-2xl font-medium text-[#181715] pt-1">
                      {siteContent.pricing.basic.priceLabel}
                    </p>
                  </div>

                  <p className="text-sm text-[#57524A] leading-relaxed">
                    {siteContent.pricing.basic.description}
                  </p>

                  <ul className="space-y-2.5 border-t border-[#EFECE5] pt-5 text-sm text-[#3E3A34]">
                    {siteContent.pricing.basic.features.map((feat, idx) => (
                      <li key={`${feat}-${idx}`} className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#8F713D] shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={buildWa(selectedThemeName ?? undefined, siteContent.pricing.basic.title)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg border border-[#181715] text-[#181715] text-sm font-medium hover:bg-[#181715] hover:text-[#FAF9F6] transition-colors"
                >
                  {siteContent.pricing.basic.buttonLabel}
                </a>
              </div>
              </ScrollReveal>

              {/* Paket Eksklusif */}
              <ScrollReveal variant="fade-up" delay={105} duration={740} distance={30} bidirectional className="h-full">
              <div className="h-full bg-[#181715] text-[#FAF9F6] rounded-2xl border border-[#2C2A26] p-7 sm:p-8 flex flex-col justify-between space-y-8 luxury-card hover:shadow-[0_18px_40px_rgba(24,23,21,0.22)]">
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#C5A880]">
                      {siteContent.pricing.exclusive.eyebrow}
                    </p>
                    <h3 className="font-display text-3xl font-medium">
                      {siteContent.pricing.exclusive.title}
                    </h3>
                    <p className="font-mono-data text-2xl font-medium text-[#FAF9F6] pt-1">
                      {siteContent.pricing.exclusive.priceLabel}
                    </p>
                  </div>

                  <p className="text-sm text-[#C9C3B8] leading-relaxed">
                    {siteContent.pricing.exclusive.description}
                  </p>

                  <ul className="space-y-2.5 border-t border-white/12 pt-5 text-sm text-[#EFECE5]">
                    {siteContent.pricing.exclusive.features.map((feat, idx) => (
                      <li key={`${feat}-${idx}`} className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#D4AF37] shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={buildWa(
                    selectedThemeName ?? undefined,
                    siteContent.pricing.exclusive.title
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-[#C5A880] text-[#181715] text-sm font-medium hover:bg-[#D4BA94] transition-colors"
                >
                  {siteContent.pricing.exclusive.buttonLabel}
                </a>
              </div>
              </ScrollReveal>
            </div>

            {/* Clean Comparison Table */}
            <ScrollReveal variant="zoom-soft" delay={60} duration={720} distance={22} bidirectional>
            <div className="overflow-x-auto border border-[#E5DFD5] rounded-xl bg-white">
              <table className="w-full text-left border-collapse min-w-[520px]">
                <thead>
                  <tr className="border-b border-[#E5DFD5] text-xs text-[#665F55]">
                    <th className="py-3.5 px-5 font-medium">Fitur Undangan</th>
                    <th className="py-3.5 px-5 font-medium text-center">
                      {siteContent.pricing.comparisonHeadingBasic}
                    </th>
                    <th className="py-3.5 px-5 font-medium text-center">
                      {siteContent.pricing.comparisonHeadingExclusive}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE5] text-sm">
                  {siteContent.pricing.comparisonRows.map((row) => {
                    const renderCell = (val: string, isExclusive: boolean) => {
                      const lower = val.trim().toLowerCase();
                      if (lower === 'yes' || lower === 'ya' || lower === 'true') {
                        return (
                          <Check
                            className={`w-4 h-4 mx-auto ${isExclusive ? 'text-[#181715]' : 'text-[#8F713D]'}`}
                            aria-label="Termasuk"
                          />
                        );
                      }
                      if (lower === 'no' || lower === 'tidak' || lower === 'false' || lower === '-') {
                        return (
                          <Minus
                            className="w-4 h-4 text-[#C6BFAF] mx-auto"
                            aria-label="Tidak termasuk"
                          />
                        );
                      }
                      return (
                        <span
                          className={`text-xs ${isExclusive ? 'font-medium text-[#181715]' : 'text-[#57524A]'}`}
                        >
                          {val}
                        </span>
                      );
                    };
                    return (
                      <tr key={row.id} className="hover:bg-[#FAF9F6]">
                        <td className="py-3 px-5 text-[#2C2A26]">{row.label}</td>
                        <td className="py-3 px-5 text-center">{renderCell(row.basic, false)}</td>
                        <td className="py-3 px-5 text-center">{renderCell(row.exclusive, true)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E5DFD5] bg-[#F5F3EE]">
        <ScrollReveal variant="fade-up" duration={680} distance={20} bidirectional>
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-sm">
            <div className="inline-flex items-center gap-2.5">
              {siteContent.studioLogoUrl && !logoImgFailed && (
                <img
                  src={siteContent.studioLogoUrl}
                  alt={`Logo ${siteContent.studioName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoImgFailed(true)}
                  className="h-8 w-auto max-w-[84px] object-contain shrink-0"
                />
              )}
              <p className="font-display text-2xl font-semibold text-[#181715]">
                {siteContent.studioName}
              </p>
            </div>
            <p className="text-xs text-[#665F55] leading-relaxed">
              {siteContent.footer.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#57524A]">
            <button
              type="button"
              onClick={() => scrollToSection('katalog')}
              className="hover:text-[#181715] cursor-pointer"
            >
              {siteContent.nav.catalogLabel}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('harga')}
              className="hover:text-[#181715] cursor-pointer"
            >
              {siteContent.nav.pricingLabel}
            </button>
            <button
              type="button"
              onClick={() => onNavigateInvitation(featuredSlug)}
              className="hover:text-[#181715] cursor-pointer"
            >
              {siteContent.nav.demoLabel}
            </button>
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="hover:text-[#181715] cursor-pointer"
            >
              {siteContent.nav.adminLabel}
            </button>
          </div>

          <p className="text-xs text-[#736C62]">{siteContent.footer.copyrightText}</p>
        </div>
        </ScrollReveal>
      </footer>

      {/* Floating WhatsApp Order Button (automatically includes selected theme) */}
      <a
        href={activeWaUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#181715] text-[#FAF9F6] shadow-lg border border-white/10 hover:bg-[#2F2D29] transition-all duration-200 max-w-[calc(100vw-2.5rem)]"
        title={
          selectedThemeName
            ? `Pesan tema ${selectedThemeName} via WhatsApp`
            : siteContent.floatingWaLabel
        }
      >
        <MessageCircle className="w-4 h-4 shrink-0 text-[#C5A880]" />
        <span className="text-xs font-medium truncate max-w-[200px]">
          {selectedThemeName ? `Pesan: ${selectedThemeName}` : siteContent.floatingWaLabel}
        </span>
      </a>
    </div>
  );
};
