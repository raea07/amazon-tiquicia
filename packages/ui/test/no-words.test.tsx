/**
 * §19.6: no Carreta component holds a word of its own. Every component is
 * rendered with words that are only made of the letter «Q» and a number, so
 * any other letter in its text or in an aria-label, title or alt would be a
 * word the component wrote itself. Numbers, money and signs may remain.
 */

import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ArrivalDate,
  Breadcrumbs,
  CarretaButton,
  CarretaPrice,
  Check,
  Choice,
  CodeBlock,
  CountBadge,
  DangerZone,
  DeliveryStrip,
  DetailLayout,
  Disclosure,
  ErrorSummary,
  Facts,
  FieldInput,
  FieldSelect,
  Fieldset,
  FieldTextArea,
  HistoryList,
  ICON_NAMES,
  Icon,
  KeyValue,
  Lockup,
  Monogram,
  NOTICE_KINDS,
  Notice,
  PageHead,
  Pager,
  ProductCard,
  QuantityStepper,
  QueueItem,
  RefusedScan,
  RouteLine,
  Rows,
  ScanField,
  SellerBlock,
  ShopFace,
  SkipLink,
  StateBlock,
  TAG_TONES,
  TabsRow,
  Tag,
  TaskRow,
  UploadSlot,
  VariantChoice,
  Wheel,
} from "../src/index";

const decode = (s: string) =>
  s
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#x27;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");

/** Every word a person can see or hear: text nodes, aria-label, title, alt, placeholder. */
function wordsOf(markup: string): string {
  const attrs = [
    ...markup.matchAll(/\s(?:aria-label|aria-valuetext|title|alt|placeholder)="([^"]*)"/g),
  ]
    .map((m) => m[1])
    .join(" ");
  const text = markup.replace(/<[^>]+>/g, " ");
  return decode(`${text} ${attrs}`);
}

/** What is left once the given words (Q1, Q2 …) are taken out: only numbers, money and signs. */
function expectNoOwnWords(el: ReactElement) {
  const rest = wordsOf(renderToStaticMarkup(el)).replace(/Q\d*/g, " "); // a lone «Q» is a monogram drawing the name it was given
  expect(rest, rest).toMatch(/^[\s\d.,:;()·/₡%+−–  -]*$/);
}

const station = (n: number, position: "done" | "now" | "todo") => ({
  key: String(n),
  label: `Q${n}`,
  position,
  stepLabel: `Q${n + 10}`,
  positionWord: `Q${n + 20}`,
  time: `Q${n + 30}`,
});

const CASES: Record<string, ReactElement> = {
  button: (
    <CarretaButton kind="primary" loading="Q2">
      Q1
    </CarretaButton>
  ),
  linkButton: <CarretaButton kind="linkButton">Q1</CarretaButton>,
  fieldInput: <FieldInput id="a" label="Q1" hint="Q2" error="Q3" optionalMark="Q4" />,
  fieldSelect: (
    <FieldSelect id="b" label="Q1" hint="Q2" error="Q3">
      <option>Q4</option>
    </FieldSelect>
  ),
  fieldTextArea: <FieldTextArea id="c" label="Q1" error="Q2" />,
  check: <Check id="d" label="Q1" description="Q2" count="12" />,
  radio: <Check id="e" type="radio" name="f" value="g" label="Q1" />,
  choice: <Choice id="h" name="i" value="j" title="Q1" sentence="Q2" />,
  fieldset: (
    <Fieldset legend="Q1" hint="Q2" error="Q3">
      Q4
    </Fieldset>
  ),
  scan: <ScanField inputId="k" name="l" label="Q1" buttonLabel="Q2" hint="Q3" error="Q4" />,
  countBadge: <CountBadge count={3} label="Q1" />,
  errorSummary: <ErrorSummary title="Q1" errors={[{ fieldId: "m", message: "Q2" }]} />,
  wheel: <Wheel size={24} painted label="Q1" />,
  strip: (
    <DeliveryStrip
      order="Q1"
      arrival="Q2"
      ownDrivers="Q3"
      zoneLink={{ href: "/", label: "Q4" }}
      wheelLabel="Q5"
    />
  ),
  arrival: <ArrivalDate form="delivered">Q1</ArrivalDate>,
  code: <CodeBlock code="1234" title="Q1" sentence="Q2" />,
  routeTrack: (
    <RouteLine
      form="track"
      label="Q9"
      wheelLabel="Q8"
      stations={[station(1, "done"), station(2, "now"), station(3, "todo")]}
    />
  ),
  routeSteps: (
    <RouteLine
      form="steps"
      label="Q9"
      wheelLabel={null}
      stations={[station(1, "now"), station(2, "todo")]}
    />
  ),
  price: (
    <CarretaPrice amountMinor={150000} locale="es" regular={{ amountMinor: 190000, label: "Q1" }} />
  ),
  card: (
    <ProductCard
      href="/"
      name="Q1"
      brand="Q2"
      image={<span />}
      amountMinor={100}
      locale="es"
      regular={{ amountMinor: 200, label: "Q3" }}
      discount="Q4"
      unitPrice="Q5"
      madeHere="Q6"
      rating={{ score: 4, value: "Q7", count: "Q8" }}
      soldBy="Q9"
      delivery={{ form: "date", text: "Q10" }}
    />
  ),
  stepper: (
    <QuantityStepper
      name="q"
      value={2}
      max={4}
      decreaseLabel="Q1"
      increaseLabel="Q2"
      valueLabel="Q3"
    />
  ),
  variants: (
    <VariantChoice
      legend="Q1"
      options={[{ key: "a", href: "/", name: "Q2", sentence: "Q3", current: true }]}
    />
  ),
  monogram: <Monogram name="Q1" />,
  seller: <SellerBlock name="Q1" href="/" trade="Q2" lead="Q3" place="Q4" attendedBy="Q5" />,
  shopFace: <ShopFace name="Q1" trade="Q2" place="Q3" attendedBy="Q4" facts="Q5" />,
  pageHead: (
    <PageHead title="Q1" level="tool" actions="Q2" back="Q3" status="Q4">
      Q5
    </PageHead>
  ),
  rows: <Rows items={[{ key: "a", term: "Q1", value: "Q2" }]} />,
  facts: <Facts items={[{ key: "a", term: "Q1", value: "Q2" }]} />,
  tabs: (
    <TabsRow
      label="Q1"
      items={[{ key: "a", href: "/", label: "Q2", count: "(3)", current: true }]}
    />
  ),
  crumbs: (
    <Breadcrumbs
      label="Q1"
      items={[
        { key: "a", label: "Q2", href: "/" },
        { key: "b", label: "Q3" },
      ]}
    />
  ),
  disclosure: <Disclosure summary="Q1">Q2</Disclosure>,
  pager: (
    <Pager
      label="Q1"
      summary="Q2"
      previous={{ href: null, label: "Q3" }}
      next={{ href: "/", label: "Q4" }}
      jump={{ label: "Q5", buttonLabel: "Q6", name: "p", max: 9, action: "/" }}
    />
  ),
  detail: <DetailLayout main="Q1" side="Q2" />,
  danger: (
    <DangerZone title="Q1" sentence="Q2">
      Q3
    </DangerZone>
  ),
  history: <HistoryList title="Q1" items={[{ key: "a", sentence: "Q2", when: "Q3" }]} />,
  queue: <QueueItem thumbnail="Q1" kind="Q2" reason="Q3" context="Q4" actions="Q5" />,
  task: (
    <TaskRow
      name="Q1"
      count={4}
      deadline="Q2"
      link={{ href: "/", label: "Q3" }}
      urgent="Q4"
      zeroText="Q5"
    />
  ),
  taskZero: <TaskRow name="Q1" count={0} link={{ href: "/", label: "Q3" }} zeroText="Q5" />,
  keyValue: <KeyValue term="Q1" value="Q2" hint="Q3" />,
  stateDelivery: (
    <StateBlock picture="delivery" title="Q1" actions="Q3">
      Q2
    </StateBlock>
  ),
  stateError: <StateBlock picture="error" title="Q1" />,
  skip: <SkipLink href="#a" label="Q1" />,
  lockup: <Lockup wordmark="Q1" descriptor="Q2" href="/" label="Q3" />,
  upload: <UploadSlot state="uploading" title="Q1" percent={40} percentText="Q2" />,
  uploadFailed: <UploadSlot state="failed" title="Q1" retry="Q2" />,
  refused: <RefusedScan title="Q1" sentence="Q2" action="Q3" />,
};

describe("no Carreta component holds a word of its own (§19.6)", () => {
  for (const [name, el] of Object.entries(CASES)) it(name, () => expectNoOwnWords(el));

  it.each(TAG_TONES)("tag %s", (tone) => expectNoOwnWords(<Tag tone={tone}>Q1</Tag>));

  it.each(NOTICE_KINDS)("notice %s", (kind) =>
    expectNoOwnWords(
      <Notice kind={kind} title="Q1" action="Q3">
        Q2
      </Notice>,
    ),
  );

  it("every icon is a drawing without words", () => {
    for (const name of ICON_NAMES) expectNoOwnWords(<Icon name={name} />);
  });

  it("the check detects a word a component would write itself", () => {
    expect(() => expectNoOwnWords(<nav aria-label="Cerrar">Q1</nav>)).toThrow();
    expect(() => expectNoOwnWords(<span>Cargando…</span>)).toThrow();
  });
});
