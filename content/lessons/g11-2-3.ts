import type { InteractiveLesson } from "./types";

export const lesson: InteractiveLesson = {
  grade: "g11", code: "2-3", minutes: 12,
  steps: [
    {
      id: "hook", title: { ar: "الساعة 8 الصبح", en: "8 in the morning" }, page: { en: 49, ar: 45 },
      activity: {
        kind: "hook",
        body: { ar: "شركة صغيرة فتحت الصبح لقت 3 أجهزة ملفاتها مقفولة ورسالة بتطلب فدية. كله بيبصلك إنت.", en: "A small company opens in the morning and finds the files on 3 computers locked, with a ransom note. Everyone is looking at you." },
        ask: { ar: "أول إحساس ليك تعمل إيه؟", en: "What is your first instinct?" },
        options: [
          { text: { ar: "نرجّع الملفات من الـ backup فوراً", en: "Restore the files from backup at once" }, reply: { ar: "ده رد فعل ناس كتير. هتشوف بعد شوية ليه بيضيّع الـ backup.", en: "Many people would. You will soon see how that wastes the backup." } },
          { text: { ar: "نقفل كل حاجة ونمشي", en: "Switch everything off and leave" }, reply: { ar: "التسرّع من غير خطة بيكبّر الضرر. في ترتيب أحسن.", en: "A rushed, unplanned reaction makes the damage worse. There is a better order." } },
          { text: { ar: "نمشي على خطة متفق عليها من قبل كده", en: "Follow a plan agreed beforehand" }, reply: { ar: "بالظبط. الخطة دي 6 مراحل، وإنت اللي هتقودها.", en: "Exactly. That plan has 6 stages, and you are going to lead it." } },
        ],
      },
    },
    {
      id: "sort", title: { ar: "حصل ولا ممكن يحصل؟", en: "It happened, or it might?" }, page: { en: 49, ar: 45 },
      activity: {
        kind: "match",
        body: { ar: "الحادث الأمني (Security incident) حدث وقع فعلاً وأثّر في سرية المعلومات أو سلامتها أو توافرها، أو هددها بجدية. الخطر (Risk) احتمال إن حدث زي ده يقع. فرّق بينهم.", en: "A security incident is damage that has actually happened. A risk is a problem that may happen in the future. Tell them apart." },
        targets: [{ id: "incident", label: { ar: "حادث أمني", en: "Security incident" } }, { id: "risk", label: { ar: "خطر", en: "Risk" } }],
        items: [
          { text: { ar: "أرقام موبايلات العملا اتنشرت على الإنترنت.", en: "Customers' phone numbers were posted online." }, target: "incident", why: { ar: "تسريب معلومات: الضرر حصل خلاص.", en: "An information leak: the damage is done." } },
          { text: { ar: "ممكن موظف ينسى لابتوب الشغل في المواصلات.", en: "An employee might leave the work laptop on a bus." }, target: "risk", why: { ar: "لسه ما حصلش. ده احتمال، وبنستعدله.", en: "It has not happened. It is a possibility to prepare for." } },
          { text: { ar: "حد غيّر درجات على السيستم من غير إذن.", en: "Someone changed marks in the system without permission." }, target: "incident", why: { ar: "تلاعب بالبيانات، وده من الأنواع التلاتة: تسرب المعلومات، التلاعب بالبيانات، انقطاع الخدمة.", en: "Data tampering, one of the three types: leak, tampering, service outage." } },
          { text: { ar: "الموقع ممكن يقع لو دخل عليه عدد كبير يوم النتيجة.", en: "The website could go down if too many people visit on results day." }, target: "risk", why: { ar: "لسه شغال. لو وقع فعلاً يبقى حادث: انقطاع خدمة.", en: "It still works. If it does go down, that is an incident: a service outage." } },
        ],
      },
    },
    {
      id: "incident", title: { ar: "قود الاستجابة", en: "Lead the response" }, page: { en: 49, ar: 45 },
      activity: {
        kind: "incident",
        body: { ar: "كنت مجهّز خطة (التحضير)، ولسه مكتشف الهجوم (الاكتشاف). كل قرار غلط ممكن يزوّد الأجهزة المصابة.", en: "You had a plan ready (preparation) and have just found the attack (detection). A wrong decision can infect more computers." },
        done: 2,
        stages: [{ ar: "التحضير", en: "Preparation" }, { ar: "الاكتشاف", en: "Detection" }, { ar: "الاحتواء", en: "Containment" }, { ar: "الاستئصال", en: "Eradication" }, { ar: "الاستعادة", en: "Recovery" }, { ar: "الدروس المستفادة", en: "Prevention of recurrence" }],
        steps: [
          {
            ask: { ar: "3 أجهزة مصابة وعلى نفس الشبكة مع الباقي. تعمل إيه الأول؟", en: "3 infected computers share a network with the rest. What comes first?" }, answer: 1,
            options: [
              { text: { ar: "أرجّع الملفات من الـ backup", en: "Restore the files from backup" }, spreads: true, reply: { ar: "الـ malware لسه شغال، فقفل الملفات اللي رجّعتها وعدى أجهزة جديدة.", en: "The malware is still running. It locked the restored files too and spread to more computers." } },
              { text: { ar: "أفصل الأجهزة المصابة عن الشبكة", en: "Disconnect the infected computers from the network" }, reply: { ar: "ده الاحتواء (Containment): الضرر وقف عند 3 أجهزة وما بيزيدش.", en: "That is containment: the damage is limited and no longer growing." } },
              { text: { ar: "أدوّر على اللي عمل كده", en: "Look for who did it" }, spreads: true, reply: { ar: "مهم، بس بعدين. وإنت بتدوّر العدوى بتتنقل.", en: "Important, but later. While you search, the infection keeps moving." } },
            ],
          },
          {
            ask: { ar: "العدوى وقفت، بس الـ malware لسه على الأجهزة المفصولة.", en: "The spread has stopped, but the malware is still on the disconnected computers." }, answer: 0,
            options: [
              { text: { ar: "أشيل الـ malware وأقفل الثغرة اللي دخل منها", en: "Remove the malware and close the way it got in" }, reply: { ar: "ده الاستئصال (Eradication): إزالة التهديد وسببه. الأجهزة نضفت والباب اللي دخل منه اتقفل.", en: "That is eradication: the computers are clean and the way in is closed." } },
              { text: { ar: "أرجّع الأجهزة للشبكة وأكمّل شغل", en: "Reconnect the computers and carry on" }, spreads: true, reply: { ar: "لغيت الاحتواء بإيدك، والعدوى اتحركت تاني.", en: "You undid the containment yourself, and the infection moved again." } },
            ],
          },
          {
            ask: { ar: "الأجهزة نضيفة، بس الملفات لسه مقفولة والشغل واقف.", en: "The computers are clean, but the files are still locked and work has stopped." }, answer: 1,
            options: [
              { text: { ar: "أكتب تقرير عن السبب وأسيب الشغل واقف", en: "Write a report on the cause and leave work stopped" }, reply: { ar: "التقرير جاي، بس الناس محتاجة السيستم يرجع الأول.", en: "The report is coming, but people need the system back first." } },
              { text: { ar: "أرجّع الملفات من الـ backup وأشغّل السيستم", en: "Restore the files from backup and start the system" }, reply: { ar: "دي الاستعادة (Recovery). نفس الخطوة اللي كانت غلط في الأول بقت صح، لأن السبب اتشال.", en: "That is recovery. The same step that was wrong at the start is right now, because the cause is gone." } },
            ],
          },
          {
            ask: { ar: "كل حاجة رجعت تشتغل. خلصنا؟", en: "Everything works again. Are we done?" }, answer: 1,
            options: [
              { text: { ar: "أيوه، المشكلة اتحلت", en: "Yes, the problem is solved" }, reply: { ar: "لو ما عرفتش حصل إزاي، هيحصل تاني.", en: "If you do not learn how it happened, it will happen again." } },
              { text: { ar: "نحلل السبب وناخد إجراءات تمنعه", en: "Analyze the cause and take measures against it" }, reply: { ar: "الدروس المستفادة والتحسين (Prevention of recurrence)، آخر مرحلة. واللي اتعلمته بيدخل في التحضير للمرة الجاية.", en: "Prevention of recurrence, the last stage. What you learned feeds the preparation for next time." } },
            ],
          },
        ],
      },
    },
    {
      id: "risk", title: { ar: "تبدأ بأنهي خطر؟", en: "Which risk first?" }, page: { en: 50, ar: 46 },
      activity: {
        kind: "risk",
        body: { ar: "حجم الخطر = التأثير × الاحتمالية. مش هتقدر تحل كله مرة واحدة، فدوس على الأخطار من الأكبر للأصغر.", en: "Risk size = impact × likelihood. You cannot fix everything at once, so tap the risks from largest to smallest." },
        risks: [
          { text: { ar: "لابتوب عليه بيانات العملا يضيع", en: "A laptop with customer data gets lost" }, impact: 3, likelihood: 2 },
          { text: { ar: "الطابعة تعطل يوم", en: "The printer breaks for a day" }, impact: 1, likelihood: 2 },
          { text: { ar: "موظف يفتح مرفق خبيث، وبتوصلهم مرفقات كل أسبوع", en: "Staff open a malicious attachment, and some arrive every week" }, impact: 3, likelihood: 3 },
          { text: { ar: "الموقع يقع ساعة وقت الزحمة", en: "The website goes down for an hour at a busy time" }, impact: 2, likelihood: 2 },
        ],
        after: { ar: "الخطر اللي تأثيره كبير واحتماله كبير بييجي الأول. التأثير لوحده مش كفاية، ولا الاحتمالية لوحدها.", en: "The risk with both high impact and high likelihood comes first. Impact alone is not enough, and neither is likelihood." },
      },
    },
    {
      id: "trap", title: { ar: "حاسب تقع فيه", en: "Exam trap" }, page: { en: 50, ar: 46 },
      activity: { kind: "trap", claim: { ar: "في الاستجابة لحادث، الاستئصال بييجي قبل الاحتواء.", en: "In incident response, we remove the cause first and then contain the damage." }, truth: false, why: { ar: "الاحتواء الأول. الاستئصال بياخد وقت، ولو سبت الضرر ينتشر هتلاقي نفسك بتنضّف أجهزة أكتر كل شوية.", en: "Containment comes first. Removing the cause takes time, and if the damage keeps spreading you will have more and more computers to clean." } },
    },
    {
      id: "quiz", title: { ar: "أسئلة سريعة", en: "Quick questions" },
      activity: {
        kind: "quiz",
        questions: [
          { id: "q1", stem: { ar: "فصلنا السيرفر المصاب عن الشبكة. دي أنهي مرحلة؟", en: "We took the infected server off the network. Which stage is that?" }, options: [{ ar: "الاستئصال", en: "Eradication" }, { ar: "الاحتواء", en: "Containment" }, { ar: "الاستعادة", en: "Recovery" }], answer: 1, why: { ar: "الفصل بيوقف الانتشار، لكن السبب لسه موجود على السيرفر.", en: "Disconnecting stops the spread, but the cause is still on the server." } },
          { id: "q2", stem: { ar: "خطر تأثيره كبير جداً بس احتماله شبه معدوم، وخطر تاني تأثيره كبير واحتماله كبير. تبدأ بأنهي؟", en: "One risk has a huge impact but almost no likelihood. Another has high impact and high likelihood. Which first?" }, options: [{ ar: "الأول، تأثيره كبير", en: "The first, its impact is huge" }, { ar: "التاني", en: "The second" }, { ar: "الاتنين في نفس اللحظة", en: "Both at the same moment" }], answer: 1, why: { ar: "الحجم = التأثير × الاحتمالية، فالتاني أكبر.", en: "Size = impact × likelihood, so the second is larger." } },
          { id: "q3", stem: { ar: "رجّعنا السيستم من غير ما نعرف السبب. إيه المتوقع؟", en: "We restored the system without finding the cause. What should we expect?" }, options: [{ ar: "نفس الحادث ممكن يحصل تاني", en: "The same incident may happen again" }, { ar: "السيستم بقى أأمن", en: "The system is now safer" }, { ar: "مفيش حاجة تاني تتعمل", en: "Nothing more needs doing" }], answer: 0, why: { ar: "السبب لسه مكانه. عشان كده الترتيب مهم.", en: "The cause is still there. That is why the order matters." } },
        ],
      },
    },
    {
      id: "story", title: { ar: "الدرس كقصة واحدة", en: "The lesson as one story" },
      activity: {
        kind: "story",
        lines: [
          { ar: "قبل ما يحصل أي حاجة، الشركة كتبت خطة ووزّعت الأدوار: التحضير.", en: "Before anything happened, the company wrote a plan and gave out roles: preparation." },
          { ar: "في يوم اكتشفوا أجهزة مقفولة واتأكدوا إنه هجوم: الاكتشاف.", en: "One day they found locked computers and confirmed an attack: detection." },
          { ar: "فصلوها عن الشبكة قبل أي حاجة: الاحتواء. وبعدها شالوا الـ malware وقفلوا الثغرة: الاستئصال.", en: "They took them off the network before anything else: containment. Then they removed the malware: eradication." },
          { ar: "بعد ما السبب اتشال رجّعوا الـ backup: الاستعادة.", en: "With the cause gone, they restored the backup: recovery." },
          { ar: "وفي الآخر حللوا اللي حصل وحسّنوا الحماية عشان مايتكررش: الدروس المستفادة.", en: "Finally they analyzed what happened so it would not return: prevention of recurrence." },
          { ar: "وعشان مايقدروش يحموا كل حاجة مرة واحدة، رتبوا الأخطار: التأثير × الاحتمالية، والأكبر الأول.", en: "Since they could not guard everything at once, they ranked the risks by impact × likelihood, largest first." },
        ],
      },
    },
  ],
};
