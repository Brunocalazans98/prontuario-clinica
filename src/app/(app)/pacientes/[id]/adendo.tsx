"use client";

import { useCallback, useState } from "react";
import { FormEvolucao } from "./form-evolucao";

export function BotaoAdendo({ patientId, evolucaoId }: { patientId: string; evolucaoId: string }) {
  const [aberto, setAberto] = useState(false);
  const fechar = useCallback(() => setAberto(false), []);
  if (!aberto) {
    return (
      <button onClick={() => setAberto(true)} className="text-sm text-suave underline">
        Adicionar adendo
      </button>
    );
  }
  return (
    <div className="mt-2 border-t border-borda pt-3">
      <FormEvolucao patientId={patientId} addendumOf={evolucaoId} aoSalvar={fechar} />
    </div>
  );
}
