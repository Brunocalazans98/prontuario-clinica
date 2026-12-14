import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BUCKET_FOTOS, dataBR, registrarAcesso, type Foto } from "@/lib/dados";
import { EnviarFoto } from "./enviar";
import { Galeria, type FotoComUrl } from "./galeria";

// Links das fotos valem só 10 minutos.
const VALIDADE_LINK = 600;

export default async function FotosPage({ params }: PageProps<"/pacientes/[id]/fotos">) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: claims }, { data: consent }, { data: fotos }] = await Promise.all([
    supabase.auth.getClaims(),
    supabase
      .from("consents")
      .select("granted")
      .eq("patient_id", id)
      .eq("kind", "imagem_clinica")
      .order("recorded_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("photos")
      .select("id, storage_path, body_region, caption, taken_at")
      .eq("patient_id", id)
      .order("taken_at", { ascending: false }),
  ]);

  const lista = (fotos ?? []) as Foto[];
  let comUrl: FotoComUrl[] = [];
  if (lista.length) {
    const { data: urls } = await supabase.storage
      .from(BUCKET_FOTOS)
      .createSignedUrls(lista.map((f) => f.storage_path), VALIDADE_LINK);
    const mapa = new Map(urls?.map((u) => [u.path, u.signedUrl]));
    comUrl = lista
      .filter((f) => mapa.get(f.storage_path))
      .map((f) => ({
        id: f.id,
        url: mapa.get(f.storage_path)!,
        body_region: f.body_region,
        caption: f.caption,
        data: dataBR(f.taken_at),
      }));
    await registrarAcesso(supabase, { action: "ver", entity: "fotos", patient_id: id });
  }

  const autorizado = consent?.granted === true;
  const regioes = [...new Set(lista.map((f) => f.body_region))];

  return (
    <div className="flex flex-col gap-6">
      {autorizado ? (
        <EnviarFoto patientId={id} ownerId={claims!.claims.sub} regioes={regioes} />
      ) : (
        <p className="cartao">
          Este paciente não tem autorização de fotos para uso clínico registrada.{" "}
          <Link href={`/pacientes/${id}/cadastro`} className="underline">
            Registrar no cadastro
          </Link>
          .
        </p>
      )}
      {comUrl.length ? <Galeria fotos={comUrl} /> : <p className="text-suave">Nenhuma foto ainda.</p>}
    </div>
  );
}
