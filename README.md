# Prontuário da clínica

Sistema de gestão de pacientes para a clínica de dermatologia: prontuário, anamnese, evolução por consulta e fotos clínicas. Funciona no navegador e instala no celular como app (PWA).

Plano completo: módulos, fases e cuidados com LGPD estão no documento do projeto.

## O que já tem (fase 1)

- Login com e-mail e senha + verificação em duas etapas (app autenticador) obrigatória.
- Pacientes: cadastro, busca e consentimentos (LGPD, foto clínica, foto para divulgação) com histórico.
- Anamnese dermatológica versionada: cada salvamento é uma nova versão, as anteriores ficam guardadas.
- Evolução por consulta no formato SOAP. Não pode ser editada nem apagada; correções entram como adendo.
- Fotos tiradas pelo celular, com remoção automática de localização e outros metadados, organizadas por região do corpo e com comparação lado a lado.
- Registro de todo acesso a paciente e fotos.

## Como a segurança funciona

- Cada tabela tem Row Level Security: só a dona dos dados lê e escreve, e só com a sessão em dois fatores (`aal2`).
- Prontuário, consentimentos, fotos e log de acesso não aceitam `UPDATE` nem `DELETE` (gatilhos no banco).
- Fotos ficam num bucket privado; o app gera links que expiram em 10 minutos.
- Páginas de pacientes respondem com `Cache-Control: private, no-store` e `Referrer-Policy: no-referrer`.

Tudo isso está em [`supabase/migrations`](supabase/migrations) e é testado por [`testes/seguranca.mjs`](testes/seguranca.mjs).

## Rodar no computador

Precisa de Node 22 e Docker.

```bash
npm install
npx supabase start          # sobe banco, login e armazenamento locais
cp .env.example .env.local  # preencha com a URL e a chave "publishable" que o comando acima mostrar
npm run dev
```

Crie um usuário de teste no banco local:

```bash
npx supabase status   # mostra a SECRET_KEY local
curl -X POST http://127.0.0.1:54321/auth/v1/admin/users \
  -H "apikey: <SECRET_KEY>" -H "Authorization: Bearer <SECRET_KEY>" -H "Content-Type: application/json" \
  -d '{"email":"teste@exemplo.com","password":"Senha-Teste-123","email_confirm":true}'
```

Testes de segurança do banco:

```bash
SUPABASE_PUBLISHABLE_KEY=... SUPABASE_SECRET_KEY=... npm run test:seguranca
```

## Colocar no ar

O banco fica no Supabase (região São Paulo) e o site na Cloudflare Workers (plano gratuito). Nenhuma senha ou chave fica no código: tudo vai em configurações dos próprios serviços.

### 1. Supabase (uma vez)

1. Em **Authentication > Sign In / Providers**, desligue **Allow new users to sign up**.
2. Em **Authentication > Multi-Factor**, deixe **TOTP (App Authenticator)** ativado.
3. Em **Authentication > Users**, crie o usuário da Beatriz com uma senha forte (12+ caracteres).
4. Depois que o site estiver no ar, em **Authentication > URL Configuration**, coloque o endereço do site em **Site URL**.

### 2. GitHub: aplicar o banco automaticamente

Em **Settings > Secrets and variables > Actions** deste repositório, crie os segredos:

| Segredo | Onde pegar |
| --- | --- |
| `SUPABASE_ACCESS_TOKEN` | supabase.com > Account > Access Tokens > Generate new token |
| `SUPABASE_PROJECT_ID` | Project Settings > General > Project ID |
| `SUPABASE_DB_PASSWORD` | A senha do banco definida ao criar o projeto (ou redefina em Project Settings > Database) |

A cada migração que entra na `main`, o workflow **Banco de produção** aplica as mudanças. Para aplicar na hora, rode-o manualmente na aba **Actions**.

### 3. Cloudflare: publicar o site

1. Em dash.cloudflare.com, vá em **Workers & Pages > Create > Import a repository** e escolha `prontuario-clinica`.
2. Build command: `npx opennextjs-cloudflare build`. Deploy command: `npx opennextjs-cloudflare deploy`.
3. Em **Build variables**, adicione `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Supabase > Project Settings > API). Nunca use a chave secreta aqui.
4. A cada merge na `main`, a Cloudflare publica a nova versão.

No primeiro login, o app mostra um QR code para cadastrar o autenticador no celular.

## Identidade visual

Cores, raio das bordas e demais tokens ficam em [`src/app/tema.css`](src/app/tema.css). Trocar os valores ali aplica a identidade em todo o sistema.
