/**
 * The words of the shop's orders pages, in English (§19, American spelling).
 * Typed against the Spanish object: a missing or extra key fails typecheck.
 * The fiscal document itself keeps its Spanish (§19.3); Hacienda, SINPE Móvil
 * and CABYS are never translated.
 */

import type { Messages } from "../../messages";
import type { es } from "./es";

/** «1 product», «2 products»: a count and its noun joined by U+00A0 (§3 rule 8). */
const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** A service time («1 working day», «2 working hours») joined by U+00A0. */
function serviceTime(amount: number, unit: string): string {
  if (unit === "same_day") return "the same day";
  const words: Record<string, [string, string]> = {
    minutes: ["minute", "minutes"],
    working_hours: ["working hour", "working hours"],
    working_days: ["working day", "working days"],
    calendar_days: ["calendar day", "calendar days"],
  };
  const [one, many] = words[unit] ?? ["day", "days"];
  return counted(amount, one, many);
}

const MONEY_BACK = {
  paid: "We will refund what you paid the same way you paid.",
  nothing: "You were not charged anything.",
};

/**
 * The fixed sentences the database writes on an order's timeline (every
 * `insert into public.order_events` the shopper may read, in
 * supabase/migrations), in English. A product's title and a package's code
 * stay as written; a note a person typed is returned unchanged.
 */
const FIXED_NOTES: Readonly<Record<string, string>> = {
  "Pedido recibido": "Order received",
  "Pago recibido": "Payment received",
  "Reembolso completado": "Refund completed",
  "Le dimos un código de entrega nuevo; lo encuentra en este pedido.":
    "We gave you a new delivery code; you will find it on this order.",
};

const NOTE_PATTERNS: readonly (readonly [RegExp, (...parts: string[]) => string])[] = [
  [/^Reembolso de (\d+) × (.+)$/s, (n, title) => `Refund for ${n} × ${title}`],
  [/^Recibimos (\d+) × (.+) de vuelta$/s, (n, title) => `We received ${n} × ${title} back`],
  [
    /^Retiró su solicitud de devolución de (\d+) × (.+)$/s,
    (n, title) => `You withdrew your return request for ${n} × ${title}`,
  ],
  [
    /^(Su paquete no llegó a salir de nuestra bodega|Su paquete regresó a nuestra bodega sin entregarse)(; le devolvemos lo que pagó por él(?:: (₡[\d\s\u00a0,]+))?)?$/,
    (where, refund, amount) =>
      `${
        where.startsWith("Su paquete no")
          ? "Your package never left our warehouse"
          : "Your package came back to our warehouse without being delivered"
      }${refund ? `; we refund what you paid for it${amount ? `: ${amount}` : ""}` : ""}`,
  ],
  [
    /^Le devolvemos también el envío, (₡[\d\s\u00a0,]+): no llegamos a intentar la entrega$/,
    (amount) =>
      `We also refund the delivery fee, ${amount}: we did not get to attempt the delivery`,
  ],
  [
    /^Detuvimos el envío del paquete (\S+): no saldrá de nuestra bodega\. (Cuando la bodega lo confirme, le devolvemos lo que pagó por él|No se le cobró nada por él)$/,
    (code, money) =>
      `We stopped package ${code}: it will not leave our warehouse. ${
        money.startsWith("Cuando")
          ? "Once the warehouse confirms it, we refund what you paid for it"
          : "You were not charged for it"
      }`,
  ],
];

function englishNote(note: string): string {
  const fixed = FIXED_NOTES[note];
  if (fixed) return fixed;
  for (const [pattern, write] of NOTE_PATTERNS) {
    const match = pattern.exec(note);
    if (match) return write(...match.slice(1).map((part) => part ?? ""));
  }
  return note;
}

export const en: Messages<typeof es> = {
  meta: {
    list: "Your orders",
    order: "Your order",
    document: "Electronic document",
    complaint: "File a complaint",
    cases: "Your questions",
  },
  crumbs: {
    account: "Your account",
    orders: "Orders",
    order: (number) => `Order ${number}`,
    document: "Document",
    cases: "Your questions",
    complaint: "Complaint",
  },
  list: {
    title: "Your orders",
    order: (number) => `Order ${number}`,
    placed: (day, relative) => (relative ? `Placed ${day}` : `Placed on ${day}`),
    items: (n) => counted(n, "product", "products"),
    firstAndMore: (title, more) => (more > 0 ? `${title} and ${more} more` : title),
    arrives: (day) => `Arrives ${day}`,
    received: (day) => `You received it on ${day}`,
    payFirst: "Open the order to pay for it",
    cancelledOn: (day) => `Ordered on ${day}`,
    pagerLabel: "Pages of orders",
    noun: "orders",
    latest: (n) => `These are your ${n} most recent orders.`,
    empty: {
      title: "You have no orders yet.",
      body: "When you buy, you can follow each delivery here, from the moment we prepare it until it reaches your door.",
      action: "See products",
    },
    error: {
      title: "We could not load your orders",
      body: "It is not your fault. Please try again in a moment; your orders are still saved.",
      action: "Try again",
    },
  },
  condition: {
    cancelling: "Being canceled",
    parcelBack: "A package is going back to the warehouse",
    rescheduled: "Delivery rescheduled",
    listLine: (cancels, paid) =>
      cancels
        ? paid
          ? "It is canceled when the warehouse receives the package; then we refund your money."
          : paid === false
            ? "It is canceled when the warehouse receives the package. You were not charged anything."
            : "It is canceled when the warehouse receives the package."
        : paid
          ? "We will refund what that package cost when the warehouse receives it."
          : "That package is going back to our warehouse without being delivered.",
    backTitle: (cancels) =>
      cancels ? "We are canceling your order" : "A package is going back to our warehouse",
    backWhy: (stopped, cancels) =>
      stopped
        ? "We stopped your order at our warehouse: it will not go out to you."
        : cancels
          ? "Your order is going back to our warehouse without being delivered."
          : "A package of your order is going back to our warehouse without being delivered.",
    nothingCharged: "You were not charged anything, so there is nothing to refund.",
    backMoney: (amount, withFee) =>
      `When the warehouse confirms it received it, we will refund ${amount}${
        withFee ? ", delivery included," : ""
      } the same way you paid.`,
    backParcelMoney:
      "When the warehouse receives it, we will refund what you paid for that package.",
  },
  order: {
    title: (number) => `Order ${number}`,
    placed: (moment) => `Placed on ${moment}`,
    paidTitle: "Payment received!",
    paidBody: "We are already preparing your order. We will email you at every step.",
    notChargedTitle: "You were not charged",
    notChargedBody:
      "You came back without paying. You can pay whenever you like while we hold your products.",
    newTitle: "We received your order!",
    newPay: "Complete the payment so we can start preparing it.",
    newPreparing: "We are already preparing it. You can follow it here at any time.",
    side: "Summary and help",
  },
  code: {
    title: "Your delivery code",
    sentence:
      "Tell it to the driver only once the package is in your hands. It proves that you received it; nobody from Yuntera will ask you for it by phone or message.",
  },
  tracking: {
    title: "Where your order is",
    lineLabel: "Steps of your order",
    wheel: "Your order is here",
    step: (n, of) => `Step ${n} of ${of}: `,
    done: "Done",
    now: "Now",
    todo: "To come",
    onItsWay: "On its way",
    arrivesOn: (day) => day,
    arrives: (day) => `Arrives ${day}`,
    arrivesBetween: (from, to) => `Arrives between ${from} and ${to}`,
    delivered: (moment) => `Delivered on ${moment}`,
    address: (name, senas, place) => `${name} · ${senas}. ${place}.`,
    place: (district, canton) => [district, canton].filter(Boolean).join(", "),
  },
  packages: {
    title: "Packages",
    one: "Package",
    nth: (n, of) => `Package ${n} of ${of}`,
    contents: (titles) => titles,
    driver: (name) => `${name} is on the way with your package. Have your delivery code ready.`,
    stopped: (paid) =>
      `This package will not leave our warehouse.${
        paid
          ? " We will refund what you paid for it once the warehouse confirms it received it."
          : ""
      }`,
    returning: (paid) =>
      `This package is going back to our warehouse without being delivered.${
        paid ? " We will refund what you paid for it when the warehouse receives it." : ""
      }`,
    rescheduled:
      "We rescheduled the delivery of this package. We will let you know when it goes out to you again; if you need to change anything, write to us.",
    failed:
      "We could not deliver it. We will try again on the next working day; if you need to change anything, write to us.",
  },
  products: {
    title: "Products",
    line: (variant, quantity, unitPrice, seller) =>
      `${variant ? `${variant} · ` : ""}${quantity} × ${unitPrice}${seller ? ` · Sold by ${seller}` : ""}`,
    hiddenReviewTitle: "We removed your review",
    hiddenReview: (day, reason, email) =>
      `${day ? `On ${day} we removed it` : "We removed it"} from the product page and it no longer counts in its rating. ${reason} If you think this is a mistake, write to us at ${email} and we will look at it again.`,
    hiddenReason: {
      offensive: "The reason: it had insults or offensive language.",
      personal_data: "The reason: it included personal data, yours or someone else's.",
      off_topic: "The reason: it was not about the product or your purchase.",
      spam: "The reason: it had advertising or links.",
      not_genuine: "The reason: it did not describe a real experience with the product.",
      illegal: "The reason: it included content the law does not allow us to publish.",
      rules: "The reason: it did not follow the rules for publishing reviews.",
    },
  },
  review: {
    open: "Write a review",
    edit: (rating) => `Your review: ${rating} out of 5 (edit)`,
    rating: "Your rating",
    choose: "Choose…",
    stars: {
      "5": "5 stars: excellent",
      "4": "4 stars: good",
      "3": "3 stars: fair",
      "2": "2 stars: poor",
      "1": "1 star: very poor",
    },
    body: "Tell other shoppers",
    bodyHint: "Your review is published with your first name and the initial of your last name.",
    submit: "Publish review",
    sending: "Publishing…",
    done: "Thank you for your review. It is published.",
    errors: {
      rating: "Choose from 1 to 5 stars.",
      body: "A review can have up to 4000 characters.",
    },
  },
  returns: {
    open: "Return it or claim the warranty",
    kind: "Reason",
    choose: "Choose…",
    kinds: {
      withdrawal: "I no longer want it (no reason needed)",
      damaged: "It arrived damaged",
      wrong_item: "It is not what I ordered",
      warranty: "It stopped working (warranty)",
    },
    quantity: "Quantity",
    reason: "Details",
    reasonHint:
      "Not needed if you simply no longer want it. For damage or a warranty claim, tell us what happened.",
    submit: "Request a return",
    sending: "Sending…",
    withdrawalDone:
      "Return approved. We will contact you to pick up the product, at no cost to you; when it reaches our warehouse we will refund you the same way you paid.",
    errors: {
      kind: "Choose the reason.",
      quantity: "Choose how many units you are returning.",
      reason: "The details can have up to 2000 characters.",
    },
    title: (kind, units) =>
      `${
        {
          withdrawal: "Return",
          warranty: "Warranty claim",
          damaged: "Return of a damaged product",
          wrong_item: "Return of a wrong product",
        }[kind]
      } of ${units}`,
    units: (n) => counted(n, "unit", "units"),
    approved:
      "Approved. We will contact you to pick up the product, at no cost to you. Have it ready and complete; when it reaches our warehouse we will refund you the same way you paid.",
    received: "We have received the product. We are recording your refund, the same way you paid.",
    refunded: (amount) =>
      amount
        ? `Refunded: we returned ${amount} the same way you paid.`
        : "Refunded the same way you paid.",
    withdrawn: "Withdrawn: you withdrew this request.",
    closed: (note) => (note ? `Closed: ${note}` : "Closed."),
    withdrawOpen: "Opened it by mistake? Withdraw the request",
    withdrawSentence:
      "We close it without any change to your order. While we have not reviewed it, you can withdraw it and, if you need to later, ask for the return again.",
    withdraw: "Withdraw the request",
    withdrawing: "Withdrawing…",
    withdrawDone: "We withdrew your request. If you need to, you can ask for the return again.",
  },
  money: {
    title: "Money",
    refundDone: "Completed", // not a status word
    refundOnItsWay: "On its way", // not a status word
    refundProblem: "Under review", // not a status word
    completed: (moment, channel) =>
      `Completed on ${moment}: ${
        channel === "transfer"
          ? "we transferred it to the account you gave us."
          : channel === "gateway"
            ? "it went back the same way you paid; your bank may take a few days to show it."
            : "in test mode, with no real money."
      }`,
    failed:
      "Your bank did not accept the refund the original way. Our finance team is sorting it out and will write to you; you do not need to do anything.",
    requested: (moment, transfer) =>
      transfer
        ? `Requested on ${moment}: we will make a bank transfer and write to you to ask for the account.`
        : `Requested on ${moment}: it is going back the same way you paid; we will let you know when it is done.`,
    totalLead: "In total we are refunding",
    totalAll: ": everything you paid, delivery included.",
    totalEnd: ".",
    refundingTitle: (amount) => `We are refunding ${amount}`,
    refundingBody:
      "It is going back the same way you paid, or by bank transfer if that is not possible. We will let you know when it is done; you do not need to do anything.",
    refundedTitle: (amount) => `We refunded ${amount}`,
    refundedBody: "The refund is complete. Your bank may take a few days to show it.",
    reviewTitle: "We received a payment we are reviewing",
    reviewWhy: (kind, amount) =>
      kind === "late"
        ? `We received your payment of ${amount} after the order had been canceled, so we did not apply it.`
        : kind === "paid_twice"
          ? `We received a second payment of ${amount} for this order, which was already paid.`
          : kind === "wrong_environment"
            ? `We received your payment of ${amount}, but it arrived just as we changed our payment system, so it was not applied automatically.`
            : `We received a payment of ${amount} that does not match this order (a different amount, for example), so we did not apply it.`,
    reviewNext:
      "Our finance team is reviewing it and will write to you: they will apply it to the order or refund it. Please do not pay again.",
  },
  payment: {
    due: (amount) => `Payment of ${amount} due`,
    until: (moment) =>
      `We hold your products until ${moment}; if we do not receive the payment, the order is canceled automatically and you are not charged anything.`,
    cardIntro:
      "Pay with your credit or debit card on the secure page of ONVO, our payment processor. Your bank may ask you for an extra confirmation. We never see your card details.",
    payByCard: (amount) => `Pay ${amount} by card`,
    sinpeIntro:
      "We ask for the ID and the mobile number of whoever pays: ONVO, our payment processor, accepts only a transfer from that account for the exact amount. That way your payment is confirmed automatically, without anyone having to check it.",
    sinpeShow: "See the transfer details",
    preparingTitle: "We are preparing your payment",
    preparingBody: "It takes a few seconds. You have not been charged anything yet.",
    payReady:
      "Your payment page is ready. There you type your card details; your bank may ask you for an extra confirmation.",
    goPay: (amount) => `Go and pay ${amount}`,
    confirmingTitle: "We are confirming your payment",
    confirmingBody:
      "You came back from the payment page and we are waiting for the processor's confirmation. It usually takes a few seconds.",
    doNotPayAgain: "Please do not pay again.",
    closedEarly: "Did you close the page before finishing?",
    backToGateway: "Back to the payment page",
    transferTitle: "Make the transfer with SINPE Móvil",
    transferSteps: {
      open: "Open your bank's app, from the account of the mobile number you gave us.",
      sendLead: "Send exactly",
      sendMiddle: "with SINPE Móvil to the number",
      sendEnd: ".",
      payee:
        "Your bank will show ONVO, our payment processor, as the recipient, not Yuntera. That is correct.",
      detail: (text) => `In the description you can write “${text}”. It is optional.`,
    },
    transferAfter:
      "When it arrives, the order is confirmed automatically and we let you know. If the amount is not exact or it comes from another account, the bank refuses the transfer and the money does not leave your account.",
    failedTitle: "The payment did not go through",
    errorTitle: "We could not prepare the payment",
    decline: {
      declined: "Your bank did not approve the payment.",
      authentication_failed: "The check your bank asked for was not completed.",
      insufficient_funds: "The card does not have enough funds.",
      expired_card: "The card has expired.",
      other: "The payment was not approved.",
    },
    notCharged: "You were not charged anything.",
    gatewayProblem:
      "There was a problem connecting to the payment processor. You were not charged anything.",
    retry: (card) => `You can try again${card ? " with the same card or another one" : ""}.`,
    attemptsLeft: (n) => (n === 1 ? "You have 1 try left." : `You have ${n} tries left.`),
    retryCard: (amount) => `Try again: pay ${amount}`,
    retrySinpe: "Try again",
    noMoreTries:
      "This order cannot be retried any more. If you want your products, place the order again with another payment method.",
    autoRefresh: "This page updates by itself.",
    autoRefreshStopped: "Reload the page to see whether the confirmation has arrived.",
    cannotPayOnlineTitle: "This order can no longer be paid online",
    cannotPayOnlineBody:
      "You have not been charged anything. Place the order again to pay by card; this one is canceled automatically when the hold time runs out.",
    sinpeOpen: "Open your bank's app and choose SINPE Móvil.",
    sinpeSend: (amount) => `Send exactly ${amount} to the number we gave you.`,
    sinpeCode: (code) => `In the description, write the code ${code}.`,
    cardElsewhere: "Complete the payment with your card on the payment processor's secure page.",
    hold: "We hold your products for 30 minutes. If we do not receive the payment, the order is canceled automatically and you are not charged anything.",
    sandboxLead: "Test mode:",
    sandbox:
      "this site is not connected to a payment processor yet. Use this button to simulate that the payment arrived.",
    simulate: "Simulate payment (test mode)",
    simulating: "Recording…",
    simulated: "Test payment recorded. We are already preparing your order.",
    payerKind: "ID of the person paying",
    payerKinds: {
      national: "Cédula de identidad (national ID)",
      resident: "DIMEX (resident)",
      legal_entity: "Cédula jurídica (company ID)",
    },
    payerNumber: "ID number",
    payerNumberHint: "Exactly as your bank has it. Example: 1-1393-1919.",
    payerPhone: "Mobile number with SINPE Móvil you pay from",
    payerPhoneHint: "8 digits. Only a transfer from that account is accepted.",
    opening: "Opening the payment page…",
    preparingTransfer: "Preparing the transfer…",
    errors: {
      order: "We could not read the order. Please reload the page.",
      kind: "Choose the type of ID of the person paying.",
      number: "Write the ID number exactly as your bank has it.",
      phone: "Write the 8-digit mobile number with SINPE Móvil.",
      gateway:
        "We could not connect to the payment processor. You were not charged anything; please try again in a moment.",
    },
    preparingPage: "We are preparing the payment page. This page updates by itself.",
    transferReady: "Done: you can now make the transfer with the details above.",
  },
  invoices: {
    title: "Electronic documents",
    kind: {
      delivery: "Home delivery",
      fees: "Yuntera charges",
      credit: "Refund",
    },
    to: (name) => `issued to ${name}`,
    open: "See the document",
    xml: "Download XML",
    ours: "Yuntera issues you the document for the delivery.",
    sellers: "Each seller invoices the products with their own electronic invoicing system.",
    noFee: "This order had no delivery cost, so Yuntera does not issue you any document.",
    sellerDelivers: "The document for home delivery is issued by the seller, not by Yuntera.",
    sandboxPaid:
      "This order was paid in test mode, with no real money, so no electronic document is issued.",
    sandbox:
      "This is a test order: it is paid with no real money, so no electronic document is issued.",
    factura: "the electronic invoice (factura electrónica) in your name",
    tiquete: "the electronic receipt (tiquete electrónico)",
    notReady: (document, paid) =>
      paid
        ? `Yuntera does not issue electronic documents yet. We will issue ${document} for the home delivery as soon as it is enabled, and it will appear here.`
        : `Yuntera does not issue electronic documents yet. When you pay on delivery, we will issue ${document} for the home delivery as soon as it is enabled, and it will appear here.`,
    soon: (document) =>
      `${document.charAt(0).toUpperCase()}${document.slice(1)} for the home delivery will be here in a few minutes.`,
    onPayment: (document) =>
      `We will issue ${document} for the home delivery when you pay on delivery. It will appear here.`,
  },
  history: {
    title: "History",
    note: "Note",
    payment: "Payment",
    update: "Update",
    parcel: (word) => `Package: ${word}`,
    databaseNote: (note) => englishNote(note),
  },
  summary: {
    title: "Summary",
    products: "Products",
    shipping: "Delivery",
    free: "Free",
    discount: "Discount",
    total: "Total",
    tax: (amount) => `Includes ${amount} of VAT.`,
    payment: "Payment:",
    methods: {
      card: "Card",
      sinpe_movil: "SINPE Móvil",
      cash_on_delivery: "Cash on delivery",
      bank_transfer: "Bank transfer",
    },
    received: "received",
    refunded: "refunded",
    partlyRefunded: "partly refunded",
    refundOnItsWay: "refund on its way",
  },
  help: {
    title: "Need help?",
    body: (email) => `Write to us at ${email} with your order number.`,
    complaint: "File a complaint",
  },
  cancel: {
    title: "Changed your mind?",
    canCancel: "You can cancel as long as we have not started preparing it.",
    tooLate: (amount, feeStays) =>
      `We have already started preparing it, so it cannot be canceled. If you do not want it, you can return it when you receive it: you have 8\u00a0working days and we refund ${
        amount ? `${amount} for the products` : "what you paid for the products"
      }${feeStays ? "; the delivery fee is not refunded" : ""}.`,
    howToReturn: "How to return a product",
    open: (number) => `Cancel order ${number}`,
    question: (number) => `Cancel order ${number}?`,
    consequencePaid: (amount) => `We stop preparing it and refund ${amount} the same way you paid.`,
    consequenceUnpaid:
      "We stop preparing it and release your products. You were not charged anything.",
    keep: "No, keep the order",
    confirm: (number) => `Yes, cancel order ${number}`,
    cancelling: "Canceling…",
    doneRefund: "Order canceled. The refund goes back the same way you paid.",
    doneNothing: "Order canceled. You were not charged anything.",
  },
  rights: {
    title: "Your rights on this purchase",
    withdrawal: (day) => `Return without giving a reason until ${day}.`,
    warranty: (day) => `Legal warranty until ${day}.`,
    how: "To return a product, open it under “Products” and choose “Return it or claim the warranty”.",
  },
  cases: {
    title: "Your questions",
    intro:
      "Your complaints, returns and what you asked us by WhatsApp, phone or email, with our answers.",
    onOrder: "Your questions about this order",
    since: (day) => `Since ${day}`,
    order: "order",
    orderLink: (number) => `Order ${number}`,
    answerBy: (author, moment) => `Answer from ${author ?? "Yuntera"} · ${moment}`,
    emptyTitle: "You have no questions",
    emptyBody:
      "If something went wrong with a purchase, tell us in a complaint and we will answer you in writing.",
    emptyAction: "File a complaint",
    listLabel: "Your questions",
  },
  complaint: {
    title: "File a complaint",
    category: "What is your complaint about?",
    chooseCategory: "Choose an option",
    orderNumber: "Order number",
    orderNumberHint:
      "If the complaint is about an order, for example YT-100123. You can see it in “Your orders”.",
    description: "What happened",
    descriptionHint:
      "Tell us what happened and what you expect from us. From 10 to 4000 characters. Do not write your delivery code or card details.",
    submit: "Send the complaint",
    sending: "Sending…",
    myCases: "See your questions",
    elsewhere: (email) =>
      `You can also write to us at ${email}. If you are not satisfied with our answer, you can turn to the National Consumer Commission (Comisión Nacional del Consumidor) of the Ministry of Economy, Industry and Commerce.`,
  },
  document: {
    backToOrder: (number) => `Back to order ${number}`,
  },
  notFound: {
    orderTitle: "We could not find that order in your account",
    orderBody: "Check the order number. All your orders are in “Your orders”.",
    documentTitle: "We could not find that document in your account",
    documentBody: "The documents of each order are on the order's page, in “Your orders”.",
    toOrders: "See your orders",
  },
  fromCore: {
    cancelTitle: (_es, kind) =>
      kind === "unpaid"
        ? "We canceled your order because we did not receive the payment in time"
        : kind === "returned"
          ? "We canceled your order because the packages came back without being delivered"
          : kind === "stopped"
            ? "We canceled your order before it left our warehouse"
            : kind === "shopper"
              ? "You canceled this order"
              : "We canceled this order",
    cancelBody: (_es, kind, paid, feeKept) => {
      const money = !paid
        ? MONEY_BACK.nothing
        : feeKept
          ? `We will refund what you paid for the products the same way you paid. ${feeKept}`
          : MONEY_BACK.paid;
      const again = "If you still want the products, place the order again.";
      const ask = "If you want to know why, write to us from Help and we will explain.";
      switch (kind) {
        case "unpaid":
          return `We hold your products only for a while and the payment did not arrive. ${
            paid
              ? `If your payment arrived later, we will refund it the same way.${feeKept ? ` ${feeKept}` : ""}`
              : money
          } If you still want them, place the order again.`;
        case "returned":
          return `The packages came back to our warehouse without reaching you. ${money} ${again}`;
        case "stopped":
          return `We stopped the shipment and the packages never left our warehouse. ${money} ${ask} ${again}`;
        case "shopper":
          return `${money} If you change your mind, place the order again.`;
        default:
          return `${money} ${ask} ${again}`;
      }
    },
    cancelHistory: (_es, kind) =>
      kind === "unpaid"
        ? "Canceled: we did not receive the payment in time"
        : kind === "returned"
          ? "Canceled: the packages came back without being delivered"
          : kind === "stopped"
            ? "Canceled: the order never left our warehouse"
            : kind === "shopper"
              ? "Canceled by you"
              : "Canceled",
    awaiting: (_es, failedAttempt) =>
      failedAttempt
        ? "We could not deliver it. We will try again on the next working day."
        : "We rescheduled the delivery. We will let you know when it goes out to you again.",
    feeKept: (_es, fee) =>
      `The delivery fee (${fee}) is not refunded because we went to deliver it to your address.`,
    returnRequested: (_es, amount, unit) =>
      `We received your request. We will answer within ${serviceTime(amount, unit)}.`,
    complaintPromise: (_es, first, firstUnit, answer, answerUnit) =>
      `We confirm that we received it within ${serviceTime(first, firstUnit)}, with a reference number, and we answer you in writing within ${serviceTime(answer, answerUnit)}. Filing a complaint is free.`,
  },
};
