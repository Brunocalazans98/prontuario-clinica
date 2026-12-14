"use client";

import { useActionState } from "react";
import { criarPaciente } from "../../acoes";
import { CamposPaciente } from "@/components/campos-paciente";

export function FormNovoPaciente() {
  const [estado, acao, pendente] = useActionState(criarPaciente, undefined);
  return (
    <form action={acao} className="flex flex-col gap-6">
      <CamposPaciente />
      <fieldset className="cartao flex flex-col gap-3">
        <legend className="px-1 font-medium">Consentimentos</legend>
        <label className="flex gap-2">
          <input type="checkbox" name="lgpd" required />
          <span>O paciente autorizou o tratamento dos seus dados pessoais e de saúde (LGPD). *</span>
        </label>
        <label className="flex gap-2">
          <input type="checkbox" name="imagem_clinica" />
          <span>Autorizou fotos para uso clínico no prontuário.</span>
        </label>
        <label className="flex gap-2">
          <input type="checkbox" name="imagem_divulgacao" />
          <span>Autorizou uso das fotos em divulgação (redes sociais, materiais).</span>
        </label>
      </fieldset>
      {estado?.erro && <p className="text-perigo">{estado.erro}</p>}
      <button className="botao self-start" disabled={pendente}>
        {pendente ? "Salvando..." : "Salvar paciente"}
      </button>
    </form>
  );
}
