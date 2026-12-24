import type { Domain } from "@/lib/db/domain";

type FallbackLesson = { code: string; ar: string | null; en: string; domain: Domain | null };
type FallbackUnit = { code: string; domain: Domain; term: number | null; ar: string | null; en: string; lessons: FallbackLesson[] };
export type FallbackGrade = { code: "g10" | "g11"; number: number; ar: string; en: string; editions: ("ar" | "en")[]; units: FallbackUnit[] };

/**
 * Snapshot of the public curriculum in supabase/seed.sql. The database is the source of truth;
 * this keeps the public pages open when it cannot be reached, and feeds the /demo prototype.
 */
export const FALLBACK_CURRICULUM: FallbackGrade[] = [
  { code: "g10", number: 10, ar: "أولى ثانوي", en: "Grade 10", editions: ["en"], units: [
      { code: "1", domain: "society", term: null, ar: null, en: "What is Information?", lessons: [
        { code: "1-1", ar: null, en: "Information and Media", domain: null },
        { code: "1-2", ar: null, en: "Information Ethics", domain: null },
      ] },
      { code: "2", domain: "society", term: null, ar: null, en: "Regulations and Rights in the Information Society", lessons: [
        { code: "2-1", ar: null, en: "Personal Information", domain: null },
        { code: "2-2", ar: null, en: "Intellectual Property Rights", domain: null },
        { code: "2-3", ar: null, en: "Utilization and Disclosure of Information", domain: null },
      ] },
      { code: "3", domain: "cipher", term: null, ar: null, en: "Information Security", lessons: [
        { code: "3-1", ar: null, en: "Threats and Countermeasures in Information Security [1]", domain: null },
        { code: "3-2", ar: null, en: "Threats and Countermeasures in Information Security [2]", domain: null },
        { code: "3-3", ar: null, en: "Threats and Countermeasures in Information Security [3]", domain: null },
        { code: "3-4", ar: null, en: "Information Technology for Safety [1]", domain: null },
        { code: "3-5", ar: null, en: "Information Technology for Safety [2]", domain: null },
      ] },
      { code: "4", domain: "society", term: null, ar: null, en: "Information Technology and Society", lessons: [
        { code: "4-1", ar: null, en: "Development of Information Technology", domain: null },
      ] },
      { code: "5", domain: "society", term: null, ar: null, en: "Communication", lessons: [
        { code: "5-1", ar: null, en: "Development of Communication Methods", domain: null },
        { code: "5-2", ar: null, en: "Communication and Its Forms", domain: null },
        { code: "5-3", ar: null, en: "Internet and Communication", domain: null },
      ] },
      { code: "6", domain: "swatch", term: null, ar: null, en: "Information Design", lessons: [
        { code: "6-1", ar: null, en: "Analog and Digital", domain: null },
        { code: "6-2", ar: null, en: "Binary and Amount of Information", domain: null },
        { code: "6-3", ar: null, en: "Hexadecimal", domain: null },
        { code: "6-4", ar: null, en: "Digital Representation of Characters", domain: null },
        { code: "6-5", ar: null, en: "Numerical Calculations [1]", domain: null },
        { code: "6-6", ar: null, en: "Numerical Calculations [2]", domain: null },
        { code: "6-7", ar: null, en: "Digitalization of Sound", domain: null },
        { code: "6-8", ar: null, en: "Digitization of Images", domain: null },
        { code: "6-9", ar: null, en: "Digital Representation and Compression Technology for Videos", domain: null },
        { code: "6-10", ar: null, en: "Information Design", domain: null },
      ] },
      { code: "7", domain: "swatch", term: null, ar: null, en: "Computers", lessons: [
        { code: "7-1", ar: null, en: "Computer Configuration", domain: null },
        { code: "7-2", ar: null, en: "Computer Software", domain: null },
        { code: "7-3", ar: null, en: "Logic Circuits", domain: null },
      ] },
      { code: "8", domain: "protocol", term: null, ar: null, en: "Networks", lessons: [
        { code: "8-1", ar: null, en: "Computer Networks", domain: null },
        { code: "8-2", ar: null, en: "IP Addresses and Domain Names", domain: null },
        { code: "8-3", ar: null, en: "Communication Protocol", domain: null },
        { code: "8-4", ar: null, en: "Mechanism of Web Pages and Emails", domain: null },
        { code: "8-5", ar: null, en: "Network Transfer Speed", domain: null },
      ] },
      { code: "9", domain: "protocol", term: null, ar: null, en: "Databases", lessons: [
        { code: "9-1", ar: null, en: "Database [1]", domain: null },
        { code: "9-2", ar: null, en: "Database [2]", domain: null },
        { code: "9-3", ar: null, en: "Various Information Systems", domain: null },
      ] },
      { code: "10", domain: "data", term: null, ar: null, en: "Data Analysis", lessons: [
        { code: "10-1", ar: null, en: "Types of Data and Analysis", domain: null },
        { code: "10-2", ar: null, en: "Data Analysis [1]", domain: null },
        { code: "10-3", ar: null, en: "Data Analysis [2]", domain: null },
        { code: "10-4", ar: null, en: "Data Analysis [3]", domain: null },
        { code: "10-5", ar: null, en: "Data Analysis [4]", domain: null },
        { code: "10-6", ar: null, en: "Data Analysis [5]", domain: null },
      ] },
      { code: "11", domain: "signal", term: null, ar: null, en: "Simulations", lessons: [
        { code: "11-1", ar: null, en: "Modeling", domain: null },
        { code: "11-2", ar: null, en: "Simulations [1]", domain: null },
        { code: "11-3", ar: null, en: "Simulations [2]", domain: null },
        { code: "11-4", ar: null, en: "Queues", domain: null },
      ] },
      { code: "12", domain: "programming", term: null, ar: null, en: "Programming (Python)", lessons: [
        { code: "12-1", ar: null, en: "Algorithm", domain: null },
        { code: "12-2", ar: null, en: "Programming Basics [1] (Python)", domain: null },
        { code: "12-3", ar: null, en: "Programming Basics [2] (Python)", domain: null },
        { code: "12-4", ar: null, en: "Application of Programming [1] (Python)", domain: null },
        { code: "12-5", ar: null, en: "Application of Programming [2] (Python)", domain: null },
      ] },
      { code: "13", domain: "programming", term: null, ar: null, en: "AI Programming", lessons: [
        { code: "13-1", ar: null, en: "About Generative AI", domain: "neuron" },
        { code: "13-2", ar: null, en: "HTML, CSS", domain: null },
        { code: "13-3", ar: null, en: "HTML, JS", domain: null },
        { code: "13-4", ar: null, en: "Creating Static Web Pages", domain: null },
        { code: "13-5", ar: null, en: "Creating Dynamic Web Pages", domain: null },
        { code: "13-6", ar: null, en: "Presenting Your Website", domain: null },
        { code: "13-7", ar: null, en: "Developing a Quiz App", domain: null },
        { code: "13-8", ar: null, en: "Quiz App Review", domain: null },
        { code: "13-9", ar: null, en: "Developing a Block Breaker Game 1", domain: null },
        { code: "13-10", ar: null, en: "Developing a Block Breaker Game 2", domain: null },
        { code: "13-11", ar: null, en: "Block Breaker Summary", domain: null },
        { code: "13-12", ar: null, en: "Block Breaker Development Presentation", domain: null },
      ] },
  ] },
  { code: "g11", number: 11, ar: "تانية ثانوي", en: "Grade 11", editions: ["ar", "en"], units: [
      { code: "1", domain: "society", term: 1, ar: "تكنولوجيا المعلومات والمجتمع", en: "Information Technology and Society", lessons: [
        { code: "1-1", ar: "تطور تكنولوجيا المعلومات والتحول الاجتماعي", en: "Development of Information Technology and Social Transformation", domain: null },
        { code: "1-2", ar: "كيف يعمل الذكاء الاصطناعي", en: "How AI Works", domain: null },
        { code: "1-3", ar: "الذكاء الاصطناعي في الحياة اليومية والصناعة", en: "AI in Daily Life and Industry", domain: null },
        { code: "1-4", ar: "القضايا الأخلاقية للذكاء الاصطناعي", en: "Ethical Issues with AI", domain: null },
      ] },
      { code: "2", domain: "cipher", term: 1, ar: "الأمن السيبراني", en: "Cybersecurity", lessons: [
        { code: "2-1", ar: "تقنيات التشفير والمصادقة", en: "Cryptographic Technologies and Authentication", domain: null },
        { code: "2-2", ar: "تصميم أمن الشبكات", en: "Network Security Design", domain: null },
        { code: "2-3", ar: "الاستجابة للحوادث وإدارة المخاطر", en: "Incident Response and Risk Management", domain: null },
      ] },
      { code: "3", domain: "protocol", term: 1, ar: "تطبيقات الويب", en: "Web Applications", lessons: [
        { code: "3-1", ar: "البنية العامة لتطبيقات الويب", en: "The Overall Structure of Web Applications", domain: null },
        { code: "3-2", ar: "طرق الاتصال في تطبيقات الويب", en: "Web Application Communication Methods", domain: null },
        { code: "3-3", ar: "أساسيات تكنولوجيا الواجهة الأمامية", en: "Fundamentals of Frontend Technology", domain: null },
      ] },
      { code: "4", domain: "swatch", term: 1, ar: "تصميم الويب والوسائط", en: "Web and Media Design", lessons: [
        { code: "4-1", ar: "أنواع الوسائط وخصائصها", en: "Types and Characteristics of Media", domain: null },
        { code: "4-2", ar: "تصميم المعلومات وتجربة المستخدم للمواقع", en: "Information Design and User Experience for Websites", domain: null },
        { code: "4-3", ar: "أساليب تقييم المواقع الإلكترونية", en: "Methods for Evaluating Websites", domain: null },
        { code: "4-4", ar: "عملية التحسين التكراري للمواقع", en: "The Iterative Improvement Process for Websites", domain: null },
      ] },
      { code: "5", domain: "data", term: 2, ar: "جمع البيانات وتنقيتها", en: "Data Collection and Cleaning", lessons: [
        { code: "5-1", ar: "طرق جمع البيانات", en: "Methods of Data Collection", domain: null },
        { code: "5-2", ar: "تنقية البيانات وتحويلها", en: "Data Cleaning and Transformation", domain: null },
        { code: "5-3", ar: "البيانات المفتوحة وواجهات برمجة التطبيقات", en: "Open Data and APIs", domain: null },
      ] },
      { code: "6", domain: "signal", term: 2, ar: "التحليل والتواصل", en: "Analysis and Communication", lessons: [
        { code: "6-1", ar: "الاستدلال الإحصائي", en: "Statistical Inference", domain: null },
        { code: "6-2", ar: "استخدام تحليل الانحدار وتقييمه", en: "Use and Evaluation of Regression Analysis", domain: null },
        { code: "6-3", ar: "تمثيل البيانات المرئي والتواصل", en: "Data Visualization and Communication", domain: null },
      ] },
      { code: "7", domain: "neuron", term: 2, ar: "التعلم الآلي والذكاء الاصطناعي", en: "Machine Learning and Artificial Intelligence", lessons: [
        { code: "7-1", ar: "أساسيات التعلم الآلي", en: "The Basics of Machine Learning", domain: null },
        { code: "7-2", ar: "الشبكات العصبية والتعلم العميق", en: "Neural Networks and Deep Learning", domain: null },
        { code: "7-3", ar: "نماذج اللغة الكبيرة والذكاء الاصطناعي التوليدي", en: "Large Language Models (LLM) and Generative AI", domain: null },
      ] },
  ] },
];
