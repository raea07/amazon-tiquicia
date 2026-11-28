/**
 * Stand-ins for the native-only modules the Carreta components import, so
 * their render tests run in Node with react-native-web and react-dom/server:
 *
 *   vi.mock("react-native", async () => await import("react-native-web"));
 *   vi.mock("react-native-svg", async () => (await import("./testing/stubs")).svg);
 *   vi.mock("expo-router", async () => (await import("./testing/stubs")).router);
 *   vi.mock("react-native-safe-area-context", async () => (await import("./testing/stubs")).safeArea);
 *
 * Only for tests: nothing in an app imports this file.
 */

import { createElement, type ReactElement, type ReactNode } from "react";

type Props = Record<string, unknown> & { children?: ReactNode };

/** An SVG element with its props as attributes (camelCase kept, which is enough to read them back). */
const svgElement =
  (tag: string) =>
  ({ children, testID, ...props }: Props) =>
    createElement(
      tag,
      {
        ...Object.fromEntries(
          Object.entries(props).map(([key, value]) => [
            key === "aria-hidden"
              ? "aria-hidden"
              : key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`),
            String(value),
          ]),
        ),
        ...(testID ? { "data-testid": testID } : {}),
      },
      children,
    );

const Svg = svgElement("svg");

export const svg = {
  __esModule: true,
  default: Svg,
  Svg,
  Path: svgElement("path"),
  Circle: svgElement("circle"),
  Rect: svgElement("rect"),
  Line: svgElement("line"),
};

/** expo-router's Link with `asChild`: the child, given the href so a test can see it. */
function Link({ href, children }: { href: unknown; children: ReactElement<Props> }) {
  const child = children as ReactElement<Props>;
  return createElement(child.type as string, { ...(child.props as Props), href: String(href) });
}

export const router = { __esModule: true, Link };

export const safeArea = {
  __esModule: true,
  useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }),
  SafeAreaView: ({ children }: Props) => createElement("div", null, children),
};
