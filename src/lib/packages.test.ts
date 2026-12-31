import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPackageManualPromoPrice,
  applyPackageNormalPriceAndDiscount,
  resolvePackagePricing,
  resolvePackagesFromSiteContent,
  resolveSelectedPackageItem,
  resolveThemePricing,
  togglePackagePromo,
  updatePricingSlotPriceLabel,
  updatePricingSlotTitle,
} from './packages';
import type { SiteContent } from '../types';

function makeMinimalPricing(): SiteContent['pricing'] {
  return {
    visible: true,
    eyebrow: 'Paket',
    heading: 'Harga',
    description: 'Deskripsi',
    promoNote: '',
    sora: {
      enabled: true,
      eyebrow: 'Tier 1',
      title: 'Sora',
      priceLabel: 'Rp 59.000',
      normalPriceLabel: 'Rp 99.000',
      description: 'Clean',
      features: ['Fitur 1'],
      buttonLabel: 'Pilih Paket Sora',
    },
    dalkom: {
      enabled: true,
      eyebrow: 'Tier 2',
      title: 'Dalkom',
      priceLabel: 'Rp 119.000',
      normalPriceLabel: 'Rp 179.000',
      description: 'Sweet',
      features: ['Fitur 1', 'Fitur 2'],
      buttonLabel: 'Pilih Paket Dalkom',
    },
    kintsugi: {
      enabled: true,
      eyebrow: 'Tier 3',
      title: 'Kintsugi',
      priceLabel: 'Rp 229.000',
      normalPriceLabel: 'Rp 349.000',
      description: 'Luxury',
      features: ['Fitur 1', 'Fitur 2', 'Fitur 3'],
      buttonLabel: 'Pilih Paket Kintsugi',
    },
    showComparisonTable: false,
    comparisonFeatureHeading: 'Fitur',
    comparisonHeadingSora: 'Sora',
    comparisonHeadingDalkom: 'Dalkom',
    comparisonHeadingKintSugi: 'Kintsugi',
    comparisonRows: [],
  };
}

test('resolvePackagePricing preserves custom freeform price labels and strikethrough prices', () => {
  const numericFreeform = resolvePackagePricing({
    priceLabel: 'Rp 75.000 (Best Deal)',
    normalPriceLabel: 'Rp 150.000',
  });
  assert.equal(numericFreeform.priceLabel, 'Rp 75.000 (Best Deal)');
  assert.equal(numericFreeform.normalPriceLabel, 'Rp 150.000');
  assert.equal(numericFreeform.hasPromo, true);

  const textOnly = resolvePackagePricing({
    priceLabel: 'Gratis Spesial',
    normalPriceLabel: 'Rp 99.000',
  });
  assert.equal(textOnly.priceLabel, 'Gratis Spesial');
  assert.equal(textOnly.normalPriceLabel, 'Rp 99.000');
  assert.equal(textOnly.hasPromo, true);

  const singleCustom = resolvePackagePricing({
    priceLabel: 'Mulai 50rb',
    normalPriceLabel: '',
  });
  assert.equal(singleCustom.priceLabel, 'Mulai 50rb');
  assert.equal(singleCustom.normalPriceLabel, '');
  assert.equal(singleCustom.hasPromo, false);
});

test('resolvePackagesFromSiteContent preserves typed pricing across all tiers', () => {
  const pricing = makeMinimalPricing();
  pricing.sora.priceLabel = '50rb Hemat';
  pricing.sora.normalPriceLabel = '120rb';

  const resolved = resolvePackagesFromSiteContent(pricing);
  const sora = resolved.find((p) => p.slot === 'sora');
  assert.ok(sora);
  assert.equal(sora.priceLabel, '50rb Hemat');
  assert.equal(sora.normalPriceLabel, '120rb');
});

test('applyPackageNormalPriceAndDiscount and updatePricingSlotTitle update package fields consistently', () => {
  const pricing = makeMinimalPricing();
  const discounted = applyPackageNormalPriceAndDiscount(pricing.sora, 200000, 25);
  assert.equal(discounted.normalPrice, 200000);
  assert.equal(discounted.discountPercent, 25);
  assert.equal(discounted.priceLabel, 'Rp 150.000');
  assert.equal(discounted.normalPriceLabel, 'Rp 200.000');

  const renamed = updatePricingSlotTitle(pricing, 'sora', 'Starter Pro');
  assert.equal(renamed.sora.title, 'Starter Pro');
  assert.equal(renamed.sora.buttonLabel, 'Pilih Paket Starter Pro');
  assert.equal(renamed.comparisonHeadingSora, 'Starter Pro');
});

test('applyPackageManualPromoPrice and togglePackagePromo preserve exact promo values', () => {
  const pricing = makeMinimalPricing();
  const manual = applyPackageManualPromoPrice(pricing.dalkom, 200000, 149000);
  assert.equal(manual.normalPrice, 200000);
  assert.equal(manual.promoPrice, 149000);
  assert.equal(manual.promoEnabled, true);
  assert.equal(manual.priceLabel, 'Rp 149.000');
  assert.equal(manual.normalPriceLabel, 'Rp 200.000');

  const resolvedManual = resolvePackagePricing(manual);
  assert.equal(resolvedManual.finalPrice, 149000);
  assert.equal(resolvedManual.savings, 51000);
  assert.equal(resolvedManual.discountPercent, 26);

  const syncedTheme = resolveThemePricing(
    { id: 'dalkom-sage', category: 'Dalkom', priceBasic: 200000, priceExclusive: 200000 },
    { ...pricing, dalkom: manual }
  );
  assert.equal(syncedTheme.basic.finalPrice, 149000);
  assert.equal(syncedTheme.hasPromo, true);

  const promoOff = togglePackagePromo(manual, false);
  assert.equal(promoOff.promoEnabled, false);
  assert.equal(promoOff.priceLabel, 'Rp 200.000');
  assert.equal(promoOff.normalPriceLabel, '');
  assert.equal(resolvePackagePricing(promoOff).hasPromo, false);

  const promoBackOn = togglePackagePromo(promoOff, true);
  assert.equal(promoBackOn.promoEnabled, true);
  assert.equal(promoBackOn.priceLabel, 'Rp 149.000');
  assert.equal(promoBackOn.normalPriceLabel, 'Rp 200.000');
});

test('resolveSelectedPackageItem matches exact package tier and nominal price across Sora, Dalkom, Kintsugi', () => {
  const pricing = updatePricingSlotTitle(makeMinimalPricing(), 'kintsugi', 'Signature Gold ');
  pricing.sora = applyPackageManualPromoPrice(pricing.sora, 99000, 49000);
  pricing.kintsugi = applyPackageManualPromoPrice(pricing.kintsugi, 349000, 249000);

  const soraItem = resolveSelectedPackageItem('Sora', pricing);
  assert.equal(soraItem.slot, 'sora');
  assert.equal(soraItem.name, 'Sora');
  assert.equal(soraItem.finalPrice, 49000);

  const kintsugiItem = resolveSelectedPackageItem('Signature Gold', pricing);
  assert.equal(kintsugiItem.slot, 'kintsugi');
  assert.equal(kintsugiItem.name, 'Signature Gold');
  assert.equal(kintsugiItem.finalPrice, 249000);
});

test('updatePricingSlotPriceLabel keeps resolvePackagePricing synced after promo price edits', () => {
  const pricing = makeMinimalPricing();
  const baseWithPromo = applyPackageManualPromoPrice(pricing.dalkom, 179000, 119000);
  const edited = updatePricingSlotPriceLabel(baseWithPromo, 'Rp 95.000');
  const resolved = resolvePackagePricing(edited);
  assert.equal(resolved.finalPrice, 95000);
  assert.equal(resolved.priceLabel, 'Rp 95.000');
  assert.equal(resolved.hasPromo, true);
});

