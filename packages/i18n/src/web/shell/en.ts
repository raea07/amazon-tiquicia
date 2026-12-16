/**
 * The shop's frame and its shared pieces, in English (§19, American spelling,
 * D45 A). Typed against the Spanish object, so a missing or extra key fails
 * typecheck. Amounts read the same in both languages (D9 A: ₡25 000).
 */

import type { Messages } from "../../messages";
import type { es } from "./es";

const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const en: Messages<typeof es> = {
  meta: {
    description:
      "Buy from Costa Rican sellers and get your order from our own drivers; today we deliver in the Greater Metropolitan Area. Pay with SINPE Móvil, by card or on delivery.",
  },
  header: {
    home: "Yuntera, home",
    searchLabel: "Search Yuntera",
    searchPlaceholder: "What do you need?",
    searchButton: "Search",
    accountNav: "Your account",
    signIn: "Sign in",
    myAccount: "My account",
    cart: "Cart",
    cartCount: (n: number) => counted(n, "item", "items"),
    help: "Help",
    departments: "Categories",
    allDepartments: "All categories",
    more: (n: number) => `More (${n})`,
    backToShop: "Back to the shop",
    backToCart: "Back to the cart",
  },
  strip: {
    defaultPlace: "the GAM",
    chooseZone: "Choose your area",
    changeZone: "Change area",
    notServed: (district: string) => `We do not deliver to ${district} yet.`,
    notServedNext: "Choose another district to see when your order arrives.",
    unknown: "We deliver in the Greater Metropolitan Area with our own drivers.",
  },
  footer: {
    facts: {
      payTitle: "Pay your way:",
      pay: "SINPE Móvil, by card or in cash when it arrives.",
      returnsTitle: "Easy returns:",
      returns: "8 working days after it arrives, no questions asked.",
      deliveryTitle: "Our own delivery:",
      delivery: "our own drivers bring it to your door.",
    },
    whereTitle: "Where we deliver",
    where:
      "In the Greater Metropolitan Area. Each product shows the date and the delivery cost for your district.",
    areas: ["San José", "Heredia", "Alajuela", "Cartago"],
    checkZone: "See if we deliver to your district",
    helpTitle: "Help",
    help: {
      delivery: "Delivery and areas",
      returns: "Returns and warranty",
      payments: "Ways to pay",
      complaint: "File a complaint",
    },
    aboutTitle: "Yuntera",
    about: {
      ranking: "How we order the results",
      terms: "Terms and conditions",
      privacy: "Privacy",
      deleteAccount: "Delete your account",
    },
    // «entidad en formación» is a description, not a name: said in English.
    legal: (_legalName: string, name: string, email: string) =>
      `${name} (company being formed). Cédula jurídica (company ID): registration pending. Contact: ${email}. All prices are in colones and include VAT.`,
  },
  states: {
    notFoundTitle: "We could not find that page",
    notFoundBody: "The link may be mistyped, or the product may no longer be for sale.",
    goHome: "Go to the home page",
    errorPaying:
      "If you were paying, check “Your orders” before you try again: we will not charge you twice.",
    loading: "Loading the page…",
    errorTitle: "Something went wrong on our side",
    errorNotYours: "It is not your fault.",
    errorTeamTold: "We have told the Yuntera team.",
    retry: "Try again",
    backHome: "Back to the home page",
    drillTitle: "Error drill",
  },
  card: {
    madeHere: "Made in Costa Rica",
    deliveredByUs: "Delivered by Yuntera",
    shippedBySeller: "Shipped by the seller",
    outOfStock: "Out of stock for now",
    noReviews: "No reviews yet",
    regularPrice: "Regular price:",
    ratingValue: (score: string) => `${score} out of 5`,
    ratingCount: (n: number) => `(${counted(n, "review", "reviews")})`,
    soldBy: (shop: string) => `Sold by ${shop}`,
  },
  unitPrice: (price: string, quantity: string) => `${price} per ${quantity}`,
  breadcrumb: {
    label: "Path",
    home: "Home",
  },
  zone: {
    title: "We do not deliver to your area yet",
    body: "Choose another district to see the date and the delivery cost.",
    action: "Choose another area",
  },
  empty: {
    backHome: "Back to the home page",
  },
  address: {
    recipient: "Name of the person receiving it",
    phone: "Phone",
    phonePlaceholder: "8888-1234",
    phoneHint: "The driver calls or texts this number if they cannot find the house.",
    senas: "Directions (señas)",
    senasPlaceholder: "200 meters south and 50 east of the church, corner house with a black gate",
    senasHint:
      "As you would give them to a neighbor: landmarks, the color of the house, the gate, the apartment number.",
    pinLegend: "Exact delivery location",
    pinExplanation:
      "The directions help the driver; the point on the map is what takes them to your door.",
    pinEmptyHint:
      "If you are ordering for another house, open that place in Google Maps and copy the Plus Code it shows.",
    save: "Save address",
    saving: "Saving…",
    errors: {
      recipient: "Write the full name of the person receiving it.",
      district: "Choose the province, the canton and the district.",
      senas: "Add more detail to the directions: landmarks, the color of the house, the gate.",
      pin: "Mark the delivery location: use your current location or type your Plus Code.",
      phone: "Write a Costa Rican phone number of 8 digits.",
    },
  },
  language: {
    offerOther: "Ver esta página en español",
    offerRegion: "Page language",
    otherName: "Español",
    choiceTitle: "Language",
    choiceHint:
      "The shop shows in the language you choose. Amounts are written the same in both languages.",
    spanish: "Español",
    english: "English",
    current: "(the one you are using)",
    keptSpanish:
      "This form is still in Spanish only. We are translating it; it works the same in the meantime.",
  },
  actions: {
    genericError: "Something went wrong on our side. Please try again in a moment.",
  },
};
