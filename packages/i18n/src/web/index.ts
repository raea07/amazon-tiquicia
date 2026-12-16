/**
 * The shop's words (apps/web), one file pair per area so that no two page
 * builders share a file (SISTEMA.md §19.6, §20.2):
 *
 *   shell/      the frame and the pieces several page groups draw
 *   catalogue/  home, lists, product, shop page, zone, report
 *   purchase/   cart and checkout
 *   orders/     orders, order page, documents, complaints, cases
 *   account/    sign-in, recovery, account, help
 *
 * Each `es.ts` is a typed object `as const`; its `en.ts` twin is typed
 * `Messages<typeof es>`, so a missing key fails typecheck. `webWords(locale)`
 * joins them with the words shared by every app (`shared`, `t(locale)`).
 */

import type { Locale, Messages } from "../messages";

export * from "./paths";

import { en as sharedEn } from "../shared/en";
import { es as sharedEs } from "../shared/es";
import { en as accountEn } from "./account/en";
import { es as accountEs } from "./account/es";
import { en as catalogueEn } from "./catalogue/en";
import { es as catalogueEs } from "./catalogue/es";
import { en as ordersEn } from "./orders/en";
import { es as ordersEs } from "./orders/es";
import { en as purchaseEn } from "./purchase/en";
import { es as purchaseEs } from "./purchase/es";
import { en as shellEn } from "./shell/en";
import { es as shellEs } from "./shell/es";

/** Every word the shop shows in one language, by area. */
export interface WebMessages {
  readonly shell: Messages<typeof shellEs>;
  readonly catalogue: Messages<typeof catalogueEs>;
  readonly purchase: Messages<typeof purchaseEs>;
  readonly orders: Messages<typeof ordersEs>;
  readonly account: Messages<typeof accountEs>;
  /** The words of the shared components (skip link, loading, pager, wheel…). */
  readonly shared: Messages<typeof sharedEs>;
}

const web: Readonly<Record<Locale, WebMessages>> = {
  es: {
    shell: shellEs,
    catalogue: catalogueEs,
    purchase: purchaseEs,
    orders: ordersEs,
    account: accountEs,
    shared: sharedEs,
  },
  en: {
    shell: shellEn,
    catalogue: catalogueEn,
    purchase: purchaseEn,
    orders: ordersEn,
    account: accountEn,
    shared: sharedEn,
  },
};

/** The shop's words in a language: `webWords("es").shell.header.cart`. */
export function webWords(locale: Locale): WebMessages {
  return web[locale];
}
