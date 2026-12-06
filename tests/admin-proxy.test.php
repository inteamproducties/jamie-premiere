<?php
declare(strict_types=1);
require_once __DIR__.'/../mail-service/admin-proxy.php';
$count=0;
function check(bool $ok, string $label): void {global $count;if(!$ok)throw new RuntimeException($label);$count++;echo "OK $label\n";}
function refused(callable $fn, string $label): void {try{$fn();}catch(AdminProxyError $e){check(true,$label);return;}throw new RuntimeException($label);}
$url='https://script.google.com/macros/s/test_deployment/exec';$secret=str_repeat('s',64);$calls=[];
$transport=function($method,$target,$body)use(&$calls,$secret){$calls[]=[$method,$target,$body];if($method==='POST'){$e=json_decode($body,true);$expected=hash_hmac('sha256',"POST\n/admin\n{$e['stamp']}\n{$e['nonce']}\n{$e['payload']}",$secret);check(hash_equals($expected,$e['signature']),'HMAC dekt exact het verzoek');check(strlen($e['nonce'])===64,'willekeurige nonce');return ['status'=>302,'location'=>'https://script.googleusercontent.com/macros/echo?user_content_key=test','body'=>''];}return ['status'=>200,'body'=>'{"ok":true,"result":{"guests":[]}}'];};
$p=new JamieAdminProxy($url,$secret,$transport);
$r=$p->forward('{"method":"adminApi","args":["session","snapshot",{}]}');
check($r['result']['guests']===[],'JSON-data doorgegeven');check(count($calls)===2&&$calls[0][0]==='POST'&&$calls[1][0]==='GET','POST niet herhaald bij ContentService redirect');check($calls[1][2]==='','geen credentials in redirect GET-body');
refused(fn()=>new JamieAdminProxy('https://evil.example/exec',$secret),'geen willekeurige upstream');
refused(fn()=>new JamieAdminProxy($url,'kort'),'geheim vereist');
refused(fn()=>$p->forward('{"method":"setup_","args":[]}'),'alleen expliciete openbare operaties');
refused(fn()=>$p->forward('{"method":"adminApi","args":[]}'),'onjuiste ariteit geweigerd');
refused(fn()=>$p->forward('{"method":"loginAdmin","args":["x","y"],"extra":true}'),'extra velden geweigerd');
refused(fn()=>$p->forward('geen json'),'ongeldige JSON geweigerd');
refused(fn()=>$p->forward(str_repeat('x',900001)),'te groot verzoek geweigerd');
foreach(['http://script.googleusercontent.com/macros/echo?x=1','https://evil.example/','https://script.googleusercontent.com.evil.example/macros/echo?x=1','https://accounts.google.com/']as$location){$bad=new JamieAdminProxy($url,$secret,fn()=>['status'=>302,'location'=>$location,'body'=>'']);refused(fn()=>$bad->forward('{"method":"getAdminLoginConfig","args":[]}'),'onveilige redirect geweigerd');}
$failureCalls=0;$bad=new JamieAdminProxy($url,$secret,function()use(&$failureCalls){$failureCalls++;throw new AdminProxyError(502,'onderbroken');});refused(fn()=>$bad->forward('{"method":"logoutAdmin","args":["x"]}'),'netwerkfout doorgegeven');check($failureCalls===1,'onzekere mutatie niet automatisch herhaald');
$bad=new JamieAdminProxy($url,$secret,fn()=>['status'=>200,'body'=>'<html>Google fout</html>']);refused(fn()=>$bad->forward('{"method":"getAdminLoginConfig","args":[]}'),'Google HTML wordt geen beheergegevens');
$cfg=['admin_origins'=>['https://inteamproducties.github.io']];check(jamie_admin_origin($cfg,'https://inteamproducties.github.io')==='https://inteamproducties.github.io','eigen webpagina toegestaan');
foreach(['','null','https://evil.example','https://inteamproducties.github.io.evil.example']as$origin)refused(fn()=>jamie_admin_origin($cfg,$origin),'andere origin geweigerd');
echo "$count controles geslaagd; geen externe verzoeken of mails.\n";
