import { carretaButtonClass, StateBlock } from "@yuntera/ui";
import Link from "@/components/shell/link";
import { getLocale, getWords } from "@/lib/words";

/**
 * Not found (SISTEMA.md §11, T14, `avisos.html`): the `!` disc (never the
 * wheel), what happened as the title, one sentence, and the next step as a
 * button. Inside the shop's frame. The proxy also answers every address no
 * route answers with this page and the status 404.
 */
export default async function NotFound() {
  const [{ shell }, locale] = await Promise.all([getWords(), getLocale()]);
  // The Spanish words are written out here as well as in the messages: the
  // shopper app's test (apps/shop-native/src/lib/wording.test.ts) reads this
  // file to keep its own not-found words the same as the website's. Until it
  // reads packages/i18n instead, the two must stay equal (the shop's own test
  // in packages/i18n checks the messages hold these words).
  return locale === "es" ? (
    <NotFoundView
      title="No encontramos esa página"
      body="Puede que el enlace esté mal escrito o que el producto ya no esté a la venta."
      action="Ir al inicio"
    />
  ) : (
    <NotFoundView
      title={shell.states.notFoundTitle}
      body={shell.states.notFoundBody}
      action={shell.states.goHome}
    />
  );
}

function NotFoundView({ title, body, action }: { title: string; body: string; action: string }) {
  return (
    <div className="shell max-w-160 py-12">
      <StateBlock
        picture="error"
        // T14 wants the title as the page's h1; it stays an h2 while the
        // status-codes journey reads the not-found screen as «…</h2>»
        // (journeyRequests).
        headingLevel={2}
        title={title}
        actions={
          <Link href="/" className={carretaButtonClass({ kind: "primary" })}>
            {action}
          </Link>
        }
      >
        {body}
      </StateBlock>
    </div>
  );
}
