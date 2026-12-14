import { createClient } from "@/lib/supabase/server";
import { dataBR, type Consentimento, type Paciente } from "@/lib/dados";
import { registrarConsentimento } from "../../../acoes";
import { FormCadastro } from "./form";

const TIPOS: { kind: Consentimento["kind"]; nome: string }[] = [
  { kind: "lgpd", nome: "Tratamento de dados (LGPD)" },
  { kind: "imagem_clinica", nome: "Fotos para uso clínico" },
  { kind: "imagem_divulgacao", nome: "Fotos para divulgação" },
];

export default async function CadastroPage({ params }: PageProps<"/pacientes/[id]/cadastro">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: p }, { data: consents }] = await Promise.all([
    supabase.from("patients").select("*").eq("id", id).single(),
    supabase
      .from("consents")
      .select("kind, granted, recorded_at")
      .eq("patient_id", id)
      .order("recorded_at", { ascending: false }),
  ]);
  const lista = (consents ?? []) as Consentimento[];
  const atual = (k: Consentimento["kind"]) => lista.find((c) => c.kind === k);

  return (
    <div className="flex flex-col gap-6">
      <section className="cartao flex flex-col gap-3">
        <h2 className="font-semibold">Consentimentos</h2>
        {TIPOS.map((t) => {
          const c = atual(t.kind);
          return (
            <form
              key={t.kind}
              action={registrarConsentimento.bind(null, id)}
              className="flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <p>{t.nome}</p>
                <p className="text-sm text-suave">
                  {c ? `${c.granted ? "Autorizado" : "Não autorizado"} em ${dataBR(c.recorded_at, true)}` : "Não registrado"}
                </p>
              </div>
              <input type="hidden" name="kind" value={t.kind} />
              <input type="hidden" name="granted" value={c?.granted ? "false" : "true"} />
              <button className="botao-secundario text-sm">
                {c?.granted ? "Registrar revogação" : "Registrar autorização"}
              </button>
            </form>
          );
        })}
      </section>
      <FormCadastro p={p as Paciente} />
    </div>
  );
}
