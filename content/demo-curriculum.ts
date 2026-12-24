import type { Domain } from "@/lib/db/domain";

/** Snapshot of the Grade 11 rows in supabase/seed.sql, so the /demo prototype runs without a database. */
export const DEMO_UNITS: { code: string; domain: Domain; ar: string; en: string; lessons: { code: string; ar: string; en: string }[] }[] = [
  {
    code: "1", domain: "society", ar: "تكنولوجيا المعلومات والمجتمع", en: "Information Technology and Society",
    lessons: [
      { code: "1-1", ar: "تطور تكنولوجيا المعلومات والتحول الاجتماعي", en: "Development of Information Technology and Social Transformation" },
      { code: "1-2", ar: "كيف يعمل الذكاء الاصطناعي", en: "How AI Works" },
      { code: "1-3", ar: "الذكاء الاصطناعي في الحياة اليومية والصناعة", en: "AI in Daily Life and Industry" },
      { code: "1-4", ar: "القضايا الأخلاقية للذكاء الاصطناعي", en: "Ethical Issues with AI" },
    ],
  },
  {
    code: "2", domain: "cipher", ar: "الأمن السيبراني", en: "Cybersecurity",
    lessons: [
      { code: "2-1", ar: "تقنيات التشفير والمصادقة", en: "Cryptographic Technologies and Authentication" },
      { code: "2-2", ar: "تصميم أمن الشبكات", en: "Network Security Design" },
      { code: "2-3", ar: "الاستجابة للحوادث وإدارة المخاطر", en: "Incident Response and Risk Management" },
    ],
  },
  {
    code: "3", domain: "protocol", ar: "تطبيقات الويب", en: "Web Applications",
    lessons: [
      { code: "3-1", ar: "البنية العامة لتطبيقات الويب", en: "The Overall Structure of Web Applications" },
      { code: "3-2", ar: "طرق الاتصال في تطبيقات الويب", en: "Web Application Communication Methods" },
      { code: "3-3", ar: "أساسيات تكنولوجيا الواجهة الأمامية", en: "Fundamentals of Frontend Technology" },
    ],
  },
  {
    code: "4", domain: "swatch", ar: "تصميم الويب والوسائط", en: "Web and Media Design",
    lessons: [
      { code: "4-1", ar: "أنواع الوسائط وخصائصها", en: "Types and Characteristics of Media" },
      { code: "4-2", ar: "تصميم المعلومات وتجربة المستخدم للمواقع", en: "Information Design and User Experience for Websites" },
      { code: "4-3", ar: "أساليب تقييم المواقع الإلكترونية", en: "Methods for Evaluating Websites" },
      { code: "4-4", ar: "عملية التحسين التكراري للمواقع", en: "The Iterative Improvement Process for Websites" },
    ],
  },
  {
    code: "5", domain: "data", ar: "جمع البيانات وتنقيتها", en: "Data Collection and Cleaning",
    lessons: [
      { code: "5-1", ar: "طرق جمع البيانات", en: "Methods of Data Collection" },
      { code: "5-2", ar: "تنقية البيانات وتحويلها", en: "Data Cleaning and Transformation" },
      { code: "5-3", ar: "البيانات المفتوحة وواجهات برمجة التطبيقات", en: "Open Data and APIs" },
    ],
  },
  {
    code: "6", domain: "signal", ar: "التحليل والتواصل", en: "Analysis and Communication",
    lessons: [
      { code: "6-1", ar: "الاستدلال الإحصائي", en: "Statistical Inference" },
      { code: "6-2", ar: "استخدام تحليل الانحدار وتقييمه", en: "Use and Evaluation of Regression Analysis" },
      { code: "6-3", ar: "تمثيل البيانات المرئي والتواصل", en: "Data Visualization and Communication" },
    ],
  },
  {
    code: "7", domain: "neuron", ar: "التعلم الآلي والذكاء الاصطناعي", en: "Machine Learning and Artificial Intelligence",
    lessons: [
      { code: "7-1", ar: "أساسيات التعلم الآلي", en: "The Basics of Machine Learning" },
      { code: "7-2", ar: "الشبكات العصبية والتعلم العميق", en: "Neural Networks and Deep Learning" },
      { code: "7-3", ar: "نماذج اللغة الكبيرة والذكاء الاصطناعي التوليدي", en: "Large Language Models (LLM) and Generative AI" },
    ],
  },
];
