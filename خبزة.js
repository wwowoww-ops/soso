// خبزة.js — كل كود البوت: تسجيل الدخول، الاستماع، أمر "ابتايم"، وتغيير الكنية عند الدخول لمجموعة جديدة
"use strict";

const fs = require("fs");
const path = require("path");

const NICKNAME = "سوسو 🐣";
const START_AT = Date.now();

const appState = JSON.parse(
    fs.readFileSync(path.join(__dirname, "برتقال.json"), "utf8")
);

// يحوّل الفرق بين وقتين (مللي ثانية) لنص مقروء "Xي Xس Xد Xث"
function formatUptime(ms) {
    let s = Math.floor(ms / 1000);

    const days = Math.floor(s / 86400); s -= days * 86400;
    const hours = Math.floor(s / 3600); s -= hours * 3600;
    const mins = Math.floor(s / 60); s -= mins * 60;
    const secs = s;

    const parts = [];
    if (days) parts.push(days + "ي");
    if (hours || days) parts.push(hours + "س");
    if (mins || hours || days) parts.push(mins + "د");
    parts.push(secs + "ث");

    return parts.join(" ");
}

// أمر "ابتايم": يرد بمدة تشغيل البوت منذ آخر تشغيل
async function handleMessage(api, event) {
    const text = (event.body || "").trim();

    if (text !== "ابتايم") return;

    const up = formatUptime(Date.now() - START_AT);
    await api.sendMessage("⏱️ مدة التشغيل: " + up, event.threadID);
}

// عند دخول البوت نفسه لمجموعة جديدة (أضافه شخص ما)، يغيّر كنيته تلقائيًا
async function handleEvent(api, event) {
    if (event.logMessageType !== "log:subscribe") return;

    const me = String(api.getCurrentUserID());
    const added = (event.logMessageData && event.logMessageData.addedParticipants) || [];
    const iWasAdded = added.some(p => String(p.userFbId) === me);

    if (!iWasAdded) return;

    api.changeNickname(NICKNAME, event.threadID, me, err => {
        if (err) console.error("❌ فشل تغيير الكنية عند الدخول:", err);
    });
}

async function handle(api, event) {
    if (event.type === "message") return handleMessage(api, event);
    if (event.type === "event") return handleEvent(api, event);
}

// تحميل مكتبة الدخول. إذا لم تكن مثبَّتة، يثبّتها البوت نفسه تلقائيًا (npm install)
// حتى لا تحتاج تنفّذ أي أمر يدويًا.
function loadLogin() {
    const LIB = "@dongdev/fca-unofficial";

    let m;
    try {
        m = require(LIB);
    } catch (e) {
        console.log("📦 المكتبة غير مثبَّتة، جارٍ تثبيتها تلقائيًا (قد يأخذ دقيقة)...");

        const { execSync } = require("child_process");
        execSync("npm install " + LIB + " --no-save --no-audit --no-fund", {
            cwd: __dirname,
            stdio: "inherit"
        });

        m = require(LIB);
    }

    const fn = typeof m === "function" ? m : (m.login || m.default);

    if (typeof fn !== "function") {
        throw new Error("مكتبة الدخول غير صالحة.");
    }

    return fn;
}

if (!Array.isArray(appState) || !appState.length) {
    console.error("❌ برتقال.json فارغ. الصق مصفوفة الكوكيز (appstate) فيه قبل التشغيل.");
    process.exit(1);
}

const login = loadLogin();

login({ appState }, (err, api) => {
    if (err) {
        console.error("❌ فشل تسجيل الدخول:", err);
        return process.exit(1);
    }

    api.setOptions({ listenEvents: true, selfListen: false });

    console.log("✅ تم الدخول. المعرّف: " + api.getCurrentUserID());

    api.listenMqtt((err, event) => {
        if (err) {
            console.error("❌ خطأ في الاستماع:", err);
            return;
        }

        handle(api, event).catch(e => {
            console.error("❌ خطأ أثناء معالجة حدث:", e);
        });
    });
});
