// Applies the order-messaging migration (templates, message log, quotations,
// messaging settings, pricing columns) to a real Postgres engine (PGlite) on
// top of api/db/schema.sql, with and without the optional technicians table.
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const root = path.resolve(__dirname, '../../..');
const stripPgcrypto = (sql) => sql.replace('create extension if not exists pgcrypto;', '');
const schemaSql = stripPgcrypto(readFileSync(path.join(root, 'api/db/schema.sql'), 'utf8'));
const migrationSql = stripPgcrypto(readFileSync(
  path.join(root, 'supabase/migrations/202611290001_crm_message_templates.sql'),
  'utf8'
));

let db;
const one = async (sql, params) => (await db.query(sql, params)).rows[0];
const rejects = (sql, params) => expect(db.query(sql, params)).rejects.toThrow();

async function seedBooking(reference) {
  const customer = await one(`insert into public.customers (phone, name) values ($1, 'Anu') returning id`, [`91${Date.now()}${Math.floor(Math.random() * 1000)}`]);
  const service = await one(`insert into public.services (name, category) values ('AC Repair', 'ac') returning id`);
  return one(
    `insert into public.bookings (reference, customer_id, service_id, scheduled_date, scheduled_time)
     values ($1, $2, $3, current_date, '10:00') returning id`,
    [reference, customer.id, service.id]
  );
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec('create role anon; create role authenticated; create role service_role;');
  await db.exec(schemaSql);
  await db.exec(migrationSql);
}, 60000);

describe('order messaging migration (real Postgres)', () => {
  it('applies without the optional technicians table and is idempotent', async () => {
    expect(await one(`select to_regclass('public.technicians') as t`)).toEqual({ t: null });
    await expect(db.exec(migrationSql)).resolves.toBeDefined();
  });

  it('adds technicians.preferred_language once the field-operations table exists', async () => {
    await db.exec('create table public.technicians (id uuid primary key default gen_random_uuid(), name text not null, phone text);');
    await db.exec(migrationSql);
    const tech = await one(`insert into public.technicians (name, phone) values ('Ravi', '9847000001') returning preferred_language`);
    expect(tech.preferred_language).toBe('en');
    await rejects(`insert into public.technicians (name, preferred_language) values ('Sara', 'fr')`);
  });

  it('adds pricing and rate-chart fields to services and an override to bookings', async () => {
    const service = await one(`insert into public.services (name) values ('Painting') returning pricing_type, visit_charge`);
    expect(service).toEqual({ pricing_type: 'fixed', visit_charge: null });
    await rejects(`insert into public.services (name, pricing_type) values ('Bad', 'hourly')`);
    await rejects(`insert into public.services (name, rate_chart_url) values ('Bad link', 'javascript:alert(1)')`);
    await rejects(`insert into public.services (name, rate_summary) values ('Too long', repeat('x', 601))`);
    await expect(db.query(`insert into public.services (name, pricing_type, rate_chart_url) values ('Carpentry', 'quotation', 'https://joboy.in/rates/carpentry')`)).resolves.toBeDefined();

    const booking = await seedBooking('BK-PRICE1');
    expect((await one('select pricing_type from public.bookings where id = $1', [booking.id])).pricing_type).toBeNull();
    await db.query(`update public.bookings set pricing_type = 'quotation' where id = $1`, [booking.id]);
    await rejects(`update public.bookings set pricing_type = 'free' where id = $1`, [booking.id]);
  });

  it('validates template keys, Meta names and custom-template completeness', async () => {
    await expect(db.query(`insert into public.crm_message_templates (key, body) values ('customer.partner_on_the_way', '{"en":"Hi"}')`)).resolves.toBeDefined();
    await rejects(`insert into public.crm_message_templates (key) values ('Bad Key!')`);
    await rejects(`insert into public.crm_message_templates (key, meta_template_name) values ('customer.x', 'Has Spaces')`);
    await rejects(`insert into public.crm_message_templates (key, body) values ('customer.list', '[]')`);
    await rejects(`insert into public.crm_message_templates (key, is_custom, audience, stage, title, body) values ('custom.no_en', true, 'customer', 'info', 'No English', '{"ml":"..."}')`);
    await expect(db.query(
      `insert into public.crm_message_templates (key, is_custom, audience, stage, title, body)
       values ('custom.ok', true, 'customer', 'info', 'Custom', '{"en":"Hello {{customer_name}}"}')`
    )).resolves.toBeDefined();
  });

  it('keeps one quotation per version and checks statuses and totals', async () => {
    const booking = await seedBooking('BK-QUOTE1');
    await db.query(`insert into public.crm_quotations (booking_id, version, total, status) values ($1, 1, 2500, 'sent')`, [booking.id]);
    await rejects(`insert into public.crm_quotations (booking_id, version, total) values ($1, 1, 100)`, [booking.id]);
    await rejects(`insert into public.crm_quotations (booking_id, version, total) values ($1, 2, -1)`, [booking.id]);
    await rejects(`insert into public.crm_quotations (booking_id, version, total, status) values ($1, 3, 10, 'expired')`, [booking.id]);
    await rejects(`insert into public.crm_quotations (booking_id, version, total, document_url) values ($1, 4, 10, 'ftp://x')`, [booking.id]);
  });

  it('removes quotations and message log rows with their booking', async () => {
    const booking = await seedBooking('BK-CASCADE');
    await db.query(`insert into public.crm_quotations (booking_id, total) values ($1, 900)`, [booking.id]);
    await db.query(
      `insert into public.crm_message_log (booking_id, template_key, audience, language, body, channel)
       values ($1, 'customer.booking_confirmed', 'customer', 'ml', 'നമസ്കാരം', 'whatsapp_link')`,
      [booking.id]
    );
    await rejects(
      `insert into public.crm_message_log (booking_id, audience, language, body, channel) values ($1, 'customer', 'fr', 'Hi', 'copy')`,
      [booking.id]
    );
    await db.query('delete from public.bookings where id = $1', [booking.id]);
    expect((await one('select count(*)::int as n from public.crm_quotations where booking_id = $1', [booking.id])).n).toBe(0);
    expect((await one('select count(*)::int as n from public.crm_message_log where booking_id = $1', [booking.id])).n).toBe(0);
  });

  it('seeds the Joboy messaging settings once', async () => {
    await db.query(`update public.crm_message_settings set value = '+91 99999 00000' where key = 'support_phone'`);
    await db.exec(migrationSql);
    expect((await one(`select value from public.crm_message_settings where key = 'support_phone'`)).value).toBe('+91 99999 00000');
    expect((await one(`select value from public.crm_message_settings where key = 'terms_url'`)).value).toBe('https://joboy.in/terms-conditions');
  });

  it('enables RLS and grants the dashboard no delete, and the log no update', async () => {
    for (const table of ['crm_message_templates', 'crm_message_log', 'crm_quotations', 'crm_message_settings']) {
      expect((await one(`select relrowsecurity from pg_class where oid = $1::regclass`, [`public.${table}`])).relrowsecurity).toBe(true);
      expect((await one(`select has_table_privilege('anon', $1, 'select') as ok`, [`public.${table}`])).ok).toBe(true);
      expect((await one(`select has_table_privilege('anon', $1, 'delete') as ok`, [`public.${table}`])).ok).toBe(false);
    }
    expect((await one(`select has_table_privilege('anon', 'public.crm_message_log', 'insert') as ok`)).ok).toBe(true);
    expect((await one(`select has_table_privilege('anon', 'public.crm_message_log', 'update') as ok`)).ok).toBe(false);
    expect((await one(`select has_table_privilege('anon', 'public.crm_quotations', 'update') as ok`)).ok).toBe(true);
  });
});
