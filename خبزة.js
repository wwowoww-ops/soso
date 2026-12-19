// خبزة.js — نقطة الدخول: تسجيل الدخول بالكوكيز (appstate) والاستماع للأحداث
"use strict";

const fs = require("fs");
const path = require("path");
const برتقال = require("./برتقال");

const START_AT = Date.now();
const APPSTATE_FILE = path.join(__dirname, "appstate.json");

// يقرأ appstate إما من متغيّر بيئة APPSTATE أو من ملف appstate.json بجانب هذا الملف.
function readAppState() {
    if (process.env.APPSTATE) {
        try {
            return JSON.parse(process.env.APPSTATE);
        } catch (e) {
            console.error("❌ متغيّر APPSTATE موجود لكن غير مفهوم (ليس JSON صحيحًا).");
        }
    }

    try {
        return JSON.parse(fs.readFileSync(APPSTATE_FILE, "utf8"));
    } catch (e) {
        console.error("❌ لا يوجد appstate.json بجانب الملف ولا متغيّر بيئة APPSTATE.");
        process.exit(1);
    }
}

// تحميل مكتبة الدخول: تدعم الحالتين (دالة مباشرة، أو { login })
function loadLogin() {
    const m = require("@dongdev/fca-unofficial");
    const fn = typeof m === "function" ? m : (m.login || m.default);

    if (typeof fn !== "function") {
        throw new Error("مكتبة الدخول غير صالحة.");
    }

    return fn;
}

const login = loadLogin();

login({ appState: readAppState() }, (err, api) => {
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

        برتقال.handle(api, event, START_AT).catch(e => {
            console.error("❌ خطأ أثناء معالجة حدث:", e);
        });
    });
});
