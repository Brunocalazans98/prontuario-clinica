import { createClient } from "@/lib/supabase/server";
import { dataBR, type Evolucao } from "@/lib/dados";
import { FormEvolucao } from "./form-evolucao";
import { BotaoAdendo } from "./adendo";

const ROTULOS: [keyof Evolucao, string][] = [
  ["subjective", "S"],
  ["objective", "O"],
  ["assessment", "A"],
  ["plan", "P"],
];

function Conteudo({ e }: { e: Evolucao }) {
  return (
    <dl className="flex flex-col gap-2">
      {ROTULOS.filter(([k]) => e[k]).map(([k, r]) => (
        <div key={k} className="flex gap-3">
          <dt className="w-4 shrink-0 font-semibold text-suave">{r}</dt>
          <dd className="whitespace-pre-wrap">{e[k]}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function EvolucaoPage({ params }: PageProps<"/pacientes/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("evolutions")
    .select("id, visit_date, subjective, objective, assessment, plan, addendum_of, created_at")
    .eq("patient_id", id)
    .order("visit_date", { ascending: false })
    .order("created_at", { ascending: false });
  const todas = (data ?? []) as Evolucao[];
  const principais = todas.filter((e) => !e.addendum_of);
  const adendos = (eid: string) =>
    todas.filter((e) => e.addendum_of === eid).sort((a, b) => a.created_at.localeCompare(b.created_at));

  return (
    <div className="flex flex-col gap-6">
      <details className="cartao" open={principais.length === 0}>
        <summary className="cursor-pointer font-medium">Nova evolução</summary>
        <div className="mt-4">
          <FormEvolucao patientId={id} />
        </div>
      </details>

      <ol className="flex flex-col gap-4">
        {principais.map((e) => (
          <li key={e.id} className="cartao flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-semibold">Consulta de {dataBR(e.visit_date)}</h2>
              <span className="text-xs text-suave">registrado em {dataBR(e.created_at, true)}</span>
            </div>
            <Conteudo e={e} />
            {adendos(e.id).map((a) => (
              <div key={a.id} className="border-l-2 border-primaria pl-3">
                <p className="mb-1 text-xs text-suave">Adendo em {dataBR(a.created_at, true)}</p>
                <Conteudo e={a} />
              </div>
            ))}
            <BotaoAdendo patientId={id} evolucaoId={e.id} />
          </li>
        ))}
        {principais.length === 0 && <p className="text-suave">Nenhuma evolução registrada.</p>}
      </ol>
    </div>
  );
}
