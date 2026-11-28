/**
 * The signature elements of our own delivery for the phone apps (§4.1, §4.2,
 * §4.5): the wheel, the route line and the delivery code block, with the
 * props of packages/ui. These are the only phone components allowed to use
 * the brand colour (achiote), so the ratchet can keep `brand` out of every
 * screen. The code block belongs on the shopper's screens only.
 */

import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";
import { useTheme } from "../theme/provider";
import { Icon } from "./icon";
import { focusVisible, ringStyle, textOf } from "./style";

export interface WheelProps {
  /** §4.1 sizes: 24 strip, 32 route-line marker, 48 unpainted empty state. */
  size: 24 | 28 | 32 | 48;
  /** §4.1: painted (achiote and maíz) or unpainted (an ink outline: nothing delivered yet). */
  painted: boolean;
  /** §4.1: the accessible name («Aquí va su pedido»), or null when the words beside it say it. */
  label: string | null;
  testID?: string;
}

/** The painted oxcart wheel: "Yuntera lo lleva" (§4.1). At most one per screen. */
export function Wheel({ size, painted, label, testID }: WheelProps) {
  const theme = useTheme();
  const c = theme.colors;
  const spokes = [0, 45, 90, 135];
  return (
    <View
      role={label ? "img" : undefined}
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
      testID={testID}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} viewBox="0 0 48 48">
        {painted ? <Circle cx={24} cy={24} r={19} fill={c.brand} /> : null}
        <Circle cx={24} cy={24} r={20} fill="none" stroke={c.wheelRim} strokeWidth={4} />
        {spokes.map((angle) => (
          <Line
            key={angle}
            x1={24}
            y1={6}
            x2={24}
            y2={42}
            stroke={painted ? c.warning : c.wheelRim}
            strokeWidth={2.5}
            strokeLinecap="round"
            transform={`rotate(${angle} 24 24)`}
          />
        ))}
        <Circle cx={24} cy={24} r={5} fill={c.wheelRim} />
      </Svg>
    </View>
  );
}

export interface CodeBlockProps {
  /** §4.2: the delivery code. Shopper screens only; never staff, seller, driver or warehouse. */
  code: string;
  /** The words above the code («Su código de entrega»). */
  title: string;
  /** One sentence under it («Dígaselo a quien le entregue el paquete.»). */
  sentence: string;
  testID?: string;
}

/** The delivery code block (§4.2, T5): the largest thing on the shopper's order screen. */
export function CodeBlock({ code, title, sentence, testID }: CodeBlockProps) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <View testID={testID} style={[styles.code, { backgroundColor: c.brand }]}>
      <Text role="heading" aria-level={2} style={[textOf(theme, "h3"), { color: c.onBrand }]}>
        {title}
      </Text>
      <Text style={[textOf(theme, "code"), { color: c.onBrand, fontVariant: ["tabular-nums"] }]}>
        {code}
      </Text>
      <Text style={[textOf(theme, "small"), { color: c.onBrand }]}>{sentence}</Text>
    </View>
  );
}

export type StationPosition = "done" | "now" | "todo";

export interface RouteStation {
  key: string;
  /** §4.5: the step's words («Pedido confirmado», «Parada 3: María F.»). */
  label: ReactNode;
  position: StationPosition;
  /** §4.5: the words a screen reader hears first («Paso 2 de 3: », «Parada 3 de 8: »). */
  stepLabel: string;
  /** §4.5: the position word («Hecho», «Ahora», «Falta»). */
  positionWord?: string;
  /** From core `formatDay` / `formatTime`. */
  time?: string;
  /** Opens the station (a stop's screen). */
  onPress?: () => void;
  testID?: string;
}

export interface RouteLineProps {
  /** §4.5: `steps` checkout (a row, numbered), `track` order tracking and `stops` the driver's stops (a column). */
  form: "steps" | "track" | "stops";
  /** The list's name («Dónde va su pedido»). */
  label: string;
  stations: readonly RouteStation[];
  /** §4.1: the wheel on the «now» station with its name; never in `steps`. Null: no wheel. */
  wheelLabel: string | null;
  testID?: string;
}

/** One route line with stations (§4.5). Each station has its words: never colour or shape alone. */
export function RouteLine({ form, label, stations, wheelLabel, testID }: RouteLineProps) {
  const theme = useTheme();
  const c = theme.colors;
  const row = form === "steps";
  return (
    <View
      role="list"
      aria-label={label}
      testID={testID}
      style={row ? styles.lineRow : styles.lineColumn}
    >
      {stations.map((station, index) => {
        const wheel = form !== "steps" && station.position === "now" && wheelLabel;
        const last = index === stations.length - 1;
        const doneStretch = station.position === "done";
        const marker = wheel ? (
          <Wheel size={32} painted label={wheelLabel} />
        ) : (
          <View
            aria-hidden
            style={[
              styles.station,
              station.position === "done"
                ? { backgroundColor: c.ink, borderColor: c.ink, borderWidth: 2.5 }
                : station.position === "now"
                  ? { backgroundColor: c.page, borderColor: c.ink, borderWidth: 4 }
                  : { backgroundColor: c.page, borderColor: c.edge, borderWidth: 2.5 },
            ]}
          >
            {station.position === "done" ? (
              <Icon name="check" size={14} color={c.page} />
            ) : form === "steps" ? (
              <Text style={[textOf(theme, "small", "700"), { color: c.ink }]}>{index + 1}</Text>
            ) : null}
          </View>
        );
        const words = (
          <View style={styles.words}>
            <Text style={styles.hidden}>{station.stepLabel}</Text>
            {station.positionWord ? (
              <Text
                style={[
                  textOf(theme, "fine", "700"),
                  { color: station.position === "now" ? c.ink : c.inkMuted },
                ]}
              >
                {station.positionWord}
              </Text>
            ) : null}
            {typeof station.label === "string" ? (
              <Text
                style={[
                  textOf(theme, "small", station.onPress ? "600" : "400"),
                  {
                    color: station.onPress ? c.link : c.ink,
                    textDecorationLine: station.onPress ? "underline" : "none",
                  },
                ]}
              >
                {station.label}
              </Text>
            ) : (
              station.label
            )}
            {station.time ? (
              <Text style={[textOf(theme, "small"), { color: c.inkMuted }]}>{station.time}</Text>
            ) : null}
          </View>
        );
        const stretch = last ? null : (
          <View
            aria-hidden
            style={[
              row ? styles.stretchRow : styles.stretchColumn,
              doneStretch
                ? {
                    borderColor: c.ink,
                    borderStyle: "solid",
                    [row ? "borderTopWidth" : "borderLeftWidth"]: 4,
                  }
                : {
                    borderColor: c.edge,
                    borderStyle: "dashed",
                    [row ? "borderTopWidth" : "borderLeftWidth"]: 2,
                  },
            ]}
          />
        );
        const content = (
          <View style={row ? styles.stationRow : styles.stationColumn}>
            <View style={row ? styles.markerRow : styles.markerColumn}>
              {marker}
              {stretch}
            </View>
            {words}
          </View>
        );
        return (
          <View
            key={station.key}
            role="listitem"
            aria-current={station.position === "now" ? "step" : undefined}
            testID={station.testID}
            style={row ? styles.itemRow : null}
          >
            {station.onPress ? (
              <Pressable
                role="link"
                onPress={station.onPress}
                style={(state) => [
                  styles.pressable,
                  focusVisible(state) ? ringStyle(theme.colors.focus) : null,
                ]}
              >
                {content}
              </Pressable>
            ) : (
              content
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  code: { padding: 24, gap: 8 },
  lineRow: { flexDirection: "row" },
  lineColumn: { flexDirection: "column" },
  itemRow: { flex: 1, minWidth: 0 },
  stationRow: { gap: 8, paddingRight: 8 },
  stationColumn: { flexDirection: "row", gap: 12 },
  markerRow: { flexDirection: "row", alignItems: "center" },
  markerColumn: { alignItems: "center", width: 32 },
  station: {
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  stretchRow: { flex: 1, height: 0 },
  stretchColumn: { flex: 1, width: 0, minHeight: 16 },
  words: { flex: 1, minWidth: 0, paddingBottom: 16, gap: 2 },
  pressable: { minHeight: 48 },
  // Read by a screen reader, not drawn (the `.sr` words of `.linea`).
  hidden: { position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0 },
});
