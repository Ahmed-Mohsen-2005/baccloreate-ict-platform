/**
 * Database types for supabase-js, hand-written to mirror supabase/migrations/*.sql
 * (same shape as `supabase gen types typescript`). Regenerate with the CLI once linked:
 *   npx supabase gen types typescript --linked > lib/db/types.ts
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type UserRole = "teacher" | "student" | "parent";
export type Edition = "ar" | "en";
export type Venue = "online" | "offline";
export type Gender = "m" | "f";
export type StudentStatus = "active" | "pending" | "archived";
export type SubjectType = "student" | "parent";
export type DomainEnum = "society" | "cipher" | "protocol" | "swatch" | "data" | "signal" | "neuron" | "programming";
export type JoinStatus = "pending" | "approved" | "rejected";
export type ConsentKind = "guardian_data" | "ai_tutor";
export type ConsentMethod = "import_attested" | "signup_checkbox" | "parent_portal";
export type MessageStatus = "draft" | "opened" | "sent" | "failed";

type Stamps = { created_at: string; updated_at: string };
/** Insert type: required keys stay required, generated/defaulted keys become optional. */
type Ins<Row, Optional extends keyof Row> = Omit<Row, Optional | keyof Stamps> & Partial<Pick<Row, Optional>> & Partial<Stamps>;
type Table<Row, Optional extends keyof Row> = {
  Row: Row;
  Insert: Ins<Row, Optional>;
  Update: Partial<Row>;
  Relationships: [];
};

export type QuestionType = "mcq" | "multi" | "fill" | "open";
export type QuizKind = "quiz" | "homework" | "exam";
export type QuizState = "upcoming" | "open" | "started" | "waiting" | "released" | "missed";

export type QuestionRow = Stamps & {
  id: string; lesson_id: string; topic_id: string | null; style_id: string | null; type: QuestionType; edition: Edition; stem: string;
  options: Json; answer: Json; explanation: string | null; difficulty: number; seconds: number; practice: boolean; archived_at: string | null; created_by: string | null;
};
export type TermRow = Stamps & { id: string; lesson_id: string; term_en: string; term_ar: string | null; definition_en: string | null; definition_ar: string | null };
export type QuizRow = Stamps & {
  id: string; kind: QuizKind; title: string; grade_level_id: string; edition: Edition | null; opens_at: string; closes_at: string | null; duration_minutes: number | null;
  shuffle: boolean; published_at: string | null; results_released_at: string | null; created_by: string | null;
};
export type QuizQuestionRow = { quiz_id: string; question_id: string; position: number; points: number };
export type AttemptRow = Stamps & {
  id: string; quiz_id: string; student_id: string; started_at: string; deadline_at: string | null; submitted_at: string | null; score: number | null; max_score: number | null; to_review: number;
};
export type AttemptAnswerRow = Stamps & {
  id: string; attempt_id: string; question_id: string; response: Json | null; max_points: number; points: number | null; correct: boolean | null; by_teacher: boolean; note: string | null;
};
export type PracticeCardRow = { student_id: string; question_id: string; box: number; due_on: string | null; last_correct: boolean; seen: number; wrong: number; updated_at: string };
export type TermCardRow = { student_id: string; term_id: string; box: number; due_on: string; updated_at: string };
export type PracticeDayRow = { student_id: string; day: string; answered: number; correct: number };
export type InteractiveLessonRow = { lesson_id: string; version: string; published_at: string; published_by: string | null };
export type LessonRunRow = { student_id: string; lesson_id: string; runs: number; best: number; total: number; first_done_at: string; last_done_at: string };
export type LessonProgressRow = { lesson_id: string; total: number; known: number; seen: number };
export type StudentQuizRow = {
  id: string; kind: QuizKind; title: string; opens_at: string; closes_at: string | null; duration_minutes: number | null; questions: number; state: QuizState;
  deadline_at: string | null; submitted_at: string | null; score: number | null; max_score: number | null;
};

export type ProfileRow = Stamps & { user_id: string; role: UserRole; locale: string; theme: string };
export type TeacherAllowlistRow = Stamps & { email: string };
export type SiteSettingsRow = Stamps & {
  id: boolean;
  teacher_name: string;
  teacher_title: string;
  platform_name_ar: string;
  platform_name_en: string;
  bio_ar: string;
  bio_en: string;
  photo_key: string | null;
  years_experience: number | null;
  whatsapp_e164: string | null;
  socials: Json;
  ai_features: Json;
  consent_policy_version: string;
};
export type GradeLevelRow = Stamps & {
  id: string;
  code: string;
  number: number;
  title_ar: string;
  title_en: string;
  editions: Edition[];
  position: number;
};
export type UnitRow = Stamps & {
  id: string;
  grade_level_id: string;
  code: string;
  title_ar: string | null;
  title_en: string;
  term: number | null;
  domain: DomainEnum;
  position: number;
};
export type LessonRow = Stamps & {
  id: string;
  unit_id: string;
  code: string;
  title_ar: string | null;
  title_en: string;
  page_en: number | null;
  page_ar: number | null;
  domain: DomainEnum | null;
  position: number;
};
export type TopicRow = Stamps & { id: string; lesson_id: string; title_ar: string | null; title_en: string; position: number };
export type QuestionStyleRow = Stamps & {
  id: string;
  key: string;
  label_ar: string | null;
  label_en: string;
  source: string;
  grade_codes: string[];
  kind: string;
  position: number;
};
export type GroupRow = Stamps & {
  id: string;
  name: string;
  grade_level_id: string;
  edition: Edition;
  venue: Venue;
  meet_url: string | null;
  schedule: Json;
  timezone: string;
  archived_at: string | null;
};
export type StudentRow = Stamps & {
  id: string;
  external_id: string | null;
  display_name: string;
  grade_level_id: string;
  group_id: string | null;
  edition: Edition;
  venue: Venue;
  gender: Gender | null;
  phone_e164: string | null;
  google_email: string | null;
  status: StudentStatus;
  deleted_at: string | null;
};
export type ParentRow = Stamps & {
  id: string;
  display_name: string | null;
  phone_e164: string;
  email: string | null;
  deleted_at: string | null;
};
export type GuardianshipRow = Stamps & { id: string; parent_id: string; student_id: string; relation: string | null };
export type AccountLinkRow = Stamps & { user_id: string; subject_type: SubjectType; subject_id: string; method: "code" | "google" };
export type ConsentRow = Stamps & {
  id: string;
  student_id: string;
  parent_id: string | null;
  kind: ConsentKind;
  policy_version: string;
  method: ConsentMethod;
  given_at: string;
  withdrawn_at: string | null;
};
export type AccessCodeRow = Stamps & {
  id: string;
  subject_type: SubjectType;
  subject_id: string;
  code_hmac: string;
  issued_at: string;
  revoked_at: string | null;
  last_used_at: string | null;
};
export type JoinRequestRow = Stamps & {
  id: string;
  student_name: string;
  grade_level_id: string;
  edition: Edition;
  venue: Venue;
  gender: Gender | null;
  student_phone: string | null;
  student_email: string | null;
  parent_phone: string;
  parent_email: string | null;
  consent_given_at: string;
  consent_version: string;
  status: JoinStatus;
  decided_at: string | null;
  student_id: string | null;
};
export type MessageRow = Stamps & {
  id: string;
  channel: "whatsapp_link" | "whatsapp_api";
  template: string;
  recipient_parent_id: string | null;
  recipient_phone: string;
  payload: Json;
  status: MessageStatus;
  provider_ref: string | null;
};
export type AuditLogRow = Stamps & {
  id: number;
  actor: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  before: Json | null;
  after: Json | null;
};

export type AttendanceStatus = "present" | "late" | "absent";
export type AttendanceMethod = "tap" | "qr" | "code" | "override";
export type AnnouncementAudience = "group" | "grade" | "all_students" | "all_parents";
export type MaterialKind = "pdf" | "image" | "video_link" | "link" | "note";

export type ClassSessionRow = Stamps & {
  id: string;
  group_id: string;
  starts_at: string;
  ends_at: string;
  lesson_id: string | null;
  checkin_code: string | null;
  checkin_expires_at: string | null;
};
export type AttendanceRow = Stamps & {
  id: string;
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
  method: AttendanceMethod;
  marked_by: string | null;
  marked_at: string;
};
export type AnnouncementRow = Stamps & {
  id: string;
  audience: AnnouncementAudience;
  group_id: string | null;
  grade_level_id: string | null;
  title: string;
  body: string;
  publish_at: string;
  created_by: string | null;
};
export type MaterialRow = Stamps & {
  id: string;
  title: string;
  kind: MaterialKind;
  storage_key: string | null;
  url: string | null;
  body: string | null;
  grade_level_id: string;
  lesson_id: string | null;
  edition: Edition | null;
  release_at: string | null;
  watermark: boolean;
  created_by: string | null;
};

export type FeedbackAudience = "private" | "parent" | "family";
export type FeedbackRow = Stamps & {
  id: string;
  student_id: string;
  audience: FeedbackAudience;
  strength: string | null;
  improve: string | null;
  home_action: string | null;
  understanding: number | null;
  participation: number | null;
  homework: number | null;
  created_by: string | null;
};
export type FeedbackReceiptRow = Stamps & { id: string; feedback_id: string; parent_id: string; reply: string | null; seen_at: string };

export type WeeklyReportRow = Stamps & {
  id: string; student_id: string; week_start: string; facts: Json; strength: string | null; improve: string | null; home_action: string | null; edited: boolean;
  key_hash: string | null; key_expires_at: string | null; sent_at: string | null; opened_at: string | null; seen_at: string | null; reply: string | null;
};
export type SharedAnswerRow = Stamps & { id: string; grade_level_id: string; lesson_id: string | null; question: string; answer: string };
export type StudentQuestionRow = Stamps & { id: string; student_id: string; lesson_id: string | null; body: string; answer: string | null; answered_at: string | null; seen_at: string | null; shared_id: string | null };
export type LiveKind = "pulse" | "question" | "exit";
export type LiveRoundRow = Stamps & { id: string; session_id: string; kind: LiveKind; prompt: string | null; options: Json; answer: number | null; closed_at: string | null };
export type LiveAnswerRow = Stamps & { round_id: string; student_id: string; choice: number | null; text: string | null };
export type AbsenceNoticeRow = Stamps & { id: string; student_id: string; starts_at: string; reason: string | null };

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, "locale" | "theme">;
      teacher_allowlist: Table<TeacherAllowlistRow, never>;
      site_settings: Table<
        SiteSettingsRow,
        | "id" | "teacher_name" | "teacher_title" | "platform_name_ar" | "platform_name_en" | "bio_ar" | "bio_en" | "photo_key" | "years_experience"
        | "whatsapp_e164" | "socials" | "ai_features" | "consent_policy_version"
      >;
      grade_levels: Table<GradeLevelRow, "id" | "position">;
      units: Table<UnitRow, "id" | "title_ar" | "term" | "position">;
      lessons: Table<LessonRow, "id" | "title_ar" | "page_en" | "page_ar" | "domain" | "position">;
      topics: Table<TopicRow, "id" | "title_ar" | "position">;
      question_styles: Table<QuestionStyleRow, "id" | "label_ar" | "grade_codes" | "kind" | "position">;
      groups: Table<GroupRow, "id" | "meet_url" | "schedule" | "timezone" | "archived_at">;
      students: Table<
        StudentRow,
        "id" | "external_id" | "group_id" | "edition" | "gender" | "phone_e164" | "google_email" | "status" | "deleted_at"
      >;
      parents: Table<ParentRow, "id" | "display_name" | "email" | "deleted_at">;
      guardianships: Table<GuardianshipRow, "id" | "relation">;
      account_links: Table<AccountLinkRow, never>;
      consents: Table<ConsentRow, "id" | "parent_id" | "given_at" | "withdrawn_at">;
      access_codes: Table<AccessCodeRow, "id" | "issued_at" | "revoked_at" | "last_used_at">;
      join_requests: Table<JoinRequestRow, "id" | "edition" | "gender" | "student_phone" | "student_email" | "parent_email" | "status" | "decided_at" | "student_id">;
      messages: Table<MessageRow, "id" | "channel" | "recipient_parent_id" | "payload" | "status" | "provider_ref">;
      audit_log: Table<AuditLogRow, "id" | "actor" | "entity_id" | "before" | "after">;
      class_sessions: Table<ClassSessionRow, "id" | "lesson_id" | "checkin_code" | "checkin_expires_at">;
      attendance: Table<AttendanceRow, "id" | "marked_by" | "marked_at">;
      announcements: Table<AnnouncementRow, "id" | "group_id" | "grade_level_id" | "publish_at" | "created_by">;
      materials: Table<MaterialRow, "id" | "storage_key" | "url" | "body" | "lesson_id" | "edition" | "release_at" | "watermark" | "created_by">;
      feedback: Table<
        FeedbackRow,
        "id" | "audience" | "strength" | "improve" | "home_action" | "understanding" | "participation" | "homework" | "created_by"
      >;
      feedback_receipts: Table<FeedbackReceiptRow, "id" | "reply" | "seen_at">;
      questions: Table<QuestionRow, "id" | "topic_id" | "style_id" | "options" | "answer" | "explanation" | "difficulty" | "seconds" | "practice" | "archived_at" | "created_by">;
      terms: Table<TermRow, "id" | "term_ar" | "definition_en" | "definition_ar">;
      quizzes: Table<QuizRow, "id" | "kind" | "edition" | "opens_at" | "closes_at" | "duration_minutes" | "shuffle" | "published_at" | "results_released_at" | "created_by">;
      quiz_questions: { Row: QuizQuestionRow; Insert: QuizQuestionRow; Update: Partial<QuizQuestionRow>; Relationships: [] };
      quiz_groups: { Row: { quiz_id: string; group_id: string }; Insert: { quiz_id: string; group_id: string }; Update: Partial<{ quiz_id: string; group_id: string }>; Relationships: [] };
      // Written only by the database functions.
      attempts: Table<AttemptRow, never>;
      attempt_answers: Table<AttemptAnswerRow, never>;
      practice_cards: { Row: PracticeCardRow; Insert: PracticeCardRow; Update: Partial<PracticeCardRow>; Relationships: [] };
      term_cards: { Row: TermCardRow; Insert: TermCardRow; Update: Partial<TermCardRow>; Relationships: [] };
      interactive_lessons: { Row: InteractiveLessonRow; Insert: Pick<InteractiveLessonRow, "lesson_id" | "version"> & Partial<InteractiveLessonRow>; Update: Partial<InteractiveLessonRow>; Relationships: [] };
      lesson_runs: { Row: LessonRunRow; Insert: LessonRunRow; Update: Partial<LessonRunRow>; Relationships: [] };
      practice_days: { Row: PracticeDayRow; Insert: PracticeDayRow; Update: Partial<PracticeDayRow>; Relationships: [] };
      weekly_reports: Table<WeeklyReportRow, "id" | "strength" | "improve" | "home_action" | "edited" | "key_hash" | "key_expires_at" | "sent_at" | "opened_at" | "seen_at" | "reply">;
      shared_answers: Table<SharedAnswerRow, "id" | "lesson_id">;
      // Students write these through functions; teachers answer with an update.
      student_questions: Table<StudentQuestionRow, never>;
      live_rounds: Table<LiveRoundRow, "id" | "prompt" | "options" | "answer" | "closed_at">;
      live_answers: Table<LiveAnswerRow, never>;
      absence_notices: Table<AbsenceNoticeRow, never>;
      material_groups: {
        Row: { material_id: string; group_id: string };
        Insert: { material_id: string; group_id: string };
        Update: Partial<{ material_id: string; group_id: string }>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      import_students: { Args: { p_rows: Json; p_attested: boolean }; Returns: Json };
      issue_access_code: { Args: { p_subject_type: SubjectType; p_subject_id: string; p_code_hmac: string }; Returns: undefined };
      approve_join_request: { Args: { p_request_id: string; p_group_id: string | null }; Returns: string };
      confirm_consent: { Args: { p_student_id: string }; Returns: undefined };
      reorder: { Args: { p_table: string; p_ids: string[] }; Returns: undefined };
      hit_rate_limit: { Args: { p_key: string; p_window_seconds: number; p_max: number }; Returns: boolean };
      purge_rate_limits: { Args: Record<string, never>; Returns: undefined };
      acknowledge_feedback: { Args: { p_feedback_id: string; p_reply: string }; Returns: undefined };
      grade_answer: { Args: { p_answer: string; p_points: number; p_note: string }; Returns: undefined };
      practice_batch: { Args: { p_lessons: string[] | null; p_due: boolean; p_limit: number }; Returns: Json };
      answer_practice: { Args: { p_question: string; p_response: Json }; Returns: Json };
      flag_guess: { Args: { p_question: string }; Returns: undefined };
      finish_lesson: { Args: { p_lesson: string; p_right: number; p_total: number }; Returns: undefined };
      rate_term: { Args: { p_term: string; p_knew: boolean }; Returns: undefined };
      my_mistakes: { Args: Record<string, never>; Returns: Json };
      lesson_progress: { Args: { p_student: string }; Returns: LessonProgressRow[] };
      my_quizzes: { Args: { p_student: string }; Returns: StudentQuizRow[] };
      start_quiz: { Args: { p_quiz: string }; Returns: string };
      save_answers: { Args: { p_quiz: string; p_answers: Json; p_submit: boolean }; Returns: boolean };
      my_paper: { Args: { p_quiz: string }; Returns: Json };
      collect_quiz: { Args: { p_quiz: string }; Returns: undefined };
      release_quiz: { Args: { p_quiz: string }; Returns: boolean };
      check_in: { Args: { p_code: string }; Returns: "present" | "late" | "absent" | "invalid" | "limited" };
      issue_access_codes: { Args: { p_codes: Json }; Returns: undefined };
      open_report: { Args: { p_hash: string }; Returns: Json };
      mark_report: { Args: { p_hash: string; p_seen: boolean; p_reply: string }; Returns: boolean };
      ask_question: { Args: { p_body: string; p_lesson: string | null }; Returns: "ok" | "limited" };
      see_answers: { Args: Record<string, never>; Returns: undefined };
      share_answer: { Args: { p_id: string; p_question: string; p_answer: string }; Returns: undefined };
      my_live: { Args: Record<string, never>; Returns: Json };
      answer_live: { Args: { p_round: string; p_choice: number | null; p_text: string | null }; Returns: boolean };
      notify_absence: { Args: { p_student: string; p_starts_at: string; p_reason: string }; Returns: undefined };
      withdraw_absence: { Args: { p_student: string; p_starts_at: string }; Returns: undefined };
      link_parent: { Args: { p_student: string; p_phone: string; p_email: string }; Returns: undefined };
      unlink_parent: { Args: { p_student: string; p_parent: string }; Returns: undefined };
    };
    Enums: {
      user_role: UserRole;
      edition: Edition;
      venue: Venue;
      gender: Gender;
      student_status: StudentStatus;
      subject_type: SubjectType;
      domain: DomainEnum;
      join_status: JoinStatus;
      consent_kind: ConsentKind;
      consent_method: ConsentMethod;
      message_status: MessageStatus;
      attendance_status: AttendanceStatus;
      attendance_method: AttendanceMethod;
      announcement_audience: AnnouncementAudience;
      material_kind: MaterialKind;
      feedback_audience: FeedbackAudience;
      question_type: QuestionType;
      quiz_kind: QuizKind;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
