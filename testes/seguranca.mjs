import { createClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
// Roda contra o Supabase local (npx supabase start). Use as chaves que o comando mostra.
const URL=process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const PUB=process.env.SUPABASE_PUBLISHABLE_KEY, SEC=process.env.SUPABASE_SECRET_KEY;
if(!PUB||!SEC){console.error("Defina SUPABASE_PUBLISHABLE_KEY e SUPABASE_SECRET_KEY (veja npx supabase status).");process.exit(1);}
const admin = createClient(URL, SEC, { auth: { persistSession: false } });
function b32(s){const a="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";let bits="";for(const c of s.replace(/=+$/,""))bits+=a.indexOf(c).toString(2).padStart(5,"0");const out=[];for(let i=0;i+8<=bits.length;i+=8)out.push(parseInt(bits.slice(i,i+8),2));return Buffer.from(out);}
function totp(secret){const c=Buffer.alloc(8);c.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=crypto.createHmac("sha1",b32(secret)).update(c).digest();const o=h[19]&15;return String((h.readUInt32BE(o)&0x7fffffff)%1e6).padStart(6,"0");}
let ok=0, fail=0;
const check=(n,c)=>{ if (c) ok++; else fail++; console.log(c?"OK  ":"FAIL",n); };
async function usuario(email){
  await admin.auth.admin.createUser({email,password:"Senha-Teste-123",email_confirm:true});
  const c=createClient(URL,PUB,{auth:{persistSession:false}});
  await c.auth.signInWithPassword({email,password:"Senha-Teste-123"});
  return c;
}
const a = await usuario(`bia${Date.now()}@teste.local`);
// aal1: bloqueado
let r = await a.from("patients").insert({full_name:"X"}).select();
check("sem 2FA não cria paciente", !!r.error);
const en = await a.auth.mfa.enroll({factorType:"totp"});
const v = await a.auth.mfa.challengeAndVerify({factorId:en.data.id, code: totp(en.data.totp.secret)});
check("2FA verificado", !v.error);
r = await a.from("patients").insert({full_name:"Maria Teste"}).select().single();
check("com 2FA cria paciente", !r.error); const pid=r.data.id;
r = await a.from("evolutions").insert({patient_id:pid, subjective:"acne"}).select().single();
check("cria evolução", !r.error); const eid=r.data.id;
r = await a.from("evolutions").update({subjective:"mudou"}).eq("id",eid).select();
check("não edita evolução", !!r.error || r.data.length===0);
r = await a.from("evolutions").delete().eq("id",eid).select();
check("não apaga evolução", !!r.error || r.data.length===0);
const {count} = await admin.from("evolutions").select("*",{count:"exact",head:true}).eq("id",eid);
check("evolução continua no banco", count===1);
r = await a.from("evolutions").insert({patient_id:pid, plan:"correção", addendum_of:eid});
check("cria adendo", !r.error);
r = await a.from("patients").delete().eq("id",pid).select();
check("não apaga paciente", !!r.error || r.data.length===0);
const uid=(await a.auth.getUser()).data.user.id;
const png=Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==","base64");
r = await a.storage.from("fotos-clinicas").upload(`${uid}/${pid}/t.jpg`, png, {contentType:"image/jpeg"});
check("envia foto na própria pasta", !r.error);
r = await a.storage.from("fotos-clinicas").upload(`outro/${pid}/t.jpg`, png, {contentType:"image/jpeg"});
check("não envia em pasta alheia", !!r.error);
r = await a.storage.from("fotos-clinicas").remove([`${uid}/${pid}/t.jpg`]);
check("não apaga foto", (r.data??[]).length===0);
r = await a.from("access_logs").insert({action:"ver",entity:"paciente",patient_id:pid});
check("registra acesso", !r.error);
// outro usuário
const b = await usuario(`outro${Date.now()}@teste.local`);
const en2 = await b.auth.mfa.enroll({factorType:"totp"});
await b.auth.mfa.challengeAndVerify({factorId:en2.data.id, code: totp(en2.data.totp.secret)});
r = await b.from("patients").select("*").eq("id",pid);
check("outro usuário não vê paciente", r.data.length===0);
r = await b.from("evolutions").insert({patient_id:pid, subjective:"invasão"});
check("outro usuário não escreve no prontuário alheio", !!r.error);
r = await b.storage.from("fotos-clinicas").createSignedUrl(`${uid}/${pid}/t.jpg`, 60);
check("outro usuário não gera link da foto", !!r.error);
const anon = createClient(URL,PUB,{auth:{persistSession:false}});
r = await anon.from("patients").select("*");
check("visitante não lê nada", !!r.error || r.data.length===0);
console.log(`\n${ok} ok, ${fail} falhas`); process.exit(fail?1:0);
