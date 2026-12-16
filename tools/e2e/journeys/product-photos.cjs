// Product-photos journey: a seller adds photos to a new listing (and is refused a file
// that is too large, an SVG and a text file renamed to .jpg), the files are not publicly
// retrievable while they wait, staff publish the listing and its photos, and the shop
// shows them with their alternative text. Then the seller changes the photos of the
// published listing: the shop keeps the approved set until staff approve, staff reject one
// new photo with a reason the seller reads, and another seller can touch none of it.
// A client that skips the browser's checks is played from Node with the seller's own
// session: the storage service refuses what is too large or not an allowed type, an
// upload address that could later replace the file, and a link to a waiting file; a text
// file declared as a JPEG is caught before it is published; three different pictures
// uploaded as one photo's sizes reach the shop only as the one staff looked at. Finally
// staff take down a photo that is already in the shop.
//
// A journey drives the real apps in a real browser against a freshly seeded
// database. It fails when a step does not arrive where it should, when the
// browser logs an error, or when any response is a 5xx.

const { chromium } = require("playwright");
const web = require("../lib/web.cjs");
const seller = require("../lib/seller.cjs");
const ops = require("../lib/ops.cjs");
const { word } = require("../lib/words.cjs");
const kit = require("../lib/kit.cjs");
const SHOTS = process.env.E2E_SHOTS || require("node:os").tmpdir();
const WEB = web.BASE;
const SELLER = seller.BASE;
const API = process.env.API_URL || "http://127.0.0.1:54321";
const KEY = process.env.API_KEY || "sb_publishable_local_development_only";
const log = (...a) => console.log(...a);

const TITLE = "Cafetera de goteo Nimbo 12 tazas con jarra de vidrio";
const SLUG = "/p/cafetera-de-goteo-nimbo-12-tazas-con-jarra-de-vidrio";
const ALT_1 = "Cafetera Nimbo vista de frente con la jarra puesta";
const ALT_2 = "Jarra de vidrio de la cafetera servida en una taza";
const ALT_3 = "Panel de botones de la cafetera de cerca";
const ALT_4 = "Cafetera junto a una caja de otra marca";
const ALT_MIX = "Cafetera vista desde arriba con la tapa abierta";
const TAKE_DOWN = "La foto muestra el número de teléfono de una persona.";
const REASON = "Se ve la caja de otra marca junto al producto; tómela sin ella.";

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const check = (condition, message) => {
    if (!condition) errors.push(message);
  };
  const watch = (page) => {
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`console: ${m.text().slice(0, 200)}`);
    });
    page.on("pageerror", (e) => errors.push(`pageerror: ${String(e).slice(0, 200)}`));
    page.on("response", (r) => {
      if (r.status() >= 500) errors.push(`HTTP ${r.status()} ${r.url()}`);
    });
  };
  const overflow = (page) => kit.overflowPx(page);
  // The session the apps keep in their cookie, for playing a client of our own.
  const tokenOf = async (context) => {
    const cookie = (await context.cookies()).find((c) => /^sb-.*-auth-token$/.test(c.name));
    const json = Buffer.from(cookie.value.replace(/^base64-/, ""), "base64url").toString("utf8");
    return JSON.parse(json).access_token;
  };
  const rpc = async (token, fn, args) => {
    const response = await fetch(`${API}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: {
        apikey: KEY,
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(args),
    });
    const body = await response.text();
    return { status: response.status, body: body ? JSON.parse(body) : null };
  };
  const storage = async (method, path, { token, body, type, headers = {} } = {}) => {
    const response = await fetch(`${API}/storage/v1${path}`, {
      method,
      headers: {
        apikey: KEY,
        authorization: `Bearer ${token ?? KEY}`,
        ...(type ? { "content-type": type } : {}),
        ...headers,
      },
      body,
    });
    const raw = await response.text();
    let json = null;
    try {
      json = JSON.parse(raw);
    } catch {}
    return { status: response.status, json, bytes: raw.length };
  };

  // Pictures to upload, drawn by the browser itself: real JPEGs of a phone-like size.
  const painter = await (await browser.newContext()).newPage();
  const picture = (hue, width, height) =>
    painter
      .evaluate(
        ({ hue, width, height }) => {
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const g = canvas.getContext("2d");
          g.fillStyle = `hsl(${hue} 60% 55%)`;
          g.fillRect(0, 0, width, height);
          g.fillStyle = `hsl(${(hue + 180) % 360} 70% 35%)`;
          g.beginPath();
          g.arc(width / 2, height / 2, Math.min(width, height) / 3, 0, Math.PI * 2);
          g.fill();
          return canvas.toDataURL("image/jpeg", 0.92).split(",")[1];
        },
        { hue, width, height },
      )
      .then((b64) => Buffer.from(b64, "base64"));
  const photo1 = await picture(20, 2400, 1800);
  const photo2 = await picture(140, 1800, 2400);
  const photo3 = await picture(220, 2000, 2000);
  const photo4 = await picture(300, 1600, 1200);
  // One flat colour each, to tell later which file the shop serves.
  const flat = (colour, width, height) =>
    painter
      .evaluate(
        ({ colour, width, height }) => {
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const g = canvas.getContext("2d");
          g.fillStyle = colour;
          g.fillRect(0, 0, width, height);
          return canvas.toDataURL("image/jpeg", 0.92).split(",")[1];
        },
        { colour, width, height },
      )
      .then((b64) => Buffer.from(b64, "base64"));
  const red400 = await flat("#e00000", 400, 300);
  const red800 = await flat("#e00000", 800, 600);
  const green1600 = await flat("#00b000", 1600, 1200);
  /** The colour in the middle of a JPEG, as [r, g, b], and its pixel size. */
  const colourOf = (buffer) =>
    painter.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/jpeg;base64,${b64}`;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const g = canvas.getContext("2d");
      g.drawImage(img, 0, 0);
      const [r, gr, b] = g.getImageData(canvas.width >> 1, canvas.height >> 1, 1, 1).data;
      return { rgb: [r, gr, b], width: img.naturalWidth, height: img.naturalHeight };
    }, buffer.toString("base64"));
  const jpeg = (name, buffer) => ({ name, mimeType: "image/jpeg", buffer });

  const sellerContext = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    locale: "es-CR",
  });
  const vendor = await sellerContext.newPage();
  watch(vendor);
  const staffContext = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    locale: "es-CR",
  });
  const staff = await staffContext.newPage();
  watch(staff);
  let shopper;
  const openShop = async (path, viewport = { width: 1280, height: 900 }) => {
    await shopper?.context().close();
    shopper = await (await browser.newContext({ locale: "es-CR", viewport })).newPage();
    watch(shopper);
    await web.open(shopper, path);
    return shopper;
  };

  // 1. A new listing with two photos, as a draft
  await seller.signInHome(vendor, "vendedor@yuntera.example");
  await seller.chooseShop(vendor, "TecnoCasa");
  await seller.open(vendor, "/productos/nuevo");
  await seller.fillListingBasics(vendor, {
    title: TITLE,
    group: "Hogar",
    bullets: "12 tazas\nJarra de vidrio",
    price: "25 000",
    weight: "1800",
    length: "30",
    width: "20",
    height: "35",
  });

  // Three files that are not photos it can use, and two that are.
  await seller.choosePhotos(vendor, [
    {
      name: "enorme.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.concat([photo1.subarray(0, 4), Buffer.alloc(26 * 1024 * 1024)]),
    },
    {
      name: "logo.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      ),
    },
    {
      name: "notas.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("Esto es texto, no una foto."),
    },
  ]);
  const refused = await seller.refusedPhotos(vendor);
  log("refused files:", refused);
  check(
    refused.includes("enorme.jpg") && refused.includes("25 MB"),
    "a file that is too large was not refused",
  );
  check(refused.includes("logo.svg") && refused.includes("SVG"), "an SVG was not refused");
  check(
    refused.includes("notas.jpg") && refused.includes("no es una foto"),
    "a text file renamed to .jpg was not refused",
  );
  check((await seller.queuedCount(vendor)) === 0, "a refused file was queued");

  await seller.choosePhotos(vendor, [
    jpeg("cafetera-frente.jpg", photo1),
    jpeg("cafetera-jarra.jpg", photo2),
  ]);
  log("queued:", await seller.waitForQueued(vendor, 2));
  // Text is required before anything is sent.
  log("without text:", await seller.saveDraftRefused(vendor));
  await seller.typeQueuedAlt(vendor, 1, ALT_1);
  await seller.typeQueuedAlt(vendor, 2, ALT_2);
  await vendor.screenshot({ path: `${SHOTS}/pp1-new-listing-photos.png`, fullPage: true });
  log("after saving:", await seller.saveDraft(vendor));

  // 2. The draft's edit page: two photos waiting, in order, then sent to review
  await seller.openEdit(vendor, TITLE);
  const editUrl = vendor.url();
  const productId = new URL(editUrl).pathname.split("/").pop();
  const photoCount = await seller.photoCount(vendor);
  check(photoCount === 2, `the draft has ${photoCount} photos, not 2`);
  const firstPhoto = await seller.photoAt(vendor, 0);
  log("photo 1:", firstPhoto.text);
  check(firstPhoto.alt === ALT_1, "the first photo is not the first one chosen");
  check(firstPhoto.text.includes("Se revisa con el producto"), "draft photo state not shown");
  // Waiting photos are shown through the seller centre's own address, under the
  // seller's session; sellers cannot sign links to them. The preview is fetched
  // from storage by the seller centre, which on a hosted deployment can take a
  // few seconds; the helper waits for it rather than reading it once.
  const preview = await seller.firstPhotoPreview(vendor);
  const previewSrc = preview.src;
  check(previewSrc?.startsWith("/fotos/"), `preview is not the seller centre's: ${previewSrc}`);
  check(preview.loads, "the seller cannot see the waiting photo");
  const viaVisitor = await fetch(SELLER + previewSrc);
  check(viaVisitor.status === 404, `a visitor opened the preview: ${viaVisitor.status}`);
  await vendor.screenshot({ path: `${SHOTS}/pp2-draft-photos.png`, fullPage: true });

  // The waiting files are not retrievable by anyone who only knows where they are.
  const waitingPath = decodeURIComponent(previewSrc.replace(/^\/fotos\//, ""));
  const sizes = ["400", "800", "1600"];
  for (const size of sizes) {
    const path = waitingPath.replace(/\/400\.jpg$/, `/${size}.jpg`);
    const pub = await storage("GET", `/object/public/product-photos-pending/${path}`);
    const approvedBucket = await storage("GET", `/object/public/product-photos/${path}`);
    const anonymous = await storage("GET", `/object/product-photos-pending/${path}`);
    const signed = await storage("POST", `/object/sign/product-photos-pending/${path}`, {
      type: "application/json",
      body: JSON.stringify({ expiresIn: 60 }),
    });
    check(
      pub.json?.code === "NoSuchBucket",
      `waiting ${size} public address answered ${pub.status} ${pub.json?.code}`,
    );
    check(approvedBucket.json?.code === "NoSuchKey", `waiting ${size} is in the public bucket`);
    check(anonymous.json?.code === "NoSuchKey", `waiting ${size} downloadable by a visitor`);
    check(!signed.json?.signedURL, `a visitor could sign a link to waiting ${size}`);
  }
  log("waiting files: public address", "NoSuchBucket", "| visitor download", "NoSuchKey");

  // A client that skips the browser: the storage service and the server still decide.
  const sellerToken = await tokenOf(sellerContext);
  // Not even the owner can make a link anyone could open, for a minute or for ten years.
  for (const expiresIn of [60, 315360000]) {
    const own = await storage("POST", `/object/sign/product-photos-pending/${waitingPath}`, {
      token: sellerToken,
      type: "application/json",
      body: JSON.stringify({ expiresIn }),
    });
    check(!own.json?.signedURL, `the seller signed a ${expiresIn} s link to a waiting photo`);
  }
  // But downloading it with their own session works (that is what the preview does).
  const ownDownload = await storage("GET", `/object/product-photos-pending/${waitingPath}`, {
    token: sellerToken,
  });
  check(
    ownDownload.status === 200,
    `the seller cannot download their photo: ${ownDownload.status}`,
  );
  const reserved = await rpc(sellerToken, "seller_reserve_photo", { p_product_id: productId });
  check(reserved.status === 200, `reserve answered ${reserved.status}`);
  const files = reserved.body.files;
  const signUpload = async (path) =>
    (
      await storage("POST", `/object/upload/sign/product-photos-pending/${path}`, {
        token: sellerToken,
        type: "application/json",
        body: "{}",
      })
    ).json;
  // An upload address that may replace the file later is refused when it is asked for.
  const upsert = await storage(
    "POST",
    `/object/upload/sign/product-photos-pending/${files[0].path}`,
    {
      token: sellerToken,
      type: "application/json",
      body: "{}",
      headers: { "x-upsert": "true" },
    },
  );
  check(upsert.json?.code === "AccessDenied", `an upsert address answered ${upsert.json?.code}`);
  const big = await signUpload(files[0].path);
  const tooLarge = await storage(
    "PUT",
    `/object/upload/sign/product-photos-pending/${files[0].path}?token=${big.token}`,
    {
      type: "image/jpeg",
      body: Buffer.concat([photo1.subarray(0, 4), Buffer.alloc(3 * 1024 * 1024)]),
    },
  );
  check(tooLarge.json?.code === "EntityTooLarge", `3 MB upload answered ${tooLarge.json?.code}`);
  const svg = await storage(
    "PUT",
    `/object/upload/sign/product-photos-pending/${files[0].path}?token=${big.token}`,
    {
      type: "image/svg+xml",
      body: "<svg xmlns='http://www.w3.org/2000/svg'/>",
    },
  );
  check(svg.json?.code === "InvalidMimeType", `SVG upload answered ${svg.json?.code}`);
  const otherPath = await storage(
    "PUT",
    `/object/upload/sign/product-photos-pending/${files[1].path}?token=${big.token}`,
    {
      type: "image/jpeg",
      body: photo1,
    },
  );
  check(
    otherPath.json?.code === "InvalidSignature",
    `upload to another path answered ${otherPath.json?.code}`,
  );
  log("hostile uploads:", tooLarge.json?.code, svg.json?.code, otherPath.json?.code);
  // Text declared as a JPEG: storage cannot tell, so it is accepted there...
  for (const file of files) {
    const signed = file === files[0] ? big : await signUpload(file.path);
    const put = await storage(
      "PUT",
      `/object/upload/sign/product-photos-pending/${file.path}?token=${signed.token}`,
      {
        type: "image/jpeg",
        body: Buffer.from("texto que dice ser una foto"),
      },
    );
    check(put.status === 200, `text-as-jpeg upload answered ${put.status}`);
  }
  // ...and finishing it directly (not through the seller centre, which reads the bytes) works too,
  // so it reaches review: the console must catch it before it is published.
  const finished = await rpc(sellerToken, "seller_finish_photo", {
    p_photo_id: reserved.body.photo_id,
    p_alt: "Foto falsa enviada sin el navegador",
    p_width: 1600,
    p_height: 1200,
  });
  check(finished.body?.state === "pending", `fake photo finish: ${JSON.stringify(finished.body)}`);

  await vendor.reload({ waitUntil: "networkidle" });
  await seller.sendDraftForReview(vendor);
  log("sent:", await seller.editStatus(vendor));

  // 3. Staff publish the listing: the photos are approved with it, the fake one is refused
  await ops.signInHome(staff, "central@yuntera.example");
  await ops.open(staff, "/catalogo");
  const card = await ops.newListingPhotos(staff, TITLE);
  check(card.count === 3, `staff see ${card.count} photos, not 3`);
  check(card.firstLoaded, "staff cannot see the first waiting photo");
  log("staff see:", card.text.slice(0, 220));
  await staff.screenshot({ path: `${SHOTS}/pp3-staff-new-listing.png`, fullPage: true });
  // Once published the listing leaves the queue (and its message with it).
  await ops.publishListing(staff, TITLE);
  log("published: the listing left the queue");

  // 4. The shop shows both photos, in order, with their text, from the public bucket
  let shop = await openShop(SLUG);
  let shown = await web.galleryPhotos(shop);
  log(
    "shop gallery:",
    shown.map((p) => `${p.alt} [${p.loaded ? "ok" : "not loaded"}]`).join(" | "),
  );
  check(shown.length === 2, `the shop shows ${shown.length} photos, not 2`);
  check(
    shown[0]?.alt === ALT_1 && shown[1]?.alt === ALT_2,
    "the shop's photos or their text are wrong",
  );
  check(
    shown.every((p) => p.loaded),
    "a photo did not load",
  );
  check(
    shown.every((p) => p.src.includes("/storage/v1/object/public/product-photos/")),
    "a photo is not from the public bucket",
  );
  check(shown[0]?.srcset.includes("400w") && shown[0]?.srcset.includes("1600w"), "no srcset");
  check(shown[0]?.fetchpriority === "high", "first photo is not prioritised");
  check(shown[1]?.loading === "lazy", "second photo is not lazy");
  // keyboard: arrow right moves to the second photo
  await web.nextPhotoByKeyboard(shop);
  await web.waitForGalleryAt(shop, web.catalogueWords.product.gallery.counter(2, 2));
  await web.showPhoto(shop, 1);
  await web.waitForGalleryAt(shop, web.catalogueWords.product.gallery.counter(1, 2));
  // the fake photo's file never reached the public bucket
  const fakePath = files[0].path;
  check(
    (await storage("GET", `/object/public/product-photos/${fakePath}`)).json?.code === "NoSuchKey",
    "the fake photo is public",
  );

  // On a phone: right-sized photo, nothing moves sideways, and the search shows the thumbnail.
  shop = await openShop(SLUG, { width: 390, height: 844 });
  shown = await web.galleryPhotos(shop);
  log("phone picks:", shown[0]?.src.split("/").pop(), "| sideways:", await overflow(shop));
  check(
    !shown[0]?.src.endsWith("/1600.jpg") || (await shop.evaluate(() => devicePixelRatio)) > 2,
    "a phone downloads the largest copy",
  );
  check((await overflow(shop)) <= 0, "the product page scrolls sideways at 390 px");
  await shop.screenshot({ path: `${SHOTS}/pp4-shop-gallery-390.png`, fullPage: true });
  shop = await openShop(`/buscar?q=${encodeURIComponent("cafetera nimbo jarra")}`, {
    width: 390,
    height: 844,
  });
  const thumbSrc = await web.resultPictureSrc(shop, "Cafetera de goteo Nimbo");
  log("search thumbnail:", thumbSrc.split("/").slice(-2).join("/"));
  check(thumbSrc.includes("/storage/v1/object/public/product-photos/"), "search shows no photo");

  // 5. The seller sees the rejected fake with its reason, then changes the published photos
  await vendor.goto(editUrl, { waitUntil: "networkidle" });
  const rejected = await seller.rejectedPhotoTexts(vendor);
  check(rejected.length === 1, "the rejected photo is not shown to the seller");
  log("rejected:", rejected[0]);
  check(
    (rejected[0] ?? "").includes("no es una imagen que podamos abrir"),
    "the rejection has no reason",
  );
  await seller.dismissRejectedPhoto(vendor);

  const approvedNow = await seller.photoAt(vendor, 0);
  const approvedBefore = approvedNow.id;
  check(
    approvedNow.text.includes(word("product_photos", "approved", { viewer: "seller" })),
    "the approved photo state is not shown",
  );
  await seller.choosePhotos(vendor, [
    jpeg("cafetera-botones.jpg", photo3),
    jpeg("cafetera-caja.jpg", photo4),
  ]);
  await seller.waitForQueued(vendor, 2);
  // The same file again is not queued twice.
  await seller.choosePhotos(vendor, [jpeg("cafetera-botones.jpg", photo3)]);
  await seller.waitForAlreadyQueued(vendor);
  check((await seller.queuedCount(vendor)) === 2, "the same file was queued twice");
  await seller.typeQueuedAlt(vendor, 1, ALT_3);
  await seller.typeQueuedAlt(vendor, 2, ALT_4);
  await seller.uploadQueued(vendor, 2, 4);
  check(
    (await seller.photoAt(vendor, 2)).text.includes(
      word("product_photos", "pending", { viewer: "seller" }),
    ),
    "a new photo of a published listing is not waiting",
  );
  // Text typed but not saved on another photo survives removing one.
  const UNSAVED = "Texto escrito y todavía sin guardar";
  await seller.typePhotoAlt(vendor, 2, UNSAVED);
  await seller.removePhotoAt(vendor, 1);
  const kept = await seller.photoAltTyped(vendor, 1);
  check(kept === UNSAVED, `unsaved text was lost when a photo was removed: ${kept}`);
  await seller.undoPhotoChanges(vendor);
  check(
    (await seller.photoAltTyped(vendor, 1)) === ALT_2,
    "undo did not bring back the saved text",
  );

  // A client that uploads three different pictures as one photo's sizes: red as the
  // small ones, green as the largest, which is the one staff are shown.
  const mixed = await rpc(sellerToken, "seller_reserve_photo", { p_product_id: productId });
  check(mixed.status === 200, `reserve answered ${mixed.status}`);
  for (const [file, bytes] of mixed.body.files.map((f) => [
    f,
    { 400: red400, 800: red800, 1600: green1600 }[f.size],
  ])) {
    const signed = await signUpload(file.path);
    const put = await storage(
      "PUT",
      `/object/upload/sign/product-photos-pending/${file.path}?token=${signed.token}`,
      { type: "image/jpeg", body: bytes },
    );
    check(put.status === 200, `mixed upload ${file.size} answered ${put.status}`);
  }
  const mixedDone = await rpc(sellerToken, "seller_finish_photo", {
    p_photo_id: mixed.body.photo_id,
    p_alt: ALT_MIX,
    p_width: 1600,
    p_height: 1200,
  });
  check(mixedDone.body?.state === "pending", `mixed finish: ${JSON.stringify(mixedDone.body)}`);
  await vendor.reload({ waitUntil: "networkidle" });
  log("seller after the change:", (await seller.photosSection(vendor)).slice(0, 300));
  await vendor.setViewportSize({ width: 390, height: 844 });
  await vendor.screenshot({ path: `${SHOTS}/pp5-seller-photos-390.png`, fullPage: true });
  check((await overflow(vendor)) <= 0, "the seller's photo page scrolls sideways at 390 px");
  await vendor.setViewportSize({ width: 1280, height: 900 });

  // The shop still shows the approved two.
  shop = await openShop(SLUG);
  shown = await web.galleryPhotos(shop);
  log("shop while the change waits:", shown.map((p) => p.alt).join(" | "));
  check(
    shown.length === 2 && shown[0]?.alt === ALT_1 && shown[1]?.alt === ALT_2,
    "the shop changed before review",
  );

  // 6. Another seller can touch none of it
  const otherContext = await browser.newContext({ locale: "es-CR" });
  const other = await otherContext.newPage();
  watch(other);
  await seller.signInHome(other, "cafetal@yuntera.example");
  await other.goto(editUrl, { waitUntil: "networkidle" });
  // The page streams, so "not found" arrives as the page's content rather than its status.
  const otherSees = await seller.mainText(other);
  check(
    otherSees.includes("No encontramos esa página") && !otherSees.includes(TITLE),
    `another seller opened the edit page: ${otherSees.slice(0, 80)}`,
  );
  const otherToken = await tokenOf(otherContext);
  const theirs = await rpc(otherToken, "seller_photos", { p_product_id: productId });
  check(
    theirs.body?.message === "listing_not_found",
    `another seller read the photos: ${theirs.status}`,
  );
  const theirRemove = await rpc(otherToken, "seller_remove_photo", { p_photo_id: approvedBefore });
  check(theirRemove.body?.message === "photo_not_found", "another seller removed a photo");
  const theirReserve = await rpc(otherToken, "seller_reserve_photo", { p_product_id: productId });
  check(theirReserve.body?.message === "listing_not_found", "another seller reserved a photo");
  const theirSign = await storage(
    "POST",
    `/object/upload/sign/product-photos-pending/${files[1].path.replace(/\/[^/]+\/800\.jpg$/, "/00000000-0000-4000-8000-000000000000/400.jpg")}`,
    { token: otherToken, type: "application/json", body: "{}" },
  );
  check(
    theirSign.json?.code === "AccessDenied",
    `another seller could sign an upload: ${theirSign.json?.code}`,
  );
  const theirDelete = await storage("DELETE", "/object/product-photos", {
    token: otherToken,
    type: "application/json",
    body: JSON.stringify({
      prefixes: sizes.map((s) =>
        shown[0].src.split("/product-photos/")[1].replace(/\/\d+\.jpg$/, `/${s}.jpg`),
      ),
    }),
  });
  check(
    Array.isArray(theirDelete.json) && theirDelete.json.length === 0,
    "another seller deleted a public file",
  );
  const theirCopy = await storage("POST", "/object/copy", {
    token: otherToken,
    type: "application/json",
    body: JSON.stringify({
      bucketId: "product-photos-pending",
      sourceKey: files[1].path,
      destinationKey: files[1].path,
      destinationBucket: "product-photos",
    }),
  });
  check(
    theirCopy.json?.code === "NoSuchKey" || theirCopy.json?.code === "AccessDenied",
    `another seller copied a file: ${theirCopy.json?.code}`,
  );
  log(
    "another seller:",
    otherSees.slice(0, 30),
    theirs.body?.message,
    theirRemove.body?.message,
    theirSign.json?.code,
    theirCopy.json?.code,
  );
  await otherContext.close();

  // 7. Staff: reject the photo with the other brand's box, approve the rest
  await ops.open(staff, "/catalogo");
  const change = await ops.photoChangeText(staff, productId);
  log("change for review:", change.slice(0, 260));
  check(change.includes("Se quita"), "the removal is not shown");
  const mixedPreview = await ops.reviewedPicture(staff, productId, mixed.body.photo_id);
  check(
    mixedPreview.src.includes("/1600.jpg") && mixedPreview.width === 1600,
    `staff are not shown the largest copy: ${mixedPreview.src.split("?")[0].split("/").pop()}`,
  );
  await staff.screenshot({ path: `${SHOTS}/pp6-staff-photo-change.png`, fullPage: true });
  await ops.rejectPhoto(staff, productId, ALT_4, REASON);
  await ops.approvePhotos(staff, productId);
  log("approved: the photo change left the queue");

  // 8. The shop shows the new set: the second photo first, then the third
  shop = await openShop(SLUG);
  shown = await web.galleryPhotos(shop);
  log(
    "shop after approval:",
    shown.map((p) => `${p.alt} [${p.loaded ? "ok" : "not loaded"}]`).join(" | "),
  );
  check(
    shown.length === 3 &&
      shown[0]?.alt === ALT_2 &&
      shown[1]?.alt === ALT_3 &&
      shown[2]?.alt === ALT_MIX,
    "the shop does not show the new set",
  );
  // Every public size of the mixed photo is the green picture staff saw, resized.
  const mixedTemplate = mixed.body.files[0].path.replace(/400\.jpg$/, "");
  for (const [size, width] of [
    ["400", 400],
    ["800", 800],
    ["1600", 1600],
  ]) {
    const served = await fetch(
      `${API}/storage/v1/object/public/product-photos/${mixedTemplate}${size}.jpg`,
    );
    const bytes = Buffer.from(await served.arrayBuffer());
    const seen = served.ok ? await colourOf(bytes) : null;
    log(`public ${size}:`, served.status, seen && `${seen.width}px rgb(${seen.rgb.join(",")})`);
    check(
      seen && seen.width === width && seen.rgb[1] > 120 && seen.rgb[0] < 80,
      `the public ${size} is not the reviewed picture: ${JSON.stringify(seen)}`,
    );
  }
  check(
    shown.every((p) => p.loaded),
    "a new photo did not load",
  );
  const removedPublic = await storage("GET", `/object/public/product-photos/${waitingPath}`);
  check(
    removedPublic.json?.code === "NoSuchKey",
    `the removed photo is still served: ${removedPublic.status}`,
  );
  await shop.screenshot({ path: `${SHOTS}/pp7-shop-new-set.png`, fullPage: true });

  // 9. The seller reads why the fourth photo was refused
  await vendor.goto(editUrl, { waitUntil: "networkidle" });
  const reason = (await seller.rejectedPhotoTexts(vendor, ALT_4)).find((t) => t.includes(ALT_4));
  log("seller reads:", reason);
  check(reason?.includes(REASON), "the seller does not see the rejection reason");
  await vendor.screenshot({ path: `${SHOTS}/pp8-seller-rejected-reason.png`, fullPage: true });

  // 10. Staff take down a photo that is already in the shop
  await ops.findPhotosToTakeDown(staff, WEB + SLUG);
  const live = await ops.takedownPhotoText(staff, mixed.body.photo_id);
  check(live.includes("En la tienda"), "the photo is not shown as in the shop");
  const stillListed = await ops.takeDownPhoto(staff, mixed.body.photo_id, TAKE_DOWN);
  check(stillListed === 2, "the other photos are not listed any more");
  await staff.screenshot({ path: `${SHOTS}/pp9-staff-take-down.png`, fullPage: true });
  for (const size of sizes) {
    const gone = await storage("GET", `/object/public/product-photos/${mixedTemplate}${size}.jpg`);
    check(gone.json?.code === "NoSuchKey", `a taken-down file is still served: ${size}`);
  }
  shop = await openShop(SLUG);
  shown = await web.galleryPhotos(shop);
  log("shop after the take-down:", shown.map((p) => p.alt).join(" | "));
  check(
    shown.length === 2 && !shown.some((p) => p.alt === ALT_MIX),
    "the shop still shows the photo",
  );
  await vendor.goto(editUrl, { waitUntil: "networkidle" });
  const down = (await seller.rejectedPhotoTexts(vendor, ALT_MIX)).find((t) => t.includes(ALT_MIX));
  check(down?.includes(TAKE_DOWN), "the seller does not see why it was taken down");

  await painter.context().close();
  await browser.close();
  if (errors.length > 0) {
    console.error(`\n${errors.length} problem(s):\n- ${errors.join("\n- ")}`);
    process.exit(1);
  }
  log("\nproduct-photos journey passed");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
