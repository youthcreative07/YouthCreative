import { DalkomSageTheme } from './DalkomSageTheme';
import { DalkomTerracottaTheme } from './DalkomTerracottaTheme';
import { KintsugiIvoryTheme } from './KintsugiIvoryTheme';
import { KintsugiObsidianTheme } from './KintsugiObsidianTheme';
import { SoraCloudTheme } from './SoraCloudTheme';
import { SoraMinimalTheme } from './SoraMinimalTheme';
import { resolveCoreThemeId, type ThemeReactComponent } from './themeRegistry';
import type { CoreThemeId } from './types';

export * from './types';
export * from './themeRegistry';
export {
  SoraMinimalTheme,
  SoraCloudTheme,
  DalkomSageTheme,
  DalkomTerracottaTheme,
  KintsugiObsidianTheme,
  KintsugiIvoryTheme,
};

export const THEME_COMPONENT_MAP: Record<CoreThemeId, ThemeReactComponent> = {
  'sora-minimal': SoraMinimalTheme,
  'sora-cloud': SoraCloudTheme,
  'dalkom-sage': DalkomSageTheme,
  'dalkom-terracotta': DalkomTerracottaTheme,
  'kintsugi-obsidian': KintsugiObsidianTheme,
  'kintsugi-ivory': KintsugiIvoryTheme,
};

export function getThemeComponentById(
  themeIdOrName?: string | null,
  fallbackTier?: string | null
): ThemeReactComponent {
  const coreId = resolveCoreThemeId(themeIdOrName, fallbackTier);
  return THEME_COMPONENT_MAP[coreId] ?? SoraMinimalTheme;
}
