#!/usr/bin/env node
// Measures the four story pages (`/sistema-interno` of web, seller, ops and
// field) the way SISTEMA.md §17 measured the reference pages, with
// docs/brand/system/src/audit.js as the method. Run against a lane started
// with the story pages on:
//
//   YUNTERA_STORIES=1 tools/dev/stack.sh up <lane>
//   eval "$(tools/dev/stack.sh env <lane>)" && node tools/e2e/stories/run.cjs
//
// For each page at 390 and 320 px (touch) and 1280 px (mouse), plus 1024 for
// the console; light and forced dark (prefers-color-scheme: dark); normal and
// 200 % text; in Spanish and in English (`?idioma=en`):
//   - axe-core: 0 violations (WCAG 2.x A and AA rules and best practices)
//   - the whole page, the app's frame included: axe's landmark-one-main and
//     landmark-unique, and the first Tab stop is a skip link to `main`
//   - no sideways scroll of the page
//   - no stand-alone control under 44 px (48 where §5 asks for it on touch)
//   - every input, select and textarea with a visible label
//   - no word broken inside the word (outside the places §3 rule 6 allows)
//   - no time, amount or quantity split over two lines (§3 rule 8); at 200 %
//     text only a card price (`data-may-break`, §5.7) may split
//   - no text size off the type scale (normal size only; 200 % doubles it)
//   - focus rings by pixels: every focus stop shot blurred and focused; on each
//     of the four sides the changed pixels contrast 3:1 or more (normal size)
//   - focus never hidden behind a sticky bar: real Tab presses, at least one of
//     five inner points of the focused control hit-tests to it
//   - at 200 % text, 390 and 320 px: the same Tab check for every stop inside
//     a sliding frame (the T7b table: never left under its frozen columns or
//     outside the frame, §2.3)
//
// Only the story content (`.yt-story`) is measured, except sideways scroll,
// the landmarks and the skip link, which are the whole page: the app's own header and footer are today's and
// move in step 3. Writes <lane state>/stories.json and exits 1 on any finding.
//
// Then, once per app at 390 px in each language, the behaviour of the client
// pieces, with real clicks and keys (words read from packages/i18n):
//   - ConfirmDialog: a refused answer shows inside the dialog with focus on
//     it, the final button is ready again, the reason is kept; closing and
//     opening again starts afresh; a required reason stops an empty send
//   - FormResult: its notices go once a field of its form changes (§5.26)
//   - BulkBar: «Quitar la selección» leaves focus on a box, not the page;
//     «Elegir todas las filas» ticks every row and the bar counts them
//   - Menu: «Cerrar» closes it and gives focus back
//   - ToolShell (seller, ops): «Secciones» opens the drawer with focus inside,
//     20 Tab presses never leave it, Escape closes it and focus goes back
//   - SignInForm: a refused sign-in shows its answer at the top of the form
//
// FAST=1 skips the ring pixels. ONLY=web,ops limits the apps.

const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "../../..");
const AXE = fs.readFileSync(require.resolve("axe-core"), "utf8");
const TOKENS = JSON.parse(
  fs.readFileSync(path.join(ROOT, "docs/brand/system/tokens.json"), "utf8"),
);
const FAST = Boolean(process.env.FAST);

/** The type table of §2 as «Face size/line» keys. */
const ALLOWED = [];
for (const step of Object.values(TOKENS.type)) {
  for (const m of [step.phone, step.desktop]) {
    ALLOWED.push(`${step.face === "title" ? "Epilogue" : "Fira Sans"} ${m.size}/${m.line}`);
  }
}

const APPS = [
  { app: "web", url: process.env.WEB_URL, widths: [390, 320, 1280] },
  { app: "seller", url: process.env.SELLER_URL, widths: [390, 320, 1280] },
  { app: "ops", url: process.env.OPS_URL, widths: [390, 320, 1024, 1280] },
  { app: "field", url: process.env.FIELD_URL, widths: [390, 320, 1280] },
].filter((a) => !process.env.ONLY || process.env.ONLY.split(",").includes(a.app));

const STATE = process.env.E2E_SHOTS ? path.dirname(process.env.E2E_SHOTS) : null;
if (!STATE || APPS.some((a) => !a.url)) {
  console.error('Run inside a lane: eval "$(tools/dev/stack.sh env <lane>)" first.');
  process.exit(2);
}

// ── In the page ─────────────────────────────────────────────────────────────

/** Injected before the page loads: the checks shared by normal and 200 % runs (audit.js). */
const HELPERS = () => {
  // §3 rule 6: only these may break a word longer than its line (display,
  // title, product names, card prices, the code; long codes).
  const MAY_BREAK = "[class*='overflow-wrap:anywhere'],h1,[data-code]";
  const UNITS = "(?:g|kg|mg|ml|L|cm|mm|m|km|W|%)";
  const COUNTED =
    "(?:d[ií]as?|days?|horas?|hours?|minutos?|minutes?|unidades?|units?|productos?|products?|items?|pedidos?|orders?|paquetes?|parcels?|datos?|details?|fotos?|photos?)";
  const RE = new RegExp(
    `\\d+(?::\\d\\d)?[\\s\\u00a0\\u202f]+(?:[ap]\\.[\\s\\u00a0]*m\\.|[ap]m\\b)|₡\\d[\\d\\u202f]*(?:,\\d\\d)?|\\d+(?:,\\d+)?[\\s\\u00a0]${UNITS}(?![A-Za-zÀ-ÿ])|\\d+[\\s\\u00a0]${COUNTED}(?![A-Za-zÀ-ÿ])`,
    "gu",
  );
  const scope = () => document.querySelector(".yt-story");
  const where = (el) => {
    const section = el.closest("section[aria-labelledby]");
    const marker = el.closest(
      "[data-kind],[data-tone],[data-layout],[data-form],[data-picture],[data-wheel]",
    );
    const mark = marker
      ? ["kind", "tone", "layout", "form", "picture"]
          .map(
            (k) => marker.getAttribute(`data-${k}`) && `${k}=${marker.getAttribute(`data-${k}`)}`,
          )
          .filter(Boolean)
          .join(",") || marker.tagName.toLowerCase()
      : "";
    return `${section ? section.getAttribute("aria-labelledby") : "?"}${mark ? ` [${mark}]` : ""} <${el.tagName.toLowerCase()}>`;
  };
  window.__where = where;
  // A stretched link (§5.7 product card: its ::after covers a positioned
  // ancestor) has that ancestor as its target and carries its ring there.
  window.__targetBox = (el) => {
    const after = getComputedStyle(el, "::after");
    if (
      el.tagName === "A" &&
      after.position === "absolute" &&
      after.content !== "none" &&
      el.offsetParent
    )
      return el.offsetParent;
    return el;
  };
  const hiddenEl = (el) =>
    el.closest(".sr-only,script,style,svg,[aria-hidden=true],dialog:not([open])");
  window.splitCheck = (big) => {
    const out = [];
    const root = scope();
    if (!root) return out;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const el = n.parentElement;
      // At 200 % text only a card price (§5.7, `data-may-break`) may split; a
      // time, an amount or a quantity anywhere else never does (§3 rule 8),
      // also inside a place that may break a long word (rule 6).
      if (!el || hiddenEl(el) || (big && el.closest("[data-may-break]"))) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      for (const m of n.textContent.matchAll(RE)) {
        const rg = document.createRange();
        rg.setStart(n, m.index);
        rg.setEnd(n, m.index + m[0].length);
        const tops = new Set(
          [...rg.getClientRects()].filter((q) => q.width > 0.5).map((q) => Math.round(q.top)),
        );
        if (tops.size > 1) out.push(`${m[0].replace(/[  ]/g, " ")} · ${where(el)}`);
      }
    }
    return [...new Set(out)];
  };
  window.midwordCheck = (big) => {
    const out = [];
    const root = scope();
    if (!root) return out;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const el = n.parentElement;
      if (!el || hiddenEl(el) || (big && el.closest(MAY_BREAK))) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const rr = el.getBoundingClientRect();
      if (rr.width < 2 || rr.height < 2) continue;
      const re = /\p{L}{3,}/gu;
      for (const m of n.textContent.matchAll(re)) {
        const rg = document.createRange();
        rg.setStart(n, m.index);
        rg.setEnd(n, m.index + m[0].length);
        const qs = [...rg.getClientRects()].filter((q) => q.width > 0.5);
        if (new Set(qs.map((q) => Math.round(q.top))).size < 2) continue;
        // A word longer than its whole line may break: only an avoidable break counts.
        let blk = el;
        while (blk && getComputedStyle(blk).display === "inline") blk = blk.parentElement;
        const c2 = getComputedStyle(blk);
        const line = blk.clientWidth - parseFloat(c2.paddingLeft) - parseFloat(c2.paddingRight);
        if (qs.reduce((a, q) => a + q.width, 0) >= line - 2) continue;
        out.push(`${m[0]} · ${where(el)}`);
      }
    }
    return [...new Set(out)];
  };
};

/** The checks of one load at normal size. */
const inPage = (allowed) => {
  const root = document.querySelector(".yt-story");
  const where = window.__where;
  const vis = (el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return (
      cs.display !== "none" &&
      cs.visibility !== "hidden" &&
      r.width > 0 &&
      r.height > 0 &&
      !el.closest(".sr-only,[aria-hidden=true],dialog:not([open])")
    );
  };
  const typeOff = {};
  // Text inside fields and the wordmark are exempt (§3 rule 2); stamps and badges use `fine`.
  const EXEMPT = "input,select,textarea,option,svg,[aria-hidden=true]";
  for (const el of root.querySelectorAll("*")) {
    if (!vis(el) || el.closest(EXEMPT)) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el);
    const fam = /epilogue/i.test(cs.fontFamily.split(",")[0])
      ? "Epilogue"
      : /fira/i.test(cs.fontFamily.split(",")[0])
        ? "Fira Sans"
        : cs.fontFamily.split(",")[0];
    const lh =
      cs.lineHeight === "normal" ? "normal" : Math.round(parseFloat(cs.lineHeight) * 10) / 10;
    const key = `${fam} ${Math.round(parseFloat(cs.fontSize) * 10) / 10}/${lh}`;
    if (!allowed.includes(key)) {
      typeOff[key] = typeOff[key] || [];
      if (typeOff[key].length < 3)
        typeOff[key].push(`${el.textContent.trim().slice(0, 24)} · ${where(el)}`);
    }
  }
  const coarse = matchMedia("(pointer: coarse)").matches;
  const small = [];
  for (const el of root.querySelectorAll("a,button,input,select,textarea,summary,label")) {
    if (!vis(el)) continue;
    if (el.tagName === "LABEL" && !el.querySelector("input[type=checkbox],input[type=radio]"))
      continue;
    // A box whose visible label row is the target (§5.2: the whole row is at least 44 px).
    if (
      el.matches("input[type=checkbox],input[type=radio]") &&
      (el.closest("label") ||
        [...(el.labels ?? [])].some((l) => l.getBoundingClientRect().height >= 44 - 0.5))
    )
      continue;
    const cs = getComputedStyle(el);
    const r = window.__targetBox(el).getBoundingClientRect();
    const p = el.parentElement;
    const inline =
      el.tagName === "A" &&
      cs.display === "inline" &&
      p &&
      p.textContent.trim().length > el.textContent.trim().length + 3;
    if (inline) continue; // a link inside a sentence (WCAG 2.5.8 exception)
    const need = el.matches("[data-size=lg]") ? 56 : el.matches("[data-size=xl]") ? 64 : 44;
    const narrowOk = ["INPUT", "TEXTAREA", "SELECT", "LABEL"].includes(el.tagName);
    if (r.height < need - 0.5 || (r.width < 44 - 0.5 && !narrowOk)) {
      small.push(
        `${(el.textContent || el.getAttribute("aria-label") || el.tagName).trim().replace(/\s+/g, " ").slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)} (needs ${need}${coarse ? ", touch" : ""}) · ${where(el)}`,
      );
    }
  }
  const unlabelled = [];
  for (const el of root.querySelectorAll(
    "input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea",
  )) {
    if (!vis(el) || el.tabIndex < 0) continue;
    const label = el.labels && [...el.labels].find(vis);
    if (!label) unlabelled.push(`${el.id || el.name} · ${where(el)}`);
  }
  return {
    sw: document.documentElement.scrollWidth,
    vw: innerWidth,
    typeOff,
    small,
    unlabelled,
    midword: window.midwordCheck(false),
    splits: window.splitCheck(false),
  };
};

/** Every size and px line height doubled (audit.js `big`). */
const doubleText = () => {
  const els = [...document.querySelectorAll("body, body *")];
  const sizes = els.map((e) => {
    const cs = getComputedStyle(e);
    return [parseFloat(cs.fontSize), cs.lineHeight];
  });
  for (const [i, e] of els.entries()) {
    e.style.fontSize = `${sizes[i][0] * 2}px`;
    if (sizes[i][1].endsWith("px")) e.style.lineHeight = `${parseFloat(sizes[i][1]) * 2}px`;
  }
};

const bigCheck = (width) => {
  // The deepest elements whose right edge passes the context's width: what widens the page.
  // An element inside a frame that scrolls or clips sideways does not widen the page.
  const framed = (e) => {
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      if (getComputedStyle(a).overflowX !== "visible")
        return a.getBoundingClientRect().right <= width + 1;
    }
    return false;
  };
  const past = (e) => {
    const r = e.getBoundingClientRect();
    if (r.width && r.right > width + 1) return true;
    // Its own text that runs out of its box (a word longer than the line),
    // unless the box clips it (a visually hidden label).
    if (getComputedStyle(e).overflowX !== "visible") return false;
    return [...e.childNodes].some((node) => {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) return false;
      const range = document.createRange();
      range.selectNodeContents(node);
      return [...range.getClientRects()].some((t) => t.width && t.right > width + 1);
    });
  };
  const wide = [...document.querySelectorAll("body *")]
    .filter((e) => past(e) && !framed(e) && ![...e.children].some((c) => past(c) && !framed(c)))
    .slice(0, 8)
    .map(
      (e) =>
        `${(e.textContent || e.tagName).trim().replace(/\s+/g, " ").slice(0, 40)} · ${e.closest(".yt-story") ? window.__where(e) : e.closest("#yt-cabecera") ? "shared frame" : "app's own frame"}`,
    );
  return {
    sw: document.documentElement.scrollWidth,
    wide,
    midword: window.midwordCheck(true),
    splits: window.splitCheck(true),
  };
};

// ── Focus ───────────────────────────────────────────────────────────────────

const STOPS = "a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]";

/** Focus rings by pixels on four sides (audit.js `ringPixels`). */
async function ringPixels(page, context) {
  const decoder = await context.newPage();
  await decoder.setContent("<canvas id=c></canvas>");
  const decode = async (buffer) =>
    decoder.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.getElementById("c");
      c.width = img.width;
      c.height = img.height;
      const x = c.getContext("2d");
      x.drawImage(img, 0, 0);
      return {
        w: img.width,
        h: img.height,
        d: Array.from(x.getImageData(0, 0, img.width, img.height).data),
      };
    }, buffer.toString("base64"));
  const n = await page.evaluate((selector) => {
    const list = [...document.querySelector(".yt-story").querySelectorAll(selector)].filter((e) => {
      const r = e.getBoundingClientRect();
      const cs = getComputedStyle(e);
      return (
        r.width &&
        cs.visibility !== "hidden" &&
        cs.display !== "none" &&
        !e.closest(".sr-only,[inert],dialog:not([open])") &&
        e.tabIndex >= 0 &&
        !e.disabled
      );
    });
    for (const [i, e] of list.entries()) e.setAttribute("data-fi", String(i));
    return list.length;
  }, STOPS);
  await page.keyboard.press("Tab"); // keyboard modality, so :focus-visible applies
  const lum = ([r, g, b]) => {
    const f = (v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const cr = (a, b) => {
    const x = lum(a);
    const y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  const vw = page.viewportSize();
  const bad = [];
  const ownFrame = [];
  let ok = 0;
  for (let i = 0; i < n; i++) {
    // A real Tab press from the stop before, so the browser scrolls the page and
    // any sliding frame exactly as it does for a person (scroll padding and the
    // control's scroll margin apply; nothing is scrolled by hand): a ring side
    // that a sticky bar covers then shows no change between the two shots and
    // fails (§2.3, never hidden behind a bar). A stop that Tab does not reach
    // from there is focused by script instead.
    const prepared = await page.evaluate((i) => {
      const before = document.querySelector(`[data-fi="${i - 1}"]`);
      if (!before) return false;
      before.focus({ preventScroll: true });
      return document.activeElement === before;
    }, i);
    if (prepared) await page.keyboard.press("Tab");
    const info = await page.evaluate((i) => {
      const el = document.querySelector(`[data-fi="${i}"]`);
      if (document.activeElement !== el) el.focus();
      if (document.activeElement) document.activeElement.blur();
      const box = window.__targetBox(el);
      let r = box.getBoundingClientRect();
      const rs = el.getClientRects();
      if (box === el && getComputedStyle(el).display === "inline" && rs.length > 1) r = rs[0];
      // What stands just outside the ring's top and bottom, when it is not story content.
      const outside = [r.top - 4, r.bottom + 4]
        .filter((y) => y >= 0 && y < innerHeight)
        .map((y) => document.elementFromPoint(r.left + r.width / 2, y))
        .find((t) => t && !t.closest(".yt-story") && t.closest("header,nav,[class*='sticky']"));
      return {
        name: `${(el.textContent || el.getAttribute("aria-label") || el.id || el.tagName).trim().replace(/\s+/g, " ").slice(0, 32)} · ${window.__where(el)}`,
        r: { x: r.left, y: r.top, w: r.width, h: r.height },
        covered: outside
          ? outside.closest("header,nav,[class*='sticky']").tagName.toLowerCase()
          : null,
        // The bar is the app's own (today's web shop header), not a shared piece.
        coveredOwn: Boolean(outside && !outside.closest("#yt-cabecera")),
      };
    }, i);
    const P = 8;
    const r = info.r;
    const cx = Math.max(0, Math.floor(r.x - P));
    const cy = Math.max(0, Math.floor(r.y - P));
    const cw = Math.min(vw.width, Math.ceil(r.x + r.w + P)) - cx;
    const ch = Math.min(vw.height, Math.ceil(r.y + r.h + P)) - cy;
    if (cw < 4 || ch < 4) {
      bad.push(`${info.name}: off-screen`);
      continue;
    }
    const clip = { x: cx, y: cy, width: cw, height: ch };
    const A = await decode(await page.screenshot({ clip }));
    const fv = await page.evaluate((i) => {
      const el = document.querySelector(`[data-fi="${i}"]`);
      el.focus({ preventScroll: true });
      return el.matches(":focus-visible");
    }, i);
    const B = await decode(await page.screenshot({ clip }));
    if (!fv) {
      bad.push(`${info.name}: no focus-visible`);
      continue;
    }
    const px = (I, x, y) => {
      const k = (y * I.w + x) * 4;
      return [I.d[k], I.d[k + 1], I.d[k + 2]];
    };
    const lx = r.x - cx;
    const ty = r.y - cy;
    const rx = lx + r.w;
    const by = ty + r.h;
    const side = (name) => {
      const out = [];
      const along = name === "top" || name === "bottom";
      const len = along ? r.w : r.h;
      const a0 = Math.floor(len * 0.25);
      const a1 = Math.ceil(len * 0.75);
      const edge = { top: ty, bottom: by, left: lx, right: rx }[name];
      const offEdge =
        name === "top"
          ? r.y - 7 < 0
          : name === "bottom"
            ? r.y + r.h + 7 > vw.height
            : name === "left"
              ? r.x - 7 < 0
              : r.x + r.w + 7 > vw.width;
      for (let t = a0; t <= a1; t += 1) {
        for (let d = -7; d <= 7; d++) {
          const x = Math.round(along ? lx + t : edge + d);
          const y = Math.round(along ? edge + d : ty + t);
          if (x < 0 || y < 0 || x >= A.w || y >= A.h) continue;
          const a = px(A, x, y);
          const b = px(B, x, y);
          if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 40)
            out.push(cr(a, b));
        }
      }
      if (out.length < (a1 - a0) * 1.5) return offEdge ? -1 : 1;
      out.sort((p, q) => p - q);
      return out[Math.floor(out.length / 2)];
    };
    const s = ["top", "right", "bottom", "left"].map(side);
    if (s.every((v) => v >= 3)) ok++;
    else if (info.coveredOwn && s[0] < 3 && s.slice(1).every((v) => v >= 3))
      ownFrame.push(
        `${info.name}: top side under the app's own ${info.covered} (${s[0].toFixed(2)})`,
      );
    else
      bad.push(
        `${info.name}: ${s.map((v, k) => ["T", "R", "B", "L"][k] + (v < 0 ? " off-screen" : v.toFixed(2))).join(" ")}${info.covered ? ` (under ${info.covered})` : ""}`,
      );
  }
  await decoder.close();
  return { stops: n, ok, bad, ownFrame };
}

/**
 * Real Tab presses from the top; a focused story control must not be fully
 * hidden (WCAG 2.4.11). With `framed`, only the stops inside a sliding frame
 * (`[data-slide-frame]`, the T7b table and the adapter's frame) are counted
 * and checked: the run at 200 % text, where the app's own header is today's.
 */
async function obscured(page, framed = false) {
  const total = await page.evaluate(
    (selector) =>
      [...document.querySelectorAll(selector)].filter(
        (e) => e.tabIndex >= 0 && !e.disabled && e.getBoundingClientRect().width,
      ).length,
    STOPS,
  );
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    if (document.activeElement) document.activeElement.blur();
  });
  const hidden = [];
  let inStory = 0;
  for (let i = 0; i < Math.min(total + 2, 400); i++) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(10);
    const h = await page.evaluate((framed) => {
      const el = document.activeElement;
      if (!el || el === document.body || !el.closest(".yt-story")) return { story: false };
      if (framed && !el.closest("[data-slide-frame]")) return { story: false };
      let r = el.getBoundingClientRect();
      if (!r.width || !r.height) return { story: true };
      const rs = el.getClientRects();
      if (getComputedStyle(el).display === "inline" && rs.length > 1) r = rs[0];
      const pts = [
        [0.5, 0.5],
        [0.2, 0.25],
        [0.8, 0.25],
        [0.2, 0.75],
        [0.8, 0.75],
      ].map(([a, b]) => [r.left + r.width * a, r.top + r.height * b]);
      const hit = pts.some(([x, y]) => {
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
        const t = document.elementFromPoint(x, y);
        return t && (t === el || el.contains(t) || (t.contains(el) && t.tagName === "LABEL"));
      });
      if (hit) return { story: true };
      const top = document.elementFromPoint(
        r.left + r.width / 2,
        Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)),
      );
      return {
        story: true,
        hidden: `${(el.textContent || el.id || el.tagName).trim().replace(/\s+/g, " ").slice(0, 30)} under ${top ? top.tagName.toLowerCase() + (top.id ? `#${top.id}` : "") : "nothing"} · ${window.__where(el)}`,
      };
    }, framed);
    if (h.story) inStory++;
    if (h.hidden) hidden.push(h.hidden);
  }
  return { tabs: inStory, hidden: [...new Set(hidden)] };
}

/** The first Tab stop of the page is a skip link to its main landmark (§2.3, WCAG 2.4.1). */
async function skipLink(page) {
  // A story notice takes focus when the page loads (FormResult), so Tab starts
  // from a mark put at the very top of the body, not from where focus is.
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    const mark = document.createElement("span");
    mark.tabIndex = -1;
    mark.id = "historia-inicio-de-tab";
    document.body.prepend(mark);
    mark.focus();
  });
  await page.keyboard.press("Tab");
  return page.evaluate(() => {
    document.getElementById("historia-inicio-de-tab")?.remove();
    const el = document.activeElement;
    const href = el?.getAttribute("href") ?? "";
    const target = href.startsWith("#") ? document.getElementById(href.slice(1)) : null;
    if (target && (target.tagName === "MAIN" || target.closest("main"))) return null;
    return `first Tab stop is ${el ? el.tagName.toLowerCase() : "nothing"} «${(el?.textContent ?? "").trim().slice(0, 30)}», not a skip link to main`;
  });
}

// ── Behaviour of the client pieces ──────────────────────────────────────────

const WORDS = {
  es: {
    shared: require(path.join(ROOT, "packages/i18n/src/shared/es.ts")).es,
    story: require(path.join(ROOT, "packages/i18n/src/stories/es.ts")).es,
  },
  en: {
    shared: require(path.join(ROOT, "packages/i18n/src/shared/en.ts")).en,
    story: require(path.join(ROOT, "packages/i18n/src/stories/en.ts")).en,
  },
};

/** Runs the scripted checks of one story page; returns the failures as lines. */
async function behaviour(page, app, locale) {
  const { shared, story } = WORDS[locale];
  const out = [];
  const check = async (name, run) => {
    try {
      const problem = await run();
      if (problem) out.push(`${name}: ${problem}`);
    } catch (error) {
      out.push(`${name}: ${String(error.message ?? error).split("\n")[0]}`);
    }
  };
  const active = () =>
    page.evaluate(() => {
      const el = document.activeElement;
      return {
        tag: el ? el.tagName : "",
        text: el ? (el.textContent ?? "").trim().slice(0, 80) : "",
        type: el?.getAttribute("type") ?? "",
        name: el?.getAttribute("name") ?? "",
        inDialog: Boolean(el?.closest("dialog[open]")),
        role: el?.getAttribute("role") ?? "",
      };
    });

  await check("ConfirmDialog refused answer", async () => {
    await page.getByTestId("historia-confirmar").click();
    const dialog = page.locator("dialog[open]");
    await dialog.waitFor();
    await dialog.locator("textarea[name=motivo]").fill("motivo de muestra");
    await dialog.getByRole("button", { name: story.overlays.confirmAction, exact: true }).click();
    const alert = dialog.locator("[role=alert]", { hasText: story.overlays.confirmRefused });
    await alert.waitFor({ timeout: 10000 });
    const submit = dialog.locator("button[type=submit]");
    if (await submit.isDisabled()) return "the final button stays disabled after the answer";
    if ((await submit.getAttribute("aria-busy")) === "true") return "the final button stays busy";
    if ((await dialog.locator("textarea[name=motivo]").inputValue()) !== "motivo de muestra")
      return "the reason was lost";
    const focus = await active();
    if (!focus.inDialog || focus.role !== "alert")
      return `focus on ${focus.tag} «${focus.text}», not the answer`;
    await dialog.getByRole("button", { name: shared.overlay.close, exact: true }).click();
    await page
      .locator("dialog[open]")
      .waitFor({ state: "detached", timeout: 3000 })
      .catch(() => {});
    if (await page.locator("dialog[open]").count()) return "«Cerrar» did not close it";
    await page.getByTestId("historia-confirmar").click();
    await page.locator("dialog[open]").waitFor();
    const again = page.locator("dialog[open]");
    if (await again.locator("[role=alert]").count()) return "the old answer shows on reopening";
    if ((await again.locator("textarea[name=motivo]").inputValue()) !== "")
      return "the old reason shows on reopening";
    await page.keyboard.press("Escape");
    return null;
  });

  if (app !== "web") {
    await check("ConfirmDialog required reason", async () => {
      await page.getByTestId("historia-confirmar-personal").click();
      const dialog = page.locator("dialog[open]");
      await dialog.waitFor();
      await dialog
        .getByRole("button", { name: story.overlays.staffConfirmAction, exact: true })
        .click();
      await page.waitForTimeout(600);
      const missing = await dialog
        .locator("textarea[name=motivo]")
        .evaluate((el) => el.required && el.validity.valueMissing);
      const answered = await dialog.locator("[role=alert]").count();
      await page.keyboard.press("Escape");
      if (!missing) return "the reason is not required";
      if (answered) return "an empty reason was sent";
      return null;
    });
  }

  await check("FormResult clears on a change", async () => {
    const form = page.getByTestId("historia-resultado");
    const before = await form.locator("[tabindex='-1']").count();
    if (before !== 2) return `${before} notices before typing, expected 2`;
    await form.locator("#h-resultado").fill("Ana");
    await page.waitForTimeout(100);
    const after = await form.locator("[tabindex='-1']").count();
    return after ? `${after} notices stay after a field changed` : null;
  });

  await check("Menu «Cerrar»", async () => {
    const opener = page.getByRole("button", { name: story.overlays.openMenu });
    await opener.click();
    const close = page
      .locator("section[aria-labelledby=historia-ventanas] ul:not([hidden])")
      .getByRole("button", { name: shared.overlay.close, exact: true });
    await close.click();
    if ((await opener.getAttribute("aria-expanded")) !== "false") return "the menu stays open";
    const focus = await active();
    return focus.text.startsWith(story.overlays.openMenu)
      ? null
      : `focus on ${focus.tag} «${focus.text}»`;
  });

  if (app === "seller" || app === "ops") {
    await check("BulkBar clear keeps focus", async () => {
      const clear = page
        .locator("#h-lote")
        .getByRole("button", { name: shared.bulk.clear, exact: true });
      await clear.focus();
      await page.keyboard.press("Enter");
      const focus = await active();
      return focus.type === "checkbox" && focus.name === "pedidos"
        ? null
        : `focus on ${focus.tag} «${focus.text}»`;
    });
    await check("Select all", async () => {
      const all = page.getByRole("checkbox", { name: shared.table.chooseAll, exact: true });
      await all.check();
      const boxes = page.locator("#h-lote input[type=checkbox][name=pedidos]");
      const total = await boxes.count();
      const ticked = await boxes.evaluateAll((els) => els.filter((el) => el.checked).length);
      if (!total || ticked !== total) return `${ticked} of ${total} rows ticked`;
      const status = (await page.locator("#h-lote [role=status]").first().textContent()) ?? "";
      if (!status.includes(String(total))) return `the bar says «${status}»`;
      const band = await page
        .locator("#h-lote tbody tr")
        .first()
        .evaluate((tr) => getComputedStyle(tr.querySelector("td")).boxShadow);
      await all.uncheck();
      return band.includes("inset") ? null : "a chosen row has no 4 px edge";
    });
    await check("ToolShell drawer", async () => {
      const frame = page.getByTestId("historia-marco");
      const opener = frame.getByRole("button", { name: shared.shell.openSections, exact: true });
      await opener.click();
      const drawer = page.locator("dialog[open]");
      await drawer.waitFor();
      let focus = await active();
      if (!focus.inDialog) return `focus on ${focus.tag} «${focus.text}» after opening`;
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press("Tab");
        focus = await active();
        // BODY is the browser's own stop past the last control of a modal dialog.
        if (!focus.inDialog && focus.tag !== "BODY")
          return `Tab ${i + 1} left the drawer for ${focus.tag} «${focus.text}»`;
      }
      await page.keyboard.press("Escape");
      if (await page.locator("dialog[open]").count()) return "Escape did not close it";
      focus = await active();
      return focus.text === shared.shell.openSections
        ? null
        : `focus back on ${focus.tag} «${focus.text}»`;
    });
  }

  await check("SignInForm refused answer", async () => {
    const box = page.getByTestId("historia-ingresar");
    await box.locator("input[name=email]").fill("ana@ejemplo.com");
    await box.locator("input[name=password]").fill("muestra-de-clave");
    await box.locator("button[type=submit]").click();
    const alert = box.locator("[role=alert]", { hasText: story.signIn.refused });
    await alert.waitFor({ timeout: 10000 });
    return (await box.locator("input[name=email]").inputValue()) === "ana@ejemplo.com"
      ? null
      : "the e-mail was not kept";
  });

  return out;
}

// ── Runs ────────────────────────────────────────────────────────────────────

async function main() {
  const browser = await chromium.launch();
  const runs = [];
  const open = async (context, url, scheme) => {
    const page = await context.newPage();
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.addInitScript(HELPERS);
    // The shop keeps a connection open, so wait for the page and its streamed story, not for silence.
    const response = await page.goto(url, { waitUntil: "load" });
    if (response?.status() === 200) await page.locator(".yt-story").waitFor();
    await page.waitForTimeout(150); // hydration
    await page.evaluate(() => document.fonts.ready);
    return { page, status: response ? response.status() : 0 };
  };
  for (const { app, url, widths } of APPS) {
    for (const width of widths) {
      for (const scheme of ["light", "dark"]) {
        for (const locale of ["es", "en"]) {
          const touch = width < 600;
          const context = await browser.newContext({
            viewport: { width, height: touch ? 844 : 800 },
            hasTouch: touch,
            isMobile: touch,
            locale: "es-CR",
          });
          const target = `${url}/sistema-interno${locale === "en" ? "?idioma=en" : ""}`;
          const rec = { app, width, scheme, locale, url: target };
          const { page, status } = await open(context, target, scheme);
          rec.status = status;
          if (status === 200) {
            await page.addScriptTag({ content: AXE });
            const axe = await page.evaluate(async () => {
              const result = await window.axe.run(document.querySelector(".yt-story"), {
                resultTypes: ["violations"],
              });
              return result.violations.map((v) => ({
                id: v.id,
                impact: v.impact,
                nodes: v.nodes
                  .slice(0, 6)
                  .map(
                    (n) =>
                      `${n.target.join(" ")} · ${n.failureSummary?.split("\n")[1]?.trim() ?? ""}`,
                  ),
                count: v.nodes.length,
              }));
            });
            rec.axe = axe;
            // The page as a whole, the app's frame included: one main landmark,
            // and no two landmarks of one kind with the same name.
            rec.pageAxe = await page.evaluate(async () => {
              const result = await window.axe.run(document, {
                runOnly: { type: "rule", values: ["landmark-one-main", "landmark-unique"] },
                resultTypes: ["violations"],
              });
              return result.violations.map((v) => ({
                id: v.id,
                impact: v.impact,
                nodes: v.nodes.slice(0, 6).map((n) => n.target.join(" ")),
                count: v.nodes.length,
              }));
            });
            const normal = await page.evaluate(inPage, ALLOWED);
            Object.assign(rec, {
              // Against the context's width, not innerWidth: on a mobile context
              // innerWidth grows with the page, so a wide page would hide itself.
              sideways:
                normal.sw > page.viewportSize().width ? normal.sw - page.viewportSize().width : 0,
              typeOff: normal.typeOff,
              small: normal.small,
              unlabelled: normal.unlabelled,
              midword: normal.midword,
              splits: normal.splits,
            });
            if (!FAST) rec.ring = await ringPixels(page, context);
            const fresh = await open(context, target, scheme);
            rec.skip = await skipLink(fresh.page);
            rec.focus = await obscured(fresh.page);
            await fresh.page.close();
            const big = await open(context, target, scheme);
            await big.page.evaluate(doubleText);
            await big.page.waitForTimeout(80);
            // Two frames drawn with the doubled text, so every container query
            // (the T7b frame, the xl price) has answered before anything is read.
            await big.page.evaluate(
              () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
            );
            const bigWidth = big.page.viewportSize().width;
            const b = await big.page.evaluate(bigCheck, bigWidth);
            // What only the app's own frame widens (today's web shop header, not
            // a shared piece) is kept as a note: it is the app builder's (step 3).
            const ownFrameOnly =
              b.wide.length > 0 && b.wide.every((w) => w.endsWith("· app's own frame"));
            rec.big = {
              sideways: b.sw > bigWidth && !ownFrameOnly ? b.sw - bigWidth : 0,
              ownFrame: b.sw > bigWidth && ownFrameOnly ? b.sw - bigWidth : 0,
              wide: b.sw > bigWidth ? b.wide : [],
              midword: b.midword,
              splits: b.splits,
            };
            // §17's 200 % method, then real Tab presses: a stop inside a sliding
            // frame (the T7b table) must not be left under its frozen columns or
            // outside the frame (§2.3), at the phone widths.
            if (width === 320 || width === 390) rec.big.focus = await obscured(big.page, true);
            await big.page.close();
          }
          await context.close();
          runs.push(rec);
          process.stdout.write(
            `${app} ${width} ${scheme} ${locale}: ${summarise(rec).length} finding(s)\n`,
          );
        }
      }
    }
  }
  for (const { app, url } of APPS) {
    for (const locale of ["es", "en"]) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        locale: "es-CR",
      });
      const target = `${url}/sistema-interno${locale === "en" ? "?idioma=en" : ""}`;
      const { page, status } = await open(context, target, "light");
      const rec = {
        app,
        width: 390,
        scheme: "light",
        locale,
        url: target,
        status,
        kind: "behaviour",
      };
      if (status === 200) rec.behaviour = await behaviour(page, app, locale);
      await context.close();
      runs.push(rec);
      process.stdout.write(`${app} behaviour ${locale}: ${summarise(rec).length} finding(s)\n`);
    }
  }
  await browser.close();

  let failing = 0;
  let stops = 0;
  let ringOk = 0;
  for (const rec of runs) {
    const f = summarise(rec);
    rec.findings = f;
    if (rec.ring) {
      stops += rec.ring.stops;
      ringOk += rec.ring.ok;
    }
    if (f.length) {
      failing++;
      console.info(
        `\n${rec.app} ${rec.kind === "behaviour" ? "behaviour" : `${rec.width} ${rec.scheme}`} ${rec.locale}\n   ${f.join("\n   ")}`,
      );
    }
  }
  const totals = {
    runs: runs.length,
    failing,
    axeViolations: runs.reduce((a, r) => a + (r.axe ?? []).reduce((b, v) => b + v.count, 0), 0),
    pageAxeViolations: runs.reduce(
      (a, r) => a + (r.pageAxe ?? []).reduce((b, v) => b + v.count, 0),
      0,
    ),
    focusStops: stops,
    ringsOk: ringOk,
    tabsInStory: runs.reduce((a, r) => a + (r.focus?.tabs ?? 0), 0),
    tabsInFramesBig: runs.reduce((a, r) => a + (r.big?.focus?.tabs ?? 0), 0),
    behaviourRuns: runs.filter((r) => r.kind === "behaviour").length,
    behaviourFindings: runs.reduce((a, r) => a + (r.behaviour?.length ?? 0), 0),
    ringsSkipped: FAST,
    ownFrameNotes: runs.filter((r) => r.big?.ownFrame).length,
    ownFrameRings: runs.reduce((a, r) => a + (r.ring?.ownFrame?.length ?? 0), 0),
  };
  const file = path.join(STATE, "stories.json");
  fs.mkdirSync(STATE, { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ when: new Date().toISOString(), totals, runs }, null, 1));
  console.info(
    `\n${totals.runs} runs, ${failing} with findings; ${totals.axeViolations} axe violation nodes; ${totals.pageAxeViolations} page landmark violation nodes; ${FAST ? "rings skipped" : `${stops} focus stops, ${ringOk} with a ring of 3:1 or more on all four sides`}; ${totals.tabsInStory} Tab stops in the stories checked for hiding; ${totals.tabsInFramesBig} Tab stops inside sliding frames checked for hiding at 200 % text; ${totals.behaviourRuns} behaviour runs, ${totals.behaviourFindings} behaviour findings; ${totals.ownFrameNotes} runs where only the app's own frame (not a shared piece) widens the page at 200 % text; ${totals.ownFrameRings} rings whose top only the app's own sticky header covers.\nWrote ${file}`,
  );
  process.exit(failing ? 1 : 0);
}

/** The findings of one run, as lines. */
function summarise(rec) {
  const f = [];
  if (rec.status !== 200) return [`status ${rec.status}`];
  if (rec.kind === "behaviour") return rec.behaviour ?? [];
  for (const v of rec.axe ?? [])
    f.push(`axe ${v.id} (${v.impact}) ×${v.count}: ${v.nodes.join(" | ")}`);
  for (const v of rec.pageAxe ?? [])
    f.push(`page axe ${v.id} (${v.impact}) ×${v.count}: ${v.nodes.join(" | ")}`);
  if (rec.skip) f.push(`skip link: ${rec.skip}`);
  if (rec.sideways) f.push(`sideways scroll ${rec.sideways}`);
  if (rec.small?.length) f.push(`small ${rec.small.join(" | ")}`);
  if (rec.unlabelled?.length) f.push(`unlabelled ${rec.unlabelled.join(" | ")}`);
  if (rec.midword?.length) f.push(`mid-word ${rec.midword.join(" | ")}`);
  if (rec.splits?.length) f.push(`split over two lines ${rec.splits.join(" | ")}`);
  const off = Object.entries(rec.typeOff ?? {});
  if (off.length)
    f.push(`type off the scale ${off.map(([k, v]) => `${k} (${v.join("; ")})`).join(" | ")}`);
  if (rec.ring?.bad.length) f.push(`ring ${rec.ring.bad.join(" | ")}`);
  if (rec.focus?.hidden.length) f.push(`focus hidden ${rec.focus.hidden.join(" | ")}`);
  if (rec.big?.sideways)
    f.push(`200%: sideways scroll ${rec.big.sideways} px (${rec.big.wide.join("; ")})`);
  if (rec.big?.midword.length) f.push(`200% mid-word ${rec.big.midword.join(" | ")}`);
  if (rec.big?.splits.length) f.push(`200% split ${rec.big.splits.join(" | ")}`);
  if (rec.big?.focus?.hidden.length)
    f.push(`200% focus hidden ${rec.big.focus.hidden.join(" | ")}`);
  return f;
}

main().catch((error) => {
  console.error(error);
  process.exit(2);
});
