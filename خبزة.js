const fs=require("fs");const path=require("path");
var t0=Date.now();
var ck
try{ck=JSON.parse(fs.readFileSync(path.join(__dirname,"برتقال.json"),"utf8"))}catch(e){console.log("ماكاين برتقال.json ولا هو خايب");process.exit(1)}
if(!ck||!ck.length){console.log("حط الكوكيز في برتقال.json يا خويا");process.exit(1)}

var fca
try{fca=require("@dongdev/fca-unofficial")}catch(e){
console.log("أول محاولة فشلت:",e&&e.message)
try{
require("child_process").execSync('npm install @dongdev/fca-unofficial --no-save --no-audit --no-fund --prefix "'+__dirname+'"',{stdio:"inherit"})
}catch(e2){
console.log("فشل تنفيذ npm install:",e2&&e2.message)
}
try{fca=require("@dongdev/fca-unofficial")}catch(e3){
console.log("ما قدرتش نثبت المكتبة لحالي، الخطأ الحقيقي:")
console.log(e3&&e3.stack||e3)
console.log("جرب يدوي:")
console.log('cd "'+__dirname+'" && npm install @dongdev/fca-unofficial')
process.exit(1)
}
}
var login=typeof fca=="function"?fca:(fca.login||fca.default)

login({appState:ck},function(err,api){
if(err){console.log("ما نجمش ندخل",err);return process.exit(1)}
api.setOptions({listenEvents:true,selfListen:false})
console.log("دخلت، ايدي:",api.getCurrentUserID())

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
api.changeNickname("سوسو 🐣",ev.threadID,me,function(e){if(e)console.log("ما بدلتش الكنية",e)})
}
}
})
})
