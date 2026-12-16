import { carretaButtonClass, StateBlock } from "@yuntera/ui";
import Link from "@/components/shell/link";
import { getWords } from "@/lib/words";

/**
 * Not found (SISTEMA.md §11, T14, `avisos.html`): the `!` disc (never the
 * wheel), what happened as the title, one sentence, and the next step as a
 * button. Inside the shop's frame. The proxy also answers every address no
 * route answers with this page and the status 404.
 */
export default async function NotFound() {
  const { shell } = await getWords();
  return (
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
        // T14: the title is the page's h1.
        headingLevel={1}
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
