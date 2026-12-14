import { FormNovoPaciente } from "./form";

export default function NovoPacientePage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Novo paciente</h1>
      <FormNovoPaciente />
    </div>
  );
}
