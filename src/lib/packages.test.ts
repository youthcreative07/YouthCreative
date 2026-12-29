import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPackageNormalPriceAndDiscount,
  resolvePackagePricing,
  resolvePackagesFromSiteContent,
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
