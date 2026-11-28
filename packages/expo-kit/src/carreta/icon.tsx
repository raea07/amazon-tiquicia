/**
 * The icons of §12 for the phone apps: the same 39 drawings as packages/ui
 * `Icon` (docs/brand/system/src/common.py `ICON`), drawn from the mark's
 * stroke: 24 grid, 2.75 stroke, round caps and joins, the mark's round heads
 * as dot terminals. An icon always sits next to a word, so it is hidden from
 * assistive technology. Its colour is the text colour of the theme unless the
 * caller passes the colour of the text beside it.
 */

import type { ReactElement } from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useTheme } from "../theme/provider";

type Part =
  | { k: "p"; d: string; w?: number }
  | { k: "c"; x: number; y: number; r: number }
  | { k: "dot"; x: number; y: number; r: number }
  | { k: "rect"; x: number; y: number; w: number; h: number; rx: number };

const p = (d: string, w?: number): Part => ({ k: "p", d, ...(w ? { w } : {}) });
const c = (x: number, y: number, r: number): Part => ({ k: "c", x, y, r });
const dot = (x: number, y: number, r = 1.9): Part => ({ k: "dot", x, y, r });

const DRAWINGS = {
  buscar: [c(10.5, 10.5, 6), p("M15 15l3.5 3.5"), dot(19.3, 19.3, 2.1)],
  carrito: [p("M3 5h3l2.2 10h10.3l2-7H7.4"), dot(10, 19.5), dot(17, 19.5)],
  pin: [p("M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"), dot(12, 10, 2.2)],
  ayuda: [c(12, 12, 9), p("M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.6"), dot(12, 17, 1.6)],
  chat: [
    p("M4.5 19.5l1.3-3.6A8 8 0 1 1 8.4 18.6z"),
    dot(8.6, 12, 1.4),
    dot(12.2, 12, 1.4),
    dot(15.8, 12, 1.4),
  ],
  menu: [p("M8 7h12M8 12h12M8 17h12"), dot(4, 7), dot(4, 12), dot(4, 17)],
  filtro: [p("M4 7h16M4 12h16M4 17h16"), dot(9, 7, 2.6), dot(15, 12, 2.6), dot(7, 17, 2.6)],
  caja: [p("M4 8l8-4 8 4v8l-8 4-8-4z"), p("M4 8l8 4 8-4M12 12v8")],
  etiqueta: [p("M3.5 12V4h8l9 9-7.5 7.5z"), dot(8, 8, 2)],
  estante: [p("M5 3v18M19 3v18M5 9h14M5 15h14")],
  moneda: [c(12, 12, 9), p("M15 9a4 4 0 1 0 0 6"), p("M12 6.5l-1.6 11M14.6 7.5l-1.2 9", 1.6)],
  inicio: [p("M4 11l8-7 8 7v9h-5v-6H9v6H4z")],
  escanear: [p("M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16")],
  llamar: [
    p(
      "M6.5 3.5h3l1.8 4.6-2.4 1.5a10.5 10.5 0 0 0 5.5 5.5l1.5-2.4 4.6 1.8v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2z",
    ),
  ],
  ruta: [p("M6 17.5V12a4 4 0 0 1 4-4h8"), p("M15 5l3 3-3 3"), dot(6, 19.5, 2.2)],
  mapa: [p("M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2z"), p("M9 4v14M15 6v14")],
  check: [p("M5 12.5l4.5 4.5L19 7")],
  alerta: [c(12, 12, 9), p("M12 7v6"), dot(12, 16.6, 1.6)],
  abajo: [p("M6 9l6 6 6-6")],
  derecha: [p("M9 6l6 6-6 6")],
  izquierda: [p("M15 6l-6 6 6 6")],
  cerrar: [p("M6 6l12 12M18 6L6 18")],
  mas: [p("M12 5v14M5 12h14")],
  menos: [p("M5 12h14")],
  camion: [p("M3 6h11v10H3zM14 10h4l3 3v3h-7"), dot(7, 18.5, 2), dot(17, 18.5, 2)],
  persona: [c(12, 8, 3.5), p("M5 20a7 7 0 0 1 14 0")],
  grafico: [p("M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6")],
  escudo: [p("M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z")],
  reloj: [c(12, 12, 9), p("M12 7v5l3 2")],
  camara: [p("M4 8h3l2-3h6l2 3h3v11H4z"), c(12, 13, 3.5)],
  "sin-red": [
    p(
      "M3 9.5a13 13 0 0 1 6-3M12 6a13 13 0 0 1 9 3.5M6.5 13a8 8 0 0 1 3.5-2M14.5 11.3a8 8 0 0 1 3 1.7M4 4l16 16",
    ),
    dot(12, 18.5, 1.8),
  ],
  documento: [p("M6 3h8l4 4v14H6z"), p("M14 3v4h4M9 12h6M9 16h6")],
  campana: [p("M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"), dot(12, 20.5, 1.8)],
  candado: [
    { k: "rect", x: 5, y: 10, w: 14, h: 10, rx: 1 },
    p("M8 10V7a4 4 0 0 1 8 0v3"),
    dot(12, 15, 1.6),
  ],
  salir: [p("M10 4H5v16h5M14 8l4 4-4 4M18 12H9")],
  lista: [p("M9 7h11M9 12h11M9 17h11"), dot(4.5, 7, 1.6), dot(4.5, 12, 1.6), dot(4.5, 17, 1.6)],
  tienda: [p("M4 9l1.5-5h13L20 9M4 9h16v11H4zM9 20v-6h6v6")],
  equipo: [c(9, 9, 3), c(16.5, 10, 2.5), p("M3.5 19a5.5 5.5 0 0 1 11 0M14 19a4.5 4.5 0 0 1 7 0")],
  editar: [p("M4 20h4l11-11-4-4L4 16z"), p("M13 7l4 4")],
} satisfies Record<string, Part[]>;

/** Every icon of §12 by its name in the reference pages (the same names as packages/ui). */
export type IconName = keyof typeof DRAWINGS;

export const ICON_NAMES = Object.keys(DRAWINGS) as IconName[];

export interface IconProps {
  /** §12: which drawing. */
  name: IconName;
  /** §12 sizes: 24 in the tab bar and notices, 20 beside a word, 14 in small rows. */
  size?: 14 | 20 | 24;
  /** The colour of the text beside it; the theme's ink otherwise. */
  color?: string;
  testID?: string;
}

function draw(part: Part, color: string, i: number): ReactElement {
  switch (part.k) {
    case "p":
      return <Path key={i} d={part.d} {...(part.w ? { strokeWidth: part.w } : {})} />;
    case "c":
      return <Circle key={i} cx={part.x} cy={part.y} r={part.r} />;
    case "dot":
      return <Circle key={i} cx={part.x} cy={part.y} r={part.r} fill={color} stroke="none" />;
    case "rect":
      return <Rect key={i} x={part.x} y={part.y} width={part.w} height={part.h} rx={part.rx} />;
  }
}

/** One icon of §12. Decorative: the word beside it names it. */
export function Icon({ name, size = 24, color, testID }: IconProps) {
  const theme = useTheme();
  const ink = color ?? theme.colors.ink;
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={ink}
      strokeWidth={2.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      testID={testID}
    >
      {DRAWINGS[name].map((part, i) => draw(part, ink, i))}
    </Svg>
  );
}
