const fs=require("fs");const path=require("path");
var t0=Date.now();
var ck
if(process.env.COOKIES&&process.env.COOKIES.trim()){
try{ck=JSON.parse(process.env.COOKIES)}catch(e){console.log("متغير COOKIES ماهوش JSON صحيح");process.exit(1)}
}else{
var raw=""
try{raw=fs.readFileSync(path.join(__dirname,"cookies.json"),"utf8")}catch(e){raw=""}
try{ck=JSON.parse(raw)}catch(e){
if(raw.trim()){console.log("متغير COOKIES ماهوش JSON صحيح");process.exit(1)}
ck=[]
}
}
if(!Array.isArray(ck)||!ck.length){console.log("حط الكوكيز في متغير COOKIES يا خويا");process.exit(1)}

var fca = require("fca-unofficial");
var login = typeof fca === "function" ? fca : (fca.login || fca.default);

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
