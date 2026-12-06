/* Accountconfiguratie staat uitsluitend in private Script Properties. */
const ADMIN_LOGIN_ITERATIONS_=600000;
const ADMIN_SESSION_SECONDS_=3600;
function adminLoginConfig_() {
  let c;try {c=JSON.parse(PropertiesService.getScriptProperties().getProperty('ADMIN_LOGIN')||'null');}catch(e){}
  if(!c||c.version!==1||typeof c.username!=='string'||!c.username||c.username.length>100||!/^[a-f0-9]{64}$/.test(c.salt)||!/^[a-f0-9]{64}$/.test(c.hash)||c.iterations!==ADMIN_LOGIN_ITERATIONS_) throw new Error('De beheerlogin is nog niet ingesteld.');
  return c;
}
function authHash_(value) {return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(value)).map(x=>('0'+((x+256)%256).toString(16)).slice(-2)).join('');}
function authEqual_(a,b) {let diff=a.length^b.length;for(let i=0;i<64;i++)diff|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return diff===0;}
function getAdminLoginConfig() {const c=adminLoginConfig_();return {salt:c.salt,iterations:c.iterations};}
function loginAdmin(username,proof) {
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const c=adminLoginConfig_(),props=PropertiesService.getScriptProperties(),now=Date.now();
    let state;try {state=JSON.parse(props.getProperty('ADMIN_LOGIN_FAILURES')||'null');}catch(e){}
    if(!state||!Number.isFinite(state.until)||state.until<=now)state={count:0,until:now+15*60000};
    if(state.count>=8)throw new Error('Te veel aanmeldpogingen. Probeer over een kwartier opnieuw.');
    const valid=typeof username==='string'&&username.length<=100&&typeof proof==='string'&&/^[a-f0-9]{64}$/.test(proof);
    const matchUser=valid&&authEqual_(authHash_(username),authHash_(c.username));
    const matchProof=valid&&authEqual_(authHash_('jamie-admin-login-v1\n'+c.salt+'\n'+proof),c.hash);
    if(!matchUser||!matchProof){state.count++;props.setProperty('ADMIN_LOGIN_FAILURES',JSON.stringify(state));throw new Error('Gebruikersnaam of wachtwoord is onjuist.');}
    props.deleteProperty('ADMIN_LOGIN_FAILURES');
    const session=Utilities.getUuid()+Utilities.getUuid(),expires=now+ADMIN_SESSION_SECONDS_*1000;
    CacheService.getScriptCache().put('login-admin:'+authHash_(session),JSON.stringify({username:c.username,version:authHash_(JSON.stringify(c)),expires}),ADMIN_SESSION_SECONDS_);
    return {session,expires};
  } finally {lock.releaseLock();}
}
function accountSession_(session) {
  const saved=CacheService.getScriptCache().get('login-admin:'+authHash_(session));if(!saved)return null;
  let auth;try {auth=JSON.parse(saved);}catch(e){return null;}
  if(auth.expires<=Date.now())return null;
  const c=adminLoginConfig_();if(auth.username!==c.username||auth.version!==authHash_(JSON.stringify(c)))return null;
  return auth.username;
}
function logoutAdmin(session) {
  if(typeof session==='string'&&/^[a-f0-9-]{72}$/.test(session))CacheService.getScriptCache().remove('login-admin:'+authHash_(session));
  return {loggedOut:true};
}
