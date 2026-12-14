"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { registrarFoto } from "../../../acoes";

const LADO_MAXIMO = 2560;

/**
 * Redesenha a imagem num canvas e gera um JPEG novo.
 * Isso descarta todos os metadados (EXIF), inclusive localização GPS,
 * e reduz o tamanho do arquivo.
 */
async function limparImagem(arquivo: File): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((ok, falha) =>
    canvas.toBlob((b) => (b ? ok(b) : falha(new Error("Falha ao processar a imagem"))), "image/jpeg", 0.9),
  );
}

export function EnviarFoto({
  patientId,
  ownerId,
  regioes,
}: {
  patientId: string;
  ownerId: string;
  regioes: string[];
}) {
  const router = useRouter();
  const arquivo = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(form: FormData) {
    const files = Array.from(arquivo.current?.files ?? []);
    const regiao = String(form.get("body_region") ?? "").trim();
    if (!files.length || !regiao) {
      setErro("Escolha a foto e informe a região do corpo.");
      return;
    }
    setEnviando(true);
    setErro(null);
    const supabase = createClient();
    try {
      for (const f of files) {
        const blob = await limparImagem(f);
        const caminho = `${ownerId}/${patientId}/${crypto.randomUUID()}.jpg`;
        const up = await supabase.storage
          .from("fotos-clinicas")
          .upload(caminho, blob, { contentType: "image/jpeg", upsert: false });
        if (up.error) throw new Error("Não foi possível enviar a foto.");
        const r = await registrarFoto({
          patientId,
          storagePath: caminho,
          bodyRegion: regiao,
          caption: String(form.get("caption") ?? "").trim() || null,
        });
        if (r.erro) throw new Error(r.erro);
      }
      if (arquivo.current) arquivo.current.value = "";
      router.refresh();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao enviar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form action={enviar} className="cartao flex flex-col gap-3">
      <h2 className="font-semibold">Nova foto</h2>
      <input
        ref={arquivo}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="text-sm"
        aria-label="Foto"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="rotulo" htmlFor="body_region">Região do corpo *</label>
          <input className="campo" id="body_region" name="body_region" list="regioes" required placeholder="Ex.: face, malar direito" />
          <datalist id="regioes">
            {regioes.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="rotulo" htmlFor="caption">Legenda</label>
          <input className="campo" id="caption" name="caption" placeholder="Ex.: antes da aplicação" />
        </div>
      </div>
      {erro && <p className="text-perigo">{erro}</p>}
      <button className="botao self-start" disabled={enviando}>
        {enviando ? "Enviando..." : "Enviar"}
      </button>
    </form>
  );
}
