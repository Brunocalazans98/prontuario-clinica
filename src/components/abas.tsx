"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Abas({ base }: { base: string }) {
  const path = usePathname();
  const abas = [
    { href: base, nome: "Evolução" },
    { href: `${base}/anamnese`, nome: "Anamnese" },
    { href: `${base}/fotos`, nome: "Fotos" },
    { href: `${base}/cadastro`, nome: "Cadastro" },
  ];
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-borda">
      {abas.map((a) => {
        const ativa = path === a.href;
        return (
          <Link
            key={a.href}
            href={a.href}
            className={`whitespace-nowrap border-b-2 px-3 py-2 ${
              ativa ? "border-primaria font-medium" : "border-transparent text-suave"
            }`}
          >
            {a.nome}
          </Link>
        );
      })}
    </nav>
  );
}
