/* Jamie première — bind dit project aan een PRIVATE Google Sheet. */
const HEADERS_ = ['Naam','E-mail','Evenement','Max plaatsen','Sleutel','Persoonlijke link','Antwoord','Aantal','Gezelschap','Bijgewerkt','Uitnodiging verstuurd','Bevestigingsmail','Actief','Verzendstatus'];
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Jamie première')
    .addItem('Beheer openen', 'openAdmin_')
    .addSeparator()
    .addItem('1. Werkboek instellen / bijwerken', 'setup_')
    .addItem('2. Links genereren', 'generateLinks_')
    .addItem('3. Uitnodigingen geselecteerde rijen versturen', 'sendSelected_')
    .addItem('Bevestigingsmails verwerken', 'sendConfirmations_').addToUi();
}
function setup_() {
  const props=PropertiesService.getScriptProperties(),sender=Session.getEffectiveUser().getEmail();
  if(!sender) throw new Error('Meld aan met het InTeam-account.');
  const previous=props.getProperty('SENDER_EMAIL');
  if(previous&&previous!==sender) throw new Error('Bijwerken en triggers installeren moet vanuit '+previous+'.');
  props.setProperty('SENDER_EMAIL',sender);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('SHEET_ID', ss.getId());
  createSheet_(ss,'Gasten', [HEADERS_]);
  createSheet_(ss,'Evenementen', [['Code','Naam','Datum en uur','Locatie','Adres','Antwoorddeadline','Capaciteit','Open'],['antwerpen','Première Antwerpen','Zaterdag 16 januari 2027 · 20 uur','Arenberg, Antwerpen','','',0,false],['gent','Première Gent','Datum en uur nog in te vullen','NTGent, Gent','','',0,false]]);
  createSheet_(ss,'Instellingen', [['Instelling','Waarde'],['Publieke URL',''],['Afzendernaam','InTeam Producties'],['Antwoordadres','premiere@inteam-producties.be'],['Verzenden actief',false]]);
  createSheet_(ss,'Mailwachtrij', [QUEUE_HEADERS_]);
  createSheet_(ss,'Logboek', [['Tijdstip','Beheerder','Actie','Details']]);
  const triggers=ScriptApp.getProjectTriggers();
  triggers.filter(t=>t.getHandlerFunction()==='sendConfirmations_').forEach(t=>ScriptApp.deleteTrigger(t));
  if (!triggers.some(t=>t.getHandlerFunction()==='processMailQueue_')) ScriptApp.newTrigger('processMailQueue_').timeBased().everyMinutes(10).create();
  ss.toast('Werkboek gereed. Open Jamie première → Beheer openen. Bestaande instellingen zijn behouden.');
}
function createSheet_(ss,name,data) {
  if (ss.getSheetByName(name)) return;
  const s=ss.insertSheet(name); s.getRange(1,1,data.length,data[0].length).setValues(data); s.setFrozenRows(1);
  s.getRange(1,1,1,data[0].length).setBackground('#321854').setFontColor('#ffffff').setFontWeight('bold'); s.autoResizeColumns(1,data[0].length);
}
function book_() { const id=PropertiesService.getScriptProperties().getProperty('SHEET_ID'); if(!id) throw new Error('Het gastenbeheer is nog niet ingesteld.'); return SpreadsheetApp.openById(id); }
function rows_(name) { return book_().getSheetByName(name).getDataRange().getValues(); }
function config_() { return Object.fromEntries(rows_('Instellingen').slice(1).map(r=>[r[0],r[1]])); }
function truth_(v) { return v===true || String(v).toLowerCase()==='true' || String(v).toLowerCase()==='ja'; }
function locked_(fn) { const l=LockService.getScriptLock(); l.waitLock(20000); try { return fn(); } finally { SpreadsheetApp.flush(); l.releaseLock(); } }
function event_(code) {
  const r=rows_('Evenementen').slice(1).find(r=>r[0]===code);
  if(!r) throw new Error('Dit evenement is niet beschikbaar.');
  return {code:r[0],name:String(r[1]),date:String(r[2]),venue:String(r[3]),address:String(r[4]),deadline:r[5] ? new Date(r[5]).getTime():null,capacity:Number(r[6]),open:truth_(r[7])};
}
function validateGuest_(r) {
  if(!String(r[0]).trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(r[1]).trim())) throw new Error('Vul een naam en geldig e-mailadres in.');
  if(!Number.isInteger(Number(r[3])) || Number(r[3])<1 || Number(r[3])>20) throw new Error('Max plaatsen moet een geheel getal van 1 tot 20 zijn.');
  event_(r[2]);
}
function baseUrl_(cfg) { const url=String(cfg['Publieke URL']||ScriptApp.getService().getUrl()||''); if(!/^https:\/\/[^?#]+$/.test(url)) throw new Error('Stel een publieke HTTPS-URL zonder parameters in.'); return url; }
function generateLinks_() {
  locked_(()=>{
    const cfg=config_(),base=baseUrl_(cfg),s=book_().getSheetByName('Gasten'),rs=rows_('Gasten'); let n=0;
    for(let i=1;i<rs.length;i++) {
      const r=rs[i]; if(!r[0]&&!r[1]) continue;
      try { validateGuest_(r); if(!r[4]) { r[4]=Utilities.getUuid()+Utilities.getUuid(); r[12]=true; } r[5]=base+'?uitnodiging='+encodeURIComponent(r[4]); if(!r[13]) r[13]='Link gereed'; s.getRange(i+1,1,1,14).setValues([r]); n++; }
      catch(e) { s.getRange(i+1,14).setValue(e.message); }
    }
    SpreadsheetApp.getActiveSpreadsheet().toast(n+' persoonlijke links gereed.');
  });
}
function findGuest_(token) {
  if(typeof token!=='string'|| !/^[a-f0-9-]{72}$/.test(token)) throw new Error('Deze uitnodigingslink is ongeldig. Gebruik de volledige link uit je mail.');
  const rs=rows_('Gasten'),i=rs.findIndex((r,i)=>i>0&&r[4]===token&&truth_(r[12]));
  if(i<1) throw new Error('Deze uitnodiging is niet beschikbaar. Neem contact op met InTeam Producties.');
  return {r:rs[i],row:i+1,all:rs};
}
function view_(r,ev) { return {name:String(r[0]),max:Number(r[3]),status:String(r[6]||''),count:Number(r[7]||1),companions:String(r[8]||''),event:ev,closed:!ev.open||(ev.deadline!==null&&(!Number.isFinite(ev.deadline)||Date.now()>ev.deadline))}; }
function getInvitation(token) { const g=findGuest_(token); return view_(g.r,event_(g.r[2])); }
function saveReservation(token,payload) {
  return locked_(()=>{
    const g=findGuest_(token),r=g.r,ev=event_(r[2]);
    if(view_(r,ev).closed) throw new Error('De reservaties voor deze première zijn gesloten.');
    if(!payload||!['Ja','Nee'].includes(payload.status)) throw new Error('Kies of je aanwezig bent.');
    const count=payload.status==='Nee'?0:Number(payload.count),max=Number(r[3]);
    if(!Number.isInteger(max)||max<1||!Number.isInteger(count)||count<0||(payload.status==='Ja'&&count<1)||count>max) throw new Error('Dit aantal valt buiten je uitnodiging.');
    const companions=payload.status==='Ja'?String(payload.companions||'').trim():'';
    if(companions.length>500) throw new Error('Gebruik maximaal 500 tekens voor je gezelschap.');
    if(!Number.isFinite(ev.capacity)||ev.capacity<0) throw new Error('De zaalcapaciteit is niet correct ingesteld.');
    const used=g.all.slice(1).reduce((n,x,i)=>n+(i+2!==g.row&&x[2]===r[2]&&x[6]==='Ja'?Number(x[7])||0:0),0);
    if(ev.capacity>0 && used+count>ev.capacity) throw new Error('Er zijn onvoldoende plaatsen beschikbaar. Neem contact op met InTeam Producties.');
    const changed=r[6]!==payload.status || Number(r[7])!==count || String(r[8]||'')!==companions;
    if(changed) {
      r[6]=payload.status;r[7]=count;r[8]=companions;r[9]=new Date();r[11]='Te versturen';
      // Apostrophe prevents user text from becoming a spreadsheet formula.
      const stored=r.slice(); if(/^[=+@\-]/.test(companions)) stored[8]="'"+companions;
      book_().getSheetByName('Gasten').getRange(g.row,1,1,14).setValues([stored]);
    }
    return {invitation:view_(r,ev),message:payload.status==='Ja'?'Je reservatie is bevestigd.':'Je afmelding is opgeslagen.'};
  });
}
function esc_(v) { return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function mailOptions_(r,confirmation,cfg,reminder) {
  const ev=event_(r[2]);
  const title=confirmation?(r[6]==='Ja'?'Je bent erbij!':'Je afmelding is ontvangen'):(reminder?'Mogen we jou verwelkomen?':'Jij bent uitgenodigd');
  const text=confirmation?(r[6]==='Ja'?'We bevestigen je reservatie voor '+r[7]+' persoon/personen.':'Bedankt om ons te laten weten dat je er niet bij kunt zijn.'):'We nodigen je van harte uit voor de feestelijke première van Everybody’s Talking About Jamie. Je uitnodiging is geldig voor maximaal '+r[3]+' personen.';
  const url=r[5]; if(!/^https:\/\//.test(url)) throw new Error('Genereer eerst een geldige link.');
  const options={to:String(r[1]).trim(),subject:title+' · Everybody’s Talking About Jamie',name:String(cfg.Afzendernaam||'InTeam Producties'),body:'Hallo '+r[0]+',\n\n'+text+'\n'+ev.name+'\n'+ev.date+'\n'+ev.venue+'\n\nBekijk je uitnodiging: '+url,htmlBody:'<div style="background:#321854;color:#fff;padding:36px;font:17px/1.6 Arial,sans-serif;max-width:640px;margin:auto"><p style="letter-spacing:3px">INTEAM PRODUCTIES NODIGT JE UIT</p><h1 style="color:#f6c6e2">'+esc_(title)+'</h1><h2>Hallo '+esc_(r[0])+',</h2><p>'+esc_(text)+'</p><p><b>'+esc_(ev.name)+'</b><br>'+esc_(ev.date)+'<br>'+esc_(ev.venue)+'</p><p><a style="display:inline-block;background:#efb9da;color:#321854;padding:16px 24px;text-decoration:none;font-weight:bold" href="'+esc_(url)+'">Bekijk je persoonlijke uitnodiging</a></p><p style="font-size:14px">Deze link is persoonlijk. Bewaar hem om je antwoord te wijzigen.</p></div>'};
  options.from='premiere@inteam-producties.be';
  options.replyTo='premiere@inteam-producties.be';
  return options;
}
function relayRequest_(method,path,payload) {
  const props=PropertiesService.getScriptProperties(),base=String(props.getProperty('MAIL_RELAY_URL')||'').replace(/\/$/,''),secret=props.getProperty('MAIL_RELAY_SECRET')||'';
  if(!/^https:\/\/[^?#]+$/.test(base)||secret.length<32) throw new Error('De one.com-verzendservice is nog niet gekoppeld.');
  const body=payload?JSON.stringify(payload):'',stamp=String(Math.floor(Date.now()/1000));
  const signature=Utilities.computeHmacSha256Signature(method+'\n'+path+'\n'+stamp+'\n'+body,secret,Utilities.Charset.UTF_8).map(x=>('0'+((x+256)%256).toString(16)).slice(-2)).join('');
  const options={method:method.toLowerCase(),headers:{'X-Jamie-Timestamp':stamp,'X-Jamie-Signature':signature},muteHttpExceptions:true,followRedirects:false};
  if(body){options.contentType='application/json; charset=utf-8';options.payload=Utilities.newBlob(body,'application/json').getBytes();}
  const response=UrlFetchApp.fetch(base+path+'.php',options);
  if(response.getResponseCode()!==200) throw new Error('Verzendservice gaf fout '+response.getResponseCode()+'. Controleer de mailstatus voor je opnieuw verstuurt.');
  const result=JSON.parse(response.getContentText());
  if(result.sender!=='premiere@inteam-producties.be') throw new Error('Onverwacht afzenderadres van de verzendservice.');
  return result;
}
function mailStatus_() {
  try {const r=relayRequest_('GET','/status');if(!Number.isInteger(r.remaining)||r.remaining<0||r.configured!==true)throw new Error('Ongeldige servicestatus.');return {ready:true,remaining:r.remaining,sender:r.sender};}
  catch(e){return {ready:false,remaining:0,sender:'premiere@inteam-producties.be',message:'Verzendservice niet bereikbaar of nog niet gekoppeld.'};}
}
function mailQuota_() {const s=mailStatus_();if(!s.ready)throw new Error(s.message);return s.remaining;}
function mail_(r,confirmation,cfg,reminder,jobId) {
  const options=mailOptions_(r,confirmation,cfg,reminder);
  const digest=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(r[4])+'|'+String(r[9])+'|'+(confirmation?'bevestiging':'uitnodiging')).map(x=>('0'+((x+256)%256).toString(16)).slice(-2)).join('');
  const result=relayRequest_('POST','/send',{id:jobId||digest,to:options.to,name:options.name,subject:options.subject,body:options.body,htmlBody:options.htmlBody});
  if(result.accepted!==true) throw new Error('Geen verzendbevestiging ontvangen. Controleer de mailstatus.');
}

function sendSelected_() {
  const s=SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  if(s.getName()!=='Gasten') throw new Error('Selecteer de gastenrijen op Gasten.');
  const selection=s.getActiveRange(),keys=[];
  for(let row=Math.max(2,selection.getRow());row<=selection.getLastRow();row++) keys.push(String(s.getRange(row,5).getValue()));
  const result=locked_(()=>queueGuests_(keys,'uitnodiging'));
  SpreadsheetApp.getActiveSpreadsheet().toast(result.added+' uitnodigingen klaargezet; '+result.skipped.length+' overgeslagen.');
}
function sendConfirmations_() {
  assertSender_();
  locked_(()=>{
    const cfg=config_();if(!truth_(cfg['Verzenden actief'])) return;
    let quota=mailQuota_(),processed=0;const start=Date.now(),rs=rows_('Gasten'),s=book_().getSheetByName('Gasten');
    for(let i=1;i<rs.length&&quota>0&&processed<15&&Date.now()-start<45000;i++) {
      const r=rs[i];if(r[11]!=='Te versturen'||!truth_(r[12])) continue;processed++;
      s.getRange(i+1,12).setValue('In behandeling — controleer bij onderbreking');SpreadsheetApp.flush();
      try {mail_(r,true,cfg);s.getRange(i+1,12).setValue('Verstuurd '+new Date().toISOString());quota--;}
      catch(e) {s.getRange(i+1,12).setValue('Fout — controleer voor opnieuw verzenden');s.getRange(i+1,14).setValue(e.message);}
    }
  });
}
function doGet(e) {
  if(e&&e.parameter&&e.parameter.beheer==='1'){
    const t=HtmlService.createTemplateFromFile('Admin');t.session='';
    return t.evaluate().setTitle('Jamie · Beheer aanmelden').addMetaTag('viewport','width=device-width, initial-scale=1');
  }
  const t=HtmlService.createTemplateFromFile('Index');
  return t.evaluate().setTitle('Jouw première · Jamie').addMetaTag('viewport','width=device-width, initial-scale=1').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
