// برتقال.js — كل منطق البوت: أمر "ابتايم" + تغيير الكنية عند دخول البوت لمجموعة جديدة
"use strict";

const NICKNAME = "سوسو 🐣";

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
async function handleMessage(api, event, startAt) {
    const text = (event.body || "").trim();

    if (text !== "ابتايم") return;

    const up = formatUptime(Date.now() - startAt);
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

async function handle(api, event, startAt) {
    if (event.type === "message") return handleMessage(api, event, startAt);
    if (event.type === "event") return handleEvent(api, event);
}

module.exports = { handle, formatUptime };
