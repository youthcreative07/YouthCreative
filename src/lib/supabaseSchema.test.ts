import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSiteConfigWriteConfig,
  extractMissingColumnFromError,
  extractNotNullColumnFromError,
  runAdaptiveEventMutation,
  runAdaptiveEventSelect,
} from './supabaseSchema';

test('extractMissingColumnFromError parses PostgREST and PostgreSQL missing column errors', () => {
  assert.equal(
    extractMissingColumnFromError(
      "Could not find the 'couple_title' column of 'events' in the schema cache"
    ),
    'couple_title'
  );
  assert.equal(
    extractMissingColumnFromError('column events.wedding_date does not exist'),
    'wedding_date'
  );
  assert.equal(
    extractMissingColumnFromError('column "package_name" of relation "events" does not exist'),
    'package_name'
  );
  assert.equal(extractMissingColumnFromError('permission denied for table events'), null);
});

test('extractNotNullColumnFromError extracts NOT NULL column names', () => {
  assert.equal(
    extractNotNullColumnFromError(
      'null value in column "couple_names" of relation "events" violates not-null constraint'
    ),
    'couple_names'
  );
});

test('runAdaptiveEventMutation strips missing couple_title, falls back to couple_names alias, and recovers from not-null constraints', async () => {
  const attempts: Array<Record<string, unknown>> = [];

  const result = await runAdaptiveEventMutation({
    initialPayload: {
      slug: 'dimas-nadia',
      status: 'Live',
      couple_title: 'Dimas & Nadia',
      wedding_date: '2027-06-12',
      invitation_data: { slug: 'dimas-nadia' },
      updated_at: '2026-12-29T00:00:00.000Z',
    },
    aliasValues: {
      couple_names: 'Dimas & Nadia',
      event_date: '2027-06-12',
    },
    notNullDefaults: {
      package_name: 'Sora',
    },
    executor: async (payload) => {
      attempts.push({ ...payload });
      if ('couple_title' in payload) {
        return {
          data: null,
          error: {
            code: 'PGRST204',
            message: "Could not find the 'couple_title' column of 'events' in the schema cache",
          },
        };
      }
      if ('wedding_date' in payload) {
        return {
          data: null,
          error: {
            code: 'PGRST204',
            message: "Could not find the 'wedding_date' column of 'events' in the schema cache",
          },
        };
      }
      if (!('package_name' in payload)) {
        return {
          data: null,
          error: {
            code: '23502',
            message: 'null value in column "package_name" of relation "events" violates not-null constraint',
          },
        };
      }
      return { data: { id: 'evt-1' }, error: null };
    },
  });

  assert.equal(result.error, null);
  assert.deepEqual(result.data, { id: 'evt-1' });
  const finalAttempt = attempts[attempts.length - 1];
  assert.equal('couple_title' in finalAttempt, false);
  assert.equal(finalAttempt.couple_names, 'Dimas & Nadia');
  assert.equal('wedding_date' in finalAttempt, false);
  assert.equal(finalAttempt.event_date, '2027-06-12');
  assert.equal(finalAttempt.package_name, 'Sora');
});

test('runAdaptiveEventMutation does not drop critical invitation_data column', async () => {
  const cfg = buildSiteConfigWriteConfig({ brandName: 'YC' }, []);
  const result = await runAdaptiveEventMutation({
    ...cfg,
    executor: async () => ({
      data: null,
      error: {
        code: 'PGRST204',
        message: "Could not find the 'invitation_data' column of 'events' in the schema cache",
      },
    }),
  });

  assert.ok(result.error);
  assert.match(String(result.error.message), /invitation_data/);
});

test('runAdaptiveEventSelect strips missing columns and falls back when updated_at does not exist', async () => {
  const calls: Array<{ selectCsv: string; orderCol: string | null }> = [];
  const res = await runAdaptiveEventSelect(
    'id, slug, couple_title, invitation_data, updated_at',
    'updated_at',
    async (selectCsv, orderCol) => {
      calls.push({ selectCsv, orderCol });
      if (selectCsv.includes('couple_title')) {
        return { data: null, error: { message: 'column events.couple_title does not exist' } };
      }
      if (orderCol === 'updated_at') {
        return { data: null, error: { message: 'column events.updated_at does not exist' } };
      }
      return { data: [{ id: '1', slug: '_site_config_' }], error: null };
    }
  );

  assert.equal(res.error, null);
  assert.equal(Array.isArray(res.data), true);
  assert.equal(calls.length, 3);
  assert.equal(calls[2].selectCsv, 'id, slug, invitation_data, updated_at');
  assert.equal(calls[2].orderCol, 'created_at');
});

test('runAdaptiveEventMutation handles guests table fallback from name/guest_group/updated_at to guest_name', async () => {
  const attempts: Array<Record<string, unknown>> = [];
  const res = await runAdaptiveEventMutation({
    initialPayload: {
      event_id: 'ev-1',
      name: 'Budi Santoso',
      guest_group: 'VIP',
      status: 'Hadir',
      guest_count: 2,
      updated_at: '2026-12-29T00:00:00.000Z',
    },
    aliasValues: {
      guest_name: 'Budi Santoso',
    },
    requiredColumns: new Set(['event_id']),
    executor: async (payload) => {
      attempts.push({ ...payload });
      if ('name' in payload) {
        return { data: null, error: { message: "Could not find the 'name' column of 'guests' in the schema cache" } };
      }
      if ('guest_group' in payload) {
        return { data: null, error: { message: "Could not find the 'guest_group' column of 'guests' in the schema cache" } };
      }
      if ('updated_at' in payload) {
        return { data: null, error: { message: "Could not find the 'updated_at' column of 'guests' in the schema cache" } };
      }
      return { data: { id: 'g-1', guest_name: 'Budi Santoso' }, error: null };
    },
  });

  assert.equal(res.error, null);
  assert.deepEqual(res.data, { id: 'g-1', guest_name: 'Budi Santoso' });
  const final = attempts[attempts.length - 1];
  assert.equal('name' in final, false);
  assert.equal('guest_group' in final, false);
  assert.equal('updated_at' in final, false);
  assert.equal(final.guest_name, 'Budi Santoso');
});

