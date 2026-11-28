// Screen steps of the shop (apps/web): everything a journey finds, clicks,
// fills or reads there. Journey files call these and keep the flow, the
// checks on data and the size checks (rule 20.5.4 of
// docs/brand/system/SISTEMA.md).
//
// The steps live in one file per area of the shop, so each page group of the
// rebuild keeps only its own area's file passing:
//
//   web/shell.cjs      opening pages, the header, the footer, shared readers
//   web/catalogue.cjs  home, lists, product, shop page, zone, report
//   web/purchase.cjs   cart and checkout
//   web/orders.cjs     orders, order page, documents, complaints, cases
//   web/account.cjs    sign-in, sign-up, recovery, account, help
//
// This file joins them under the names the journeys have always used.

module.exports = Object.assign(
  {},
  require("./web/shell.cjs"),
  require("./web/catalogue.cjs"),
  require("./web/purchase.cjs"),
  require("./web/orders.cjs"),
  require("./web/account.cjs"),
);
