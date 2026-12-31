import type { PackageTier, PricingPackageContent, SiteContent } from '../types';

export type PackageSlotKey = 'sora' | 'dalkom' | 'kintsugi';

export interface ResolvedPackageItem {
  slot: PackageSlotKey;
  enabled: boolean;
  name: string;
  eyebrow: string;
  priceLabel: string;
  normalPriceLabel: string;
  normalPrice: number;
  finalPrice: number;
  discountPercent: number;
  savings: number;
  hasPromo: boolean;
  badge: string;
  description: string;
  features: string[];
  buttonLabel: string;
  isBestSeller: boolean;
  isDarkLuxury: boolean;
}

export interface DiscountCalculationResult {
  normalPrice: number;
  discountPercent: number;
  finalPrice: number;
  savings: number;
  hasPromo: boolean;
}

export function clampDiscountPercent(raw?: number | string | null): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(99, Math.round(num));
}

export function parseRupiahAmount(input?: string | number | null): number {
  if (typeof input === 'number') {
    return Number.isFinite(input) && input > 0 ? Math.round(input) : 0;
  }
  const digits = String(input ?? '').replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = Number(digits);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
}

export function formatRupiahPlain(amount: number): string {
  const safe = Number.isFinite(amount) && amount > 0 ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export function calculateDiscountedPrice(
  rawNormalPrice: number | string | null | undefined,
  rawDiscountPercent?: number | string | null
): DiscountCalculationResult {
  const normalPrice = parseRupiahAmount(rawNormalPrice);
  const discountPercent = clampDiscountPercent(rawDiscountPercent);
  if (normalPrice <= 0 || discountPercent <= 0) {
    return {
      normalPrice,
      discountPercent: 0,
      finalPrice: normalPrice,
      savings: 0,
      hasPromo: false,
    };
  }
  const finalPrice = Math.max(0, Math.round(normalPrice * (1 - discountPercent / 100)));
  const savings = Math.max(0, normalPrice - finalPrice);
  return {
    normalPrice,
    discountPercent,
    finalPrice,
    savings,
    hasPromo: savings > 0,
  };
}

export function resolvePackagePricing(
  pkg?: Partial<PricingPackageContent> | null
): DiscountCalculationResult & { priceLabel: string; normalPriceLabel: string } {
  const hasExplicitNormal = typeof pkg?.normalPrice === 'number' && pkg.normalPrice > 0;
  const hasExplicitPercent = typeof pkg?.discountPercent === 'number';
  const hasExplicitPromoPrice = typeof pkg?.promoPrice === 'number' && pkg.promoPrice > 0;
  const isPromoExplicitlyOff = pkg?.promoEnabled === false;

  if (hasExplicitNormal || hasExplicitPercent || hasExplicitPromoPrice || isPromoExplicitlyOff) {
    const baseNormal = hasExplicitNormal
      ? Math.round(pkg!.normalPrice!)
      : parseRupiahAmount(pkg?.normalPriceLabel) || parseRupiahAmount(pkg?.priceLabel);

    if (isPromoExplicitlyOff) {
      return {
        normalPrice: baseNormal,
        discountPercent: 0,
        finalPrice: baseNormal,
        savings: 0,
        hasPromo: false,
        priceLabel: baseNormal > 0 ? formatRupiahPlain(baseNormal) : (pkg?.priceLabel ?? ''),
        normalPriceLabel: '',
      };
    }

    if (
      hasExplicitPromoPrice &&
      baseNormal > 0 &&
      Math.round(pkg!.promoPrice!) < baseNormal
    ) {
      const exactFinal = Math.round(pkg!.promoPrice!);
      const savings = baseNormal - exactFinal;
      const pct = clampDiscountPercent((savings / baseNormal) * 100);
      return {
        normalPrice: baseNormal,
        discountPercent: pct,
        finalPrice: exactFinal,
        savings,
        hasPromo: true,
        priceLabel: formatRupiahPlain(exactFinal),
        normalPriceLabel: formatRupiahPlain(baseNormal),
      };
    }

    const calc = calculateDiscountedPrice(baseNormal, pkg?.discountPercent ?? 0);
    return {
      ...calc,
      priceLabel: calc.normalPrice > 0 ? formatRupiahPlain(calc.finalPrice) : (pkg?.priceLabel ?? ''),
      normalPriceLabel: calc.hasPromo ? formatRupiahPlain(calc.normalPrice) : '',
    };
  }

  // Legacy fallback: infer numeric values from formatted strings so existing data displays cleanly
  const parsedFinal = parseRupiahAmount(pkg?.priceLabel);
  const parsedNormal = parseRupiahAmount(pkg?.normalPriceLabel);
  if (parsedNormal > parsedFinal && parsedFinal > 0) {
    const inferredPercent = clampDiscountPercent(((parsedNormal - parsedFinal) / parsedNormal) * 100);
    return {
      normalPrice: parsedNormal,
      discountPercent: inferredPercent,
      finalPrice: parsedFinal,
      savings: parsedNormal - parsedFinal,
      hasPromo: true,
      priceLabel: pkg?.priceLabel ?? formatRupiahPlain(parsedFinal),
      normalPriceLabel: pkg?.normalPriceLabel ?? formatRupiahPlain(parsedNormal),
    };
  }

  const singlePrice = parsedFinal || parsedNormal;
  return {
    normalPrice: singlePrice,
    discountPercent: 0,
    finalPrice: singlePrice,
    savings: 0,
    hasPromo: Boolean(pkg?.normalPriceLabel?.trim()),
    priceLabel: pkg?.priceLabel ?? (singlePrice > 0 ? formatRupiahPlain(singlePrice) : ''),
    normalPriceLabel: pkg?.normalPriceLabel ?? '',
  };
}

export function applyPackageNormalPriceAndDiscount(
  pkg: PricingPackageContent,
  normalPrice: number,
  discountPercent: number
): PricingPackageContent {
  const calc = calculateDiscountedPrice(normalPrice, discountPercent);
  return {
    ...pkg,
    normalPrice: calc.normalPrice,
    discountPercent: calc.discountPercent,
    promoPrice: undefined,
    promoEnabled: calc.hasPromo,
    priceLabel: calc.normalPrice > 0 ? formatRupiahPlain(calc.finalPrice) : '',
    normalPriceLabel: calc.hasPromo ? formatRupiahPlain(calc.normalPrice) : '',
  };
}

export function applyPackageManualPromoPrice(
  pkg: PricingPackageContent,
  rawNormalPrice: number | string,
  rawPromoPrice: number | string
): PricingPackageContent {
  const normalPrice = parseRupiahAmount(rawNormalPrice);
  const promoPrice = parseRupiahAmount(rawPromoPrice);

  if (normalPrice <= 0) {
    return {
      ...pkg,
      normalPrice: 0,
      discountPercent: 0,
      promoPrice: undefined,
      promoEnabled: false,
      priceLabel: '',
      normalPriceLabel: '',
    };
  }

  if (promoPrice <= 0 || promoPrice >= normalPrice) {
    return {
      ...pkg,
      normalPrice,
      discountPercent: 0,
      promoPrice: undefined,
      promoEnabled: true,
      priceLabel: formatRupiahPlain(normalPrice),
      normalPriceLabel: '',
    };
  }

  const savings = normalPrice - promoPrice;
  const pct = clampDiscountPercent((savings / normalPrice) * 100);
  return {
    ...pkg,
    normalPrice,
    discountPercent: pct,
    promoPrice,
    promoEnabled: true,
    priceLabel: formatRupiahPlain(promoPrice),
    normalPriceLabel: formatRupiahPlain(normalPrice),
  };
}

export function togglePackagePromo(
  pkg: PricingPackageContent,
  enabled: boolean
): PricingPackageContent {
  const current = resolvePackagePricing({ ...pkg, promoEnabled: true });
  const baseNormal =
    current.normalPrice > 0
      ? current.normalPrice
      : parseRupiahAmount(pkg.normalPriceLabel) || parseRupiahAmount(pkg.priceLabel);

  if (!enabled) {
    return {
      ...pkg,
      normalPrice: baseNormal,
      promoEnabled: false,
      priceLabel: baseNormal > 0 ? formatRupiahPlain(baseNormal) : pkg.priceLabel,
      normalPriceLabel: '',
    };
  }

  const nextPct =
    pkg.discountPercent && pkg.discountPercent > 0
      ? clampDiscountPercent(pkg.discountPercent)
      : current.discountPercent > 0
        ? current.discountPercent
        : 20;

  if (pkg.promoPrice && pkg.promoPrice > 0 && baseNormal > pkg.promoPrice) {
    return applyPackageManualPromoPrice(pkg, baseNormal, pkg.promoPrice);
  }
  return applyPackageNormalPriceAndDiscount(pkg, baseNormal, nextPct);
}

export function resolveThemePricing(
  theme: {
    id?: string;
    name?: string;
    category?: string;
    regionLabel?: string;
    priceBasic: number;
    priceExclusive: number;
    discountPercent?: number;
  },
  sitePricing?: SiteContent['pricing']
) {
  if (sitePricing) {
    const slotKey = resolvePackageSlot(
      theme.category || theme.regionLabel || theme.id || theme.name,
      sitePricing
    );
    const pkg = sitePricing[slotKey];
    if (pkg) {
      const pkgCalc = resolvePackagePricing(pkg);
      if (pkgCalc.normalPrice > 0) {
        const syncedBasic: DiscountCalculationResult = {
          normalPrice: pkgCalc.normalPrice,
          discountPercent: pkgCalc.discountPercent,
          finalPrice: pkgCalc.finalPrice,
          savings: pkgCalc.savings,
          hasPromo: pkgCalc.hasPromo,
        };
        const exclusiveBase =
          theme.priceExclusive > pkgCalc.normalPrice ? theme.priceExclusive : pkgCalc.normalPrice;
        const syncedExclusive: DiscountCalculationResult =
          exclusiveBase === pkgCalc.normalPrice
            ? syncedBasic
            : calculateDiscountedPrice(exclusiveBase, pkgCalc.discountPercent);
        return {
          discountPercent: pkgCalc.discountPercent,
          hasPromo: syncedBasic.hasPromo || syncedExclusive.hasPromo,
          basic: syncedBasic,
          exclusive: syncedExclusive,
        };
      }
    }
  }

  const pct = clampDiscountPercent(theme.discountPercent);
  const basic = calculateDiscountedPrice(theme.priceBasic, pct);
  const exclusive = calculateDiscountedPrice(theme.priceExclusive, pct);
  return {
    discountPercent: pct,
    hasPromo: basic.hasPromo || exclusive.hasPromo,
    basic,
    exclusive,
  };
}

export function syncThemesPricingWithPackages<
  T extends {
    id?: string;
    name?: string;
    category?: string;
    regionLabel?: string;
    priceBasic: number;
    priceExclusive: number;
    discountPercent?: number;
  },
>(themes: T[], sitePricing?: SiteContent['pricing']): T[] {
  if (!sitePricing) return themes;
  return themes.map((theme) => {
    const slotKey = resolvePackageSlot(
      theme.category || theme.regionLabel || theme.id || theme.name,
      sitePricing
    );
    const pkg = sitePricing[slotKey];
    if (!pkg) return theme;
    const pkgCalc = resolvePackagePricing(pkg);
    if (pkgCalc.normalPrice <= 0) return theme;
    const sameBasic = theme.priceBasic === pkgCalc.normalPrice;
    const sameExclusive = theme.priceExclusive === pkgCalc.normalPrice;
    const sameDiscount = (theme.discountPercent ?? 0) === pkgCalc.discountPercent;
    if (sameBasic && sameExclusive && sameDiscount) return theme;
    return {
      ...theme,
      priceBasic: pkgCalc.normalPrice,
      priceExclusive: pkgCalc.normalPrice,
      discountPercent: pkgCalc.discountPercent,
    };
  });
}

const DEFAULT_SLOT_NAMES: Record<PackageSlotKey, string> = {
  sora: 'Sora',
  dalkom: 'Dalkom',
  kintsugi: 'Kintsugi',
};

export function resolvePackageSlot(
  rawPackage?: string | null,
  pricing?: SiteContent['pricing']
): PackageSlotKey {
  const clean = String(rawPackage ?? '').trim().toLowerCase();
  if (!clean) return 'dalkom';

  if (pricing) {
    const slots: PackageSlotKey[] = ['sora', 'dalkom', 'kintsugi'];
    for (const slot of slots) {
      const title = pricing[slot]?.title?.trim().toLowerCase();
      if (title && clean === title) {
        return slot;
      }
    }
  }

  if (clean.includes('sora') || clean.includes('basic')) return 'sora';
  if (clean.includes('kintsugi') || clean.includes('eksklusif')) {
    return 'kintsugi';
  }
  if (clean.includes('dalkom')) return 'dalkom';
  return 'dalkom';
}

export function normalizePackageTierToCanonical(rawPackage?: string | null): PackageTier {
  const slot = resolvePackageSlot(rawPackage);
  if (slot === 'sora') return 'Sora';
  if (slot === 'kintsugi') return 'Kintsugi';
  return 'Dalkom';
}

export function isPackageSlotActive(pkg?: PricingPackageContent | null): boolean {
  if (!pkg) return false;
  return pkg.enabled !== false && pkg.title.trim().length > 0;
}

export function resolvePackagesFromSiteContent(
  pricing?: SiteContent['pricing']
): ResolvedPackageItem[] {
  const slots: PackageSlotKey[] = ['sora', 'dalkom', 'kintsugi'];
  return slots.map((slot) => {
    const pkg = pricing?.[slot];
    const enabled = isPackageSlotActive(pkg);
    const rawTitle = pkg?.title !== undefined ? pkg.title : DEFAULT_SLOT_NAMES[slot];
    const title = rawTitle.trim();
    const computed = resolvePackagePricing(pkg);
    return {
      slot,
      enabled,
      name: title,
      eyebrow: pkg?.eyebrow ?? pkg?.hanja ?? '',
      priceLabel: computed.priceLabel,
      normalPriceLabel: computed.normalPriceLabel,
      normalPrice: computed.normalPrice,
      finalPrice: computed.finalPrice,
      discountPercent: computed.discountPercent,
      savings: computed.savings,
      hasPromo: computed.hasPromo,
      badge: pkg?.badge ?? '',
      description: pkg?.description ?? '',
      features: Array.isArray(pkg?.features) ? pkg.features : [],
      buttonLabel: pkg?.buttonLabel ?? (title.trim() ? `Pilih Paket ${title}` : 'Pilih Paket'),
      isBestSeller: slot === 'dalkom',
      isDarkLuxury: slot === 'kintsugi',
    };
  });
}

export function resolveActivePackagesFromSiteContent(
  pricing?: SiteContent['pricing']
): ResolvedPackageItem[] {
  return resolvePackagesFromSiteContent(pricing).filter((p) => p.enabled);
}

export function getPackageDisplayNameForSlot(
  slot: PackageSlotKey,
  pricing?: SiteContent['pricing']
): { active: boolean; name: string } {
  if (!pricing) {
    return { active: true, name: DEFAULT_SLOT_NAMES[slot] };
  }
  const pkg = pricing[slot];
  if (!isPackageSlotActive(pkg)) {
    return { active: false, name: '' };
  }
  return { active: true, name: pkg.title.trim() };
}

export function getDefaultPackageName(pricing?: SiteContent['pricing']): string {
  const active = resolveActivePackagesFromSiteContent(pricing);
  const dalkom = active.find((p) => p.slot === 'dalkom');
  return dalkom?.name || active[0]?.name || 'Dalkom';
}

export function updatePricingSlotTitle(
  pricing: SiteContent['pricing'],
  slot: PackageSlotKey,
  nextTitle: string
): SiteContent['pricing'] {
  const current = pricing[slot];
  const prevTitle = current.title.trim();
  const trimmedNext = nextTitle.trim();
  const prevAutoBtn = prevTitle ? `Pilih Paket ${prevTitle}` : 'Pilih Paket';
  const shouldSyncBtn =
    !current.buttonLabel.trim() || current.buttonLabel.trim() === prevAutoBtn;

  const nextButtonLabel = shouldSyncBtn
    ? trimmedNext
      ? `Pilih Paket ${trimmedNext}`
      : 'Pilih Paket'
    : current.buttonLabel;

  const headingKey =
    slot === 'sora'
      ? 'comparisonHeadingSora'
      : slot === 'dalkom'
        ? 'comparisonHeadingDalkom'
        : 'comparisonHeadingKintSugi';

  return {
    ...pricing,
    [headingKey]: trimmedNext || DEFAULT_SLOT_NAMES[slot],
    [slot]: {
      ...current,
      title: nextTitle,
      buttonLabel: nextButtonLabel,
    },
  };
}

export function updatePricingSlotPriceLabel(
  pkg: PricingPackageContent,
  nextPriceLabel: string
): PricingPackageContent {
  const numeric = parseRupiahAmount(nextPriceLabel);
  if (numeric <= 0) {
    return {
      ...pkg,
      priceLabel: nextPriceLabel,
      normalPrice: undefined,
      promoPrice: undefined,
      discountPercent: undefined,
      promoEnabled: undefined,
    };
  }

  if (pkg.promoEnabled === false) {
    return {
      ...pkg,
      priceLabel: nextPriceLabel,
      normalPrice: numeric,
      promoPrice: undefined,
      discountPercent: 0,
      normalPriceLabel: '',
    };
  }

  const baseNormal =
    typeof pkg.normalPrice === 'number' && pkg.normalPrice > 0
      ? Math.round(pkg.normalPrice)
      : parseRupiahAmount(pkg.normalPriceLabel);

  if (baseNormal > numeric) {
    const pct = clampDiscountPercent(((baseNormal - numeric) / baseNormal) * 100);
    return {
      ...pkg,
      priceLabel: nextPriceLabel,
      normalPrice: baseNormal,
      promoPrice: numeric,
      discountPercent: pct,
      promoEnabled: true,
      normalPriceLabel: formatRupiahPlain(baseNormal),
    };
  }

  return {
    ...pkg,
    priceLabel: nextPriceLabel,
    normalPrice: numeric,
    promoPrice: undefined,
    discountPercent: 0,
    promoEnabled: undefined,
    normalPriceLabel: '',
  };
}

export function resolveSelectedPackageItem(
  rawPackage?: string | null,
  pricing?: SiteContent['pricing']
): ResolvedPackageItem {
  const allPackages = resolvePackagesFromSiteContent(pricing);
  const activePackages = allPackages.filter((p) => p.enabled);
  const pool = activePackages.length > 0 ? activePackages : allPackages;
  const clean = String(rawPackage ?? '').trim().toLowerCase();

  if (clean) {
    const exactMatch = pool.find((p) => p.name.trim().toLowerCase() === clean);
    if (exactMatch) return exactMatch;
  }

  const slot = resolvePackageSlot(rawPackage, pricing);
  return (
    pool.find((p) => p.slot === slot) ??
    allPackages.find((p) => p.slot === slot) ??
    pool[0] ??
    allPackages[0]
  );
}

