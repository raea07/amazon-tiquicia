/**
 * The words the shared components show, in English (§19). Typed against the
 * Spanish object, so a missing or extra key fails typecheck. The lockup's
 * descriptors are the apps' names and stay Spanish (§19.7).
 */

import type { Messages } from "../messages";
import type { es } from "./es";

const counted = (n: number, one: string, many: string) => `${n}\u00a0${n === 1 ? one : many}`;

export const en: Messages<typeof es> = {
  shell: {
    skipToContent: "Skip to content",
    sections: "Sections",
    openSections: "Sections",
    closeSections: "Close",
    yourAccount: "Your account",
    signOut: "Sign out",
    changeShop: "Change shop",
    change: "Change",
    back: "Back",
    homeLink: (appName: string) => `${appName}, home`,
  },
  lockup: {
    wordmark: "yuntera",
    seller: "vende",
    ops: "central",
    driver: "ruta",
    warehouse: "bodega",
  },
  busy: {
    loading: "Loading…",
    oneMoment: "One moment…",
    saving: "Saving…",
    sending: "Sending…",
    signingIn: "Signing in…",
  },
  overlay: {
    close: "Close",
    menu: "Menu",
  },
  form: {
    optional: "(optional)",
    errorSummary: (n: number) =>
      `Check ${n === 1 ? "1\u00a0detail" : `${n}\u00a0details`} to continue`,
    saved: "We saved the changes.",
  },
  password: {
    label: "Password",
    show: "Show",
    hide: "Hide",
  },
  date: {
    calendar: "Calendar",
    format: "dd/mm/yyyy",
    label: (what: string) => `${what} (dd/mm/yyyy)`,
    formatError: (example: string) => `Write the date as ${example}.`,
  },
  table: {
    sortBy: "Sort by",
    sortApply: "Sort",
    sortedAscending: "ascending order",
    sortedDescending: "descending order",
    sortHint: "Tap a heading to sort",
    slideHint: "Tap a name to see the details; slide the table to see the other columns",
    chooseRow: (row: string) => `Choose ${row}`,
    chooseAll: "Choose every row",
  },
  bulk: {
    chosen: (n: number, one: string, many: string) => `${counted(n, one, many)} chosen`,
    chosenOne: (one: string) => `{n}\u00a0${one} chosen`,
    chosenMany: (many: string) => `{n}\u00a0${many} chosen`,
    clear: "Clear the selection",
  },
  pager: {
    label: "Pages",
    previous: "Previous",
    next: "Next",
    jump: "Go to page",
    go: "Go",
    summary: (from: number, to: number, total: number, noun: string, page: number, pages: number) =>
      `Showing ${from}–${to} of ${total}\u00a0${noun}. Page ${page} of ${pages}.`,
    single: (total: number, noun: string) => `Page 1 of 1. You can see all ${total}\u00a0${noun}.`,
  },
  quantity: {
    label: "Quantity",
    decrease: "Remove one",
    increase: "Add one",
    remove: "Remove",
  },
  navigation: {
    breadcrumbs: "You are in",
    views: "Views",
  },
  scan: {
    search: "Search",
    camera: "Camera",
  },
  upload: {
    uploading: (n: number) => `Uploading photo ${n}`,
    failed: (n: number) => `Photo ${n} could not be uploaded.`,
    retry: "Try again",
    done: (n: number) => `Photo ${n} ready`,
  },
  undo: "Undo",
  wheel: {
    delivered: "Delivered by Yuntera, with our own drivers",
    here: "Your order is here",
  },
  route: {
    step: (n: number, of: number) => `Step ${n} of ${of}: `,
    done: "Done",
    now: "Now",
    todo: "To do",
  },
  count: {
    items: (n: number) => counted(n, "item", "items"),
  },
  task: {
    open: "Open",
    nothing: (name: string) => `${name}: nothing to do`,
  },
  confirm: {
    keepOrder: "No, keep the order",
    reason: "Reason",
  },
  states: {
    errorTitle: "We could not load this information",
    errorBody: "It is not your fault. Try again in a moment.",
    retry: "Try again",
    offlineTitle: "No signal",
  },
  humanCheck: {
    legend: "Confirm that you are a person",
  },
};
