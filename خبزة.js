const fs=require("fs");const path=require("path");
var t0=Date.now();
var ck
try{ck=JSON.parse(process.env.COOKIES||"")}catch(e){console.log("متغير COOKIES ماهوش JSON صحيح");process.exit(1)}
if(!Array.isArray(ck)||!ck.length){console.log("حط الكوكيز في متغير COOKIES يا خويا");process.exit(1)}

var fca = require("@dongdev/fca-unofficial");
var login = typeof fca === "function"
    ? fca
    : (fca.login || fca.default);}catch(e){
console.log("أول محاولة فشلت:",e&&e.message)
try{
require("child_process").execSync('npm install --omit=dev --no-audit --no-fund --prefix "/app/fca-ayla"',{stdio:"inherit"})
}catch(e2){
console.log("فشل تنفيذ npm install لمكتبة fca-ayla:",e2&&e2.message)
}
try{fca=require("/app/fca-ayla")}catch(e3){
console.log("ما قدرتش نحمل مكتبة fca-ayla لحالي، الخطأ الحقيقي:")
console.log(e3&&e3.stack||e3)
console.log("جرب يدوي:")
console.log('cd /app/fca-ayla && npm install --omit=dev')
process.exit(1)
}
}
var login=typeof fca=="function"?fca:(fca.login||fca.default)

login({appState:ck},function(err,api){
if(err){console.log("ما نجمش ندخل",err);return process.exit(1)}
api.setOptions({listenEvents:true,selfListen:false})
console.log("دخلت، ايدي:",api.getCurrentUserID())
console.log("✅ تم تسجيل الدخول للحساب بنجاح | ID:",api.getCurrentUserID(),"| الوقت:",new Date().toISOString())

api.listenMqtt(function(err,ev){
if(err)return console.log("مشكل سمعان",err)

if(ev.type=="message"){
var b=(ev.body||"").trim()
if(b=="ابتايم"){
var s=Math.floor((Date.now()-t0)/1000)
var d=Math.floor(s/86400);s-=d*86400
var h=Math.floor(s/3600);s-=h*3600
var m=Math.floor(s/60);s-=m*60
var txt=(d?d+"ي ":"")+(h||d?h+"س ":"")+(m||h||d?m+"د ":"")+s+"ث"
api.sendMessage("⏱️ "+txt,ev.threadID)
}
return
}

if(ev.type=="event"&&ev.logMessageType=="log:subscribe"){
var me=String(api.getCurrentUserID())
var add=(ev.logMessageData&&ev.logMessageData.addedParticipants)||[]
var fiya=false
for(var i=0;i<add.length;i++){if(String(add[i].userFbId)==me){fiya=true;break}}
if(fiya){
console.log("✅ دخل البوت مجموعة | threadID:",ev.threadID,"| الوقت:",new Date().toISOString())
api.changeNickname("سوسو 🐣",ev.threadID,me,function(e){if(e)console.log("ما بدلتش الكنية",e)})
}
}

if(ev.type=="event"&&ev.logMessageType=="log:unsubscribe"){
var me2=String(api.getCurrentUserID())
var rem=(ev.logMessageData&&ev.logMessageData.removedParticipants)||[]
var out=ev.logMessageData&&ev.logMessageData.leftParticipantFbId&&String(ev.logMessageData.leftParticipantFbId)==me2
for(var j=0;j<rem.length&&!out;j++){if(String(rem[j].userFbId)==me2){out=true}}
if(out)console.log("⚠️ طلع البوت من مجموعة | threadID:",ev.threadID)
}
})
})
