/**
 * A person's stored language (20261121085100_language_and_mask.sql, points 1
 * and 2), with today's client: setLocale answers in its schema, myProfile
 * reads what it stored, updateProfile without a language keeps it, and the
 * wrong callers and values are refused with messages in both languages.
 * The old callers (the store build of 3f251c3 and the web apps of e7e8cd1
 * and ff23071) are in contract.frozen-callers and contract.wave9-integration.
 *
 * What it leaves: a shopper of its own whose language is Spanish again.
 */

import pg from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PROFILE_LOCALES } from "./areas/language";
import { contractDatabase } from "./contract.helpers";
import { messageFor } from "./errors";

vi.setConfig({ testTimeout: 60_000 });

const db = contractDatabase();
const SHOPPER = "idioma-contrato@yuntera.example";
const OTHER = "comprador3@yuntera.example";

describe.skipIf(!db.enabled)("the stored language (against a seeded database)", () => {
  beforeAll(async () => {
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
    await pool.query(
      `insert into auth.users (id, email, raw_user_meta_data)
       select gen_random_uuid(), $1::text, '{"full_name": "Prueba Idioma Contrato"}'
        where not exists (select 1 from auth.users where email = $1::text)`,
      [SHOPPER],
    );
    await pool.end();
    await db.connect();
    await db.query(
      "update public.profiles p set locale = 'es-CR' from auth.users u where u.id = p.id and u.email = $1",
      [SHOPPER],
    );
  });

  afterAll(async () => {
    await db.query(
      "update public.profiles p set locale = 'es-CR' from auth.users u where u.id = p.id and u.email = $1",
      [SHOPPER],
    );
    await db.close();
  });

  it("sets, reads and keeps the caller's own language", async () => {
    const me = db.as(SHOPPER);
    const otherBefore = await db.as(OTHER).myProfile();
    expect((await me.myProfile())?.locale).toBe("es-CR");

    expect(await me.setLocale("en")).toEqual({ locale: "en" });
    expect((await me.myProfile())?.locale).toBe("en");

    // The profile form sends no language: English stays.
    await me.updateProfile({ fullName: "Prueba Idioma Contrato", phone: null });
    const saved = await me.myProfile();
    expect(saved?.locale).toBe("en");
    expect(saved?.full_name).toBe("Prueba Idioma Contrato");

    // A language that is sent is written.
    await me.updateProfile({ fullName: "Prueba Idioma Contrato", phone: null, locale: "es-CR" });
    expect((await me.myProfile())?.locale).toBe("es-CR");

    for (const locale of PROFILE_LOCALES) {
      expect(await me.setLocale(locale)).toEqual({ locale });
    }
    expect(await db.as(OTHER).myProfile()).toEqual(otherBefore);
  });

  it("refuses a visitor and any other value, with a message in both languages", async () => {
    await expect(db.as().setLocale("en")).rejects.toMatchObject({ code: "not_authenticated" });
    for (const value of ["es", "EN", "fr", ""]) {
      await expect(db.as(SHOPPER).setLocale(value as never)).rejects.toMatchObject({
        code: "invalid_locale",
      });
    }
    expect((await db.as(SHOPPER).myProfile())?.locale).toBe("en");
    expect(messageFor("invalid_locale", "es-CR")).toMatch(/idioma/);
    expect(messageFor("invalid_locale", "en")).toMatch(/language/);
  });
});
