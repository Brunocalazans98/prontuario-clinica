import { Suspense } from "react";
import Link from "next/link";
import { sair } from "./acoes";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b border-borda bg-superficie">
        <nav className="mx-auto flex max-w-4xl items-center justify-between p-4">
          <Link href="/pacientes" className="text-lg font-semibold">
            Prontuário
          </Link>
          <form action={sair}>
            <button className="text-sm text-suave underline">Sair</button>
          </form>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 p-4">
        {/* Todas as telas são privadas e carregadas na hora, nunca pré-geradas. */}
        <Suspense fallback={<p className="text-suave">Carregando...</p>}>{children}</Suspense>
      </main>
    </>
  );
}
