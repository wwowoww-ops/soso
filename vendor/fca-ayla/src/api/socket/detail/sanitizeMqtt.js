"use strict";
/**
 * يعالج خللًا ملاحَظًا في خادم فيسبوك MQTT: أحيانًا يصل PUBACK (نوع الأمر 4) ببتّات أعلام
 * (flags) غير صفرية في البايت الأول، رغم أن المواصفة (MQTT 3.1.1 §3.4) تُلزم بأن تكون صفرًا.
 * محلّل mqtt-packet يرفض أي حزمة كهذه برسالة "Invalid header flag bits, must be 0x0 for
 * puback packet" ويُصدر خطأً على عميل mqtt، وهو ما يُغلق الاتصال فعليًا ويبدأ حلقة
 * إعادة اتصال متكررة — حتى مع تجاهل الخطأ على مستوى عميلنا، لأن الإغلاق يحدث داخل مكتبة mqtt
 * نفسها قبل أن يصل الخطأ إلينا.
 *
 * الحل: نقرأ حدود كل حزمة MQTT بأنفسنا (الترويسة الثابتة + حقل الطول المتغيّر) قبل أن تصل
 * البيانات إلى محلّل mqtt-packet، ونُصحّح بايت الترويسة فقط عندما يكون نوع الأمر PUBACK وبتّات
 * الأعلام غير صفرية — بقية أنواع الحزم وكل بايتات الحمولة (payload) تبقى بلا أي تغيير مهما كانت
 * قيمتها (حتى لو صادف أنها تشبه ترويسة PUBACK تالفة)، لأننا لا نتحرّك إلا على حدود حزم مؤكَّدة.
 *
 * عند أي التباس أو بيانات غير مكتملة لمدة طويلة بلا تفسير (أكثر من MAX_BUFFER بايت)، نتخلّى عن
 * التصحيح ونُمرّر البيانات كما هي دون أي تعديل (fail-open) بدل المخاطرة بتعليق الاتصال أو تلفه.
 */

const MAX_BUFFER = 2 * 1024 * 1024; // حدّ أمان: لا نحتفظ ببيانات غير مكتملة أكثر من هذا (حماية من تسرّب الذاكرة)
const PUBACK_CMD = 4;

// يقرأ حقل "الطول المتبقي" (remaining length) بترميز MQTT ذي البايت المتغيّر (حتى 4 بايتات،
// البت الأعلى في كل بايت = هل يستمر الحقل أم لا). يعيد null إن لم تكتمل البايتات بعد.
function readRemainingLength(data, from) {
    let multiplier = 1, value = 0, i = from, bytes = 0;

    while (i < data.length && bytes < 4) {
        const b = data[i];
        value += (b & 0x7f) * multiplier;
        multiplier *= 128;
        bytes++;
        i++;
        if ((b & 0x80) === 0) return { bytes, value };
    }

    if (bytes === 4) return { bytes, value, invalid: true }; // 4 بايتات ولم ينتهِ الحقل: قيمة غير صالحة أصلًا
    return null; // بايتات غير كافية بعد
}

// ينشئ معالِجًا بحالة خاصة به (carry بين استدعاءات onMessage المتعاقبة لنفس الاتصال)
function createMqttSanitizer() {
    let carry = null;

    return function sanitize(chunk) {
        let data = carry ? Buffer.concat([carry, chunk]) : chunk;
        carry = null;

        if (!data.length) return data;

        if (data.length > MAX_BUFFER) {
            // تعذّر تفسير الحدود لمدة طويلة: تخلَّ عن المحاولة، مرّر كما هو، صفّر الحالة
            return data;
        }

        let offset = 0;

        while (offset < data.length) {
            const start = offset;
            const first = data[offset];
            const cmd = first >> 4;

            const len = readRemainingLength(data, offset + 1);

            if (!len || len.invalid) {
                // الحقل غير مكتمل (أو غير صالح البتة) — خزّن ما تبقى وانتظر المزيد
                carry = data.slice(start);
                break;
            }

            const headerSize = 1 + len.bytes;
            const total = headerSize + len.value;

            if (start + total > data.length) {
                // الحزمة لم تكتمل بعد — خزّنها كاملة وانتظر بقية البايتات
                carry = data.slice(start);
                break;
            }

            if (cmd === PUBACK_CMD && (first & 0x0f) !== 0) {
                if (data === chunk) data = Buffer.from(data); // لا نُعدّل المخزن الأصلي القادم من الخارج
                data[offset] = 0x40;
            }

            offset += total;
        }

        return data.slice(0, offset);
    };
}

module.exports = { createMqttSanitizer, readRemainingLength };
