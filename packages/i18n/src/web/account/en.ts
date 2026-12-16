/**
 * The words of the shop's account pages, in English (§19, American spelling,
 * the same respectful register as the Spanish). Typed against the Spanish
 * object: a missing or extra key fails typecheck. Hacienda and SINPE Móvil
 * stay in Spanish (§19.3).
 */

import type { Messages } from "../../messages";
import type { es } from "./es";

/** “3 orders”: a count with its noun, joined by U+00A0 (§3 rule 8). */
const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const en: Messages<typeof es> = {
  signIn: {
    metaTitle: "Sign in",
    title: "Sign in",
    email: "Email",
    password: "Password",
    show: "Show",
    hide: "Hide",
    submit: "Sign in",
    submitting: "Signing in…",
    forgot: "I forgot my password",
    endedTitle: "Please sign in again",
    endedIdle:
      "We closed your session because it was inactive for a while. Sign in again to continue where you were.",
    endedExpired:
      "Your session reached its maximum time and we closed it for your security. Sign in again to continue where you were.",
    firstTimeTitle: "New to Yuntera?",
    firstTimeBody:
      "With an account you can follow your orders, save your address and get your delivery code.",
    createAccount: "Create an account",
    loading: "Loading the form…",
  },
  signUp: {
    metaTitle: "Create your account",
    title: "Create your account",
    intro: "To shop and follow your orders.",
    fullName: "Full name",
    email: "Email",
    password: "Password",
    rulesLabel: "Password requirements",
    ruleLength: (min: number) => `At least ${min}\u00a0characters.`,
    ruleGuess: "Not your email address and not a word that is easy to guess.",
    ruleMet: " Done.",
    ruleNotMet: " Not yet.",
    acceptBefore: "I accept the ",
    terms: "terms and conditions",
    acceptMiddle: " and the ",
    privacy: "privacy policy",
    acceptAfter: ".",
    submit: "Create account",
    submitting: "Creating your account…",
    haveAccountTitle: "Already have an account?",
    haveAccountBody: "Sign in with your email and your password.",
    signIn: "Sign in",
  },
  authErrors: {
    emailInvalid: "Enter a valid email address.",
    passwordShort: (min: number) => `The password must have at least ${min} characters.`,
    passwordLong: "The password is too long. Use one with fewer than 70 characters.",
    passwordIsEmail: "The password cannot be your email address.",
    passwordsDiffer: "The two passwords do not match. Type it the same way in both fields.",
    noMatch: "The email or the password does not match.",
    fullName: "Enter your full name.",
    consent: "To create the account you must accept the terms and the privacy policy.",
    signUpFailed: "We could not create the account. Check the details and try again.",
    signUpSent: (email: string) =>
      `We sent an email to ${email} with a link and a 6-digit code to confirm the account.`,
    sentTo: (email: string) => `We sent it to ${email}.`,
    tooManySignIns: (wait: string) =>
      `There were too many sign-in attempts. For your security, wait ${wait} and try again. If you do not remember the password, you can reset it with “I forgot my password.”`,
    tooManySignUps: (wait: string) =>
      `There were too many attempts to create an account. For your security, wait ${wait} and try again.`,
    wait: (n: number, unit: "second" | "minute") =>
      unit === "second" ? counted(n, "second", "seconds") : counted(n, "minute", "minutes"),
    fallback: "We could not complete that step. Please try again in a moment.",
  },
  verify: {
    metaTitle: "Two-step verification",
    title: "Two-step verification",
    intro: "Your account is protected with an authenticator app.",
    lostPhone:
      "Lost your phone or the app? Ask a Yuntera administrator to reset your verification; afterwards you can set it up again.",
    signOut: "Sign out and use another account",
    signingOut: "Signing out…",
  },
  recovery: {
    metaTitle: "Reset your password",
    newMetaTitle: "New password",
    confirmMetaTitle: "Confirm",
  },
  account: {
    metaTitle: "Your account",
    title: "Your account",
    who: (name: string, email: string) => (name ? `${name} · ${email}` : email),
    hubLabel: "In your account",
    orders: "Your orders",
    ordersValue: "Follow your orders, pay and ask for returns.",
    cases: "Your questions",
    casesValue: "Complaints and questions you sent us, with our answers.",
    addresses: "Addresses",
    addressesNone: "You have not saved any yet.",
    addressesValue: (district: string, canton: string, main: boolean, more: number) =>
      `${district}, ${canton}${main ? " (main)" : ""}${more > 0 ? ` and ${counted(more, "more", "more")}` : ""}`,
    notices: "Notices",
    noticesValue: (email: boolean, whatsapp: boolean) =>
      `Email ${email ? "on" : "off"}, WhatsApp ${whatsapp ? "on" : "off"}`,
    security: "Password and security",
    securityValue: "Change your password whenever you like.",
    help: "Help",
    helpValue: "Deliveries, returns, ways to pay",
    detailsTitle: "Your details",
    profile: {
      fullName: "Full name",
      phone: "Phone",
      phonePlaceholder: "8888-1234",
      optional: "(optional)",
      noticesBefore: "Advertising and WhatsApp notices are chosen in ",
      noticesLink: "Notices",
      noticesAfter: ".",
      save: "Save your details",
      saving: "Saving…",
      saved: "We saved your details.",
      errorName: "Enter your full name.",
      errorPhone: "Enter a Costa Rican phone number with 8 digits.",
    },
    addressesTitle: "Delivery addresses",
    main: "(main)",
    plusCode: (code: string) => `Plus Code ${code}`,
    notServedTitle: "We do not deliver here for now",
    notServedBody: "The address stays saved for when we deliver in this area again.",
    removeAddress: (name: string) => `Delete the address for ${name}`,
    removing: "Deleting…",
    addAddress: "Add an address",
    securityTitle: "Password and security",
    securityBody: "When you change it, we close the other open sessions of your account.",
    signOutTitle: "Sign out",
    signOutBody: "Closes your session in this browser. It stays open on your other devices.",
    signOut: "Sign out",
    signingOut: "Signing out…",
    deleteTitle: "Delete your account",
    deleteBody:
      "We erase your personal data. Tax documents are kept for 5\u00a0years because the law requires it.",
    deleteLink: "Delete my account",
    failedTitle: "We could not open your account",
    failedBody: "It is not your fault. Please try again in a moment.",
    retry: "Try again",
  },
  notifications: {
    metaTitle: "Notices",
    title: "Notices",
    intro:
      "Choose how you want us to tell you about your orders. We will never send you your delivery code, your address or payment details: for those, open the order's page.",
    back: "Your account",
    channelsLegend: "Notices about your orders",
    email: "Email",
    emailLocked:
      "It cannot be switched off while you have an order in progress: that order's notices are your record.",
    emailHint:
      "The notices of each order always reach you by email: they are your record. If you switch it off, you will stop getting the other notices, such as the answers to your complaints.",
    whatsapp: "WhatsApp",
    whatsappHint:
      "We tell you on Yuntera's WhatsApp when we receive your order, on the day it is on its way, and if we could not deliver it.",
    sms: "Text message (SMS)",
    smsHint: "Only on the delivery day, and only if the WhatsApp or app notice does not reach you.",
    push: "Notifications in the app",
    pushHint: "On the phones where you are signed in to the Yuntera app.",
    phone: "Mobile number for WhatsApp and SMS",
    phoneHint: "A Costa Rican mobile number with 8 digits. We only use it for these notices.",
    phonePlaceholder: "8888-1234",
    optional: "(optional)",
    commercialLegend: "Advertising",
    commercialIntro:
      "Besides the notices about your orders, we can send you offers and news from Yuntera by email. It is optional: you do not need it to shop, and you can withdraw it whenever you like, here or with the link in every message. Every message will say it is advertising.",
    commercial: "I agree to receive offers and news from Yuntera by email",
    commercialGranted: (day: string) =>
      `You agreed on ${day}. Uncheck the box and save to withdraw it.`,
    commercialNone: "If you do not check the box, we will not send you advertising.",
    legal: "The advertising box starts unchecked. You can change this whenever you like.",
    save: "Save notices",
    saving: "Saving…",
    saved: "We saved your preferences. They apply from the next notice.",
    errorForm: "Check the details in the form.",
    errorPhone: "Enter a Costa Rican mobile number with 8 digits that starts with 5, 6, 7 or 8.",
    errorPhoneNeeded: "To get notices by WhatsApp or SMS, enter your mobile number.",
  },
  deletion: {
    metaTitle: "Delete your account",
    title: "Delete your account?",
    intro: "This erases your personal data. It cannot be undone.",
    checkFailedTitle: "We could not check whether your account can be deleted",
    checkFailedBody:
      "It is not your fault, and your account has not changed. Please try again in a moment.",
    erasedTitle: "What we erase",
    erased: [
      "Your name, phone and email address, and the password: you will no longer be able to sign in.",
      "Your delivery addresses and the location marked on the map.",
      "Your consents and communication preferences.",
      "On your past orders, the name, the phone and the delivery directions; the location stays only approximate (about one kilometer).",
      "Your two-step verification and all your open sessions.",
      "Your name on the reviews you wrote: they stay published as “Customer.”",
    ],
    keptTitle: "What we keep and why",
    kept: "Orders, their payments, the electronic tax documents and the accounting records are kept for the period tax law requires (five years for electronic tax documents), because Yuntera and the sellers must be able to prove every sale to Hacienda. They are left without your name or your contact details: they can no longer be linked to you. We also keep the fact that an account was deleted, with the date, without data about who it was.",
    afterTitle: "Afterwards",
    after:
      "The deletion is immediate and cannot be undone. If you want to come back later, you can create a new account with the same email address; you will start from zero.",
    blockedTitle: "We cannot delete your account yet",
    blockedNext: "Once it is resolved, come back to this page.",
    confirmTitle: "Confirm",
    keptOrders: (n: number) =>
      `We will keep ${counted(n, "order", "orders")} without your data, as explained above.`,
    noOrders: "You have no orders we must keep.",
    keep: "No, back to my account",
    loading: "Loading what is erased…",
  },
  deleted: {
    metaTitle: "Account deleted",
    title: "Your account was deleted",
    body: "We erased your personal data and closed all your sessions. The orders and tax documents the law requires us to keep were left without your name or your contact details.",
    again:
      "If you want to come back, you can create a new account with any email address, the same one too.",
    home: "Go to the shop",
  },
  deletionHelp: {
    metaTitle: "Delete your account",
    metaDescription:
      "How to delete your Yuntera account, what data we erase and what records the law requires us to keep.",
    title: "Delete your Yuntera account",
    intro:
      "It applies to the shop and to the apps for sellers, drivers and the warehouse: it is the same account.",
    howTitle: "How to do it",
    steps: [
      "Sign in to your account, on the web or in the app.",
      "Open “Your account” and, at the end, “Delete my account.”",
      "Read what is erased, type your password and confirm.",
    ],
    immediate:
      "The deletion is immediate: when it is done, your session closes on all your devices.",
    deleteLink: "Delete my account",
    forgotLink: "I forgot my password",
    byEmail: (email: string) =>
      `If you cannot sign in or get back into your email, write to us at ${email} from your account's address and we will do it for you within 10\u00a0working days. There is no cost.`,
    waitTitle: "When you have to wait",
    waitIntro:
      "We cannot delete an account while something pending still needs it. The screen tells you what it is and what to do:",
    waitReasons: [
      "An order on its way, a return, a refund or a complaint that is not closed.",
      "A shop with stock, undelivered orders or money pending.",
      "A driver, warehouse or Yuntera staff role: an administrator removes it first.",
    ],
    contents: "On this page",
  },
  help: {
    metaTitle: "Help",
    metaDescription: "Deliveries, ways to pay, returns, warranty and how to file a complaint.",
    title: "Help",
    contents: "On this page",
    supportEmail: (email: string) => `Email: ${email}`,
    deliveries: {
      title: "Deliveries and areas",
      body: "Today we deliver with our own drivers in the Greater Metropolitan Area, Monday to Saturday; when you choose your district we tell you whether we get there. If you order before 2 pm in the central area, you get it the next day. The exact date is shown on every product and before you confirm your purchase.",
      code: "On delivery, the driver asks for your four-digit delivery code. You see it in your order. Do not give it to anyone by phone or by message.",
      retry: "If nobody is home, we try again the next working day.",
      late: "If we miss the promised date, you can cancel and we refund everything you paid.",
      checkZone: "See if we deliver to your district",
    },
    payments: {
      title: "Ways to pay",
      sinpeName: "SINPE Móvil:",
      sinpe: "transfer the exact amount with your order's reference code.",
      cardName: "Card:",
      card: (brand: string) =>
        `you enter the details on the payment processor's page. ${brand} never sees or keeps your card number.`,
      cashName: "Cash on delivery:",
      cash: "pay the exact amount when you receive it. Available up to a certain amount.",
      prices: "All prices are in colones and include VAT. Shipping is shown before you confirm.",
    },
    returns: {
      title: "Returns and warranty",
      withdrawalName: "Right of withdrawal:",
      withdrawal:
        "you have 8\u00a0working days from when you receive your purchase to return it without giving reasons. The law counts that period from the purchase; we count it from the delivery, which is never less.",
      refundName: "Refund:",
      refund: (time: string) => `within ${time} at most, by the same method you paid with.`,
      warrantyName: "Warranty:",
      warranty:
        "every product has at least 30\u00a0working days of warranty by law. Many sellers offer more; it is stated on each product.",
      exceptions:
        "Withdrawal does not apply to perishable products, personal-use products already opened, or made-to-measure ones.",
      how: "Ask for the return from your order's page.",
      orders: "See your orders",
    },
    hours: {
      title: "Service hours",
    },
    complaints: {
      title: "File a complaint",
      formBefore: "Use the ",
      formLink: "complaint form",
      formAfter:
        "; from your order's page it already carries the number. You can also write to us at ",
      formEnd: ".",
      authority:
        "If you are not satisfied with our answer, you can go to the National Consumer Commission of the Ministry of Economy, Industry and Commerce.",
      report:
        "To report an illegal, counterfeit or dangerous product, use the same email address and include the product's link. We review it and tell you what we did.",
      action: "File a complaint",
    },
    ranking: {
      title: "How we order results",
      intro:
        "Nothing is hidden in the order in which you see products. First comes how well the product matches what you searched for. Among those that match, these weigh in:",
      rating: (p: string) => `The ratings of the people who bought it (${p}).`,
      sales: (popularity: string, conversion: string) =>
        `How much it sells (${popularity}) and how often it is bought when seen (${conversion}).`,
      speed: (speed: string, price: string) =>
        `How fast it arrives (${speed}) and how good its price is (${price}).`,
      down: "Products that are out of stock or have many returns move down.",
      offers: (brand: string) =>
        `When several shops sell the same product, we first show the new offer that has stock and the lowest price for you. If two cost the same, the one published first goes first. Nothing else counts: not the size of the shop, not what it pays ${brand}. The other offers are always shown below, each with the shop that sells it, and you can buy the one you prefer. Paid results, when there are any, will carry the label “Sponsored.”`,
    },
    draft: "Working draft, pending legal review before launch.",
    draftTitle: "Draft",
    terms: {
      title: "Terms and conditions",
      body: (brand: string) =>
        `${brand} is an online marketplace: each product is sold by the seller named on its page, who issues the electronic invoice. ${brand} collects payment, stores goods when it applies, delivers and handles complaints.`,
    },
    privacy: {
      title: "Privacy",
      use: "We use your data to process and deliver your orders, and nothing else without your permission.",
      seller:
        "The seller does not receive your phone or your address. The driver only sees the delivery details while the route is active.",
      rights: (email: string) =>
        `You can ask for access to, correction or deletion of your data by writing to ${email}.`,
      deleteLink: "How to delete your account",
    },
  },
};
