import type { Anamnese } from "./dados";

export const CAMPOS_ANAMNESE: { nome: keyof Anamnese; rotulo: string }[] = [
  { nome: "chief_complaint", rotulo: "Queixa principal" },
  { nome: "skin_history", rotulo: "Histórico dermatológico (doenças de pele, tratamentos e procedimentos anteriores)" },
  { nome: "allergies", rotulo: "Alergias" },
  { nome: "medications", rotulo: "Medicações em uso" },
  { nome: "medical_history", rotulo: "Antecedentes pessoais (doenças, cirurgias, gestação)" },
  { nome: "family_history", rotulo: "Antecedentes familiares" },
  { nome: "habits", rotulo: "Hábitos (exposição solar, tabagismo, álcool, atividade física)" },
  { nome: "skincare_routine", rotulo: "Rotina de cuidados com a pele" },
  { nome: "other", rotulo: "Outras informações" },
];
