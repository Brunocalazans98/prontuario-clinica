"use client";

import { useState } from "react";

export type FotoComUrl = {
  id: string;
  url: string;
  body_region: string;
  caption: string | null;
  data: string;
};

export function Galeria({ fotos }: { fotos: FotoComUrl[] }) {
  const [selecionadas, setSelecionadas] = useState<string[]>([]);

  function alternar(id: string) {
    setSelecionadas((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s.slice(-1), id],
    );
  }

  const comparar = selecionadas
    .map((id) => fotos.find((f) => f.id === id))
    .filter((f): f is FotoComUrl => Boolean(f));

  const porRegiao = fotos.reduce<Record<string, FotoComUrl[]>>((acc, f) => {
    (acc[f.body_region] ??= []).push(f);
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-6">
      {comparar.length === 2 && (
        <section className="cartao flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Comparação</h2>
            <button className="text-sm text-suave underline" onClick={() => setSelecionadas([])}>
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {comparar.map((f) => (
              <figure key={f.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={`${f.body_region} em ${f.data}`} className="w-full rounded-tema object-contain" />
                <figcaption className="mt-1 text-sm text-suave">
                  {f.data} · {f.body_region}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {fotos.length > 1 && comparar.length < 2 && (
        <p className="text-sm text-suave">Toque em duas fotos para comparar lado a lado.</p>
      )}

      {Object.entries(porRegiao).map(([regiao, lista]) => (
        <section key={regiao} className="flex flex-col gap-2">
          <h2 className="font-semibold">{regiao}</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {lista.map((f) => (
              <button
                key={f.id}
                onClick={() => alternar(f.id)}
                className={`overflow-hidden rounded-tema border-2 text-left ${
                  selecionadas.includes(f.id) ? "border-primaria" : "border-transparent"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={`${regiao} em ${f.data}`} className="aspect-square w-full object-cover" loading="lazy" />
                <span className="block p-1 text-xs text-suave">
                  {f.data}
                  {f.caption ? ` · ${f.caption}` : ""}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
