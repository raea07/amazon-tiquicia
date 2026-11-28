/**
 * The story screen of the phone apps (SISTEMA.md §20.3): every shared
 * component of src/carreta in every state, a switch between light and dark
 * and between Spanish and English, invented data only, and the font test of
 * §2.4 (Fira Sans 400–700 and Epilogue 600–800 side by side, so a person with
 * a phone can see that the weights differ).
 *
 * Each phone app has the route `src/app/sistema-interno.tsx`, which renders
 * `StoryScreen` with `process.env.EXPO_PUBLIC_YUNTERA_STORIES`. Nothing
 * navigates to it, and it renders nothing unless that switch was 1 when the
 * app was exported or built (a switch, not a secret: Expo writes the value
 * into the bundle at build time). The delivery code block appears only in the
 * shopper app's story screen, with the invented code the shop route passes.
 */

import { formatClock, formatPrice, type StatusKind, statusWord } from "@yuntera/core";
import { type ReactNode, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BUTTON_KINDS, CARRETA_BUTTON_SIZES, CarretaButton } from "../carreta/button";
import { CodeBlock, RouteLine, Wheel } from "../carreta/delivery";
import { CarretaTextField, Check, Choice, PasswordField } from "../carreta/field";
import { AppBar, Lockup, SegmentedViews, StackHeader, TabBar } from "../carreta/frame";
import { ICON_NAMES, Icon } from "../carreta/icon";
import { PhoneProductCard, RefusedScan, Sheet, StateBlock } from "../carreta/more";
import { NOTICE_KINDS, Notice } from "../carreta/notice";
import { Price } from "../carreta/price";
import { KeyValue, Row, RowList } from "../carreta/rows";
import { textOf } from "../carreta/style";
import { CountBadge, StatusTag, TAG_TONES, Tag } from "../carreta/tag";
import { ThemeProvider, useTheme } from "../theme/provider";
import type { Scheme } from "../theme/tokens";
import type { StoryLocale, StoryWords, StoryWordsOf } from "./words";

export type StoryApp = "shop" | "seller" | "driver" | "warehouse";

/** True only when the switch was set to 1 at build time. */
export function storiesOn(value: string | undefined): boolean {
  return value === "1";
}

export interface StoryScreenProps {
  /** Which phone app shows it (its identity bar and its own parts). */
  app: StoryApp;
  /** `process.env.EXPO_PUBLIC_YUNTERA_STORIES`, read in the app's route file so Expo inlines it. */
  switchValue: string | undefined;
  /** `phoneStoryWords` from @yuntera/i18n: the words of the screen in each language. */
  words: StoryWordsOf;
  /** The shopper app only: an invented delivery code for the code block. */
  code?: string;
  /** From the address: `?apariencia=oscuro` opens it dark, `?idioma=en` in English. */
  params?: { apariencia?: string | string[]; idioma?: string | string[] };
}

/** The story route: nothing at all unless the switch is on. */
export function StoryScreen({ app, switchValue, words, code, params }: StoryScreenProps) {
  if (!storiesOn(switchValue)) return null;
  return (
    <StoryGallery
      app={app}
      words={words}
      code={app === "shop" ? code : undefined}
      initialScheme={params?.apariencia === "oscuro" ? "dark" : "light"}
      initialLocale={params?.idioma === "en" ? "en" : "es"}
    />
  );
}

const noop = () => {};

/** The shopper's word of an order state, from core (the stations of the tracking line). */
const orderWord = (value: "confirmed" | "shipped" | "delivered", locale: StoryLocale) =>
  statusWord("order_status", value, { viewer: "shopper", locale }).word;

const NOTICE_WORDS = (w: StoryWords["phone"]) =>
  ({
    ok: [w.noticeOk, w.noticeOkText],
    info: [w.noticeInfo, w.noticeInfoText],
    warn: [w.noticeWarn, w.noticeWarnText],
    err: [w.noticeErr, w.noticeErrText],
    offline: [w.noticeOffline, w.noticeOfflineText],
  }) as const;

/** A sample of database states, one per sign, read from core. */
const STATUS_SAMPLES: ReadonlyArray<{
  kind: StatusKind;
  value: string;
  viewer: "shopper" | "staff" | "driver" | "seller";
}> = [
  { kind: "order_status", value: "confirmed", viewer: "seller" },
  { kind: "shipment_status", value: "out_for_delivery", viewer: "shopper" },
  { kind: "order_status", value: "delivered", viewer: "shopper" },
  { kind: "order_status", value: "pending_payment", viewer: "shopper" },
  { kind: "payment_status", value: "failed", viewer: "staff" },
  { kind: "order_status", value: "cancelled", viewer: "staff" },
  { kind: "stop_status", value: "arrived", viewer: "driver" },
];

function Section({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View testID={`story-${id}`} style={styles.section}>
      <Text
        role="heading"
        aria-level={2}
        style={[textOf(theme, "section"), { color: theme.colors.ink }]}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

function Gallery({
  app,
  words,
  code,
  locale,
  setLocale,
  scheme,
  setScheme,
}: {
  app: StoryApp;
  words: StoryWordsOf;
  code?: string;
  locale: StoryLocale;
  setLocale: (locale: StoryLocale) => void;
  scheme: Scheme;
  setScheme: (scheme: Scheme) => void;
}) {
  const theme = useTheme();
  const c = theme.colors;
  const { phone: w, page, long, shared: s } = words(locale);
  const insets = useSafeAreaInsets();
  const [terms, setTerms] = useState(false);
  const [pay, setPay] = useState<"cash" | "sinpe" | null>(null);
  const [tab, setTab] = useState("home");
  const [view, setView] = useState("own");
  const [sheet, setSheet] = useState(false);
  const notices = NOTICE_WORDS(w);
  const two = formatClock(14, 0, { locale });
  const bandFill = app === "seller" ? c.appSeller : c.appDriver;

  return (
    <ScrollView
      testID="story-screen"
      role="main"
      // The language of the words on the screen, for a screen reader (react-native-web writes `lang`).
      {...({ lang: locale === "en" ? "en" : "es-CR" } as object)}
      style={{ flex: 1, backgroundColor: c.page }}
      contentContainerStyle={[
        styles.page,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 48 },
      ]}
    >
      <View style={styles.section}>
        <Text role="heading" aria-level={1} style={[textOf(theme, "title"), { color: c.ink }]}>
          {page.title}
        </Text>
        <Text style={[textOf(theme, "bodyApp"), { color: c.inkMuted }]}>{page.lead}</Text>
        <SegmentedViews
          label={page.appearance}
          testID="story-appearance"
          items={[
            {
              key: "light",
              label: w.light,
              current: scheme === "light",
              onPress: () => setScheme("light"),
              testID: "story-light",
            },
            {
              key: "dark",
              label: w.dark,
              current: scheme === "dark",
              onPress: () => setScheme("dark"),
              testID: "story-dark",
            },
          ]}
        />
        <SegmentedViews
          label={page.language}
          testID="story-language"
          items={[
            {
              key: "es",
              label: page.spanish,
              current: locale === "es",
              onPress: () => setLocale("es"),
              testID: "story-es",
            },
            {
              key: "en",
              label: page.english,
              current: locale === "en",
              onPress: () => setLocale("en"),
              testID: "story-en",
            },
          ]}
        />
      </View>

      <Section id="fonts" title={w.fonts}>
        <Text style={[textOf(theme, "small"), { color: c.inkMuted }]}>{w.fontsNote}</Text>
        {(["400", "500", "600", "700"] as const).map((weight) => (
          <Text key={weight} style={[textOf(theme, "bodyApp", weight), { color: c.ink }]}>
            {w.fira(weight)}
          </Text>
        ))}
        {(["600", "700", "800"] as const).map((weight) => (
          <Text key={weight} style={[textOf(theme, "price", weight), { color: c.ink }]}>
            {w.epilogue(weight, formatPrice(1_950_000))}
          </Text>
        ))}
      </Section>

      <Section id="buttons" title={w.buttons}>
        {BUTTON_KINDS.filter((k) => k !== "onBand" && k !== "ghostBand").map((kind) => (
          <CarretaButton key={kind} kind={kind} onPress={noop}>
            {kind === "primary"
              ? w.save
              : kind === "outline"
                ? w.outline
                : kind === "danger"
                  ? w.danger
                  : w.linkButton}
          </CarretaButton>
        ))}
        <View style={[styles.band, { backgroundColor: bandFill }]}>
          <CarretaButton kind="onBand" onPress={noop}>
            {w.onBand}
          </CarretaButton>
          <CarretaButton kind="ghostBand" onPress={noop}>
            {w.ghostBand}
          </CarretaButton>
        </View>
        <CarretaButton kind="primary" disabled onPress={noop}>
          {w.disabled}
        </CarretaButton>
        {/* The same button at rest and loading: the stories run checks that the width stays (§5.1). */}
        <CarretaButton kind="primary" onPress={noop} testID="story-save">
          {w.save}
        </CarretaButton>
        <CarretaButton
          kind="primary"
          loading={s.busy.saving}
          onPress={noop}
          testID="story-save-loading"
        >
          {w.save}
        </CarretaButton>
        <Text style={[textOf(theme, "h3"), { color: c.ink }]}>{w.sizes}</Text>
        {CARRETA_BUTTON_SIZES.map((size) => (
          <CarretaButton
            key={size}
            kind={size === "driverFixed" ? "primary" : "outline"}
            size={size}
            onPress={noop}
          >
            {size === "driver" ? w.arrived : size === "driverFixed" ? w.deliver : w.sizeWord[size]}
          </CarretaButton>
        ))}
      </Section>

      <Section id="stamps" title={w.stamps}>
        <View style={styles.wrap}>
          {TAG_TONES.map((tone) => (
            <Tag key={tone} tone={tone}>
              {tone === "plain"
                ? w.madeHere
                : tone === "brand"
                  ? w.arrivesEarly
                  : tone === "discount"
                    ? w.discount
                    : w.stampWord}
            </Tag>
          ))}
          <Tag tone="half" solid>
            {w.stampWord}
          </Tag>
        </View>
        <Text style={[textOf(theme, "h3"), { color: c.ink }]}>{w.status}</Text>
        <View style={styles.wrap}>
          {STATUS_SAMPLES.map((s) => (
            <StatusTag
              key={`${s.kind}-${s.value}`}
              kind={s.kind}
              value={s.value as never}
              viewer={s.viewer}
              locale={locale}
            />
          ))}
        </View>
        <Text style={[textOf(theme, "h3"), { color: c.ink }]}>{w.count}</Text>
        <CountBadge count={3} label={w.countLabel(3)} />
      </Section>

      <Section id="long" title={w.long}>
        <Text style={[textOf(theme, "small"), { color: c.inkMuted }]}>{w.longNote}</Text>
        <CarretaButton kind="danger" onPress={noop}>
          {long.cancelOrder}
        </CarretaButton>
        <CarretaButton kind="primary" onPress={noop}>
          {long.approveReturn(formatPrice(2_650_000))}
        </CarretaButton>
        <CarretaButton kind="primary" size="lg" block onPress={noop}>
          {long.addOffer}
        </CarretaButton>
        <CarretaButton kind="outline" size="driver" onPress={noop}>
          {long.openStop}
        </CarretaButton>
        <CarretaButton kind="outline" onPress={noop}>
          {long.understood}
        </CarretaButton>
        <CarretaButton kind="primary" size="driverFixed" onPress={noop}>
          {long.nextStep}
        </CarretaButton>
        <CarretaButton kind="outline" onPress={noop}>
          {long.saveAddress}
        </CarretaButton>
        <CarretaButton kind="danger" onPress={noop}>
          {long.deleteAccount}
        </CarretaButton>
        <View style={styles.wrap}>
          <Tag tone="half">{long.waitingPayment}</Tag>
        </View>
        <Row title={long.allCategories} onPress={noop} last />
      </Section>

      <Section id="notices" title={w.notices}>
        {NOTICE_KINDS.map((kind) => (
          <Notice
            key={kind}
            kind={kind}
            title={notices[kind][0]}
            announce="none"
            action={
              kind === "ok" ? (
                <CarretaButton kind="linkButton" size="sm" onPress={noop}>
                  {s.undo}
                </CarretaButton>
              ) : undefined
            }
          >
            {notices[kind][1]}
          </Notice>
        ))}
      </Section>

      <Section id="money" title={w.money}>
        <Price amountMinor={1_950_000} locale={locale} size="xl" />
        <Price
          amountMinor={1_950_000}
          locale={locale}
          regular={{ amountMinor: 2_437_500, label: w.regular }}
        />
        <Price amountMinor={1_725_664} locale={locale} />
      </Section>

      <Section id="fields" title={w.fields}>
        <CarretaTextField label={w.name} hint={w.nameHint} defaultValue="Persona de ejemplo" />
        <CarretaTextField
          label={w.phone}
          error={w.phoneError}
          defaultValue="8888"
          keyboardType="phone-pad"
        />
        <CarretaTextField label={w.notes} optionalMark={s.form.optional} multiline />
        <CarretaTextField label={w.locked} editable={false} defaultValue="0-0000-0000" />
        <PasswordField
          label={s.password.label}
          showLabel={s.password.show}
          hideLabel={s.password.hide}
        />
      </Section>

      <Section id="choices" title={w.choices}>
        <Check checked={terms} onChange={setTerms} label={w.terms} />
        <Check checked onChange={noop} label={w.offers} />
        <Check type="radio" checked onChange={noop} label={w.district} count={w.districtCount} />
        <Check checked={false} disabled onChange={noop} label={w.soldOut} />
        <View role="radiogroup" aria-label={w.pay} style={styles.stack}>
          <Choice
            selected={pay === "cash"}
            onSelect={() => setPay("cash")}
            title={w.cash}
            sentence={w.cashSentence}
          />
          <Choice
            selected={pay === "sinpe"}
            onSelect={() => setPay("sinpe")}
            title={w.sinpe}
            sentence={w.sinpeSentence}
          />
          <Choice
            selected={false}
            disabled
            onSelect={noop}
            title={w.card}
            sentence={w.cardSentence}
          />
        </View>
      </Section>

      <Section id="rows" title={w.rows}>
        <RowList
          label={w.rows}
          items={[
            {
              key: "order",
              title: w.rowOrder,
              subtitle: w.rowOrderSub,
              onPress: noop,
              trailing: <Tag tone="half">{w.stampWord}</Tag>,
            },
            { key: "account", title: w.rowAccount, onPress: noop },
            { key: "zero", title: w.rowZero, emphasis: "term" },
          ]}
        />
        <Row
          title={w.shipping}
          emphasis="term"
          trailing={<Price amountMinor={0} locale={locale} />}
        />
        <Row
          title={w.total}
          emphasis="strong"
          last
          trailing={<Price amountMinor={2_100_000} locale={locale} />}
        />
        <KeyValue term={w.keyValue} value={12} hint={w.keyHint(two)} />
      </Section>

      <Section id="headers" title={w.headers}>
        <StackHeader
          title={w.category}
          platform="ios"
          back={{ label: w.back, accessibilityLabel: w.backName, onPress: noop }}
          action={{ label: w.filter, onPress: noop }}
        />
        <StackHeader
          title={w.category}
          platform="android"
          back={{ label: w.back, accessibilityLabel: w.backName, onPress: noop }}
        />
        {app !== "shop" ? (
          <>
            <AppBar
              app={app}
              safeTop={false}
              lockup={
                <Lockup
                  wordmark="yuntera"
                  descriptor={app === "seller" ? "vende" : app === "driver" ? "ruta" : "bodega"}
                  label={s.shell.homeLink(s.lockup.wordmark)}
                  onBand
                  bandText={app === "warehouse" ? c.ink : c.onApp}
                />
              }
            />
            <AppBar app={app} safeTop={false} title={w.bar} />
          </>
        ) : (
          <Lockup
            wordmark="yuntera"
            descriptor={null}
            label={s.shell.homeLink(s.lockup.wordmark)}
          />
        )}
      </Section>

      <Section id="tabs" title={w.tabs}>
        <TabBar
          label={s.shell.sections}
          safeBottom={false}
          items={[
            {
              key: "home",
              label: w.home,
              icon: "inicio",
              current: tab === "home",
              onPress: () => setTab("home"),
            },
            {
              key: "cart",
              label: w.cart,
              icon: "carrito",
              current: tab === "cart",
              onPress: () => setTab("cart"),
              badge: { count: 3, label: w.cartBadge },
            },
            {
              key: "orders",
              label: w.orders,
              icon: "caja",
              current: tab === "orders",
              onPress: () => setTab("orders"),
            },
            {
              key: "account",
              label: w.account,
              icon: "persona",
              current: tab === "account",
              onPress: () => setTab("account"),
            },
          ]}
        />
        <SegmentedViews
          label={w.viewsName}
          items={[
            {
              key: "own",
              label: w.viewOwn,
              current: view === "own",
              onPress: () => setView("own"),
            },
            {
              key: "ours",
              label: w.viewOurs,
              current: view === "ours",
              onPress: () => setView("ours"),
            },
            {
              key: "sent",
              label: w.viewSent,
              current: view === "sent",
              onPress: () => setView("sent"),
            },
          ]}
        />
      </Section>

      <Section id="delivery" title={w.delivery}>
        <View style={styles.wrap}>
          <Wheel size={24} painted label={null} />
          <Wheel size={32} painted label={s.wheel.here} />
          <Wheel size={48} painted={false} label={null} />
        </View>
        <RouteLine
          form="steps"
          label={w.stepsName}
          wheelLabel={null}
          stations={[
            { key: "1", label: w.address, position: "done", stepLabel: s.route.step(1, 3) },
            { key: "2", label: w.pay, position: "now", stepLabel: s.route.step(2, 3) },
            { key: "3", label: w.review, position: "todo", stepLabel: s.route.step(3, 3) },
          ]}
        />
        {app === "driver" ? (
          <RouteLine
            form="stops"
            label={w.stopsName}
            wheelLabel={s.wheel.here}
            stations={[
              {
                key: "a",
                label: w.stopA,
                position: "done",
                stepLabel: w.stop(1, 3),
                positionWord: s.route.done,
                time: formatClock(9, 5, { locale }),
              },
              {
                key: "b",
                label: w.stopB,
                position: "now",
                stepLabel: w.stop(2, 3),
                positionWord: s.route.now,
                onPress: noop,
              },
              {
                key: "c",
                label: w.stopC,
                position: "todo",
                stepLabel: w.stop(3, 3),
                positionWord: s.route.todo,
              },
            ]}
          />
        ) : (
          <RouteLine
            form="track"
            label={w.tracking}
            wheelLabel={app === "shop" ? s.wheel.here : null}
            stations={[
              {
                key: "a",
                label: orderWord("confirmed", locale),
                position: "done",
                stepLabel: s.route.step(1, 3),
                positionWord: s.route.done,
                time: formatClock(9, 5, { locale }),
              },
              {
                key: "b",
                label: orderWord("shipped", locale),
                position: "now",
                stepLabel: s.route.step(2, 3),
                positionWord: s.route.now,
              },
              {
                key: "c",
                label: orderWord("delivered", locale),
                position: "todo",
                stepLabel: s.route.step(3, 3),
                positionWord: s.route.todo,
              },
            ]}
          />
        )}
        {app === "shop" && code ? (
          <CodeBlock code={code} title={w.codeTitle} sentence={w.codeSentence} />
        ) : null}
      </Section>

      <Section id="states" title={w.states}>
        <StateBlock
          picture={app === "shop" ? "delivery" : "empty"}
          title={app === "shop" ? w.emptyOrders : w.emptyQueue}
        >
          {app === "shop" ? w.emptyOrdersText : undefined}
        </StateBlock>
        <StateBlock
          picture="error"
          title={s.states.errorTitle}
          actions={
            <CarretaButton kind="primary" onPress={noop}>
              {s.states.retry}
            </CarretaButton>
          }
        >
          {s.states.errorBody}
        </StateBlock>
        <StateBlock picture="offline" title={s.states.offlineTitle}>
          {w.offlineText(formatClock(6, 33, { locale }))}
        </StateBlock>
        {app === "driver" || app === "warehouse" ? (
          <RefusedScan
            title={w.refusedTitle}
            sentence={w.refusedSentence}
            actionLabel={w.refusedAction}
            onAction={noop}
          />
        ) : null}
      </Section>

      {app === "shop" ? (
        <Section id="product" title={w.product}>
          <View style={styles.cards}>
            <View style={styles.cardCell}>
              <PhoneProductCard
                href="/sistema-interno"
                name={w.productName}
                brand={w.productBrand}
                image={<View style={{ flex: 1, backgroundColor: c.photo }} />}
                amountMinor={1_950_000}
                locale={locale}
                regular={{ amountMinor: 2_437_500, label: w.regular }}
                rating={w.rating}
                soldBy={w.soldBy}
                delivery={w.deliveredBy}
              />
            </View>
          </View>
        </Section>
      ) : null}

      <Section id="icons" title={w.icons}>
        <View style={styles.wrap}>
          {ICON_NAMES.map((name) => (
            <View key={name} style={styles.iconCell}>
              <Icon name={name} size={24} />
              <Text style={[textOf(theme, "fine"), { color: c.inkMuted }]}>{name}</Text>
            </View>
          ))}
        </View>
      </Section>

      <Section id="sheet" title={w.sheet}>
        <CarretaButton kind="outline" onPress={() => setSheet(true)} testID="story-open-sheet">
          {w.openSheet}
        </CarretaButton>
        <Sheet
          open={sheet}
          onClose={() => setSheet(false)}
          title={w.sheetTitle}
          closeLabel={s.overlay.close}
        >
          <Text style={[textOf(theme, "bodyApp"), { color: c.ink }]}>{w.sheetText}</Text>
        </Sheet>
      </Section>
    </ScrollView>
  );
}

/**
 * The gallery with its own appearance and language. `initialScheme` and
 * `initialLocale` let the stories run open it dark or in English through the
 * address (`?apariencia=oscuro&idioma=en`).
 */
export function StoryGallery({
  app,
  words,
  code,
  initialScheme = "light",
  initialLocale = "es",
}: {
  app: StoryApp;
  words: StoryWordsOf;
  code?: string;
  initialScheme?: Scheme;
  initialLocale?: StoryLocale;
}) {
  const [scheme, setScheme] = useState<Scheme>(initialScheme);
  const [locale, setLocale] = useState<StoryLocale>(initialLocale);
  return (
    <ThemeProvider scheme={scheme}>
      <Gallery
        app={app}
        words={words}
        code={code}
        locale={locale}
        setLocale={setLocale}
        scheme={scheme}
        setScheme={setScheme}
      />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 16, gap: 48 },
  section: { gap: 16 },
  stack: { gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  band: { padding: 16, gap: 8 },
  cards: { flexDirection: "row", gap: 12 },
  cardCell: { flex: 1 },
  iconCell: { width: 72, alignItems: "center", gap: 4 },
});
