export interface SupabaseErrorLike {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  hint?: string | null;
}

export interface AdaptiveQueryResult<T = unknown> {
  data: T | null;
  error: SupabaseErrorLike | null;
}

const COLUMN_ALIASES: Record<string, string> = {
  couple_title: 'couple_names',
  couple_names: 'couple_title',
  wedding_date: 'event_date',
  event_date: 'wedding_date',
  package_tier: 'package_name',
  package_name: 'package_tier',
  theme_id: 'theme_name',
  theme_name: 'theme_id',
  name: 'guest_name',
  guest_name: 'name',
  guest_group: 'group_name',
  group_name: 'guest_group',
};

const CRITICAL_SITE_CONFIG_COLUMNS = new Set(['slug', 'invitation_data']);

export function extractMissingColumnFromError(errorMessage?: string | null): string | null {
  const msg = String(errorMessage ?? '');
  if (!msg) return null;

  // PostgREST schema cache error: Could not find the 'couple_title' column of 'events' in the schema cache
  const pgrstMatch = msg.match(/Could not find the ['"]([a-zA-Z0-9_]+)['"] column/i);
  if (pgrstMatch?.[1]) return pgrstMatch[1].trim();

  // Postgres relation column error: column "couple_title" of relation "events" does not exist
  const pgRelMatch = msg.match(/column ["']([a-zA-Z0-9_]+)["'] of relation ["'][^"']+["'] does not exist/i);
  if (pgRelMatch?.[1]) return pgRelMatch[1].trim();

  // Postgres select/order error: column events.couple_title does not exist | column "couple_title" does not exist
  const pgColMatch = msg.match(/column (?:[a-zA-Z0-9_]+\.)?["']?([a-zA-Z0-9_]+)["']? does not exist/i);
  if (pgColMatch?.[1]) return pgColMatch[1].trim();

  return null;
}

export function extractNotNullColumnFromError(errorMessage?: string | null): string | null {
  const msg = String(errorMessage ?? '');
  if (!msg) return null;
  const match = msg.match(/null value in column ["']([a-zA-Z0-9_]+)["']/i);
  return match?.[1]?.trim() || null;
}

export function isUniqueViolationError(error?: SupabaseErrorLike | null): boolean {
  if (!error) return false;
  return error.code === '23505' || /duplicate key|already exists/i.test(String(error.message ?? ''));
}

export function parseSelectColumns(columnsCsv: string): string[] {
  return columnsCsv
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

export function removeColumnFromSelectList(columns: string[], columnToRemove: string): string[] {
  return columns.filter((col) => col !== columnToRemove);
}

export function adaptWritePayloadForError(params: {
  payload: Record<string, unknown>;
  error: SupabaseErrorLike;
  removedColumns: Set<string>;
  aliasValues?: Record<string, unknown>;
  notNullDefaults?: Record<string, unknown>;
  requiredColumns?: Set<string>;
}): { nextPayload: Record<string, unknown>; retriedReason: 'missing_column' | 'not_null' } | null {
  const errMsg = String(params.error.message ?? '');
  const missingCol = extractMissingColumnFromError(errMsg);

  if (missingCol) {
    if (params.requiredColumns?.has(missingCol)) {
      return null;
    }
    const nextPayload = { ...params.payload };
    let changed = false;
    if (missingCol in nextPayload) {
      delete nextPayload[missingCol];
      changed = true;
    }
    params.removedColumns.add(missingCol);

    const aliasCol = COLUMN_ALIASES[missingCol];
    if (
      aliasCol &&
      !params.removedColumns.has(aliasCol) &&
      !(aliasCol in nextPayload) &&
      params.aliasValues &&
      aliasCol in params.aliasValues
    ) {
      nextPayload[aliasCol] = params.aliasValues[aliasCol];
      changed = true;
    }

    if (changed) {
      return { nextPayload, retriedReason: 'missing_column' };
    }
  }

  const notNullCol = extractNotNullColumnFromError(errMsg);
  if (notNullCol && !params.removedColumns.has(notNullCol)) {
    const nextPayload = { ...params.payload };
    if (params.notNullDefaults && notNullCol in params.notNullDefaults && !(notNullCol in nextPayload)) {
      nextPayload[notNullCol] = params.notNullDefaults[notNullCol];
      return { nextPayload, retriedReason: 'not_null' };
    }
    if (notNullCol === 'id' && !('id' in nextPayload)) {
      const uuid =
        typeof globalThis.crypto?.randomUUID === 'function'
          ? globalThis.crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      nextPayload.id = uuid;
      return { nextPayload, retriedReason: 'not_null' };
    }
  }

  return null;
}

export async function runAdaptiveEventSelect<T = unknown>(
  columnsCsv: string,
  initialOrderCol: string | null,
  executor: (selectCsv: string, orderCol: string | null) => PromiseLike<AdaptiveQueryResult<T>>
): Promise<AdaptiveQueryResult<T>> {
  let columns = parseSelectColumns(columnsCsv);
  let orderCol = initialOrderCol;
  const maxAttempts = Math.max(8, columns.length + 4);

  let lastResult: AdaptiveQueryResult<T> = { data: null, error: null };
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const selectCsv = columns.length > 0 ? columns.join(', ') : '*';
    lastResult = await executor(selectCsv, orderCol);
    if (!lastResult.error) {
      return lastResult;
    }

    const missingCol = extractMissingColumnFromError(lastResult.error.message);
    if (!missingCol) {
      return lastResult;
    }

    if (orderCol && missingCol === orderCol) {
      orderCol = orderCol === 'updated_at' ? 'created_at' : null;
      continue;
    }

    if (columns.includes(missingCol)) {
      columns = removeColumnFromSelectList(columns, missingCol);
      continue;
    }

    return lastResult;
  }

  return lastResult;
}

export async function runAdaptiveEventMutation<T = unknown>(params: {
  initialPayload: Record<string, unknown>;
  aliasValues?: Record<string, unknown>;
  notNullDefaults?: Record<string, unknown>;
  requiredColumns?: Set<string>;
  executor: (payload: Record<string, unknown>) => PromiseLike<AdaptiveQueryResult<T>>;
}): Promise<AdaptiveQueryResult<T>> {
  let payload = { ...params.initialPayload };
  const removedColumns = new Set<string>();
  const requiredCols = params.requiredColumns ?? CRITICAL_SITE_CONFIG_COLUMNS;
  const maxAttempts = Math.max(12, Object.keys(payload).length + 8);

  let lastResult: AdaptiveQueryResult<T> = { data: null, error: null };
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    lastResult = await params.executor(payload);
    if (!lastResult.error) {
      return lastResult;
    }

    const adapted = adaptWritePayloadForError({
      payload,
      error: lastResult.error,
      removedColumns,
      aliasValues: params.aliasValues,
      notNullDefaults: params.notNullDefaults,
      requiredColumns: requiredCols,
    });

    if (!adapted) {
      return lastResult;
    }

    payload = adapted.nextPayload;
  }

  return lastResult;
}

export function buildSiteConfigWriteConfig(siteContent: unknown, themes: unknown) {
  const nowIso = new Date().toISOString();
  const initialPayload: Record<string, unknown> = {
    slug: '_site_config_',
    status: 'Live',
    invitation_data: {
      siteContent,
      themes,
    },
    updated_at: nowIso,
  };

  const notNullDefaults: Record<string, unknown> = {
    status: 'Live',
    couple_title: 'Site Configuration',
    couple_names: 'Site Configuration',
    groom_name: 'YouthCreative',
    groom_nickname: 'Studio',
    bride_name: 'Configuration',
    bride_nickname: 'Config',
    package_tier: 'Sora',
    package_name: 'Sora',
    theme_id: 'system',
    theme_name: 'System',
    wedding_date: '2027-01-01',
    event_date: '2027-01-01',
    wedding_time: '09:00',
    venue_name: 'Online',
    venue_address: 'Online',
    maps_url: 'https://maps.google.com',
    gallery_urls: [],
    qr_checkin_active: false,
    updated_at: nowIso,
  };

  return {
    initialPayload,
    notNullDefaults,
    requiredColumns: CRITICAL_SITE_CONFIG_COLUMNS,
  };
}
