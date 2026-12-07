/* Alleen serververkeer: nooit Google-accountcookies van bezoekers nodig. */
function doPost(e) {
  let response;
  try {const request=bridgeRequest_(e);response={ok:true,result:bridgeDispatch_(request)};}
  catch(err){response={ok:false,error:String(err.message||'De beheeractie is mislukt.')};}
  return ContentService.createTextOutput(JSON.stringify(response)).setMimeType(ContentService.MimeType.JSON);
}
function bridgeRequest_(e) {
  const secret=PropertiesService.getScriptProperties().getProperty('ADMIN_BRIDGE_SECRET')||'';
  if(secret.length<32)throw new Error('De beheerverbinding is nog niet ingesteld.');
  const raw=e&&e.postData&&e.postData.contents;
  if(typeof raw!=='string'||raw.length>1000000)throw new Error('Ongeldig beheerverzoek.');
  let envelope;try{envelope=JSON.parse(raw);}catch(err){throw new Error('Ongeldig beheerverzoek.');}
  const {stamp,nonce,payload,signature}=envelope||{};
  if(typeof stamp!=='string'||!/^\d{10}$/.test(stamp)||Math.abs(Date.now()/1000-Number(stamp))>300||typeof nonce!=='string'||!/^[a-f0-9]{64}$/.test(nonce)||typeof payload!=='string'||payload.length>900000||typeof signature!=='string'||!/^[a-f0-9]{64}$/.test(signature))throw new Error('Ongeldig beheerverzoek.');
  const expected=Utilities.computeHmacSha256Signature('POST\n/admin\n'+stamp+'\n'+nonce+'\n'+payload,secret,Utilities.Charset.UTF_8).map(x=>('0'+((x+256)%256).toString(16)).slice(-2)).join('');
  if(!authEqual_(expected,signature))throw new Error('Ongeldig beheerverzoek.');
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {const cache=CacheService.getScriptCache(),key='bridge:'+nonce;if(cache.get(key))throw new Error('Dit beheerverzoek is al verwerkt.');cache.put(key,'1',600);}
  finally{lock.releaseLock();}
  let request;try{request=JSON.parse(payload);}catch(err){throw new Error('Ongeldig beheerverzoek.');}
  return request;
}
function bridgeDispatch_(request) {
  if(!request||typeof request.method!=='string'||!Array.isArray(request.args))throw new Error('Ongeldige beheeractie.');
  const args=request.args;
  switch(request.method){
    case 'getAdminLoginConfig':if(args.length===0)return getAdminLoginConfig();break;
    case 'loginAdmin':if(args.length===2)return loginAdmin(args[0],args[1]);break;
    case 'logoutAdmin':if(args.length===1)return logoutAdmin(args[0]);break;
    case 'adminApi':if(args.length===3)return adminApi(args[0],args[1],args[2]);break;
  }
  throw new Error('Ongeldige beheeractie.');
}
