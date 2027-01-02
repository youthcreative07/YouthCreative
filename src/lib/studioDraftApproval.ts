import type {
  Invitation,
  InvitationPendingDraft,
  ThemeOverrideSnapshot,
  ThemePendingDraft,
  ThemeTemplate,
} from '../types';

export function extractThemeOverrideSnapshot(theme: ThemeTemplate): ThemeOverrideSnapshot {
  return structuredClone({
    name: theme.name,
    category: theme.category,
    palette: theme.palette,
    swatches: theme.swatches,
    typographyStyle: theme.typographyStyle,
    animationPreset: theme.animationPreset,
    motionLevel: theme.motionLevel,
    coverVariant: theme.coverVariant,
    ornamentStyle: theme.ornamentStyle,
    patternStyle: theme.patternStyle,
    layoutArchetype: theme.layoutArchetype,
    customDesign: theme.customDesign,
  });
}

export function applyThemeOverrideToTheme(
  baseTheme: ThemeTemplate,
  override?: ThemeOverrideSnapshot | null
): ThemeTemplate {
  if (!override) return baseTheme;
  return {
    ...baseTheme,
    ...(override.name ? { name: override.name } : {}),
    ...(override.category ? { category: override.category } : {}),
    ...(override.palette ? { palette: structuredClone(override.palette) } : {}),
    ...(override.swatches ? { swatches: [...override.swatches] } : {}),
    ...(override.typographyStyle ? { typographyStyle: override.typographyStyle } : {}),
    ...(override.animationPreset ? { animationPreset: override.animationPreset } : {}),
    ...(override.motionLevel ? { motionLevel: override.motionLevel } : {}),
    ...(override.coverVariant ? { coverVariant: override.coverVariant } : {}),
    ...(override.ornamentStyle ? { ornamentStyle: override.ornamentStyle } : {}),
    ...(override.patternStyle ? { patternStyle: override.patternStyle } : {}),
    ...(override.layoutArchetype ? { layoutArchetype: override.layoutArchetype } : {}),
    ...(override.customDesign ? { customDesign: structuredClone(override.customDesign) } : {}),
    id: baseTheme.id,
  };
}

export function stripInvitationDraftFields(
  inv: Invitation
): Omit<Invitation, 'pendingDraft' | 'hasPendingApproval' | 'approvalStatus' | 'approvedAt'> {
  const {
    pendingDraft: _pending,
    hasPendingApproval: _hasPending,
    approvalStatus: _approvalStatus,
    approvedAt: _approvedAt,
    ...rest
  } = structuredClone(inv);
  return rest;
}

export function stripThemeDraftFields(
  theme: ThemeTemplate
): Omit<ThemeTemplate, 'pendingDraft' | 'hasPendingApproval' | 'approvedAt'> {
  const {
    pendingDraft: _pending,
    hasPendingApproval: _hasPending,
    approvedAt: _approvedAt,
    ...rest
  } = structuredClone(theme);
  return rest;
}

/**
 * Wraps edits to a client invitation into `pendingDraft` without touching
 * the live public fields. For brand new invitations not yet saved publicly,
 * `isPublished` is forced to `false` until explicitly approved.
 */
export function buildInvitationWithPendingDraft(params: {
  liveBase: Invitation;
  editedInvitation: Invitation;
  editedTheme: ThemeTemplate;
  isBrandNewPublicRecord: boolean;
  note?: string;
  nowIso?: string;
}): Invitation {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const cleanEditedInv = stripInvitationDraftFields(params.editedInvitation);
  const themeOverride = extractThemeOverrideSnapshot(params.editedTheme);
  const pendingDraft: InvitationPendingDraft = {
    savedAt: nowIso,
    ...(params.note?.trim() ? { note: params.note.trim() } : {}),
    invitation: cleanEditedInv,
    themeOverride,
  };

  if (params.isBrandNewPublicRecord) {
    return {
      ...stripInvitationDraftFields(params.liveBase),
      isPublished: false,
      approvalStatus: 'pending',
      hasPendingApproval: true,
      pendingDraft,
      updatedAt: nowIso,
    };
  }

  return {
    ...params.liveBase,
    approvalStatus: 'pending',
    hasPendingApproval: true,
    pendingDraft,
    updatedAt: nowIso,
  };
}

/**
 * Promotes `invitation.pendingDraft` into the live public fields of the invitation
 * and clears the pending draft marker.
 */
export function approveInvitationPendingDraft(
  inv: Invitation,
  nowIso = new Date().toISOString()
): Invitation {
  const pending = inv.pendingDraft;
  if (!pending) {
    return {
      ...inv,
      isPublished: true,
      approvalStatus: 'approved',
      hasPendingApproval: false,
      approvedAt: nowIso,
      updatedAt: nowIso,
    };
  }
  const nextInv: Invitation = {
    ...stripInvitationDraftFields(inv),
    ...structuredClone(pending.invitation),
    id: inv.id,
    isPublished: true,
    customThemeOverride: pending.themeOverride
      ? structuredClone(pending.themeOverride)
      : inv.customThemeOverride,
    approvalStatus: 'approved',
    hasPendingApproval: false,
    pendingDraft: undefined,
    approvedAt: nowIso,
    updatedAt: nowIso,
  };
  return nextInv;
}

export function discardInvitationPendingDraft(
  inv: Invitation,
  nowIso = new Date().toISOString()
): Invitation {
  const {
    pendingDraft: _pending,
    ...rest
  } = inv;
  return {
    ...rest,
    hasPendingApproval: false,
    approvalStatus: inv.isPublished ? 'approved' : 'draft',
    updatedAt: nowIso,
  };
}

/**
 * Wraps edits to a catalog theme into `pendingDraft` without modifying
 * the live public theme visible on the website catalog/homepage.
 */
export function buildThemeWithPendingDraft(params: {
  liveTheme: ThemeTemplate;
  editedTheme: ThemeTemplate;
  note?: string;
  nowIso?: string;
}): ThemeTemplate {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const pendingDraft: ThemePendingDraft = {
    savedAt: nowIso,
    ...(params.note?.trim() ? { note: params.note.trim() } : {}),
    theme: stripThemeDraftFields(params.editedTheme),
  };
  return {
    ...params.liveTheme,
    hasPendingApproval: true,
    pendingDraft,
    updatedAt: nowIso,
  };
}

export function approveThemePendingDraft(
  theme: ThemeTemplate,
  nowIso = new Date().toISOString()
): ThemeTemplate {
  const pending = theme.pendingDraft;
  if (!pending) {
    return {
      ...theme,
      hasPendingApproval: false,
      approvedAt: nowIso,
      updatedAt: nowIso,
    };
  }
  return {
    ...structuredClone(pending.theme),
    id: theme.id,
    hasPendingApproval: false,
    pendingDraft: undefined,
    approvedAt: nowIso,
    updatedAt: nowIso,
  };
}

export function discardThemePendingDraft(
  theme: ThemeTemplate,
  nowIso = new Date().toISOString()
): ThemeTemplate {
  const {
    pendingDraft: _pending,
    ...rest
  } = theme;
  return {
    ...rest,
    hasPendingApproval: false,
    updatedAt: nowIso,
  };
}

export function formatDraftTimestamp(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
