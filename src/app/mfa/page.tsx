"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Estado =
  | { tipo: "carregando" }
  | { tipo: "cadastrar"; factorId: string; qr: string; segredo: string }
  | { tipo: "verificar"; factorId: string };

export default function MfaPage() {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>({ tipo: "carregando" });
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) {
        setErro("Não foi possível carregar a verificação em duas etapas.");
        return;
      }
      const verificado = data.totp.find((f) => f.status === "verified");
      if (verificado) {
        setEstado({ tipo: "verificar", factorId: verificado.id });
        return;
      }
      // Remove cadastros antigos não concluídos antes de criar um novo.
      for (const f of data.all.filter((f) => f.status === "unverified")) {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const enroll = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `Autenticador ${new Date().toISOString().slice(0, 10)}`,
      });
      if (enroll.error) {
        setErro("Não foi possível iniciar o cadastro do autenticador.");
        return;
      }
      setEstado({
        tipo: "cadastrar",
        factorId: enroll.data.id,
        qr: enroll.data.totp.qr_code,
        segredo: enroll.data.totp.secret,
      });
    })();
  }, []);

  async function confirmar(form: FormData) {
    if (estado.tipo === "carregando") return;
    setEnviando(true);
    setErro(null);
    const supabase = createClient();
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: estado.factorId,
      code: String(form.get("codigo")).replace(/\s/g, ""),
    });
    setEnviando(false);
    if (error) {
      setErro("Código inválido. Confira o horário do celular e tente de novo.");
      return;
    }
    router.replace("/pacientes");
    router.refresh();
  }

  async function sair() {
    await createClient().auth.signOut();
    router.replace("/login");
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">Verificação em duas etapas</h1>

      {estado.tipo === "carregando" && !erro && <p className="text-suave">Carregando...</p>}

      {estado.tipo === "cadastrar" && (
        <div className="flex flex-col gap-3">
          <p>
            Abra um app autenticador (Google Authenticator, Microsoft Authenticator ou 1Password)
            e leia o QR code abaixo.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={estado.qr} alt="QR code do autenticador" className="mx-auto h-48 w-48 bg-white p-2" />
          <p className="text-sm text-suave">
            Sem câmera? Digite este código no app: <code className="break-all">{estado.segredo}</code>
          </p>
        </div>
      )}

      {estado.tipo !== "carregando" && (
        <form action={confirmar} className="flex flex-col gap-4">
          <div>
            <label className="rotulo" htmlFor="codigo">Código de 6 dígitos</label>
            <input
              className="campo text-center text-2xl tracking-widest"
              id="codigo"
              name="codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]{6,7}"
              required
              autoFocus
            />
          </div>
          {erro && <p className="text-sm text-perigo">{erro}</p>}
          <button className="botao" disabled={enviando}>
            {enviando ? "Verificando..." : "Confirmar"}
          </button>
        </form>
      )}

      {erro && estado.tipo === "carregando" && <p className="text-sm text-perigo">{erro}</p>}

      <button onClick={sair} className="text-sm text-suave underline">
        Sair
      </button>
    </main>
  );
}
