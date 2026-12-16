import { endSentence, formatDay, formatPrice, statusLabels } from "@yuntera/core";
import type { InvoiceDetail, InvoiceRow, InvoiceStatus } from "@yuntera/db";
import {
  DOCUMENT_NAME,
  ID_TYPE,
  IVA_RATE,
  PAYMENT_METHOD,
  REFERENCE_CODE,
  REFERENCE_TYPE,
  SALE_CONDITION,
  UNIT,
} from "@yuntera/invoicing/codes";
import {
  Badge,
  carretaButtonClass,
  cx,
  invoiceStatusTagProps,
  KEEP,
  StatusTag,
  SWITCHES,
  type Tone,
  TYPE,
} from "@yuntera/ui";

// The rules for what a shopper types for a factura (the database applies the same).
export { cleanText, HACIENDA_EMAIL } from "@yuntera/invoicing/codes";

import type { Route } from "next";
import Link from "next/link";
import { type KitLocale, kitLocale, kitWords } from "./language";

/**
 * The readable representation of an electronic invoice (research note 5.7:
 * legible, the document type, clave and consecutive number shown together,
 * descriptions instead of bare codes). The XML itself is the legal document;
 * this page is how people read it, and it links to both files.
 */

/** The words come from packages/core status-words (invoice_status, §4.3). */
export const INVOICE_STATUS: Record<InvoiceStatus, { label: string; tone: Tone }> = statusLabels(
  "invoice_status",
  "staff",
  { pending: "info", sent: "info", accepted: "success", rejected: "danger", voided: "neutral" },
);

export const INVOICE_KIND: Record<InvoiceRow["kind"], string> = {
  delivery: "Entrega a domicilio",
  fees: "Cargos de Yuntera",
  credit: "Devolución",
};

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  // One ui switch turns all three status badges into StatusTag (§2.5.6).
  if (SWITCHES.statusBadges) return <StatusTag {...invoiceStatusTagProps({ status })} />;
  const s = INVOICE_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

/** "Factura electrónica 00100001010000000027". */
export const invoiceTitle = (row: Pick<InvoiceRow, "document_type" | "consecutivo">) =>
  `${DOCUMENT_NAME[row.document_type] ?? "Comprobante"} ${row.consecutivo}`;

/**
 * A document's amount (a decimal string with up to five decimals, as
 * Hacienda's record holds it) in whole céntimos, rounded half away from zero
 * from the exact value: "17256.63717" → 1725664, "0.005" → 1, "-2.345" →
 * -235. Read from the digits, never through a float, so no amount is off by
 * a céntimo because of binary rounding.
 */
export function invoiceCentimos(value: string): number {
  const match = /^\s*([+-]?)(\d*)(?:\.(\d*))?\s*$/.exec(value);
  if (!match || (match[2] === "" && (match[3] ?? "") === "")) {
    throw new RangeError(`Not an amount: ${JSON.stringify(value)}`);
  }
  const [, sign, units = "", decimals = ""] = match;
  const digits = `${decimals}000`;
  let centimos = Number(units || "0") * 100 + Number(digits.slice(0, 2));
  // Half a céntimo or more of what is left rounds away from zero.
  if (Number(digits[2]) >= 5) centimos += 1;
  return sign === "-" && centimos !== 0 ? -centimos : centimos;
}

/**
 * An amount of a document as the sheet shows it (§3 rules 5 and 8, §19.1,
 * the comprobante reference page): rounded to the céntimo and written by core
 * `formatPrice`, «₡17 256,64», a whole amount with no decimals («₡19 500»),
 * U+202F between thousands, so it never breaks across two lines. The XML
 * keeps Hacienda's five decimals; the sheet is how people read it. Each
 * amount is rounded from its own exact value: when that makes the lines add
 * up to one céntimo more or less than a total, the totals still say what the
 * document says.
 */
export const formatInvoiceAmount = (value: string) => formatPrice(invoiceCentimos(value));

/**
 * A date on a document (§10.4, long form with the year and the time):
 * «lunes 23 de noviembre de 2026, 6:34 p. m.».
 */
export const documentDate = (value: string) =>
  formatDay(value, { form: "long", year: true, time: true, locale: "es" });

/**
 * A name and its amount side by side; in a frame under 16em (a phone at
 * 200 % text) the amount goes under its name, so neither is squeezed into
 * breaking a word or a rate (§3 rules 6 and 8).
 */
const AMOUNTS_STACK =
  "@max-[16em]/fiscal:grid-cols-[minmax(0,1fr)] @max-[16em]/fiscal:[&>dd]:text-left @max-[16em]/fiscal:[&>div>dd]:text-left";

/** The clave in groups, so a person can read it out or compare it. */
export const groupedClave = (clave: string) => clave.replace(/(.{10})(?=.)/g, "$1 ");

function Party({
  title,
  party,
  locale,
}: {
  title: string;
  party: { name: string; id_type: string; id_number: string } | null;
  locale: KitLocale;
}) {
  // §19.3: the legal name of the number stays Spanish; an English page adds
  // what it is after a company's («Cédula jurídica (company ID)»).
  const note = party?.id_type === "02" ? kitWords(locale).fiscal.companyIdNote : "";
  return (
    <section
      className={cx(
        "min-w-0 border-[1.5px] border-(--yt-edge) bg-(--yt-page) p-4 [overflow-wrap:break-word]",
        TYPE.small,
      )}
    >
      <h2 className={cx(TYPE.h3, "bg-(--yt-band) -mx-4 -mt-4 mb-2 px-4 py-2")}>{title}</h2>
      {party ? (
        <>
          <p className="mt-1">{party.name}</p>
          <p className="text-(--yt-ink-muted)">
            {ID_TYPE[party.id_type] ?? "Identificación"}{" "}
            {note ? (
              <>
                <span lang="en">{note}</span>{" "}
              </>
            ) : null}
            <span className="font-bold tracking-[0.04em] tabular-nums">{party.id_number}</span>
          </p>
        </>
      ) : (
        <p className="mt-1 text-(--yt-ink-muted)">Consumidor final (sin identificación)</p>
      )}
    </section>
  );
}

export function FiscalDocumentView({
  doc,
  filesBase,
  locale,
}: {
  doc: InvoiceDetail;
  /** Where the files are served: `${filesBase}/xml` and `${filesBase}/respuesta`. */
  filesBase: string;
  /**
   * The page's language (Spanish unless "en"). The sheet keeps its Spanish in
   * both (§19.3, the legal words of the tax format); on an English page it is
   * marked Spanish and the company ID gets its English note.
   */
  locale?: KitLocale;
}) {
  const language = kitLocale(locale);
  const statusNote =
    doc.status === "pending" || doc.status === "sent"
      ? "Este comprobante ya es válido para usted. Hacienda lo revisa y responde en un plazo de hasta tres horas; su respuesta aparecerá aquí."
      : doc.status === "rejected"
        ? doc.replaced_by
          ? doc.rejection_source === "local"
            ? "Este comprobante no llegó a enviarse a Hacienda y no tiene validez. Lo reemplaza el que se indica abajo."
            : "Hacienda rechazó este comprobante, así que no tiene validez. Emitimos uno nuevo que lo reemplaza."
          : "Hacienda rechazó este comprobante, así que no tiene validez. Estamos corrigiéndolo: el comprobante nuevo aparecerá en esta misma sección del pedido."
        : doc.status === "voided"
          ? "Este comprobante quedó anulado por una nota de crédito."
          : null;

  return (
    <article
      lang={language === "en" ? "es-CR" : undefined}
      className={cx(
        "@container/fiscal flex max-w-[820px] min-w-0 flex-col gap-6 border-[1.5px] border-(--yt-edge) bg-(--yt-page) p-6 text-(--yt-ink) print:border-0",
        "@max-[44em]/fiscal:p-3 [&>*]:min-w-0",
      )}
    >
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className={cx(TYPE.section, KEEP.breakWord)}>
            {DOCUMENT_NAME[doc.document_type] ?? "Comprobante electrónico"}
          </h1>
          <InvoiceStatusBadge status={doc.status} />
        </div>
        <dl
          className={cx(
            "grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-1 @min-[30em]/fiscal:grid-cols-[minmax(0,12em)_minmax(0,1fr)]",
            TYPE.small,
          )}
        >
          <dt className="text-(--yt-ink-muted)">Número consecutivo</dt>
          <dd className="min-w-0 font-bold tracking-[0.04em] tabular-nums [overflow-wrap:anywhere]">
            {doc.consecutivo}
          </dd>
          <dt className="text-(--yt-ink-muted)">Clave</dt>
          <dd
            className={cx(
              TYPE.fine,
              "min-w-0 text-(--yt-ink-muted) tabular-nums [overflow-wrap:anywhere]",
            )}
          >
            {groupedClave(doc.clave)}
          </dd>
          <dt className="text-(--yt-ink-muted)">Fecha de emisión</dt>
          <dd>{documentDate(doc.issued_at)}</dd>
          {doc.order_number ? (
            <>
              <dt className="text-(--yt-ink-muted)">Pedido</dt>
              <dd>{doc.order_number}</dd>
            </>
          ) : null}
          <dt className="text-(--yt-ink-muted)">Condición de venta</dt>
          <dd>{SALE_CONDITION[doc.sale_condition] ?? doc.sale_condition}</dd>
        </dl>
        {statusNote ? (
          <p className={cx(TYPE.small, "max-w-2xl text-(--yt-ink-muted)")}>{statusNote}</p>
        ) : null}
        {doc.status === "rejected" && doc.hacienda_message ? (
          <p className={cx(TYPE.small, "max-w-2xl")}>
            <span className="font-semibold">Motivo de Hacienda:</span> {doc.hacienda_message}
          </p>
        ) : null}
        {doc.replaced_by ? (
          <p className={TYPE.small}>
            Lo reemplaza el comprobante{" "}
            <Link
              href={`${filesBase.replace(/\/[^/]+$/, "")}/${doc.replaced_by.id}` as Route}
              className="text-(--yt-link) underline underline-offset-3"
            >
              {doc.replaced_by.consecutivo}
            </Link>
            .
          </p>
        ) : null}
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 @min-[40em]/fiscal:grid-cols-2">
        <Party
          locale={language}
          title="Emisor"
          party={{
            name: doc.issuer.commercial_name
              ? `${doc.issuer.name} (${doc.issuer.commercial_name})`
              : doc.issuer.name,
            id_type: doc.issuer.id_type,
            id_number: doc.issuer.id_number,
          }}
        />
        <Party locale={language} title="Receptor" party={doc.receiver} />
      </div>

      <section aria-labelledby="detalle-comprobante">
        <h2 id="detalle-comprobante" className={cx(TYPE.h3, KEEP.breakWord)}>
          Detalle
        </h2>
        <ul className="mt-2 flex flex-col gap-2">
          {doc.lines.map((line) => (
            <li
              key={line.number}
              className={cx(
                "border-b border-(--yt-rule) py-3 [overflow-wrap:break-word]",
                TYPE.small,
              )}
            >
              <p className="font-semibold">{line.description}</p>
              <p className={cx(TYPE.fine, "text-(--yt-ink-muted)")}>
                Código CABYS {line.cabys} · {UNIT[line.unit] ?? line.unit} · Cantidad{" "}
                {Number(line.quantity)}
              </p>
              <dl
                className={cx(
                  "mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 tabular-nums",
                  AMOUNTS_STACK,
                )}
              >
                <dt>Precio sin IVA</dt>
                <dd className="text-right whitespace-nowrap">
                  {formatInvoiceAmount(line.subtotal)}
                </dd>
                <dt>
                  {/* §3 rule 8: a rate and its % never part (U+00A0). */}
                  IVA{" "}
                  {(
                    IVA_RATE[line.tax.tarifa_code]?.name.toLowerCase() ?? `${line.tax.rate} %`
                  ).replace(/ %/g, "\u00a0%")}
                </dt>
                <dd className="text-right whitespace-nowrap">
                  {formatInvoiceAmount(line.net_tax)}
                </dd>
                <dt className="font-semibold">Total de la línea</dt>
                <dd className="text-right font-semibold whitespace-nowrap">
                  {formatInvoiceAmount(line.line_total)}
                </dd>
              </dl>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="resumen-comprobante"
        className="bg-(--yt-band) p-4 @min-[40em]/fiscal:max-w-md"
      >
        <h2 id="resumen-comprobante" className={cx(TYPE.h3, KEEP.breakWord)}>
          Resumen
        </h2>
        <dl
          className={cx(
            "mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 tabular-nums",
            AMOUNTS_STACK,
            TYPE.small,
          )}
        >
          <dt>Total de la venta neta</dt>
          <dd className="text-right whitespace-nowrap">
            {formatInvoiceAmount(doc.summary.total_net)}
          </dd>
          <dt>Total de impuestos</dt>
          <dd className="text-right whitespace-nowrap">
            {formatInvoiceAmount(doc.summary.total_tax ?? "0")}
          </dd>
          <dt className="font-bold">Total del comprobante</dt>
          <dd className="text-right font-bold whitespace-nowrap">
            {formatInvoiceAmount(doc.summary.total)}
          </dd>
          {doc.payments.map((payment) => (
            <div key={payment.code} className="contents text-(--yt-ink-muted)">
              <dt>
                Pago: {PAYMENT_METHOD[payment.code] ?? payment.code}
                {payment.other ? ` (${payment.other})` : ""}
              </dt>
              <dd className="text-right whitespace-nowrap">
                {formatInvoiceAmount(payment.amount)}
              </dd>
            </div>
          ))}
        </dl>
        <p className={cx(TYPE.fine, "mt-2 text-(--yt-ink-muted)")}>
          Moneda: colones costarricenses (CRC).
        </p>
      </section>

      {doc.references.length > 0 ? (
        <section aria-labelledby="referencias-comprobante">
          <h2 id="referencias-comprobante" className={cx(TYPE.h3, KEEP.breakWord)}>
            Documento de referencia
          </h2>
          <ul className={cx("mt-2 flex flex-col", TYPE.small)}>
            {doc.references.map((reference) => (
              <li
                key={`${reference.type}-${reference.number}`}
                className="border-b border-(--yt-rule) py-3 [overflow-wrap:break-word]"
              >
                <p className="font-semibold">
                  {REFERENCE_CODE[reference.code] ?? reference.code}:{" "}
                  {REFERENCE_TYPE[reference.type] ?? reference.type}
                </p>
                <p className={cx(TYPE.fine, "tabular-nums [overflow-wrap:anywhere]")}>
                  {groupedClave(reference.number)}
                </p>
                <p className="text-(--yt-ink-muted)">
                  {endSentence(`Emitido el ${documentDate(reference.issued_at)}`)}{" "}
                  {reference.reason}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="archivos-comprobante" className="flex flex-col gap-2 print:hidden">
        <h2 id="archivos-comprobante" className={cx(TYPE.h3, KEEP.breakWord)}>
          Archivos
        </h2>
        <div className="flex flex-wrap gap-3">
          {doc.has_xml ? (
            <a
              href={`${filesBase}/xml`}
              className={carretaButtonClass({ kind: "outline", size: "sm" })}
            >
              Descargar el comprobante (XML)
            </a>
          ) : (
            <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
              El archivo firmado estará listo en unos segundos.
            </p>
          )}
          {doc.has_response ? (
            <a
              href={`${filesBase}/respuesta`}
              className={carretaButtonClass({ kind: "outline", size: "sm" })}
            >
              Descargar la respuesta de Hacienda (XML)
            </a>
          ) : null}
        </div>
        <p className={cx(TYPE.fine, "max-w-2xl text-(--yt-ink-muted)")}>
          El archivo XML firmado es el comprobante legal; esta página es su representación para
          leerlo. Consérvelo si lo necesita para su contabilidad.
        </p>
      </section>
    </article>
  );
}
