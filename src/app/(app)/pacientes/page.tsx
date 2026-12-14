import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { idade, type Paciente } from "@/lib/dados";

export default async function PacientesPage({ searchParams }: PageProps<"/pacientes">) {
  const { q } = await searchParams;
  const busca = typeof q === "string" ? q.trim() : "";
  const supabase = await createClient();

  let consulta = supabase
    .from("patients")
    .select("id, full_name, birth_date, phone")
    .order("full_name")
    .limit(200);
  if (busca) consulta = consulta.ilike("full_name", `%${busca.replace(/[%_]/g, "")}%`);
  const { data: pacientes, error } = await consulta;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Pacientes</h1>
        <Link href="/pacientes/novo" className="botao">
          Novo paciente
        </Link>
      </div>

      <form className="flex gap-2">
        <input name="q" defaultValue={busca} placeholder="Buscar por nome" className="campo" />
        <button className="botao-secundario">Buscar</button>
      </form>

      {error && <p className="text-perigo">Erro ao carregar pacientes.</p>}

      <ul className="flex flex-col gap-2">
        {(pacientes as Pick<Paciente, "id" | "full_name" | "birth_date" | "phone">[] | null)?.map(
          (p) => (
            <li key={p.id}>
              <Link href={`/pacientes/${p.id}`} className="cartao flex justify-between gap-2">
                <span className="font-medium">{p.full_name}</span>
                <span className="text-sm text-suave">
                  {[idade(p.birth_date) != null ? `${idade(p.birth_date)} anos` : null, p.phone]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </Link>
            </li>
          ),
        )}
        {pacientes?.length === 0 && (
          <li className="text-suave">{busca ? "Nenhum paciente encontrado." : "Nenhum paciente ainda."}</li>
        )}
      </ul>
    </div>
  );
}
