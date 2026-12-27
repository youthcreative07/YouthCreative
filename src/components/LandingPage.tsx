import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Menu,
  MessageCircle,
  Search,
  X,
} from 'lucide-react';
import { formatRupiah } from '../lib/storage';
import type { Invitation, SiteContent, ThemeCategory, ThemeTemplate } from '../types';
import { ScrollReveal } from './ScrollReveal';
import { OrderModal } from './OrderModal';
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
}) => {
  const [activeCategory, setActiveCategory] = useState<'Semua' | ThemeCategory>('Semua');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);

  // Order modal state
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderModalTheme, setOrderModalTheme] = useState(selectedThemeName ?? themes[0]?.name ?? 'Modern Minimalis');
  const [orderModalPackage, setOrderModalPackage] = useState('Eksklusif');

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
      const top = window.scrollY || document.documentElement.scrollTop;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollY(top);
      setScrollProgress(Math.min(1, Math.max(0, top / maxScroll)));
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
  }, []);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const featuredSlug = invitations[0]?.slug ?? 'rizky-andini';
  const resolvedHeroTheme = resolveHeroMockupTheme(themes, siteContent.hero.mockupThemeId);
  const resolvedHeroInvitation = resolveThemeInvitation(resolvedHeroTheme, invitations);

  const filteredThemes = useMemo(() => {
    return themes.filter((t) => {
      const matchCat = activeCategory === 'Semua' || t.category === activeCategory;
      const matchSearch =
        !catalogSearch.trim() ||
        t.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
        t.category.toLowerCase().includes(catalogSearch.toLowerCase()) ||
        (t.regionLabel ?? '').toLowerCase().includes(catalogSearch.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [themes, activeCategory, catalogSearch]);

  const heroDepth = prefersReducedMotion ? 0 : Math.min(1, scrollY / 600);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#181715] flex flex-col selection:bg-[#C5A880]/30 relative overflow-x-hidden">
      {/* Navbar — Strictly public client catalog, preview, and order form (no admin links) */}
      <header
        className={`sticky top-0 z-40 backdrop-blur-md border-b border-[#E5DFD5] transition-all duration-300 ${
          scrollY > 24 ? 'bg-[#FAF9F6]/92 shadow-[0_4px_20px_rgba(24,23,21,0.04)]' : 'bg-[#FAF9F6]/80'
        }`}
      >
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 h-20 flex items-center justify-between gap-6">
          {/* Zone 1: Studio Brand / Logo */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="group flex items-center gap-3 text-left cursor-pointer min-w-0"
          >
            {siteContent.studioLogoUrl && !logoImgFailed ? (
              <img
                src={siteContent.studioLogoUrl}
                alt={`Logo ${siteContent.studioName}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgFailed(true)}
                className="h-8 sm:h-9 w-auto max-w-[84px] object-contain shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
              />
            ) : (
              <span className="w-9 h-9 rounded-xl bg-[#181715] text-[#FAF9F6] font-display font-semibold flex items-center justify-center text-base shrink-0">
                {(siteContent.studioName || 'YC')[0]}
              </span>
            )}
            <div className="min-w-0">
              <span className="font-display text-lg sm:text-xl font-semibold tracking-wide text-[#181715] block truncate">
                {siteContent.studioName}
              </span>
              <span className="text-[10px] font-mono-data uppercase tracking-[0.2em] text-[#736C62] block truncate">
                {siteContent.footer.description}
              </span>
            </div>
          </button>

          {/* Zone 2: Public Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#3E3A34]">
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
          </nav>

          {/* Zone 3: Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setOrderModalTheme(selectedThemeName ?? themes[0]?.name ?? 'Modern Minimalis');
                setOrderModalPackage('Eksklusif');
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
              className="text-left py-2 text-sm text-[#3E3A34] cursor-pointer"
            >
              {siteContent.nav.demoLabel}
            </button>
          </div>
        )}

        {/* Scroll reading progress hairline */}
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

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#FAF9F6] border-b border-[#E5DFD5]">
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 pt-10 pb-16 lg:pt-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col justify-center space-y-6 animate-fade-up will-change-transform">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAE6DC]/70 border border-[#DDD7CB] text-xs font-mono-data tracking-wider uppercase text-[#57524A] w-fit"
                style={{ transform: `translate3d(0, ${(-heroDepth * 16).toFixed(2)}px, 0)` }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#8F713D]" />
                {siteContent.hero.eyebrow}
              </div>

              <h1
                className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08] tracking-tight text-[#181715]"
                style={{ transform: `translate3d(0, ${(-heroDepth * 8).toFixed(2)}px, 0)` }}
              >
                {siteContent.hero.headline}
              </h1>

              <p className="text-base sm:text-lg text-[#57524A] leading-relaxed max-w-lg">
                {siteContent.hero.subheadline}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => scrollToSection('katalog')}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-sm font-medium hover:bg-[#2F2D29] transition-all duration-200 shadow-sm whitespace-nowrap cursor-pointer"
                >
                  {siteContent.hero.primaryCtaLabel}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateInvitation(featuredSlug)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#C9C1B3] text-[#181715] text-sm font-medium hover:bg-[#EFECE5] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {siteContent.hero.secondaryCtaLabel}
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 animate-fade-in will-change-transform">
              <div
                className="w-full"
                style={{
                  transform: `translate3d(0, ${(heroDepth * 14).toFixed(2)}px, 0) scale(${(1 - heroDepth * 0.015).toFixed(4)})`,
                }}
              >
                <div className="w-full h-[300px] sm:h-[400px] lg:h-full lg:min-h-[460px] rounded-2xl overflow-hidden border border-[#E5DFD5] bg-[#EFECE5] shadow-[0_14px_38px_rgba(24,23,21,0.06)]">
                  {resolvedHeroTheme && resolvedHeroInvitation && (
                    <HeroLatestMockupShowcase
                      theme={resolvedHeroTheme}
                      invitation={resolvedHeroInvitation}
                      onOpenPreview={() => onOpenPreview(resolvedHeroTheme)}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-[#E5DFD5] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {siteContent.hero.stats.map((stat, idx) => (
              <div key={`${stat.label}-${idx}`} className="space-y-1">
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[#181715]">
                  {stat.value}
                </p>
                <p className="text-xs text-[#736C62]">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Theme Catalog Section */}
      <section id="katalog" className="border-t border-[#E5DFD5] bg-[#F5F3EE]/60">
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-16 lg:py-24 space-y-10">
          <ScrollReveal variant="fade-up" duration={720} distance={26} bidirectional>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E5DFD5]">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-mono-data uppercase tracking-[0.22em] text-[#8F713D]">
                  Katalog Pilihan
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#181715]">
                  {siteContent.catalog.heading}
                </h2>
                <p className="text-sm text-[#57524A]">{siteContent.catalog.description}</p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#8C8375] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Cari tema, gaya, adat..."
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#D8D1C6] bg-white text-xs text-[#181715] focus:outline-none focus:border-[#7D6540]"
                  />
                </div>

                <div
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EAE6DC] border border-[#DDD7CB] self-start sm:self-auto overflow-x-auto max-w-full"
                  role="tablist"
                >
                  {FILTER_OPTIONS.map((cat) => {
                    const active = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveCategory(cat)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-white text-[#181715] shadow-xs'
                            : 'text-[#5C574E] hover:text-[#181715]'
                        }`}
                      >
                        {cat}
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

                        <button
                          type="button"
                          onClick={() => {
                            onSelectThemeName(theme.name);
                            setOrderModalTheme(theme.name);
                            setOrderModalPackage('Eksklusif');
                            setOrderModalOpen(true);
                          }}
                          className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Pesan Tema
                        </button>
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 max-w-5xl mx-auto items-stretch">
            {/* Paket Basic */}
            <ScrollReveal variant="fade-up" duration={740} distance={30} bidirectional className="h-full">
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

              <button
                type="button"
                onClick={() => {
                  setOrderModalTheme(selectedThemeName ?? themes[0]?.name ?? 'Modern Minimalis');
                  setOrderModalPackage(siteContent.pricing.basic.title);
                  setOrderModalOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg border border-[#181715] text-[#181715] text-sm font-medium hover:bg-[#181715] hover:text-[#FAF9F6] transition-colors cursor-pointer"
              >
                {siteContent.pricing.basic.buttonLabel}
              </button>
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

              <button
                type="button"
                onClick={() => {
                  setOrderModalTheme(selectedThemeName ?? themes[0]?.name ?? 'Modern Minimalis');
                  setOrderModalPackage(siteContent.pricing.exclusive.title);
                  setOrderModalOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-[#C5A880] text-[#181715] text-sm font-medium hover:bg-[#D4BA94] transition-colors cursor-pointer"
              >
                {siteContent.pricing.exclusive.buttonLabel}
              </button>
            </div>
            </ScrollReveal>
          </div>

          {/* Clean Comparison Table */}
          <ScrollReveal variant="zoom-soft" delay={60} duration={720} distance={22} bidirectional>
          <div className="mt-16 overflow-x-auto border border-[#E5DFD5] rounded-xl bg-white max-w-5xl mx-auto">
            <table className="w-full text-left border-collapse min-w-[520px]">
              <thead>
                <tr className="border-b border-[#E5DFD5] text-xs text-[#665F55] bg-[#FAF9F6]">
                  <th className="py-3.5 px-6 font-medium">Fitur &amp; Layanan</th>
                  <th className="py-3.5 px-6 font-medium text-center">{siteContent.pricing.comparisonHeadingBasic}</th>
                  <th className="py-3.5 px-6 font-medium text-center">{siteContent.pricing.comparisonHeadingExclusive}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE5] text-xs sm:text-sm text-[#3E3A34]">
                {siteContent.pricing.comparisonRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF9F6]">
                    <td className="py-3.5 px-6 font-medium text-[#181715]">{row.label}</td>
                    <td className="py-3.5 px-6 text-center text-[#57524A]">{row.basic}</td>
                    <td className="py-3.5 px-6 text-center font-medium text-[#7D6540]">{row.exclusive}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Footer — Strictly client navigation (no admin links) */}
      <footer className="border-t border-[#E5DFD5] bg-[#F5F3EE]">
        <ScrollReveal variant="fade-up" duration={680} distance={20} bidirectional>
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-[#181715] text-[#FAF9F6] font-display font-semibold flex items-center justify-center text-sm">
              {(siteContent.studioName || 'YC')[0]}
            </span>
            <p className="font-display text-lg font-medium text-[#181715]">
              {siteContent.studioName}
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
          </div>

          <p className="text-xs text-[#736C62]">{siteContent.footer.copyrightText}</p>
        </div>
        </ScrollReveal>
      </footer>

      {/* Floating Order Button */}
      <button
        type="button"
        onClick={() => {
          setOrderModalTheme(selectedThemeName ?? themes[0]?.name ?? 'Modern Minimalis');
          setOrderModalPackage('Eksklusif');
          setOrderModalOpen(true);
        }}
        className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#181715] text-[#FAF9F6] shadow-lg border border-white/10 hover:bg-[#2F2D29] transition-all duration-200 max-w-[calc(100vw-2.5rem)] cursor-pointer"
        title={
          selectedThemeName
            ? `Pesan tema ${selectedThemeName}`
            : siteContent.floatingWaLabel
        }
      >
        <MessageCircle className="w-4 h-4 shrink-0 text-[#C5A880]" />
        <span className="text-xs font-medium truncate max-w-[200px]">
          {selectedThemeName ? `Pesan: ${selectedThemeName}` : siteContent.floatingWaLabel}
        </span>
      </button>

      {/* Public Order Modal */}
      <OrderModal
        isOpen={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        defaultTheme={orderModalTheme}
        defaultPackage={orderModalPackage}
        whatsappNumber={siteContent.whatsappNumber}
        studioName={siteContent.studioName}
      />
    </div>
  );
};
