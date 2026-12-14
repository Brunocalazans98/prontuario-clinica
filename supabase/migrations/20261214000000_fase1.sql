-- Fase 1: pacientes, consentimentos, anamnese, evolução, fotos e log de acesso.
--
-- Regras gerais:
-- * Cada linha pertence a um usuário (owner_id). Só o dono lê e escreve.
-- * Toda leitura ou escrita exige sessão com segundo fator (aal2).
-- * Prontuário (anamnese, evolução, fotos) não se apaga nem se edita:
--   correções são feitas com novos registros (nova versão ou adendo).

-- Funções auxiliares ------------------------------------------------------

create or replace function public.is_aal2()
returns boolean
language sql
stable
as $$
  select coalesce((select auth.jwt() ->> 'aal') = 'aal2', false);
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.block_changes()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Registros de prontuário não podem ser alterados nem apagados. Crie um adendo.'
    using errcode = 'P0001';
end;
$$;

-- Pacientes ---------------------------------------------------------------

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id),
  full_name text not null check (length(trim(full_name)) > 0),
  birth_date date,
  cpf text,
  phone text,
  email text,
  address text,
  phototype smallint check (phototype between 1 and 6),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index patients_owner_name_idx on public.patients (owner_id, full_name);

create trigger patients_updated_at
  before update on public.patients
  for each row execute function public.set_updated_at();

-- Pacientes não são apagados: o prontuário deve ser guardado por 20 anos.
create trigger patients_no_delete
  before delete on public.patients
  for each row execute function public.block_changes();

-- Consentimentos (LGPD e uso de imagem) ---------------------------------

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id),
  patient_id uuid not null references public.patients (id),
  kind text not null check (kind in ('lgpd', 'imagem_clinica', 'imagem_divulgacao')),
  granted boolean not null,
  notes text,
  recorded_at timestamptz not null default now()
);

create index consents_patient_idx on public.consents (patient_id, kind, recorded_at desc);

-- Histórico: uma mudança de consentimento é um novo registro.
create trigger consents_immutable
  before update or delete on public.consents
  for each row execute function public.block_changes();

-- Anamnese (versionada: cada salvamento é uma nova versão) ---------------

create table public.anamneses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id),
  patient_id uuid not null references public.patients (id),
  chief_complaint text,
  skin_history text,
  allergies text,
  medications text,
  medical_history text,
  family_history text,
  habits text,
  skincare_routine text,
  other text,
  created_at timestamptz not null default now()
);

create index anamneses_patient_idx on public.anamneses (patient_id, created_at desc);

create trigger anamneses_immutable
  before update or delete on public.anamneses
  for each row execute function public.block_changes();

-- Evolução por consulta (SOAP) -------------------------------------------

create table public.evolutions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id),
  patient_id uuid not null references public.patients (id),
  visit_date date not null default current_date,
  subjective text,
  objective text,
  assessment text,
  plan text,
  -- Quando preenchido, este registro é um adendo (correção ou complemento) de outro.
  addendum_of uuid references public.evolutions (id),
  created_at timestamptz not null default now(),
  check (
    coalesce(subjective, objective, assessment, plan) is not null
  )
);

create index evolutions_patient_idx on public.evolutions (patient_id, visit_date desc, created_at desc);

create trigger evolutions_immutable
  before update or delete on public.evolutions
  for each row execute function public.block_changes();

-- Fotos clínicas -----------------------------------------------------------

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id),
  patient_id uuid not null references public.patients (id),
  evolution_id uuid references public.evolutions (id),
  storage_path text not null unique,
  body_region text not null,
  caption text,
  taken_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index photos_patient_idx on public.photos (patient_id, taken_at desc);

create trigger photos_immutable
  before update or delete on public.photos
  for each row execute function public.block_changes();

-- Log de acesso ---------------------------------------------------------------

create table public.access_logs (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users (id),
  action text not null,
  entity text not null,
  entity_id uuid,
  patient_id uuid references public.patients (id),
  at timestamptz not null default now()
);

create index access_logs_owner_at_idx on public.access_logs (owner_id, at desc);

create trigger access_logs_immutable
  before update or delete on public.access_logs
  for each row execute function public.block_changes();

-- Garantia de consistência: registros ligados a um paciente têm o mesmo dono.

create or replace function public.check_patient_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.patient_id is not null and not exists (
    select 1 from public.patients p
    where p.id = new.patient_id and p.owner_id = new.owner_id
  ) then
    raise exception 'Paciente não encontrado.' using errcode = 'P0002';
  end if;
  return new;
end;
$$;

create trigger consents_owner before insert on public.consents
  for each row execute function public.check_patient_owner();
create trigger anamneses_owner before insert on public.anamneses
  for each row execute function public.check_patient_owner();
create trigger evolutions_owner before insert on public.evolutions
  for each row execute function public.check_patient_owner();
create trigger photos_owner before insert on public.photos
  for each row execute function public.check_patient_owner();
create trigger access_logs_owner before insert on public.access_logs
  for each row execute function public.check_patient_owner();

-- Row Level Security -------------------------------------------------------------

alter table public.patients enable row level security;
alter table public.consents enable row level security;
alter table public.anamneses enable row level security;
alter table public.evolutions enable row level security;
alter table public.photos enable row level security;
alter table public.access_logs enable row level security;

-- Exige 2FA em todas as tabelas (política restritiva, combinada com as demais).
create policy "exige 2FA" on public.patients as restrictive to authenticated using (public.is_aal2()) with check (public.is_aal2());
create policy "exige 2FA" on public.consents as restrictive to authenticated using (public.is_aal2()) with check (public.is_aal2());
create policy "exige 2FA" on public.anamneses as restrictive to authenticated using (public.is_aal2()) with check (public.is_aal2());
create policy "exige 2FA" on public.evolutions as restrictive to authenticated using (public.is_aal2()) with check (public.is_aal2());
create policy "exige 2FA" on public.photos as restrictive to authenticated using (public.is_aal2()) with check (public.is_aal2());
create policy "exige 2FA" on public.access_logs as restrictive to authenticated using (public.is_aal2()) with check (public.is_aal2());

-- Pacientes: ler, criar e atualizar os próprios.
create policy "dono lê" on public.patients for select to authenticated using (owner_id = (select auth.uid()));
create policy "dono cria" on public.patients for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "dono atualiza" on public.patients for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Prontuário e log: só ler e criar.
create policy "dono lê" on public.consents for select to authenticated using (owner_id = (select auth.uid()));
create policy "dono cria" on public.consents for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "dono lê" on public.anamneses for select to authenticated using (owner_id = (select auth.uid()));
create policy "dono cria" on public.anamneses for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "dono lê" on public.evolutions for select to authenticated using (owner_id = (select auth.uid()));
create policy "dono cria" on public.evolutions for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "dono lê" on public.photos for select to authenticated using (owner_id = (select auth.uid()));
create policy "dono cria" on public.photos for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "dono lê" on public.access_logs for select to authenticated using (owner_id = (select auth.uid()));
create policy "dono cria" on public.access_logs for insert to authenticated with check (owner_id = (select auth.uid()));

-- Sem acesso para visitantes não autenticados.
revoke all on public.patients, public.consents, public.anamneses, public.evolutions, public.photos, public.access_logs from anon;

-- Armazenamento das fotos -------------------------------------------------------
-- Bucket privado. Caminho: <owner_id>/<patient_id>/<arquivo>.jpg

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-clinicas', 'fotos-clinicas', false, 15728640, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "fotos: dono lê com 2FA" on storage.objects for select to authenticated
  using (
    bucket_id = 'fotos-clinicas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.is_aal2()
  );

create policy "fotos: dono envia com 2FA" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fotos-clinicas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.is_aal2()
  );
-- Sem políticas de update/delete: fotos enviadas não são substituídas nem apagadas.
