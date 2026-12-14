import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { idade, registrarAcesso } from "@/lib/dados";
import { Abas } from "@/components/abas";

export default async function PacienteLayout({
  children,
  params,
}: LayoutProps<"/pacientes/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("patients")
    .select("id, full_name, birth_date, phototype")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();

  await registrarAcesso(supabase, { action: "ver", entity: "paciente", entity_id: id, patient_id: id });

  const anos = idade(p.birth_date);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{p.full_name}</h1>
        <p className="text-suave">
          {[anos != null ? `${anos} anos` : null, p.phototype ? `Fototipo ${["I", "II", "III", "IV", "V", "VI"][p.phototype - 1]}` : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <Abas base={`/pacientes/${id}`} />
      {children}
    </div>
  );
}
