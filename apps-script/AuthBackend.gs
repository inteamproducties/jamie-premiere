/* Accountconfiguratie staat uitsluitend in private Script Properties. */
const ADMIN_LOGIN_ITERATIONS_=600000;
const ADMIN_SESSION_SECONDS_=30*24*3600;
const ADMIN_SESSION_LIMIT_=20;
function storedAdminSessions_(){let saved;try{saved=JSON.parse(PropertiesService.getScriptProperties().getProperty('ADMIN_SESSIONS_V1')||'{}');}catch(e){}return saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};}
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
    const version=authHash_(JSON.stringify(c)),sessions=storedAdminSessions_();
    for(const key of Object.keys(sessions))if(!sessions[key]||sessions[key].expires<=now||sessions[key].version!==version)delete sessions[key];
    const ordered=Object.keys(sessions).sort((a,b)=>sessions[a].expires-sessions[b].expires);
    while(ordered.length>=ADMIN_SESSION_LIMIT_)delete sessions[ordered.shift()];
    sessions[authHash_(session)]={username:c.username,version,expires};
    props.setProperty('ADMIN_SESSIONS_V1',JSON.stringify(sessions));
    return {session,expires};
  } finally {lock.releaseLock();}
}
function accountSession_(session) {
  if(typeof session!=='string'||!/^[a-f0-9-]{72}$/.test(session))return null;
  let auth=storedAdminSessions_()[authHash_(session)];
  // Allow existing one-hour sessions to finish during the migration.
  if(!auth){const saved=CacheService.getScriptCache().get('login-admin:'+authHash_(session));if(!saved)return null;try{auth=JSON.parse(saved);}catch(e){return null;}}
  if(!auth||!Number.isFinite(auth.expires))return null;
  if(auth.expires<=Date.now())return null;
  const c=adminLoginConfig_();if(auth.username!==c.username||auth.version!==authHash_(JSON.stringify(c)))return null;
  return auth.username;
}
function logoutAdmin(session) {
  if(typeof session==='string'&&/^[a-f0-9-]{72}$/.test(session)){
    const lock=LockService.getScriptLock();lock.waitLock(10000);
    try{const hash=authHash_(session),sessions=storedAdminSessions_();delete sessions[hash];PropertiesService.getScriptProperties().setProperty('ADMIN_SESSIONS_V1',JSON.stringify(sessions));CacheService.getScriptCache().remove('login-admin:'+hash);}finally{lock.releaseLock();}
  }
  return {loggedOut:true};
}
