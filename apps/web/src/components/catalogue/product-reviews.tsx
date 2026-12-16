import { formatDay, formatNumber, formatQuantity } from "@yuntera/core";
import type { ShopProductPage } from "@yuntera/db";
import type { Locale, WebMessages } from "@yuntera/i18n";
import { cx, stepWithWeight, TYPE } from "@yuntera/ui";

type ProductWords = WebMessages["catalogue"]["product"];

/**
 * The reviews of a product (T3, `producto.html`): the score in Epilogue with
 * «de 5 · 2 reseñas», the five bars with their counts written, the rule we
 * publish by, then each review: its score, the author (first name and
 * initial, §4.4), the day with its year, the words and the seller's reply.
 * The section is `#resenas`; its scroll margin is the measured header height
 * (§8.1). Bars are ink on band with an edge, and their counts are written,
 * so nothing depends on colour.
 */
export function ProductReviews({
  product,
  words,
  locale,
}: {
  product: ShopProductPage;
  words: ProductWords;
  locale: Locale;
}) {
  const total = product.rating_count;
  const score = total > 0 ? product.rating_sum / total : 0;
  return (
    <section
      id="resenas"
      aria-labelledby="resenas-titulo"
      className="scroll-mt-(--yt-header-h) border-t border-(--yt-rule) pt-6"
    >
      <div className="flex flex-col gap-6 desk:grid desk:grid-cols-3 desk:gap-8">
        <div className="flex min-w-0 flex-col gap-3">
          <h2 id="resenas-titulo" className={TYPE.section}>
            {words.reviewsTitle}
          </h2>
          {total === 0 ? (
            <p className={cx(TYPE.body, "text-(--yt-ink-muted)")}>{words.noReviews}</p>
          ) : (
            <>
              <p className="flex flex-wrap items-baseline gap-2">
                <span className={TYPE.display}>
                  {formatNumber(score, { locale, maxDecimals: 1 })}
                </span>
                <span className={TYPE.body}>
                  {words.reviewsOutOf(formatQuantity(total, "review", { locale }))}
                </span>
              </p>
              <dl className="m-0 flex flex-col">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const count = product.rating_histogram[String(stars)] ?? 0;
                  const percent = Math.round((count / total) * 100);
                  return (
                    <div
                      key={stars}
                      className={cx(
                        "flex min-h-(--yt-target) flex-wrap items-center gap-x-3",
                        TYPE.small,
                      )}
                    >
                      <dt className="w-24 shrink-0">{words.stars(stars)}</dt>
                      {/* A basis, so with large text the bar wraps under the label
                          instead of being squeezed past the screen's edge. */}
                      <dd className="m-0 flex min-w-0 grow basis-32 items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="block h-2 min-w-16 flex-1 border border-(--yt-edge) bg-(--yt-page)"
                        >
                          <span
                            className="block h-full bg-(--yt-ink)"
                            style={{ width: `${percent}%` }}
                          />
                        </span>
                        <span className="w-6 text-right tabular-nums">
                          {formatNumber(count, { locale })}
                        </span>
                      </dd>
                    </div>
                  );
                })}
              </dl>
              <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{words.reviewsPolicy}</p>
            </>
          )}
        </div>

        {total > 0 ? (
          <ul className="m-0 flex list-none flex-col p-0 desk:col-span-2">
            {product.reviews.map((review) => (
              <li key={review.id} className="flex flex-col gap-1 border-b border-(--yt-rule) py-4">
                <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
                  <span className="font-semibold text-(--yt-ink)">
                    {words.reviewScore(review.rating)}
                  </span>
                  {" · "}
                  {review.author}
                  {" · "}
                  {formatDay(review.created_at, { form: "long", year: true, locale })}
                </p>
                {review.title ? (
                  <p className={stepWithWeight("body", "font-semibold")}>{review.title}</p>
                ) : null}
                {review.body ? <p className={TYPE.body}>{review.body}</p> : null}
                {review.seller_reply ? (
                  <p className={cx(TYPE.small, "mt-2 bg-(--yt-band) p-3")}>
                    <span className="font-semibold">{words.sellerReply} </span>
                    {review.seller_reply}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
