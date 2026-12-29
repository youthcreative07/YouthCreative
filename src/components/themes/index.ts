import { DalkomJawaTheme } from './DalkomJawaTheme';
import { DalkomSageTheme } from './DalkomSageTheme';
import { DalkomTerracottaTheme } from './DalkomTerracottaTheme';
import { KintsugiIvoryTheme } from './KintsugiIvoryTheme';
import { KintsugiJawaTheme } from './KintsugiJawaTheme';
import { KintsugiObsidianTheme } from './KintsugiObsidianTheme';
import { SoraCloudTheme } from './SoraCloudTheme';
import { SoraJawaTheme } from './SoraJawaTheme';
import { SoraMinimalTheme } from './SoraMinimalTheme';
import { resolveCoreThemeId, type ThemeReactComponent } from './themeRegistry';
import type { CoreThemeId } from './types';

export * from './types';
export * from './themeRegistry';
export {
  SoraMinimalTheme,
  SoraCloudTheme,
  SoraJawaTheme,
  DalkomSageTheme,
  DalkomTerracottaTheme,
  DalkomJawaTheme,
  KintsugiObsidianTheme,
  KintsugiIvoryTheme,
  KintsugiJawaTheme,
};

export const THEME_COMPONENT_MAP: Record<CoreThemeId, ThemeReactComponent> = {
  'sora-minimal': SoraMinimalTheme,
  'sora-cloud': SoraCloudTheme,
  'sora-jawa': SoraJawaTheme,
  'dalkom-sage': DalkomSageTheme,
  'dalkom-terracotta': DalkomTerracottaTheme,
  'dalkom-jawa': DalkomJawaTheme,
  'kintsugi-obsidian': KintsugiObsidianTheme,
  'kintsugi-ivory': KintsugiIvoryTheme,
  'kintsugi-jawa': KintsugiJawaTheme,
};

export function getThemeComponentById(
  themeIdOrName?: string | null,
  fallbackTier?: string | null
): ThemeReactComponent {
  const coreId = resolveCoreThemeId(themeIdOrName, fallbackTier);
  return THEME_COMPONENT_MAP[coreId] ?? SoraMinimalTheme;
}
