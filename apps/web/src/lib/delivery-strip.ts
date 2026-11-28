import {
  type CoreLocale,
  computeDeliveryPromise,
  costaRicaHolidays,
  type DeliveryPromise,
  type DeliveryStripSentence,
  daysBetween,
  deliveryStripSentence,
  SERVICE_PRESETS,
  type StripPlace,
  toCostaRicaTime,
  type ZoneService,
} from "@yuntera/core";

/** What the database says about a district's delivery now (`delivery_estimate`). */
export interface StripEstimate {
  zone_id: string;
  zone_active: boolean;
  earliest: string;
  latest: string;
}

/** What the strip shows: the sentence of core, or why there is none. */
export type StripContent =
  | { kind: "promise"; sentence: DeliveryStripSentence }
  | { kind: "not-served" }
  | { kind: "unknown" };

const PRESETS: readonly ZoneService[] = Object.values(SERVICE_PRESETS);

/**
 * The strip's sentence (SISTEMA.md §5.5), never promising more than the
 * delivery promise gives (decision 58).
 *
 * The days come from the database (`delivery_estimate`, with its holidays,
 * closed days and the zone as staff set it). The cut-off hour is not part of
 * that answer, so the sentence names it («Pida hoy antes de las 2 p. m.»)
 * only when core's promise for the zone's launch service level
 * (`SERVICE_PRESETS`) gives exactly the database's days for this moment;
 * otherwise it says «Pida hoy y le llega …» with the database's days, which
 * is always true. A district we do not serve, or no answer, gets no promise.
 */
export function stripContent(input: {
  estimate: StripEstimate | null;
  now: Date;
  place: StripPlace;
  locale: CoreLocale;
}): StripContent {
  const { estimate, now, place, locale } = input;
  if (!estimate) return { kind: "unknown" };
  if (!estimate.zone_active) return { kind: "not-served" };

  const today = toCostaRicaTime(now).date;
  if (
    daysBetween(today, estimate.earliest) < 0 ||
    daysBetween(estimate.earliest, estimate.latest) < 0
  ) {
    return { kind: "unknown" };
  }

  const zone = PRESETS.find((preset) => preset.zoneId === estimate.zone_id);
  if (zone) {
    const year = Number(today.slice(0, 4));
    const promise = computeDeliveryPromise({
      now,
      zone,
      handlingDays: 0,
      holidays: [...costaRicaHolidays(year), ...costaRicaHolidays(year + 1)],
    });
    if (promise.earliest === estimate.earliest && promise.latest === estimate.latest) {
      return {
        kind: "promise",
        sentence: deliveryStripSentence({
          promise,
          now,
          cutoffHour: zone.cutoffHour,
          place,
          locale,
        }),
      };
    }
  }

  // The database's days, without a cut-off time: «Pida hoy y le llega …».
  const promise: DeliveryPromise = {
    dispatchDate: today,
    earliest: estimate.earliest,
    latest: estimate.latest,
    promiseDays: daysBetween(today, estimate.latest),
    madeCutoff: false,
  };
  return {
    kind: "promise",
    // The cut-off hour is not used without `madeCutoff`; 0 passes the check.
    sentence: deliveryStripSentence({ promise, now, cutoffHour: 0, place, locale }),
  };
}
