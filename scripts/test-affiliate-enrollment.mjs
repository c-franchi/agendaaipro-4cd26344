import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { transformSync } from "esbuild";

// Component-level tests using synthetic state and mocked Supabase. No real API,
// emails, login, browser cookies, customer records or payment provider involved.
const read = path => readFileSync(new URL("../"+path, import.meta.url), "utf8");
const compile = (path, loader="tsx") => transformSync(read(path), {loader,format:"cjs",jsx:"automatic"}).code;
const affiliate = compile("src/pages/Affiliate.tsx");
const auth = compile("src/pages/Auth.tsx");
const returnCode = compile("src/lib/affiliate-oauth-return.ts","ts");
const moduleOf = (source, imports={}) => {
  const module={exports:{}};
  const stub=name=>imports[name]??new Proxy({},{get:(_,k)=>String(k)});
  vm.runInNewContext(source,{module,exports:module.exports,require:stub,URL,URLSearchParams,setTimeout,clearTimeout,
    localStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},
    window:{location:{origin:"https://agendaaipro.com.br"},sessionStorage:{removeItem:()=>{}}}});
  return module.exports;
};
const returns=moduleOf(returnCode);
const node=(type,props)=>({type,props});
const jsx={jsx:node,jsxs:node,Fragment:"fragment"};
const components=root=>{
  const list=[];
  const walk=n=>{if(Array.isArray(n))n.forEach(walk); else if(n&&typeof n==="object"){list.push(n);walk(n.props?.children);}};
  walk(root);
  return list;
};
const txt=n=>Array.isArray(n)?n.map(txt).join(" "):n&&typeof n==="object"?txt(n.props?.children):typeof n==="string"?n:"";
const noWhatsApp=list=>assert.ok(!list.some(n=>/wa\.me|whatsapp/i.test(String(n.props?.href??n.props?.to??""))));
const stateReact=(state,refs=[])=>{
  let i=0,j=0;const effects=[];
  return {react:{useState:()=>[state[i++],()=>{}],useEffect:f=>effects.push(f),useRef:()=>refs[j++]},effects,verify:()=>assert.equal(i,state.length)};
};
function renderAffiliate({aff=null,offer="closed",signed=false,verified=signed,accepted=false,name="",failed=false,loading=false,uid="user-demo",rpc}={}){
  const h=stateReact([aff,[],loading,failed,offer,signed,verified,name,accepted,false,0],[{current:signed?uid:null},{current:false}]);
  const m=moduleOf(affiliate,{
    react:h.react,"react/jsx-runtime":jsx,"react-router-dom":{Link:"Link"},
    "@/integrations/supabase/client":{supabase:{rpc:rpc??(()=>{throw Error("Unexpected RPC")})}},
    "@/components/landing/AffiliateProgramContract":{AffiliateProgramContract:"Contract"},
    "@/lib/affiliate-program-v2":{AFFILIATE_VERSION:"test-version",AFFILIATE_HASH:"test-hash"},
  });
  const root=m.default(),list=components(root);h.verify();noWhatsApp(list);
  return {root,list,text:txt(root)};
}
test("paused and unavailable enrollment do not expose a new affiliate form",()=>{
  for(const offer of ["closed","unavailable"]){
    const r=renderAffiliate({offer,signed:true});
    assert.match(r.text,offer==="closed"?/Inscrições pausadas/:/Não foi possível confirmar/);
    assert.ok(!r.list.some(n=>n.type==="form"||n.type==="Contract"));
    const anon=renderAffiliate({offer});
    assert.ok(anon.list.some(n=>n.props?.to===returns.AFFILIATE_LOGIN_PATH));
  }
});
test("open program requires login, confirmed email and explicit consent",()=>{
  const anonymous=renderAffiliate({offer:"open"});
  assert.ok(anonymous.list.some(n=>n.type==="Contract"));
  assert.ok(anonymous.list.some(n=>n.props?.to===returns.AFFILIATE_LOGIN_PATH));
  assert.ok(!anonymous.list.some(n=>n.type==="form"));
  const unconfirmed=renderAffiliate({offer:"open",signed:true,verified:false,accepted:true,name:"Pessoa Teste"});
  assert.match(unconfirmed.text,/Confirme seu e-mail/);
  assert.ok(!unconfirmed.list.some(n=>n.type==="form"));
  const unaccepted=renderAffiliate({offer:"open",signed:true,name:"Pessoa Teste"});
  assert.ok(unaccepted.list.some(n=>n.props?.type==="checkbox"));
  assert.ok(unaccepted.list.some(n=>n.props?.type==="submit"&&n.props?.disabled===true));
});
test("the form submits a versioned, explicit consent once with the authenticated account",async()=>{
  let calls=[],release;
  const pending=new Promise(resolve=>{release=resolve;});
  const valid=renderAffiliate({offer:"open",signed:true,accepted:true,name:" Pessoa Teste ",rpc:(name,args)=>{calls.push({name,args});return pending;}});
  const form=valid.list.find(n=>n.type==="form");
  assert.ok(form);
  assert.ok(valid.list.some(n=>n.props?.type==="submit"&&!n.props?.disabled));
  assert.doesNotMatch(valid.text,/Copiar/);
  form.props.onSubmit({preventDefault(){}});
  form.props.onSubmit({preventDefault(){}}); // rapid second click
  assert.equal(calls.length,1);
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])),{name:"affiliate_join_v2",args:{p_name:"Pessoa Teste",p_version:"test-version",p_hash:"test-hash",p_accept:true}});
  release({error:null});
  await pending;
});
test("existing accepted and legacy accounts can consult links even when paused; disabled link remains hidden",()=>{
  for(const v2 of [false,true]){
    const r=renderAffiliate({offer:"closed",signed:true,aff:{name:"Pessoa Teste",code:"AG-DEMO",active:true,...(v2?{v2_user_id:"user-demo"}:{})}});
    assert.match(r.text,/Copiar/);
    assert.match(r.text,v2?/Adesão registrada/:/não altera suas taxas/);
    assert.ok(r.list.some(n=>n.props?.to==="/termos-afiliados?meu=1"));
  }
  const disabled=renderAffiliate({offer:"closed",signed:true,aff:{name:"Pessoa Teste",code:"AG-DEMO",active:false,v2_user_id:"user-demo"}});
  assert.doesNotMatch(disabled.text,/Copiar/);
  assert.match(disabled.text,/não está recebendo novas indicações/);
});
test("network error does not surface prior affiliate financial details",()=>{
  const r=renderAffiliate({failed:true,signed:true,aff:{name:"Pessoa Teste",code:"AG-DEMO",active:true}});
  assert.match(r.text,/Não foi possível consultar/);
  assert.doesNotMatch(r.text,/AG-DEMO|Copiar/);
});
function renderAuth({affiliateFlow=true,mode="signup",session=null}={}){
  const h=stateReact([mode,false,false,"fake@example.test","dummy-password","Pessoa Teste"]);
  const calls={signup:[],signin:[],welcome:[],navigate:[],toast:[]};
  const authApi={
    signUp:async arg=>{calls.signup.push(arg);return {data:{session},error:null};},
    signInWithPassword:async arg=>{calls.signin.push(arg);return {error:null};},
    getSession:async()=>({data:{session}}),
    onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),
  };
  const m=moduleOf(auth,{
    react:h.react,"react/jsx-runtime":jsx,
    "react-router-dom":{Link:"Link",useNavigate:()=>path=>calls.navigate.push(path),useSearchParams:()=>[new URLSearchParams(affiliateFlow?"redirect=/afiliado":"")]},
    "framer-motion":{motion:{div:"motion.div"}},
    "sonner":{toast:{error:text=>calls.toast.push(text),success:text=>calls.toast.push(text)}},
    "@/integrations/supabase/client":{supabase:{auth:authApi,functions:{invoke:async(...args)=>calls.welcome.push(args)}}},
    "@/lib/affiliate-oauth-return":returns,
  });
  const root=m.default(),list=components(root);h.verify();
  return {calls,effects:h.effects,form:list.find(n=>n.type==="form")};
}
test("email signup for affiliate returns to the fixed login route and requests confirmation, not automatic enrollment",async()=>{
  const r=renderAuth();
  await r.form.props.onSubmit({preventDefault(){}});
  assert.equal(r.calls.signup.length,1);
  assert.equal(r.calls.signup[0].options.emailRedirectTo,"https://agendaaipro.com.br/auth?redirect=/afiliado");
  assert.equal(r.calls.signin.length,0);
  assert.equal(r.calls.navigate.length,0);
  assert.match(r.calls.toast.join(" "),/confirme a conta/);
});
test("confirmation return with an existing authenticated account navigates to /afiliado",async()=>{
  const r=renderAuth({mode:"login",session:{user:{id:"fake-id",email:"fake@example.test"}}});
  r.effects.forEach(f=>f());
  await Promise.resolve();
  assert.deepEqual(r.calls.navigate,["/afiliado"]);
});
test("non-affiliate signup retains its original checkout/profile logic",async()=>{
  const r=renderAuth({affiliateFlow:false});
  await r.form.props.onSubmit({preventDefault(){}});
  assert.equal(r.calls.signup[0].options.emailRedirectTo,"https://agendaaipro.com.br/");
  assert.equal(r.calls.signin.length,1);
  assert.equal(r.calls.welcome.length,1);
});
