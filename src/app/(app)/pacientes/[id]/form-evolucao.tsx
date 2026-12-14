"use client";

import { useActionState, useEffect, useRef } from "react";
import { registrarEvolucao } from "../../acoes";

const CAMPOS = [
  { nome: "subjective", rotulo: "Subjetivo (queixa, relato do paciente)" },
  { nome: "objective", rotulo: "Objetivo (exame dermatológico)" },
  { nome: "assessment", rotulo: "Avaliação (hipóteses, diagnóstico)" },
  { nome: "plan", rotulo: "Plano (conduta, prescrição, procedimentos, retorno)" },
];

export function FormEvolucao({
  patientId,
  addendumOf,
  aoSalvar,
}: {
  patientId: string;
  addendumOf?: string;
  aoSalvar?: () => void;
}) {
  const [estado, acao, pendente] = useActionState(
    registrarEvolucao.bind(null, patientId),
    undefined,
  );
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado && !estado.erro) {
      form.current?.reset();
      aoSalvar?.();
    }
  }, [estado, aoSalvar]);

  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  return (
    <form ref={form} action={acao} className="flex flex-col gap-3">
      {addendumOf ? (
        <input type="hidden" name="addendum_of" value={addendumOf} />
      ) : (
        <div>
          <label className="rotulo" htmlFor="visit_date">Data da consulta</label>
          <input className="campo max-w-48" id="visit_date" name="visit_date" type="date" defaultValue={hoje} />
        </div>
      )}
      {CAMPOS.map((c) => (
        <div key={c.nome}>
          <label className="rotulo" htmlFor={`${c.nome}-${addendumOf ?? "nova"}`}>{c.rotulo}</label>
          <textarea className="campo" id={`${c.nome}-${addendumOf ?? "nova"}`} name={c.nome} rows={3} />
        </div>
      ))}
      {estado?.erro && <p className="text-perigo">{estado.erro}</p>}
      <p className="text-sm text-suave">
        Depois de salvo, o registro não pode ser editado nem apagado. Correções entram como adendo.
      </p>
      <button className="botao self-start" disabled={pendente}>
        {pendente ? "Salvando..." : addendumOf ? "Salvar adendo" : "Salvar evolução"}
      </button>
    </form>
  );
}
