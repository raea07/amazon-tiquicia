/**
 * §5.12 for the phone apps: a price as a figure, in Epilogue with tabular
 * figures (`price` 20/23 in cards, lines and summaries; `priceXl` 32/36 in the
 * buy box and totals). The characters come from core `formatPrice` (U+202F
 * between thousands), so an amount never breaks over two lines. A regular
 * price is struck through and named in words for a screen reader. A price
 * inside a sentence stays in the sentence's Fira; this is only for figures.
 */

import { formatPrice } from "@yuntera/core";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../theme/provider";
import { type PhoneRootProps, textOf } from "./style";

export interface PriceProps extends PhoneRootProps {
  /** Céntimos of colones. */
  amountMinor: number;
  /** §19.1: the language of the words around the amount (the amount reads the same). */
  locale: "es" | "en";
  /** `xl` in the buy box and totals; `default` in cards, lines and summaries. */
  size?: "xl" | "default";
  /** A higher regular price, struck through, with the words a screen reader says before it («Precio regular:»). */
  regular?: { amountMinor: number; label: string };
}

/** A price as a figure (§5.12). */
export function Price({
  amountMinor,
  locale,
  size = "default",
  regular,
  testID,
  accessibilityLabel,
}: PriceProps) {
  const theme = useTheme();
  const figure = (
    <Text
      testID={regular ? undefined : testID}
      aria-label={regular ? undefined : accessibilityLabel}
      style={[
        textOf(theme, size === "xl" ? "priceXl" : "price"),
        styles.figure,
        { color: theme.colors.ink },
      ]}
    >
      {formatPrice(amountMinor, { locale })}
    </Text>
  );
  if (!regular || regular.amountMinor <= amountMinor) return figure;
  const old = formatPrice(regular.amountMinor, { locale });
  return (
    <View testID={testID} aria-label={accessibilityLabel} style={styles.row}>
      {figure}
      <Text
        aria-label={`${regular.label} ${old}`}
        style={[textOf(theme, "small"), styles.old, { color: theme.colors.inkMuted }]}
      >
        {old}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  figure: { fontVariant: ["lining-nums", "tabular-nums"] },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 8 },
  old: { textDecorationLine: "line-through", fontVariant: ["tabular-nums"] },
});
