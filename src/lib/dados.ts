import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Paciente = {
  id: string;
  full_name: string;
  birth_date: string | null;
  cpf: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  phototype: number | null;
  notes: string | null;
  created_at: string;
};

export type Anamnese = {
  id: string;
  chief_complaint: string | null;
  skin_history: string | null;
  allergies: string | null;
  medications: string | null;
  medical_history: string | null;
  family_history: string | null;
  habits: string | null;
  skincare_routine: string | null;
  other: string | null;
  created_at: string;
};

export type Evolucao = {
  id: string;
  visit_date: string;
  subjective: string | null;
  objective: string | null;
  assessment: string | null;
  plan: string | null;
  addendum_of: string | null;
  created_at: string;
};

export type Foto = {
  id: string;
  storage_path: string;
  body_region: string;
  caption: string | null;
  taken_at: string;
};

export type Consentimento = {
  kind: "lgpd" | "imagem_clinica" | "imagem_divulgacao";
  granted: boolean;
  recorded_at: string;
};

export const BUCKET_FOTOS = "fotos-clinicas";

/** Registra quem acessou o quê. Falha no log não pode passar despercebida. */
export async function registrarAcesso(
  supabase: SupabaseClient,
  acesso: { action: string; entity: string; entity_id?: string; patient_id?: string },
) {
  const { error } = await supabase.from("access_logs").insert(acesso);
  if (error) throw new Error(`Falha ao registrar acesso: ${error.message}`);
}

export function dataBR(iso: string | null | undefined, comHora = false) {
  if (!iso) return "";
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return d.toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(comHora ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function idade(nascimento: string | null) {
  if (!nascimento) return null;
  const n = new Date(`${nascimento}T12:00:00`);
  const hoje = new Date();
  let anos = hoje.getFullYear() - n.getFullYear();
  const m = hoje.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < n.getDate())) anos--;
  return anos;
}
