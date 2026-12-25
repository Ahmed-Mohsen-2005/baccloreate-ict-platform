import type { InteractiveLesson } from "./types";

const PLACE = { ar: "المكان", en: "Where from" };
const IDENTITY = { ar: "الهوية", en: "Identity" };
const RIGHT = { ar: "الصلاحية", en: "Permission" };

export const lesson: InteractiveLesson = {
  grade: "g11", code: "2-2", minutes: 12,
  steps: [
    {
      id: "hook", title: { ar: "قفل واحد على الباب", en: "One lock on the door" }, page: { en: 42, ar: 39 },
      activity: {
        kind: "hook",
        body: { ar: "شركة عندها موقع مفتوح للناس، وموظفين بيشتغلوا من البيت، وبيانات عملا سرية. وكل اللي بيحميها قفل واحد قوي على باب الشبكة.", en: "A company has a public website, staff working from home and confidential customer data. All that protects it is one strong lock on the network's door." },
        ask: { ar: "لو القفل ده اتكسر، إيه اللي يحصل؟", en: "If that lock is picked, what happens?" },
        options: [
          { text: { ar: "ولا حاجة، القفل قوي", en: "Nothing, the lock is strong" }, reply: { ar: "أي قفل ممكن يتكسر. السؤال الصح: إيه اللي بعده؟", en: "Any lock can be picked. The right question is what comes after it." } },
          { text: { ar: "كل اللي جوه يبقى مكشوف", en: "Everything inside is exposed" }, reply: { ar: "بالظبط. عشان كده هتبني طبقات، ولو واحدة وقعت اللي بعدها يصدّ.", en: "Exactly. That is why you will build layers, so when one falls the next one holds." } },
        ],
      },
    },
    {
      id: "firewall", title: { ar: "إنت جدار الحماية", en: "You are the firewall" }, page: { en: 42, ar: 39 },
      activity: {
        kind: "firewall",
        body: { ar: "جدار الحماية (Firewall) واقف على مدخل ومخرج الشبكة، وبيسمح أو يمنع حسب قواعد متحددة قبل كده. اكتب القواعد، وبعدها شغّل المرور.", en: "A firewall stands at the network's entry and exit point and allows or denies traffic by rules set in advance. Write the rules, then run the traffic." },
        rules: [
          { from: { ar: "زائر من الإنترنت", en: "A visitor from the internet" }, to: { ar: "سيرفر الموقع", en: "The web server" }, allow: true, right: { ar: "الموقع معمول عشان الناس تفتحه.", en: "The website exists for people to open it." }, wrong: { ar: "كده محدش هيعرف يفتح موقع الشركة.", en: "Now nobody can open the company's website." } },
          { from: { ar: "زائر من الإنترنت", en: "A visitor from the internet" }, to: { ar: "سيرفر قاعدة البيانات مباشرة", en: "The database server, directly" }, allow: false, right: { ar: "محدش من بره ليه شغل مباشر بقاعدة البيانات.", en: "Nobody outside has any business reaching the database directly." }, wrong: { ar: "كده أي حد على الإنترنت بقى قدام بيانات العملا.", en: "Now anyone on the internet stands in front of the customer data." } },
          { from: { ar: "جهاز مجهول من بره", en: "An unknown machine outside" }, to: { ar: "أجهزة الموظفين", en: "The staff computers" }, allow: false, right: { ar: "اتصال مش مصرّح بيه، فاتمنع على الباب.", en: "Unauthorized communication, stopped at the door." }, wrong: { ar: "جهاز محدش يعرفه دخل على أجهزة الموظفين.", en: "A machine nobody knows is now on the staff computers." } },
        ],
      },
    },
    {
      id: "dmz", title: { ar: "حط كل سيرفر في مكانه", en: "Put each server in its place" }, page: { en: 42, ar: 39 },
      activity: {
        kind: "zones",
        body: { ar: "كل السيرفرات دلوقتي جوه الشبكة الداخلية. الـ DMZ (المنطقة المعزولة) مكان منفصل للسيرفرات المكشوفة للناس. دوس على السيرفر عشان تنقله، وبعدها جرّب هجوم على الموقع.", en: "Every server is inside the internal network. The DMZ is a separate area for servers exposed to the outside. Tap a server to move it, then try an attack on the website." },
        servers: [
          { id: "web", label: { ar: "سيرفر الموقع", en: "Web server" }, zone: "dmz", wrong: { ar: "الموقع اتخرق وهو جوه الشبكة الداخلية، فالهجوم وصل لكل اللي جنبه.", en: "The website was breached while inside the internal network, so the attack reached everything next to it." } },
          { id: "mail", label: { ar: "سيرفر الإيميل", en: "Mail server" }, zone: "dmz", wrong: { ar: "سيرفر الإيميل كمان مكشوف للإنترنت، فوجوده جوه بيفتح طريق للشبكة الداخلية.", en: "The mail server also faces the internet, so keeping it inside opens a way into the internal network." } },
          { id: "db", label: { ar: "بيانات العملا", en: "Customer data" }, zone: "internal", wrong: { ar: "بيانات العملا بقت في المنطقة المكشوفة جنب الموقع. دي مكانها جوه.", en: "The customer data now sits in the exposed area beside the website. It belongs inside." } },
        ],
        safe: { ar: "الموقع اتخرق، بس الهجوم وقف في الـ DMZ والشبكة الداخلية سليمة. الـ DMZ مابتمنعش الهجوم، بتمنع ضرره يوصل لجوه.", en: "The website was breached, but the attack stopped in the DMZ and the internal network is fine. A DMZ does not prevent the attack; it keeps the damage from getting inside." },
      },
    },
    {
      id: "layers", title: { ar: "أربع طبقات", en: "Four layers" }, page: { en: 43, ar: 40 },
      activity: {
        kind: "match",
        body: { ar: "الدفاع في العمق (Defense in depth) يعني طبقات ورا بعض، ولو واحدة اتخرقت اللي بعدها تحمي. كل إجراء ده في أنهي طبقة؟", en: "Defense in depth means layers behind each other, so when one is breached the next still protects. Which layer does each measure belong to?" },
        targets: [
          { id: "entry", label: { ar: "مدخل الشبكة", en: "Network entry" } },
          { id: "path", label: { ar: "مسار الاتصال", en: "Communication path" } },
          { id: "place", label: { ar: "مكان السيرفرات", en: "Server placement" } },
          { id: "end", label: { ar: "الأجهزة الطرفية (Endpoints)", en: "Endpoints" } },
        ],
        items: [
          { text: { ar: "موظف على Wi-Fi في كافيه، والـ VPN بيعمله نفق مشفّر لشبكة الشركة.", en: "An employee on café Wi-Fi, with a VPN making an encrypted tunnel to the company's network." }, target: "path", why: { ar: "الـ VPN بيشفّر الطريق نفسه، فخطر التنصت بيقل حتى على Wi-Fi عام.", en: "The VPN encrypts the path itself, so eavesdropping is less of a risk even on public Wi-Fi." } },
          { text: { ar: "مضاد الفيروسات ونظام التشغيل متحدّثين على كل لابتوب.", en: "Antivirus and the operating system are up to date on every laptop." }, target: "end", why: { ar: "دي حماية على الجهاز نفسه، آخر طبقة.", en: "That protects the device itself, the last layer." } },
          { text: { ar: "قواعد بتمنع أي اتصال مش مصرّح بيه يدخل من الأول.", en: "Rules that stop unauthorized communication from coming in at all." }, target: "entry", why: { ar: "ده شغل جدار الحماية على الباب.", en: "That is the firewall's job at the door." } },
          { text: { ar: "سيرفر الموقع متشال من جنب بيانات العملا.", en: "The web server is kept away from the customer data." }, target: "place", why: { ar: "دي الـ DMZ: مكان السيرفر نفسه طبقة حماية.", en: "That is the DMZ: where a server sits is itself a layer." } },
        ],
      },
    },
    {
      id: "zero", title: { ar: "ماتثقش، اتحقق", en: "Don't trust, verify" }, page: { en: 43, ar: 40 },
      activity: {
        kind: "match",
        body: { ar: "الطريقة القديمة كانت بتثق في أي حد جوه الشبكة. Zero trust (انعدام الثقة) بيتحقق من كل طلب، حتى اللي جاي من جوه. احكم إنت بـ zero trust.", en: "The old way trusted anyone inside the network. Zero trust verifies every request, even from inside. You decide, using zero trust." },
        targets: [{ id: "allow", label: { ar: "يدخل", en: "Let in" } }, { id: "deny", label: { ar: "يتمنع", en: "Stop" } }],
        items: [
          { text: { ar: "طلب لملف العملا", en: "A request for the customer file" }, facts: [{ label: PLACE, value: { ar: "جوه الشركة", en: "Inside the company" } }, { label: IDENTITY, value: { ar: "ما اتأكدتش", en: "Not verified" } }], target: "deny", why: { ar: "الطريقة القديمة كانت هتدخّله عشان هو «جوه». المكان مش دليل.", en: "The old way would have let it in for being inside. A location proves nothing." } },
          { text: { ar: "طلب لملف العملا", en: "A request for the customer file" }, facts: [{ label: PLACE, value: { ar: "من البيت", en: "From home" } }, { label: IDENTITY, value: { ar: "اتأكدت", en: "Verified" } }, { label: RIGHT, value: { ar: "موجودة", en: "Granted" } }], target: "allow", why: { ar: "هوية اتأكدت وصلاحية موجودة، فيدخل من أي مكان. ده اللي خلّى الشغل من البيت والـ cloud ممكنين.", en: "Verified, with permission, so it gets in from anywhere. That is what suits remote work and the cloud." } },
          { text: { ar: "طلب لملف المرتبات", en: "A request for the salaries file" }, facts: [{ label: PLACE, value: { ar: "جوه الشركة", en: "Inside the company" } }, { label: IDENTITY, value: { ar: "اتأكدت", en: "Verified" } }, { label: RIGHT, value: { ar: "مش موجودة", en: "Not granted" } }], target: "deny", why: { ar: "عرفنا هو مين، بس الملف ده مش من صلاحياته. التحقق هوية وصلاحية مع بعض.", en: "We know who it is, but this file is not theirs to open. Verifying means identity and permission together." } },
        ],
      },
    },
    {
      id: "trap", title: { ar: "حاسب تقع فيه", en: "Exam trap" }, page: { en: 43, ar: 40 },
      activity: { kind: "trap", claim: { ar: "الدفاع في العمق و zero trust اسمين لنفس الحاجة.", en: "Defense in depth and zero trust are two names for the same thing." }, truth: false, why: { ar: "الدفاع في العمق بيسأل: كام طبقة بتحميني؟ و zero trust بيسأل: اتحققت من الطلب ده؟ الأول طبقات، والتاني تحقق في كل مرة، وبيشتغلوا مع بعض.", en: "Defense in depth asks how many layers protect me. Zero trust asks whether this request was verified. One is layers, the other is checking every time, and they work together." } },
    },
    {
      id: "quiz", title: { ar: "أسئلة سريعة", en: "Quick questions" },
      activity: {
        kind: "quiz",
        questions: [
          { id: "q1", stem: { ar: "موظفة مسافرة وعايزة تفتح ملفات الشركة من Wi-Fi الفندق. تستخدم إيه؟", en: "An employee is travelling and needs company files over hotel Wi-Fi. What should they use?" }, options: [{ ar: "DMZ", en: "A DMZ" }, { ar: "VPN", en: "A VPN" }, { ar: "مضاد فيروسات", en: "Antivirus software" }], answer: 1, why: { ar: "الـ VPN بيعمل نفق مشفّر فوق الإنترنت لحد شبكة الشركة.", en: "A VPN makes an encrypted tunnel over the internet to the company's network." } },
          { id: "q2", stem: { ar: "إيه الفايدة الأساسية من الـ DMZ؟", en: "What is a DMZ mainly for?" }, options: [{ ar: "الموقع يبقى أسرع", en: "Making the website faster" }, { ar: "الموقع مايتهاجمش خالص", en: "Making sure the website is never attacked" }, { ar: "لو الموقع اتخرق، الشبكة الداخلية تفضل محمية", en: "Keeping the internal network safe if the website is breached" }], answer: 2, why: { ar: "الـ DMZ بتعزل السيرفرات المكشوفة، فالضرر مايوصلش لجوه.", en: "It isolates the exposed servers, so damage does not get inside." } },
          { id: "q3", stem: { ar: "ليه حماية «المحيط» لوحدها مابقتش كفاية؟", en: "Why is protecting only the perimeter no longer enough?" }, options: [{ ar: "الـ cloud والشغل من بعيد خلّوا «جوه» و«بره» مش واضحين", en: "The cloud and remote work blurred inside and outside" }, { ar: "جدران الحماية مابقتش بتشتغل", en: "Firewalls stopped working" }, { ar: "الإنترنت بقى أسرع", en: "The internet got faster" }], answer: 0, why: { ar: "لما الموظف والبيانات بره المبنى، مابقاش في سور واحد يتحمى.", en: "When staff and data are both outside the building, there is no single wall left to guard." } },
        ],
      },
    },
    {
      id: "story", title: { ar: "الدرس كقصة واحدة", en: "The lesson as one story" },
      activity: {
        kind: "story",
        lines: [
          { ar: "شبكة الشركة فيها بيانات مهمة، وقفل واحد على الباب مش كفاية.", en: "A company's network holds important data, and one lock on the door is not enough." },
          { ar: "على الباب جدار حماية، بيسمح ويمنع بقواعد متحددة قبل كده.", en: "At the door stands a firewall, allowing and denying by rules set in advance." },
          { ar: "اللي شغال من بره بييجي في نفق مشفّر اسمه VPN.", en: "People working outside arrive through an encrypted tunnel, the VPN." },
          { ar: "الموقع والإيميل قاعدين في الـ DMZ، فلو اتخرقوا البيانات جوه في أمان.", en: "The website and mail sit in the DMZ, so if they are breached the data inside stays safe." },
          { ar: "وكل جهاز عليه مضاد فيروسات وتحديثات. الأربعة مع بعض اسمهم الدفاع في العمق.", en: "Every device has antivirus and updates. The four together are called defense in depth." },
          { ar: "وفوق ده zero trust: مفيش طلب بيتصدّق لوحده، كل مرة بنتحقق.", en: "On top of that comes zero trust: no request is believed by itself, and each one is verified." },
        ],
      },
    },
  ],
};
