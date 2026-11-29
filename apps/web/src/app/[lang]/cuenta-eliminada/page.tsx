import { carretaButtonClass, cx, Notice, TYPE } from "@yuntera/ui";
import type { Metadata } from "next";
import Link from "@/components/shell/link";
import { getWords } from "@/lib/words";

/**
 * Shown once the account is gone (SISTEMA.md T14 «done», avisos.html
 * «Hecho»): the title, an ok notice saying what happened, what the law kept,
 * and «Ir a la tienda». Needs no session; static.
 */

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getWords();
  return { title: account.deleted.metaTitle, robots: { index: false } };
}

export default async function AccountDeletedPage() {
  const { account } = await getWords();
  const t = account.deleted;
  return (
    <div className="shell pt-6 pb-16 desk:pt-8">
      <div className="flex max-w-2xl flex-col gap-6">
        <h1 className={cx(TYPE.title, "text-(--yt-ink)")}>{t.title}</h1>
        <Notice kind="ok" announce="none">
          {t.body}
        </Notice>
        <p className={cx(TYPE.body, "text-(--yt-ink)")}>{t.again}</p>
        <div>
          <Link href="/" className={carretaButtonClass({ kind: "outline" })}>
            {t.home}
          </Link>
        </div>
      </div>
    </div>
  );
}
