var t0=Date.now();
var ck
if(!process.env.COOKIES||!process.env.COOKIES.trim()){console.log("حط الكوكيز في متغير البيئة COOKIES يا خويا");process.exit(1)}
try{ck=JSON.parse(process.env.COOKIES)}catch(e){console.log("متغير COOKIES ماهوش JSON صحيح");process.exit(1)}
if(!Array.isArray(ck)||!ck.length){console.log("متغير COOKIES فارغ");process.exit(1)}

var fca=require("fca-ayla")
var login=typeof fca=="function"?fca:(fca.login||fca.default)

login({appState:ck},function(err,api){
if(err){console.log("ما نجمش ندخل",err);return process.exit(1)}
api.setOptions({listenEvents:true,selfListen:false})
console.log("✅ دخلت، ايدي:",api.getCurrentUserID(),"|",new Date().toISOString())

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
console.log("✅ دخلت مجموعة جديدة | threadID:",ev.threadID)
api.changeNickname("سوسو 🐣",ev.threadID,me,function(e){if(e)console.log("ما بدلتش الكنية",e)})
}
}
})
})
