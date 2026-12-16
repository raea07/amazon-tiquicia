/**
 * The words of what packages/next-kit draws and answers by itself, in
 * English (§19, American spelling, D45 A). Typed against the Spanish object,
 * so a missing or extra key fails typecheck. The shop shows these on its
 * English pages; the other websites are Spanish only and never ask for them.
 */

import type { Messages } from "../../messages";
import type { es } from "./es";

/** «45 seconds», «1 minute», «15 minutes». */
const wait = (seconds: number) => {
  if (seconds < 60) return `${seconds} ${seconds === 1 ? "second" : "seconds"}`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
};

export const en: Messages<typeof es> = {
  common: {
    genericError: "Something went wrong on our side. Please try again in a moment.",
    signInToContinue: "Sign in to continue.",
    emailInvalid: "Enter a valid email address.",
    continue: "Continue",
    signIn: "Sign in",
    signOut: "Sign out",
    backToAccount: "Back to your account",
    checking: "Checking…",
    sending: "Sending…",
    saving: "Saving…",
    preparing: "Getting ready…",
    oneMoment: "One moment…",
    deleting: "Deleting…",
  },
  code: {
    label: "6-digit code",
    wrongLength: "The code has 6 digits.",
    appLabel: "Code from your authenticator app",
    appMissing: "Enter the 6 digits your authenticator app shows.",
  },
  password: {
    ruleLength: (min: number) => `At least ${min} characters.`,
    ruleGuess: "Not your email address and not a word that is easy to guess.",
    ruleSame: "The two passwords are the same.",
    rulesLabel: "Password requirements",
    met: " Done.",
    notMet: " Not yet.",
    newLabel: "New password",
    repeatLabel: "Type it again",
    tooShort: (min: number) => `The password must have at least ${min} characters.`,
    tooLong: "The password is too long. Use one with fewer than 70 characters.",
    isEmail: "The password cannot be your email address.",
    differ: "The two passwords do not match. Type it the same way in both fields.",
  },
  recovery: {
    title: "Reset your password",
    intro:
      "Enter the email address you sign in with. We will send you a link and a code to choose a new password.",
    remembered: "Remembered it?",
    backToSignIn: "Back to sign in",
    email: "Your account's email address",
    send: "Send me a link",
    sent: "If that address has a Yuntera account, we just sent it an email with a link and a 6-digit code. If it does not arrive in a few minutes, check your spam folder.",
    checkTitle: "Check your email",
    codeIntro: "Open the link in the email, or enter the 6-digit code it contains here.",
    continueWithCode: "Continue with the code",
    sendAgain: "Send me another email",
  },
  newPassword: {
    title: "Choose a new password",
    linkDeadTitle: "The link no longer works",
    linkDead: "It expired or was already used. Ask for a new email to reset your password.",
    askAgain: "Ask for another email",
    doneTitle: "Password changed",
    done: "Done: your password changed. We closed the other open sessions of your account, on every device; you will have to sign in again there.",
    wrongPageTitle: "This page is for resetting the password",
    wrongPage:
      "It only works right after you open the link or enter the code from the reset email. To change the password while signed in, do it on Your account: there we ask for the current password.",
    toAccount: "Go to Your account",
    askReset: "Ask for a reset email",
    notARecovery:
      "To choose a new password here you need the link or the code from the reset email, used within the last half hour. Ask for another email, or, if you are signed in, change it on “Your account,” where we ask for the current one.",
    codeHint:
      "Your account has two-step verification: enter the code your authenticator app shows.",
    save: "Save the new password",
  },
  links: {
    recoveryTitle: "Reset your password",
    recoveryIntro: "Press the button to continue and choose a new password.",
    recoveryButton: "Continue",
    emailChangeTitle: "Confirm your new email address",
    emailChangeIntro: "Press the button to start using the new address on your account.",
    emailChangeButton: "Confirm the change",
    confirmTitle: "Confirm your email address",
    confirmIntro: "Press the button to confirm your email address and enter your account.",
    confirmButton: "Confirm my email address",
    incompleteTitle: "This link is not complete",
    incomplete:
      "It may have been cut off when it was copied. Open it again from the email, or ask for a new one.",
    resetPassword: "Reset the password",
    deadTitle: "This link no longer works",
    askResetAgain: "Ask for another reset email",
    signInAndAsk: "Go to sign in and ask for another",
  },
  confirmEmail: {
    title: "Check your email",
    sentTo: (email: string) => `We sent an email to ${email}.`,
    howTo:
      "Open the link it contains, or enter the 6-digit code here. If you do not see it, check your spam folder.",
    confirm: "Confirm my email address",
    notArrived: "Did it not arrive?",
    sendAgain: "Send me another email",
    sentAgain: (email: string, wait: string) =>
      `We sent another email to ${email}. If it does not arrive, you can ask for another in ${wait}.`,
    elsewhere: "Already confirmed your email address on another device?",
  },
  change: {
    title: "Password",
    intro: "When you change it, we close the other open sessions of your account.",
    current: "Current password",
    currentMissing: "Enter your current password.",
    currentWrong: "The current password does not match.",
    submit: "Change the password",
    done: "Done: your password changed. We closed the other open sessions of your account.",
  },
  secondFactor: {
    title: "Two-step verification",
    verifyIntro: "Your account is protected with an authenticator app.",
    signOutOther: "Sign out and use another account",
    lostPhone:
      "Lost your phone or the app? Ask a Yuntera administrator to reset your verification; afterwards you can set it up again.",
    hint: "Open the app (for example, the one on your phone) and enter the 6 digits it shows for Yuntera.",
    verify: "Verify",
    setupIntro:
      "Besides the password, when you sign in we will ask for a code that changes every 30 seconds in an app on your phone. That way, a stolen password is not enough to get in.",
    activated: "Done: two-step verification is on. We will ask for a code every time you sign in.",
    removed: "We removed two-step verification from your account.",
    replace: "We removed the previous app. Set up the new one now to stay protected.",
    state: "Status:",
    requiredRemove:
      "Your role requires the verification: if you remove it, you will have to set it up again before you keep using the console.",
    requiredTitle: "Your role requires this step",
    required: "To use the internal console, set up two-step verification now. It takes a minute.",
    onBody: "When you sign in we ask for a code from your authenticator app.",
    offBody: "Protect your account with a code from an app on your phone, besides the password.",
    manage: "Manage the verification",
    activate: "Turn on the verification",
    on: "On",
    off: "Off",
    steps: [
      "Install an authenticator app on your phone, if you do not have one yet (any that says “verification codes” or “TOTP”).",
      "Press “Start” and scan the code that appears with it.",
      "Enter the 6-digit code the app shows.",
    ],
    start: "Start",
    qrAlt: "QR code for your authenticator app",
    scan: "Scan the code with the app.",
    typeKey: "If you cannot scan, enter this key in the app:",
    keepKey: "Keep it only in the app: whoever has it can generate your codes.",
    shownCode: "Code the app shows",
    currentCode: "Current code from your app",
    currentCodeHint: "To remove or change the verification, confirm you still have the app.",
    change: "Change app or phone",
    remove: "Remove the verification",
    notOn: "Your account does not have two-step verification turned on.",
    lockedRetry: (locked: string, wait: string) => `${locked} You can try again in ${wait}.`,
    wrongLocked: (wait: string) => ` For your security, wait ${wait} before trying again.`,
    wrongLeft: (left: number) =>
      ` You have ${left} ${left === 1 ? "attempt" : "attempts"} left before a 15-minute pause.`,
    wait,
  },
  deletion: {
    title: "Delete your account",
    sectionBody:
      "It erases your personal data from Yuntera. Before you do it, we explain what is erased and what we must keep by law.",
    link: "Delete my account",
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
      `We will keep ${n} ${n === 1 ? "order" : "orders"} without your data, as explained above.`,
    noOrders: "You have no orders we must keep.",
    keep: "Back to your account without deleting it",
    password: "Your password",
    passwordHint: "We ask for it again to confirm it is you.",
    understand: "I understand that my account is deleted forever and cannot be recovered.",
    submit: "Delete my account forever",
    tickBox: "Check the box to confirm you understand this cannot be undone.",
    wrongPassword: "The password does not match. Type it again to confirm.",
  },
  deleted: {
    title: "Your account was deleted",
    body: "We erased your personal data and closed all your sessions. The orders and tax documents the law requires us to keep were left without your name or your contact details.",
    again:
      "If you want to come back, you can create a new account with any email address, the same one too.",
    home: "Go to the home page",
  },
  signIn: {
    passwordShort: "The password must have at least 8 characters.",
    noMatch: "The email or the password does not match.",
    fullName: "Enter your full name.",
    consent: "To create the account you must accept the terms and the privacy policy.",
    signUpFailed: "We could not create the account. Check the details and try again.",
    signUpSent: (email: string) =>
      `We sent an email to ${email} with a link and a 6-digit code to confirm the account.`,
  },
  limits: {
    wait,
    sign_in: (wait: string) =>
      `There were too many sign-in attempts. For your security, wait ${wait} and try again. If you do not remember the password, you can reset it with “I forgot my password.”`,
    sign_up: (wait: string) =>
      `There were too many attempts to create an account. For your security, wait ${wait} and try again.`,
    email: (wait: string) =>
      `There were several email requests a moment ago. For your security, wait ${wait} before asking for another. If one arrived, use the link in the most recent one; check your spam folder too.`,
    code: (wait: string) =>
      `There were too many wrong codes. For your security, wait ${wait} and try again, or ask for a new email.`,
    reauth: (wait: string) =>
      `There were too many attempts with the current password. For your security, wait ${wait} and try again.`,
  },
  ended: {
    idle: "We closed your session because it was inactive for a while. Sign in again to continue where you were.",
    expired:
      "Your session reached its maximum time and we closed it for your security. Sign in again to continue where you were.",
  },
  invoiceFile: {
    notFound: "We could not find that file.",
    failed: "We could not prepare the file. Please try again in a moment.",
  },
  district: {
    province: "Province",
    canton: "Canton",
    district: "District",
    choose: "Choose…",
    notServed: " (we do not deliver here yet)",
    served: (code: string) => `Postal code ${code}. We deliver here.`,
    notServedHint: (code: string) =>
      `Postal code ${code}. We do not deliver to this area yet. Choose another district.`,
  },
  pin: {
    legend: "Exact location",
    outside: "That location is outside Costa Rica.",
    noLocation: "This device does not share its location. Enter the Plus Code.",
    unreadable:
      "We could not read your location. Check the browser's permission or enter the Plus Code.",
    badCode: "That Plus Code is not valid. It looks like this: 66XQWWMX+GG.",
    locating: "Finding your location…",
    useMine: "Use my current location",
    or: "or",
    plusCode: "Plus Code",
    optional: "(optional)",
    use: "Use",
    marked: "Location marked",
    markedAt: (code: string, lat: string, lng: string) => `Plus Code ${code} (${lat}, ${lng}).`,
  },
  humanCheck: {
    legend: "Confirm that you are a person",
  },
  fiscal: {
    companyIdNote: "(company ID)",
  },
};
