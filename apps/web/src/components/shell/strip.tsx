import { promiseHour } from "@yuntera/core";
import { localePath } from "@yuntera/i18n";
import { DeliveryStrip } from "@yuntera/ui";
import { connection } from "next/server";
import { Suspense } from "react";
import { readLocation } from "@/lib/cart";
import { getDeliveryEstimate, getDistricts } from "@/lib/data";
import { stripContent } from "@/lib/delivery-strip";
import { getLocale, getWords } from "@/lib/words";

/**
 * The full achiote delivery strip (SISTEMA.md §4.2, §5.5): the wheel, one
 * sentence computed from the delivery promise and the zone link. Shop pages
 * only (home, lists, product, shop page, cart), placed by the page as the
 * first thing in it, full width (outside the page's `.shell`); never in
 * checkout, order, account or help pages.
 *
 * It reads the shopper's district (a cookie) and the clock, so it streams in
 * behind a band of the same height.
 */
export function ShopStrip() {
  return (
    <Suspense fallback={<StripFallback />}>
      <StripContent />
    </Suspense>
  );
}

/** The band without words while the sentence is computed: nothing shifts when it arrives. */
function StripFallback() {
  return (
    <div className="border-t-4 border-b border-(--yt-brand) bg-(--yt-brand)" aria-hidden="true">
      <div className="min-h-13" />
    </div>
  );
}

async function StripContent() {
  // Per request: the sentence depends on the clock, never on a prepared shell.
  await connection();
  const [{ postalCode, chosen }, words, locale, districts] = await Promise.all([
    readLocation(),
    getWords(),
    getLocale(),
    getDistricts(),
  ]);
  const { strip } = words.shell;
  const now = new Date();
  const district = chosen ? districts.find((d) => d.postal_code === postalCode) : undefined;
  const estimate = await getDeliveryEstimate(postalCode, promiseHour(now)).catch(() => null);
  const content = stripContent({
    estimate,
    now,
    locale,
    place: district
      ? { kind: "chosen", name: district.district }
      : { kind: "zone", name: strip.defaultPlace },
  });
  const zoneLink = {
    href: localePath(locale, "/zona"),
    label: chosen ? strip.changeZone : strip.chooseZone,
  };

  if (content.kind === "promise") {
    return (
      <DeliveryStrip
        order={content.sentence.order}
        arrival={content.sentence.arrival}
        ownDrivers={content.sentence.ownDrivers}
        zoneLink={zoneLink}
        wheelLabel={words.shared.wheel.delivered}
        data-testid="delivery-strip"
      />
    );
  }
  return (
    <DeliveryStrip
      order={
        content.kind === "not-served" && district
          ? strip.notServed(district.district)
          : strip.unknown
      }
      arrival={content.kind === "not-served" && district ? strip.notServedNext : ""}
      ownDrivers=""
      zoneLink={zoneLink}
      wheelLabel={words.shared.wheel.delivered}
      data-testid="delivery-strip"
    />
  );
}
