"use client";

import { useActionState } from "react";
import { salvarAnamnese } from "../../../acoes";
import type { Anamnese } from "@/lib/dados";
import { CAMPOS_ANAMNESE } from "@/lib/campos-anamnese";

export function FormAnamnese({ patientId, atual }: { patientId: string; atual: Anamnese | null }) {
  const [estado, acao, pendente] = useActionState(
    salvarAnamnese.bind(null, patientId),
    undefined,
  );
  return (
    <form action={acao} className="flex flex-col gap-3" key={atual?.id ?? "nova"}>
      {CAMPOS_ANAMNESE.map((c) => (
        <div key={c.nome}>
          <label className="rotulo" htmlFor={c.nome}>{c.rotulo}</label>
          <textarea className="campo" id={c.nome} name={c.nome} rows={2} defaultValue={atual?.[c.nome] ?? ""} />
        </div>
      ))}
      {estado?.erro && <p className="text-perigo">{estado.erro}</p>}
      {estado && !estado.erro && <p className="text-sm">Anamnese salva.</p>}
      <p className="text-sm text-suave">Cada salvamento cria uma nova versão. As anteriores ficam guardadas.</p>
      <button className="botao self-start" disabled={pendente}>
        {pendente ? "Salvando..." : "Salvar anamnese"}
      </button>
    </form>
  );
}
