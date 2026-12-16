import { isShopLocale, localePath } from "@yuntera/i18n";
import { invoiceFileResponse } from "@yuntera/next-kit/server";

/** The signed XML (`xml`) or Hacienda's answer (`respuesta`) of one of the shopper's documents. */
export async function GET(
  _request: Request,
  context: RouteContext<"/[lang]/comprobantes/[id]/[archivo]">,
) {
  const { lang, id, archivo } = await context.params;
  const locale = isShopLocale(lang) ? lang : "es";
  // Its answers and its redirects (sign-in, an ended session) keep the language.
  return invoiceFileResponse(id, archivo, localePath(locale, `/comprobantes/${id}`), {
    locale,
    path: (to) => localePath(locale, to),
  });
}
