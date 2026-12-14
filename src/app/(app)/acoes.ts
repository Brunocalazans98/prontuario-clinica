"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

function texto(form: FormData, campo: string) {
  const v = String(form.get(campo) ?? "").trim();
  return v.length ? v : null;
}

export type EstadoForm = { erro?: string } | undefined;

export async function sair() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function criarPaciente(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const supabase = await createClient();
  const nome = texto(form, "full_name");
  if (!nome) return { erro: "Informe o nome do paciente." };
  if (form.get("lgpd") !== "on") {
    return { erro: "É preciso registrar o consentimento LGPD do paciente." };
  }

  const fototipo = texto(form, "phototype");
  const { data, error } = await supabase
    .from("patients")
    .insert({
      full_name: nome,
      birth_date: texto(form, "birth_date"),
      cpf: texto(form, "cpf"),
      phone: texto(form, "phone"),
      email: texto(form, "email"),
      address: texto(form, "address"),
      phototype: fototipo ? Number(fototipo) : null,
      notes: texto(form, "notes"),
    })
    .select("id")
    .single();
  if (error) return { erro: "Não foi possível salvar o paciente." };

  const consentimentos = (["lgpd", "imagem_clinica", "imagem_divulgacao"] as const).map(
    (kind) => ({ patient_id: data.id, kind, granted: form.get(kind) === "on" }),
  );
  const c = await supabase.from("consents").insert(consentimentos);
  if (c.error) return { erro: "Paciente salvo, mas houve erro ao registrar os consentimentos." };

  redirect(`/pacientes/${data.id}`);
}

export async function atualizarPaciente(
  id: string,
  _: EstadoForm,
  form: FormData,
): Promise<EstadoForm> {
  const supabase = await createClient();
  const nome = texto(form, "full_name");
  if (!nome) return { erro: "Informe o nome do paciente." };
  const fototipo = texto(form, "phototype");
  const { error } = await supabase
    .from("patients")
    .update({
      full_name: nome,
      birth_date: texto(form, "birth_date"),
      cpf: texto(form, "cpf"),
      phone: texto(form, "phone"),
      email: texto(form, "email"),
      address: texto(form, "address"),
      phototype: fototipo ? Number(fototipo) : null,
      notes: texto(form, "notes"),
    })
    .eq("id", id);
  if (error) return { erro: "Não foi possível atualizar o cadastro." };
  revalidatePath(`/pacientes/${id}`);
  return {};
}

export async function registrarConsentimento(patientId: string, form: FormData) {
  const supabase = await createClient();
  const kind = String(form.get("kind"));
  const granted = form.get("granted") === "true";
  await supabase.from("consents").insert({ patient_id: patientId, kind, granted });
  revalidatePath(`/pacientes/${patientId}`);
}

const CAMPOS_ANAMNESE = [
  "chief_complaint",
  "skin_history",
  "allergies",
  "medications",
  "medical_history",
  "family_history",
  "habits",
  "skincare_routine",
  "other",
] as const;

export async function salvarAnamnese(
  patientId: string,
  _: EstadoForm,
  form: FormData,
): Promise<EstadoForm> {
  const supabase = await createClient();
  const registro = Object.fromEntries(CAMPOS_ANAMNESE.map((c) => [c, texto(form, c)]));
  const { error } = await supabase
    .from("anamneses")
    .insert({ patient_id: patientId, ...registro });
  if (error) return { erro: "Não foi possível salvar a anamnese." };
  revalidatePath(`/pacientes/${patientId}/anamnese`);
  return {};
}

export async function registrarEvolucao(
  patientId: string,
  _: EstadoForm,
  form: FormData,
): Promise<EstadoForm> {
  const supabase = await createClient();
  const registro = {
    patient_id: patientId,
    visit_date: texto(form, "visit_date") ?? undefined,
    subjective: texto(form, "subjective"),
    objective: texto(form, "objective"),
    assessment: texto(form, "assessment"),
    plan: texto(form, "plan"),
    addendum_of: texto(form, "addendum_of"),
  };
  if (!registro.subjective && !registro.objective && !registro.assessment && !registro.plan) {
    return { erro: "Preencha pelo menos um campo." };
  }
  const { error } = await supabase.from("evolutions").insert(registro);
  if (error) return { erro: "Não foi possível salvar a evolução." };
  revalidatePath(`/pacientes/${patientId}`);
  return {};
}

export async function registrarFoto(input: {
  patientId: string;
  storagePath: string;
  bodyRegion: string;
  caption: string | null;
}) {
  const supabase = await createClient();
  const { error } = await supabase.from("photos").insert({
    patient_id: input.patientId,
    storage_path: input.storagePath,
    body_region: input.bodyRegion,
    caption: input.caption,
  });
  if (error) return { erro: "A foto foi enviada, mas não foi registrada no prontuário." };
  revalidatePath(`/pacientes/${input.patientId}/fotos`);
  return {};
}
