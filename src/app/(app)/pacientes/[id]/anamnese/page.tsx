import { createClient } from "@/lib/supabase/server";
import { dataBR, type Anamnese } from "@/lib/dados";
import { FormAnamnese } from "./form";
import { CAMPOS_ANAMNESE } from "@/lib/campos-anamnese";

export default async function AnamnesePage({ params }: PageProps<"/pacientes/[id]/anamnese">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("anamneses")
    .select("*")
    .eq("patient_id", id)
    .order("created_at", { ascending: false });
  const versoes = (data ?? []) as Anamnese[];
  const atual = versoes[0] ?? null;

  return (
    <div className="flex flex-col gap-6">
      {atual && (
        <p className="text-sm text-suave">Versão atual de {dataBR(atual.created_at, true)}</p>
      )}
      <FormAnamnese patientId={id} atual={atual} />

      {versoes.length > 1 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Versões anteriores</h2>
          {versoes.slice(1).map((v) => (
            <details key={v.id} className="cartao">
              <summary className="cursor-pointer">{dataBR(v.created_at, true)}</summary>
              <dl className="mt-3 flex flex-col gap-2">
                {CAMPOS_ANAMNESE.filter((c) => v[c.nome]).map((c) => (
                  <div key={c.nome}>
                    <dt className="text-sm text-suave">{c.rotulo}</dt>
                    <dd className="whitespace-pre-wrap">{v[c.nome]}</dd>
                  </div>
                ))}
              </dl>
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
