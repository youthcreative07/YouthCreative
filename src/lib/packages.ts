import type { PackageTier, PricingPackageContent, SiteContent } from '../types';

export type PackageSlotKey = 'sora' | 'dalkom' | 'kintsugi';

export interface ResolvedPackageItem {
  slot: PackageSlotKey;
  enabled: boolean;
  name: string;
  eyebrow: string;
  priceLabel: string;
  normalPriceLabel: string;
  badge: string;
  description: string;
  features: string[];
  buttonLabel: string;
  isBestSeller: boolean;
  isDarkLuxury: boolean;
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
    const title = pkg?.title !== undefined ? pkg.title : DEFAULT_SLOT_NAMES[slot];
    return {
      slot,
      enabled,
      name: title,
      eyebrow: pkg?.eyebrow ?? pkg?.hanja ?? '',
      priceLabel: pkg?.priceLabel ?? '',
      normalPriceLabel: pkg?.normalPriceLabel ?? '',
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
