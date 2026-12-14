import type { Paciente } from "@/lib/dados";

export function CamposPaciente({ p }: { p?: Paciente }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="rotulo" htmlFor="full_name">Nome completo *</label>
        <input className="campo" id="full_name" name="full_name" defaultValue={p?.full_name} required />
      </div>
      <div>
        <label className="rotulo" htmlFor="birth_date">Data de nascimento</label>
        <input className="campo" id="birth_date" name="birth_date" type="date" defaultValue={p?.birth_date ?? ""} />
      </div>
      <div>
        <label className="rotulo" htmlFor="cpf">CPF</label>
        <input className="campo" id="cpf" name="cpf" inputMode="numeric" defaultValue={p?.cpf ?? ""} />
      </div>
      <div>
        <label className="rotulo" htmlFor="phone">Telefone</label>
        <input className="campo" id="phone" name="phone" type="tel" defaultValue={p?.phone ?? ""} />
      </div>
      <div>
        <label className="rotulo" htmlFor="email">E-mail</label>
        <input className="campo" id="email" name="email" type="email" defaultValue={p?.email ?? ""} />
      </div>
      <div className="sm:col-span-2">
        <label className="rotulo" htmlFor="address">Endereço</label>
        <input className="campo" id="address" name="address" defaultValue={p?.address ?? ""} />
      </div>
      <div>
        <label className="rotulo" htmlFor="phototype">Fototipo (Fitzpatrick)</label>
        <select className="campo" id="phototype" name="phototype" defaultValue={p?.phototype ?? ""}>
          <option value="">Não informado</option>
          {["I", "II", "III", "IV", "V", "VI"].map((r, i) => (
            <option key={r} value={i + 1}>{r}</option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="rotulo" htmlFor="notes">Observações do cadastro</label>
        <textarea className="campo" id="notes" name="notes" rows={2} defaultValue={p?.notes ?? ""} />
      </div>
    </div>
  );
}
