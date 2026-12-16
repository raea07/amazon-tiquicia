// System health journey (Salud del sistema, /salud, migration 084800).
//
//   1. a visitor is sent to sign in; the uptime robot's ping answers
//      {"ok": true} with the publishable key alone; /api/version tells a
//      visitor nothing;
//   2. an administrator opens /salud with everything in order: no line asks
//      for attention, the scheduled jobs say there is no history here (never
//      "on time"), and the Versiones panel names the commit of the four web
//      apps and the newest migration;
//   3. a message stops and Hacienda rejects a document (made through psql, as
//      the worker and the fake would leave them): both lines turn, say so in
//      words, and lead to the pages where they are fixed;
//   4. the administrator records a phone build by hand, after a wrong
//      version is refused with what was typed kept; then records one with a
//      typo in its number, sees it shown as the current build, removes it,
//      and the right one is shown;
//   5. a support person sees only the message and case lines, and no
//      Versiones;
//   6. screenshots at 1280 and 390 px, without sideways scrolling.
//
// Screen steps are in lib/ops.cjs. Needs `tools/dev/stack.sh up <lane>`.
// Fails on any browser error or 5xx.

const { execFileSync, spawnSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { chromium, request } = require("playwright");
const ops = require("../lib/ops.cjs");
const kit = require("../lib/kit.cjs");
const { formatDay } = require("../lib/dates.cjs");

const SHOTS = process.env.E2E_SHOTS || require("node:os").tmpdir();
/** The first build's day as the console writes it (core formatDay, long form with the year). */
const BUILD_DAY = formatDay("2026-11-23", { form: "long", year: true });
const OPS = process.env.OPS_URL || "http://127.0.0.1:3002";
const API = process.env.API_URL || "http://127.0.0.1:54321";
const API_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_local_development_only";
const HACIENDA = process.env.HACIENDA_FAKE_URL || "http://127.0.0.1:54325";
const DATABASE_URL =
  process.env.DATABASE_URL || "postgres://postgres:postgres@127.0.0.1:5432/yuntera_local";
const ADMIN = "central@yuntera.example";
const SUPPORT = "comprador2@yuntera.example";

const log = (...a) => console.log(...a);
function check(condition, message) {
  if (!condition) throw new Error(`check failed: ${message}`);
  log("ok:", message);
}
async function until(what, fn, seconds = 60) {
  for (let i = 0; i < seconds * 2; i++) {
    const value = await fn();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`timed out waiting for ${what}`);
}
function sql(statement) {
  const run = spawnSync(
    "psql",
    [DATABASE_URL, "-X", "-q", "-t", "-A", "-v", "ON_ERROR_STOP=1", "-c", statement],
    { encoding: "utf8" },
  );
  if (run.status !== 0) throw new Error(`psql: ${run.stderr}`);
  return run.stdout.trim();
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (page) => {
    page.on("console", (m) => {
      if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200));
    });
    page.on("pageerror", (e) => errors.push("pageerror: " + String(e).slice(0, 200)));
    page.on("response", (r) => {
      if (r.status() >= 500) errors.push(`HTTP ${r.status()} ${r.url()}`);
    });
  };
  const desktop = { viewport: { width: 1280, height: 900 }, locale: "es-CR" };
  const phone = {
    viewport: { width: 390, height: 844 },
    locale: "es-CR",
    isMobile: true,
    hasTouch: true,
  };
  const overflow = (page) => kit.overflowPx(page);
  async function signIn(email, path, options = desktop) {
    const page = await (await browser.newContext(options)).newPage();
    watch(page);
    await ops.signIn(page, email, { next: path });
    await page.waitForURL((u) => new URL(u).pathname === path, {
      timeout: 30000,
    });
    return page;
  }

  // ── 1. Visitors ───────────────────────────────────────────────────────────
  const visitor = await (await browser.newContext(desktop)).newPage();
  watch(visitor);
  await ops.openHealth(visitor);
  check(new URL(visitor.url()).pathname === "/ingresar", "a visitor is sent to sign in");
  check(
    new URL(visitor.url()).searchParams.get("siguiente") === "/salud",
    "and comes back to /salud afterwards",
  );

  const http = await request.newContext();
  const ping = await http.post(`${API}/rest/v1/rpc/health_ping`, {
    headers: { apikey: API_KEY, "content-type": "application/json" },
    data: {},
  });
  check(ping.status() === 200, `the ping answers 200 (${ping.status()})`);
  check(JSON.stringify(await ping.json()) === '{"ok":true}', 'with {"ok":true} and nothing else');
  const health = await http.post(`${API}/rest/v1/rpc/ops_system_health`, {
    headers: { apikey: API_KEY, "content-type": "application/json" },
    data: {},
  });
  check(
    health.status() >= 400 && health.status() < 500,
    "a visitor cannot read the health page's data",
  );
  const version = await http.get(`${OPS}/api/version`);
  check(version.status() === 404, "/api/version tells a visitor nothing");

  // The seed's messages and documents are handled by the workers when the
  // stack starts: wait for them, so "everything in order" is about this journey.
  // The fake of Hacienda keeps every document since the stack started, across
  // the database resets between journeys, so its list alone can be all
  // answered before this seed's documents are even sent: the database must
  // also hold documents, none of them still waiting.
  const fake = await request.newContext();
  await until(
    "the seed's documents to be answered",
    async () => {
      const docs = await (await fake.get(`${HACIENDA}/_fake/documents`)).json();
      return (
        docs.length > 0 &&
        docs.every((d) => d.state === "aceptado" || d.state === "rechazado") &&
        sql(
          "select count(*) > 0 and count(*) filter (where status in ('pending', 'sent')) = 0 from public.electronic_invoices",
        ) === "t"
      );
    },
    120,
  );
  await until(
    "the seed's events to be planned",
    async () =>
      sql(
        "select count(*) from private.outbox_jobs where status = 'pending' and created_at < now() - interval '1 minute'",
      ) === "0",
    120,
  );

  // ── 2. Everything in order ────────────────────────────────────────────────
  const admin = await signIn(ADMIN, "/salud");
  await ops.waitForHealth(admin);
  let seen = await ops.healthStates(admin);
  log("lines:", JSON.stringify(seen));
  check(Object.keys(seen).length === 14, "an administrator sees every line (14)");
  check(
    Object.values(seen).every((state) => state === "ok" || state === "unknown"),
    "nothing asks for attention",
  );
  check(
    (await ops.statusText(admin)).includes("Todo en orden en lo que se puede comprobar"),
    "and the page says so",
  );
  check(seen.jobs === "unknown", "the jobs line is unknown without a scheduler, not ok");
  check((await ops.jobsListedWithoutHistory(admin)) === 7, "seven jobs listed");
  check(
    (await ops.healthSectionText(admin, "Tareas programadas")).includes(
      "Eso no quiere decir que corrieran a tiempo",
    ),
    "and the page says there is no history, not that they ran on time",
  );
  // The commit the lane's apps were built from (tools/dev/stack.sh writes it), else this checkout's.
  const built = (() => {
    try {
      const env = readFileSync(`${__dirname}/../../../apps/ops/.env.local`, "utf8");
      return /^YUNTERA_BUILD_COMMIT=([0-9a-f]{7,40})$/m.exec(env)?.[1];
    } catch {
      return undefined;
    }
  })();
  const head = (
    built || execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim()
  ).slice(0, 7);
  for (const app of ["ops", "web", "seller", "field"]) {
    const row = await ops.versionText(admin, app);
    check(row.includes(`versión ${head}`), `${app} runs ${head}: "${row}"`);
  }
  const database = await ops.versionText(admin, "database");
  check(
    /Último cambio aplicado: 2026112108\d{4}/.test(database),
    `the newest migration: "${database}"`,
  );
  check(!(await ops.mainText(admin)).includes("@"), "no e-mail on the page");
  await admin.screenshot({
    path: `${SHOTS}/h01-health-good.png`,
    fullPage: true,
  });

  // ── 3. A stopped message and a rejected document ──────────────────────────
  const delivery = sql(
    "select id from private.notification_deliveries where status in ('sent', 'delivered') order by created_at limit 1",
  );
  check(delivery.length === 36, "the seed's messages were sent");
  sql(
    `update private.notification_deliveries set status = 'dead', last_error_code = 'recipient_invalid',
       last_error = 'La dirección no existe' where id = '${delivery}'`,
  );
  // Waited for above; read again in case a document was still on its way.
  const document = await until(
    "the invoice worker to have the seed's delivery document accepted",
    () => {
      const id = sql(
        "select id from public.electronic_invoices where kind = 'delivery' and status = 'accepted' order by issued_at limit 1",
      );
      return id.length === 36 ? id : null;
    },
    180,
  );
  check(document.length === 36, "the seed has a document Hacienda accepted");
  sql(
    `set session_replication_role = replica;
     update public.electronic_invoices set status = 'rejected', hacienda_state = 'rechazado',
       rejection_source = 'validation', rejected_at = now(), accepted_at = null,
       hacienda_message = 'Rechazado para la prueba de salud del sistema' where id = '${document}'`,
  );
  await ops.openHealth(admin);
  seen = await ops.healthStates(admin);
  check(seen.messages_stopped === "problem", "the stopped message turns its line");
  check(seen.invoices === "problem", "the rejected document turns its line");
  const others = Object.entries(seen).filter(
    ([key]) => !["messages_stopped", "invoices"].includes(key),
  );
  check(
    others.every(([, state]) => state === "ok" || state === "unknown"),
    "and only those two",
  );
  check(
    (await ops.alertText(admin)).includes("2 comprobaciones necesitan atención"),
    "the page counts them",
  );
  const stopped = await ops.healthLineText(admin, "messages_stopped");
  check(stopped.includes("1 aviso no llegó a la persona"), `in words: "${stopped}"`);
  const invoices = await ops.healthLineText(admin, "invoices");
  check(invoices.includes("1 rechazado por Hacienda"), `in words: "${invoices}"`);
  check((await ops.firstHealthState(admin)) === "problem", "problems come first");
  await admin.screenshot({
    path: `${SHOTS}/h02-health-problems.png`,
    fullPage: true,
  });
  await ops.followHealthLink(admin, "messages_stopped", "Ver los mensajes detenidos");
  await admin.waitForURL((u) => new URL(u).pathname === "/mensajes");
  await ops.waitForOneStoppedMessage(admin);
  check(true, "the link leads to the stopped message");
  await ops.openHealth(admin);
  await ops.followHealthLink(admin, "invoices", "Ver los comprobantes");
  await admin.waitForURL((u) => new URL(u).pathname === "/comprobantes");
  await ops.waitForDocumentMessage(admin, "Rechazado para la prueba de salud del sistema");
  check(true, "the link leads to the rejected document");

  // ── 4. A phone build entered by hand ──────────────────────────────────────
  await ops.openHealth(admin);
  check(
    (await ops.healthSectionText(admin, "Versiones")).includes(
      "Todavía no se registró ninguna versión",
    ),
    "no phone build yet",
  );
  await ops.fillStoreBuild(admin, {
    app: "shop",
    platform: "android",
    version: "0.1",
    buildNumber: "4",
    releasedOn: "2026-11-23",
    track: "internal",
  });
  await ops.saveStoreBuild(admin);
  await ops.storeBuildRefused(admin);
  check(
    (await ops.storeBuildValue(admin, "version")) === "0.1",
    "a wrong version is refused, kept",
  );
  check((await ops.storeBuildValue(admin, "app")) === "shop", "and so is the rest");
  await ops.fillStoreBuild(admin, { version: "0.1.0" });
  await ops.saveStoreBuild(admin);
  await ops.storeBuildSaved(admin, "0.1.0 (4)");
  const listed = await until("the build to be listed", () =>
    ops.storeBuildText(admin, "shop/android"),
  );
  check(
    listed.includes(`versión 0.1.0 (4), prueba interna desde el ${BUILD_DAY}`),
    `listed: "${listed}"`,
  );
  check(
    sql("select count(*) from private.audit_log where table_name = 'store_builds'") === "1",
    "in the audit trail",
  );

  // A typo in the build number (40 for 4) on a later day: it shows as the
  // current build until it is removed.
  await ops.fillStoreBuild(admin, {
    app: "shop",
    platform: "android",
    version: "0.1.0",
    buildNumber: "40",
    releasedOn: "2026-11-24",
    track: "internal",
  });
  await ops.saveStoreBuild(admin);
  await ops.storeBuildSaved(admin, "0.1.0 (40)");
  const typo = await until("the typo to be listed", async () => {
    const row = (await ops.storeBuildText(admin, "shop/android")) ?? "";
    return row.includes("(40)") ? row : null;
  });
  check(typo.includes("versión 0.1.0 (40)"), `the typo shows as the current build: "${typo}"`);
  await ops.removeStoreBuild(admin, "shop/android", "0.1.0 (40)");
  const fixed = await until("the right build to be current again", async () => {
    const row = (await ops.storeBuildText(admin, "shop/android")) ?? "";
    return row.includes("(4),") ? row : null;
  });
  check(
    fixed.includes(`versión 0.1.0 (4), prueba interna desde el ${BUILD_DAY}`),
    `after removing the typo, the right build is current: "${fixed}"`,
  );
  check((await ops.storeBuildsShowing(admin, "(40)")) === 0, "the typo is no longer listed");
  check(
    sql(
      "select string_agg(action, ',' order by id) from private.audit_log where table_name = 'store_builds'",
    ) === "INSERT,INSERT,DELETE",
    "both entries and the removal are in the audit trail",
  );
  await admin.screenshot({
    path: `${SHOTS}/h03-health-versions.png`,
    fullPage: true,
  });

  // At phone width.
  const small = await signIn(ADMIN, "/salud", phone);
  await ops.waitForHealth(small);
  check((await overflow(small)) <= 0, "390 px: no sideways scrolling");
  await small.screenshot({
    path: `${SHOTS}/h04-health-phone.png`,
    fullPage: true,
  });

  // ── 5. A support person ───────────────────────────────────────────────────
  sql(
    `insert into public.staff_members (user_id, role)
     select id, 'support' from auth.users where email = '${SUPPORT}'
     on conflict do nothing`,
  );
  const support = await signIn(SUPPORT, "/salud", phone);
  await ops.waitForHealth(support);
  seen = await ops.healthStates(support);
  check(
    Object.keys(seen).sort().join(",") ===
      "cases_late,events_failed,messages_late,messages_stopped",
    `support sees only the message and case lines: ${Object.keys(seen).join(",")}`,
  );
  check(seen.messages_stopped === "problem", "including the stopped message");
  check((await ops.healthSections(support, "Versiones")) === 0, "and no Versiones");
  check((await ops.healthSections(support, "Tareas programadas")) === 0, "and no jobs");
  check((await overflow(support)) <= 0, "390 px: no sideways scrolling");
  await support.screenshot({
    path: `${SHOTS}/h05-health-support.png`,
    fullPage: true,
  });

  // Catalogue staff have no lines: the section is not in their console.
  sql(
    `update public.staff_members set role = 'catalog'
     where user_id = (select id from auth.users where email = '${SUPPORT}')`,
  );
  await ops.openHealth(support);
  check(
    new URL(support.url()).pathname === "/sin-acceso",
    "catalogue staff are told it is not theirs",
  );

  check(
    errors.length === 0,
    `no browser errors or 5xx${errors.length ? `: ${errors.join(" | ")}` : ""}`,
  );
  await browser.close();
  log("system health journey passed");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
