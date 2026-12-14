"use client";

import { useActionState } from "react";
import { atualizarPaciente } from "../../../acoes";
import { CamposPaciente } from "@/components/campos-paciente";
import type { Paciente } from "@/lib/dados";

export function FormCadastro({ p }: { p: Paciente }) {
  const [estado, acao, pendente] = useActionState(atualizarPaciente.bind(null, p.id), undefined);
  return (
    <form action={acao} className="flex flex-col gap-4">
      <CamposPaciente p={p} />
      {estado?.erro && <p className="text-perigo">{estado.erro}</p>}
      {estado && !estado.erro && <p className="text-sm">Cadastro atualizado.</p>}
      <button className="botao self-start" disabled={pendente}>
        {pendente ? "Salvando..." : "Salvar cadastro"}
      </button>
    </form>
  );
}
