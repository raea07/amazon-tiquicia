import { carretaButtonClass, StateBlock } from "@yuntera/ui";
import Link from "@/components/shell/link";

/**
 * The not-found answer of an order or a document of the shopper (T14,
 * `avisos.html`): the `!` disc, what was not found as the h1, one sentence,
 * and the way to the shopper's orders. The same answer whether it does not
 * exist or belongs to someone else, so nothing tells that another shopper's
 * order exists.
 */
export function OrderNotFoundView({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action: string;
}) {
  return (
    <div className="shell max-w-160 py-12" data-testid="order-not-found">
      <StateBlock
        picture="error"
        headingLevel={1}
        title={title}
        actions={
          <Link href="/pedidos" className={carretaButtonClass({ kind: "primary" })}>
            {action}
          </Link>
        }
      >
        {body}
      </StateBlock>
    </div>
  );
}
