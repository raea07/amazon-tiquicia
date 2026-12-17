/**
 * The words of the shop's purchase pages, in English (§19, American spelling).
 * Typed against the Spanish object: a missing or extra key fails typecheck.
 * Kept in Spanish, as §19.3 says: SINPE Móvil, Hacienda, DIMEX, NITE and
 * «Cédula física/jurídica» (the legal names of the numbers), with their
 * English meaning after them.
 */

import type { Messages } from "../../messages";
import type { es } from "./es";

export const en: Messages<typeof es> = {
  cart: {
    metaTitle: "Cart",
    title: "Your cart",
    linesLabel: "Products in your cart",
    empty: {
      title: "Your cart is empty",
      body: "When you add products, you will see them here.",
      action: "Browse products",
    },
    failed: {
      title: "We could not open your cart",
      body: "This is not your fault, and your products are still saved. Please try again in a moment.",
      action: "Try again",
    },
    soldBy: (seller) => `Sold by ${seller}`,
    variantSoldBy: (variant, seller) => `${variant} · Sold by ${seller}`,
    each: (price) => `${price} each`,
    quantityOf: (title) => `Quantity of ${title}`,
    quantity: "Quantity",
    less: "One less",
    more: "One more",
    remove: "Remove",
    removeLabel: (title) => `Remove ${title} from the cart`,
    removeUnnamed: "Remove this product from the cart",
    stepperHint: "The quantity changes as soon as you tap − or +.",
    // `left` already says «1 unit» or «3 units»: English needs no other agreement.
    fewLeft: (left, _count) =>
      `Only ${left} left. Lower the quantity with −: we cannot confirm your order with more units.`,
    removed: {
      named: (title) => `You removed “${title}” from the cart.`,
      unnamed: "You removed a product from the cart.",
      undo: "Undo",
      undoing: "Putting it back in the cart…",
    },
    unavailable: {
      unnamed: "Product not available",
      gone: (seller) => `The offer from ${seller} is no longer available`,
      goneUnnamed: "It is no longer available",
      nobodyElse: (gone) =>
        `${gone}, and no other shop sells it right now. Remove it to continue with your purchase.`,
      unchecked: (gone) =>
        `${gone}. We could not check whether another shop sells it: reload the page to try again, or remove it to continue with your purchase.`,
      soldOut: (seller) => `The offer from ${seller} sold out.`,
      offSale: (seller) => `The offer from ${seller} is no longer on sale.`,
      offSaleUnnamed: "The offer you chose is no longer on sale.",
      otherSells: (seller, price) => `${seller} sells it for ${price}`,
      otherLeft: (left) => ` (${left} left)`,
      swap: (seller) => `Switch to the offer from ${seller}`,
      allOffers: "See all offers",
    },
    unavailableFooter: {
      withOther:
        "Switch or remove the products that are no longer available to continue. The total changes when you do.",
      withoutOther:
        "Remove the products that are not available to continue. The total changes when you do.",
    },
    summary: {
      title: "Summary",
      items: "Products",
      shipping: "Delivery",
      shippingEstimated: "Delivery (estimated)",
      free: "Free",
      unknown: "—",
      total: "Total",
      tax: (amount) => `Includes ${amount} of VAT.`,
      chooseZone: "Choose your area",
      chooseZoneAfter: "to see the exact delivery cost and date.",
      zoneOff: "We do not deliver to the area you chose yet.",
      continue: "Continue to checkout",
      nothingToBuy:
        "Nothing in your cart can be bought right now. Switch each product to another shop's offer, if there is one, or remove it; then we show you the total and the delivery date.",
    },
  },
  arrives: (day) => `Arrives on ${day}`,
  arrivesBetween: (first, last) => `Arrives between ${first} and ${last}`,
  checkout: {
    fixOne: "Please check 1 detail to continue",
    metaTitle: "Checkout",
    title: "Checkout",
    failed: {
      title: "We could not open checkout",
      body: "This is not your fault, and your cart is still saved. Please try again in a moment.",
      action: "Try again",
    },
    firstAddress: {
      title: "First, where should we deliver it?",
      body: "We save it for your next purchases.",
    },
    reviewCart: {
      title: "Please check your cart before you continue",
      body: "A product changed or is no longer available.",
      action: "Back to the cart",
    },
    noZone: {
      title: "We do not deliver to your saved addresses yet",
      body: "To buy now, add an address in an area where we do deliver. Your addresses stay saved: when we deliver there again, you can choose them again.",
    },
    sandbox: {
      title: "This site is in test mode",
      body: "Payments are simulated: no real money is charged and no product is delivered.",
    },
    testPayments: {
      title: "Test payments",
      body: "The charge goes through the payment processor's test environment: no real money is charged.",
    },
    address: {
      legend: "Where should we deliver it?",
      labelled: (label, name) => `${label} · ${name}`,
      place: (senas, district, canton) => `${senas}. ${district}, ${canton}.`,
      notServed: "We do not deliver here yet. Please choose another address.",
      other: "Add or change addresses",
    },
    payment: {
      legend: "How would you like to pay?",
      sinpe: {
        title: "SINPE Móvil",
        text: "We give you the number and a reference code. We prepare your order once the transfer arrives.",
        gateway:
          "In the next step, you tell us the ID and cell phone of the person paying, and we give you the number. The order is confirmed on its own when the transfer arrives.",
      },
      card: {
        title: "Credit or debit card",
        text: "You enter the card details on the payment processor's secure page; we never see them.",
        gateway:
          "In the next step, you go to the secure page of ONVO, our payment processor; we never see the card details.",
      },
      cash: {
        title: "Cash on delivery",
        text: "Pay the exact amount to the driver when you receive it.",
      },
      notForThisAmount: "Not available for orders of this amount.",
      sinpeLimit: (limit) =>
        `Many banks let you send up to ${limit} a day by SINPE Móvil. If your limit is lower, please pay by card.`,
    },
    invoice: {
      legend: "Do you need an electronic invoice (factura)?",
      body: "For home delivery we send you an electronic receipt (tiquete). If you need an invoice in your name or your company's (for example, to deduct the expense), check the box here. Each seller invoices their own products.",
      want: "I want an electronic invoice in my name",
      kind: "Type of ID",
      kinds: {
        fisica: "Cédula física (personal ID)",
        juridica: "Cédula jurídica (company ID)",
        dimex: "DIMEX (resident ID)",
        nite: "NITE (tax ID for non-residents)",
      },
      number: "ID number",
      numberHint: "With or without dashes, as you prefer.",
      name: "Name or company name",
      nameHint: "Exactly as registered with Hacienda.",
      email: "Email for the invoice",
      emailHint: "If you leave it empty, the invoice is available on your order.",
      freeLegend: "Electronic invoices",
      freeBody:
        "This order has free delivery, so Yuntera charges you nothing it needs to invoice. Each seller invoices their own products with their own electronic invoicing system.",
    },
    confirm: (total) => `Confirm order for ${total}`,
    confirming: "Confirming your order…",
    terms:
      "By confirming, you accept the terms and conditions. You can return your purchase up to 8\u00a0working days after you receive it, with no explanation needed, and we refund you by the same payment method.",
    summary: {
      title: "Order summary",
      line: (quantity, title) => `${quantity} × ${title}`,
      unnamed: "Product not available",
      items: "Products",
      itemsCount: (units) => `Products (${units})`,
      shipping: "Delivery",
      free: "Free",
      total: "Total to pay",
      tax: (amount) => `Final price in colones. Includes ${amount} of VAT.`,
      arrivesIn: (day, district) => `Arrives on ${day} in ${district}.`,
      editCart: "Edit cart",
    },
  },
  actions: {
    chooseAddress: "Please choose the delivery address.",
    choosePayment: "Please choose how you would like to pay.",
    pageExpired: "The checkout page expired. Please reload it and try again.",
    cartEmpty: "Your cart is empty.",
    problem: {
      someProduct: "a product in your cart",
      quoted: (title) => `“${title}”`,
      ofShop: (seller) => ` from ${seller}`,
      noneLeft: (name, shop) => `${name}${shop} has no units left`,
      offSale: (name, shop) => `${name}${shop} is no longer on sale`,
      fewLeft: (name, shop, left, _count) => `${name}${shop} has only ${left} left`,
      gone: (list) =>
        `We could not confirm the order: ${list}. Go back to the cart: if another shop sells it, you can switch to that offer; if not, remove it.`,
      quantity: (list) =>
        `We could not confirm the order: ${list}. Go back to the cart and change the quantity.`,
    },
    invoice: {
      kind: "Please choose the type of ID for the invoice.",
      number: "Please enter the ID number for the invoice.",
      nameLong: "The name for the invoice can be up to 100 characters.",
      nameShort: "Please enter the name or company name for the invoice.",
      email: "Please check the email for the invoice; it should look like name@domain.com.",
      mismatch:
        "That number does not match the type of ID you chose. A cédula física has 9 digits (for example 1-0987-0654); a cédula jurídica, 10 (for example 3-101-123456).",
    },
  },
};
