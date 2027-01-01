// Automatisch erzeugt: npm run db:types
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
export type Database = {
  public: {
    Tables: {
      achievements: {
        Row: { id: string; goal_id: string | null; subject: string | null; title: string; achieved_on: string; message: string | null; photo_path: string | null; media_id: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; goal_id?: string | null; subject?: string | null; title: string; achieved_on: string; message?: string | null; photo_path?: string | null; media_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; goal_id?: string | null; subject?: string | null; title?: string; achieved_on?: string; message?: string | null; photo_path?: string | null; media_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'achievements_goal_id_fkey'; columns: ['goal_id']; isOneToOne: false; referencedRelation: 'goals'; referencedColumns: ['id'] }, { foreignKeyName: 'achievements_subject_fkey'; columns: ['subject']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'achievements_media_id_fkey'; columns: ['media_id']; isOneToOne: false; referencedRelation: 'media_items'; referencedColumns: ['id'] }, { foreignKeyName: 'achievements_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'achievements_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      ai_conversations: {
        Row: { id: string; title: string; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; title?: string; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; title?: string; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'ai_conversations_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'ai_conversations_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      ai_messages: {
        Row: { id: string; conversation_id: string; role: 'user' | 'assistant'; content: string; actions: Json | null; created_at: string; updated_at: string };
        Insert: { id?: string; conversation_id: string; role: 'user' | 'assistant'; content: string; actions?: Json | null; created_at?: string; updated_at?: string };
        Update: { id?: string; conversation_id?: string; role?: 'user' | 'assistant'; content?: string; actions?: Json | null; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'ai_messages_conversation_id_fkey'; columns: ['conversation_id']; isOneToOne: false; referencedRelation: 'ai_conversations'; referencedColumns: ['id'] }];
      };
      ai_usage: {
        Row: { id: string; household_id: string; user_id: string | null; feature: string; model: string; input_tokens: number; output_tokens: number; cost_usd: number; created_at: string };
        Insert: { id?: string; household_id: string; user_id?: string | null; feature: string; model: string; input_tokens: number; output_tokens: number; cost_usd: number; created_at?: string };
        Update: { id?: string; household_id?: string; user_id?: string | null; feature?: string; model?: string; input_tokens?: number; output_tokens?: number; cost_usd?: number; created_at?: string };
        Relationships: [{ foreignKeyName: 'ai_usage_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'ai_usage_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      album_media: {
        Row: { id: string; album_id: string; media_id: string; position: number; created_at: string; updated_at: string };
        Insert: { id?: string; album_id: string; media_id: string; position?: number; created_at?: string; updated_at?: string };
        Update: { id?: string; album_id?: string; media_id?: string; position?: number; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'album_media_album_id_fkey'; columns: ['album_id']; isOneToOne: false; referencedRelation: 'albums'; referencedColumns: ['id'] }, { foreignKeyName: 'album_media_media_id_fkey'; columns: ['media_id']; isOneToOne: false; referencedRelation: 'media_items'; referencedColumns: ['id'] }];
      };
      albums: {
        Row: { id: string; title: string; trip_id: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; title: string; trip_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; title?: string; trip_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'albums_trip_id_fkey'; columns: ['trip_id']; isOneToOne: false; referencedRelation: 'trips'; referencedColumns: ['id'] }, { foreignKeyName: 'albums_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'albums_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      annual_reviews: {
        Row: { id: string; household_id: string; year: number; stats: Json; text: Json | null; note: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; household_id: string; year: number; stats: Json; text?: Json | null; note?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; household_id?: string; year?: number; stats?: Json; text?: Json | null; note?: string | null; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'annual_reviews_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }];
      };
      attachments: {
        Row: { id: string; entity: 'task' | 'event' | 'trip' | 'goal'; entity_id: string; name: string; path: string; mime: string; size: number; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; entity: 'task' | 'event' | 'trip' | 'goal'; entity_id: string; name: string; path: string; mime: string; size: number; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; entity?: 'task' | 'event' | 'trip' | 'goal'; entity_id?: string; name?: string; path?: string; mime?: string; size?: number; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'attachments_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'attachments_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      audit_logs: {
        Row: { id: string; household_id: string | null; actor_id: string | null; action: string; entity: string | null; entity_id: string | null; created_at: string };
        Insert: { id?: string; household_id?: string | null; actor_id?: string | null; action: string; entity?: string | null; entity_id?: string | null; created_at?: string };
        Update: { id?: string; household_id?: string | null; actor_id?: string | null; action?: string; entity?: string | null; entity_id?: string | null; created_at?: string };
        Relationships: [{ foreignKeyName: 'audit_logs_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'audit_logs_actor_id_fkey'; columns: ['actor_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      automation_jobs: {
        Row: { id: string; household_id: string; key: string; enabled: boolean; weekday: number | null; month_day: number | null; at: string };
        Insert: { id?: string; household_id: string; key: string; enabled?: boolean; weekday?: number | null; month_day?: number | null; at: string };
        Update: { id?: string; household_id?: string; key?: string; enabled?: boolean; weekday?: number | null; month_day?: number | null; at?: string };
        Relationships: [{ foreignKeyName: 'automation_jobs_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }];
      };
      automation_runs: {
        Row: { id: string; household_id: string; job_key: string; run_key: string; status: 'laeuft' | 'ok' | 'fehler' | 'uebersprungen'; attempts: number; detail: string | null; started_at: string; finished_at: string | null };
        Insert: { id?: string; household_id: string; job_key: string; run_key: string; status?: 'laeuft' | 'ok' | 'fehler' | 'uebersprungen'; attempts?: number; detail?: string | null; started_at?: string; finished_at?: string | null };
        Update: { id?: string; household_id?: string; job_key?: string; run_key?: string; status?: 'laeuft' | 'ok' | 'fehler' | 'uebersprungen'; attempts?: number; detail?: string | null; started_at?: string; finished_at?: string | null };
        Relationships: [{ foreignKeyName: 'automation_runs_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }];
      };
      budgets: {
        Row: { id: string; name: string; kind: 'monat' | 'haushalt' | 'hochzeit' | 'reise'; category: string | null; amount: number; trip_id: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; kind?: 'monat' | 'haushalt' | 'hochzeit' | 'reise'; category?: string | null; amount: number; trip_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; kind?: 'monat' | 'haushalt' | 'hochzeit' | 'reise'; category?: string | null; amount?: number; trip_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'budgets_trip_id_fkey'; columns: ['trip_id']; isOneToOne: false; referencedRelation: 'trips'; referencedColumns: ['id'] }, { foreignKeyName: 'budgets_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'budgets_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      calendar_events: {
        Row: { id: string; title: string; kind: 'termin' | 'geburtstag' | 'jahrestag' | 'meilenstein' | 'feiertag' | 'meal_prep'; start_date: string; start_time: string | null; end_date: string | null; end_time: string | null; location: string | null; notes: string | null; remind_minutes: number | null; assignee_id: string | null; recurring_rule_id: string | null; countdown: boolean; external_source: string | null; external_id: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string; is_outing: boolean; cancelled: boolean };
        Insert: { id?: string; title: string; kind?: 'termin' | 'geburtstag' | 'jahrestag' | 'meilenstein' | 'feiertag' | 'meal_prep'; start_date: string; start_time?: string | null; end_date?: string | null; end_time?: string | null; location?: string | null; notes?: string | null; remind_minutes?: number | null; assignee_id?: string | null; recurring_rule_id?: string | null; countdown?: boolean; external_source?: string | null; external_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string; is_outing?: boolean; cancelled?: boolean };
        Update: { id?: string; title?: string; kind?: 'termin' | 'geburtstag' | 'jahrestag' | 'meilenstein' | 'feiertag' | 'meal_prep'; start_date?: string; start_time?: string | null; end_date?: string | null; end_time?: string | null; location?: string | null; notes?: string | null; remind_minutes?: number | null; assignee_id?: string | null; recurring_rule_id?: string | null; countdown?: boolean; external_source?: string | null; external_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string; is_outing?: boolean; cancelled?: boolean };
        Relationships: [{ foreignKeyName: 'calendar_events_assignee_id_fkey'; columns: ['assignee_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'calendar_events_recurring_rule_id_fkey'; columns: ['recurring_rule_id']; isOneToOne: false; referencedRelation: 'recurring_rules'; referencedColumns: ['id'] }, { foreignKeyName: 'calendar_events_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'calendar_events_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      dashboard_widgets: {
        Row: { user_id: string; kind: string; position: number; size: 's' | 'm' | 'l'; hidden: boolean; scope: 'alle' | 'privat' | 'gemeinsam' };
        Insert: { user_id?: string; kind: string; position?: number; size?: 's' | 'm' | 'l'; hidden?: boolean; scope?: 'alle' | 'privat' | 'gemeinsam' };
        Update: { user_id?: string; kind?: string; position?: number; size?: 's' | 'm' | 'l'; hidden?: boolean; scope?: 'alle' | 'privat' | 'gemeinsam' };
        Relationships: [{ foreignKeyName: 'dashboard_widgets_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      exercise_sets: {
        Row: { id: string; session_id: string; exercise_id: string; set_no: number; reps: number | null; weight_kg: number | null; done: boolean; created_at: string; updated_at: string };
        Insert: { id?: string; session_id: string; exercise_id: string; set_no: number; reps?: number | null; weight_kg?: number | null; done?: boolean; created_at?: string; updated_at?: string };
        Update: { id?: string; session_id?: string; exercise_id?: string; set_no?: number; reps?: number | null; weight_kg?: number | null; done?: boolean; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'exercise_sets_session_id_fkey'; columns: ['session_id']; isOneToOne: false; referencedRelation: 'workout_sessions'; referencedColumns: ['id'] }, { foreignKeyName: 'exercise_sets_exercise_id_fkey'; columns: ['exercise_id']; isOneToOne: false; referencedRelation: 'exercises'; referencedColumns: ['id'] }];
      };
      exercises: {
        Row: { id: string; name: string; category: string; is_cardio: boolean; notes: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; category: string; is_cardio?: boolean; notes?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; category?: string; is_cardio?: boolean; notes?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'exercises_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'exercises_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      expenses: {
        Row: { id: string; title: string; amount: number; category: string; spent_on: string; paid_by: string | null; budget_id: string | null; trip_id: string | null; repeats: 'monatlich' | 'jaehrlich' | null; repeat_of: string | null; import_hash: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; title: string; amount: number; category?: string; spent_on?: string; paid_by?: string | null; budget_id?: string | null; trip_id?: string | null; repeats?: 'monatlich' | 'jaehrlich' | null; repeat_of?: string | null; import_hash?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; title?: string; amount?: number; category?: string; spent_on?: string; paid_by?: string | null; budget_id?: string | null; trip_id?: string | null; repeats?: 'monatlich' | 'jaehrlich' | null; repeat_of?: string | null; import_hash?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'expenses_paid_by_fkey'; columns: ['paid_by']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'expenses_budget_id_fkey'; columns: ['budget_id']; isOneToOne: false; referencedRelation: 'budgets'; referencedColumns: ['id'] }, { foreignKeyName: 'expenses_trip_id_fkey'; columns: ['trip_id']; isOneToOne: false; referencedRelation: 'trips'; referencedColumns: ['id'] }, { foreignKeyName: 'expenses_repeat_of_fkey'; columns: ['repeat_of']; isOneToOne: false; referencedRelation: 'expenses'; referencedColumns: ['id'] }, { foreignKeyName: 'expenses_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'expenses_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      fitness_measurements: {
        Row: { id: string; measured_on: string; weight_kg: number | null; body_fat: number | null; waist_cm: number | null; chest_cm: number | null; hip_cm: number | null; photo_path: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; measured_on?: string; weight_kg?: number | null; body_fat?: number | null; waist_cm?: number | null; chest_cm?: number | null; hip_cm?: number | null; photo_path?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; measured_on?: string; weight_kg?: number | null; body_fat?: number | null; waist_cm?: number | null; chest_cm?: number | null; hip_cm?: number | null; photo_path?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'fitness_measurements_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'fitness_measurements_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      future_letter_bodies: {
        Row: { letter_id: string; body: string };
        Insert: { letter_id: string; body: string };
        Update: { letter_id?: string; body?: string };
        Relationships: [{ foreignKeyName: 'future_letter_bodies_letter_id_fkey'; columns: ['letter_id']; isOneToOne: false; referencedRelation: 'future_letters'; referencedColumns: ['id'] }];
      };
      future_letters: {
        Row: { id: string; title: string; opens_on: string; opened_at: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; title: string; opens_on: string; opened_at?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; title?: string; opens_on?: string; opened_at?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'future_letters_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'future_letters_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      goal_activity_links: {
        Row: { id: string; goal_id: string; source: 'training' | 'schwimmen' | 'dehnen' | 'mealprep' | 'reise' | 'sparen' | 'tagebuch' | 'aufgabe'; match_text: string | null; ref_id: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; goal_id: string; source: 'training' | 'schwimmen' | 'dehnen' | 'mealprep' | 'reise' | 'sparen' | 'tagebuch' | 'aufgabe'; match_text?: string | null; ref_id?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; goal_id?: string; source?: 'training' | 'schwimmen' | 'dehnen' | 'mealprep' | 'reise' | 'sparen' | 'tagebuch' | 'aufgabe'; match_text?: string | null; ref_id?: string | null; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'goal_activity_links_goal_id_fkey'; columns: ['goal_id']; isOneToOne: false; referencedRelation: 'goals'; referencedColumns: ['id'] }];
      };
      goal_categories: {
        Row: { id: string; household_id: string; key: string; name: string; position: number; weight: number; created_at: string; updated_at: string };
        Insert: { id?: string; household_id?: string; key: string; name: string; position?: number; weight?: number; created_at?: string; updated_at?: string };
        Update: { id?: string; household_id?: string; key?: string; name?: string; position?: number; weight?: number; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'goal_categories_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }];
      };
      goal_milestones: {
        Row: { id: string; goal_id: string; title: string; done_at: string | null; position: number; created_at: string; updated_at: string; weight: number; due_on: string | null; task_id: string | null };
        Insert: { id?: string; goal_id: string; title: string; done_at?: string | null; position?: number; created_at?: string; updated_at?: string; weight?: number; due_on?: string | null; task_id?: string | null };
        Update: { id?: string; goal_id?: string; title?: string; done_at?: string | null; position?: number; created_at?: string; updated_at?: string; weight?: number; due_on?: string | null; task_id?: string | null };
        Relationships: [{ foreignKeyName: 'goal_milestones_goal_id_fkey'; columns: ['goal_id']; isOneToOne: false; referencedRelation: 'goals'; referencedColumns: ['id'] }, { foreignKeyName: 'goal_milestones_task_id_fkey'; columns: ['task_id']; isOneToOne: false; referencedRelation: 'tasks'; referencedColumns: ['id'] }];
      };
      goal_participants: {
        Row: { id: string; goal_id: string; user_id: string; active: boolean; share: boolean; joint_consent: boolean; created_at: string; updated_at: string };
        Insert: { id?: string; goal_id: string; user_id?: string; active?: boolean; share?: boolean; joint_consent?: boolean; created_at?: string; updated_at?: string };
        Update: { id?: string; goal_id?: string; user_id?: string; active?: boolean; share?: boolean; joint_consent?: boolean; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'goal_participants_goal_id_fkey'; columns: ['goal_id']; isOneToOne: false; referencedRelation: 'goals'; referencedColumns: ['id'] }, { foreignKeyName: 'goal_participants_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      goal_pauses: {
        Row: { id: string; goal_id: string; from_day: string; to_day: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; goal_id: string; from_day: string; to_day?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; goal_id?: string; from_day?: string; to_day?: string | null; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'goal_pauses_goal_id_fkey'; columns: ['goal_id']; isOneToOne: false; referencedRelation: 'goals'; referencedColumns: ['id'] }];
      };
      goal_periods: {
        Row: { id: string; household_id: string; year: number; title: string; subtitle: string | null; cover_path: string | null; focal_x: number; focal_y: number; created_at: string; updated_at: string };
        Insert: { id?: string; household_id?: string; year: number; title: string; subtitle?: string | null; cover_path?: string | null; focal_x?: number; focal_y?: number; created_at?: string; updated_at?: string };
        Update: { id?: string; household_id?: string; year?: number; title?: string; subtitle?: string | null; cover_path?: string | null; focal_x?: number; focal_y?: number; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'goal_periods_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }];
      };
      goal_progress_entries: {
        Row: { id: string; goal_id: string; user_id: string; day: string; amount: number; note: string | null; media_id: string | null; is_private: boolean; origin: 'manuell' | 'timer' | 'auto' | 'import'; source: string | null; source_table: string | null; source_id: string | null; joint_id: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; goal_id: string; user_id?: string; day: string; amount: number; note?: string | null; media_id?: string | null; is_private?: boolean; origin?: 'manuell' | 'timer' | 'auto' | 'import'; source?: string | null; source_table?: string | null; source_id?: string | null; joint_id?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; goal_id?: string; user_id?: string; day?: string; amount?: number; note?: string | null; media_id?: string | null; is_private?: boolean; origin?: 'manuell' | 'timer' | 'auto' | 'import'; source?: string | null; source_table?: string | null; source_id?: string | null; joint_id?: string | null; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'goal_progress_entries_goal_id_fkey'; columns: ['goal_id']; isOneToOne: false; referencedRelation: 'goals'; referencedColumns: ['id'] }, { foreignKeyName: 'goal_progress_entries_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'goal_progress_entries_media_id_fkey'; columns: ['media_id']; isOneToOne: false; referencedRelation: 'media_items'; referencedColumns: ['id'] }];
      };
      goal_progress_snapshots: {
        Row: { id: string; household_id: string; period_id: string; user_id: string | null; day: string; progress: number | null; expected: number | null; details: Json; created_at: string };
        Insert: { id?: string; household_id: string; period_id: string; user_id?: string | null; day: string; progress?: number | null; expected?: number | null; details: Json; created_at?: string };
        Update: { id?: string; household_id?: string; period_id?: string; user_id?: string | null; day?: string; progress?: number | null; expected?: number | null; details?: Json; created_at?: string };
        Relationships: [{ foreignKeyName: 'goal_progress_snapshots_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'goal_progress_snapshots_period_id_fkey'; columns: ['period_id']; isOneToOne: false; referencedRelation: 'goal_periods'; referencedColumns: ['id'] }, { foreignKeyName: 'goal_progress_snapshots_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      goal_target_history: {
        Row: { id: string; goal_id: string; starting_value: number | null; target_value: number | null; unit: string | null; changed_by: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; goal_id: string; starting_value?: number | null; target_value?: number | null; unit?: string | null; changed_by?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; goal_id?: string; starting_value?: number | null; target_value?: number | null; unit?: string | null; changed_by?: string | null; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'goal_target_history_goal_id_fkey'; columns: ['goal_id']; isOneToOne: false; referencedRelation: 'goals'; referencedColumns: ['id'] }, { foreignKeyName: 'goal_target_history_changed_by_fkey'; columns: ['changed_by']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      goal_targets: {
        Row: { id: string; goal_id: string; starting_value: number; target_value: number | null; unit: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; goal_id: string; starting_value?: number; target_value?: number | null; unit?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; goal_id?: string; starting_value?: number; target_value?: number | null; unit?: string | null; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'goal_targets_goal_id_fkey'; columns: ['goal_id']; isOneToOne: false; referencedRelation: 'goals'; referencedColumns: ['id'] }];
      };
      goal_weight_history: {
        Row: { id: string; household_id: string; goal_id: string | null; category_id: string | null; weight: number; created_at: string };
        Insert: { id?: string; household_id: string; goal_id?: string | null; category_id?: string | null; weight: number; created_at?: string };
        Update: { id?: string; household_id?: string; goal_id?: string | null; category_id?: string | null; weight?: number; created_at?: string };
        Relationships: [{ foreignKeyName: 'goal_weight_history_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'goal_weight_history_goal_id_fkey'; columns: ['goal_id']; isOneToOne: false; referencedRelation: 'goals'; referencedColumns: ['id'] }, { foreignKeyName: 'goal_weight_history_category_id_fkey'; columns: ['category_id']; isOneToOne: false; referencedRelation: 'goal_categories'; referencedColumns: ['id'] }];
      };
      goals: {
        Row: { id: string; title: string; description: string | null; motivation: string | null; notes: string | null; category: string; period: 'tag' | 'woche' | 'monat' | 'jahr' | 'leben'; target_date: string | null; cover_path: string | null; progress: number; completed_at: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string; period_id: string | null; category_id: string | null; template_key: string | null; carried_from: string | null; kind: 'meilensteine' | 'menge' | 'finanziell' | 'gewohnheit' | 'checkliste' | 'manuell' | 'vision' | 'wochenlimit'; for_user: string | null; per_person: boolean; priority: number; weight: number | null; start_date: string | null; freq: 'taeglich' | 'woechentlich' | 'monatlich' | null; per_freq: number; daily_min: number | null; daily_cap: number | null; include_in_year: boolean | null; sensitive: boolean; remind_time: string | null; archived_at: string | null };
        Insert: { id?: string; title: string; description?: string | null; motivation?: string | null; notes?: string | null; category?: string; period?: 'tag' | 'woche' | 'monat' | 'jahr' | 'leben'; target_date?: string | null; cover_path?: string | null; progress?: number; completed_at?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string; period_id?: string | null; category_id?: string | null; template_key?: string | null; carried_from?: string | null; kind?: 'meilensteine' | 'menge' | 'finanziell' | 'gewohnheit' | 'checkliste' | 'manuell' | 'vision' | 'wochenlimit'; for_user?: string | null; per_person?: boolean; priority?: number; weight?: number | null; start_date?: string | null; freq?: 'taeglich' | 'woechentlich' | 'monatlich' | null; per_freq?: number; daily_min?: number | null; daily_cap?: number | null; include_in_year?: boolean | null; sensitive?: boolean; remind_time?: string | null; archived_at?: string | null };
        Update: { id?: string; title?: string; description?: string | null; motivation?: string | null; notes?: string | null; category?: string; period?: 'tag' | 'woche' | 'monat' | 'jahr' | 'leben'; target_date?: string | null; cover_path?: string | null; progress?: number; completed_at?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string; period_id?: string | null; category_id?: string | null; template_key?: string | null; carried_from?: string | null; kind?: 'meilensteine' | 'menge' | 'finanziell' | 'gewohnheit' | 'checkliste' | 'manuell' | 'vision' | 'wochenlimit'; for_user?: string | null; per_person?: boolean; priority?: number; weight?: number | null; start_date?: string | null; freq?: 'taeglich' | 'woechentlich' | 'monatlich' | null; per_freq?: number; daily_min?: number | null; daily_cap?: number | null; include_in_year?: boolean | null; sensitive?: boolean; remind_time?: string | null; archived_at?: string | null };
        Relationships: [{ foreignKeyName: 'goals_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'goals_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'goals_period_id_fkey'; columns: ['period_id']; isOneToOne: false; referencedRelation: 'goal_periods'; referencedColumns: ['id'] }, { foreignKeyName: 'goals_category_id_fkey'; columns: ['category_id']; isOneToOne: false; referencedRelation: 'goal_categories'; referencedColumns: ['id'] }, { foreignKeyName: 'goals_carried_from_fkey'; columns: ['carried_from']; isOneToOne: false; referencedRelation: 'goals'; referencedColumns: ['id'] }, { foreignKeyName: 'goals_for_user_fkey'; columns: ['for_user']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      habit_logs: {
        Row: { id: string; habit_id: string; user_id: string; day: string; created_at: string; updated_at: string };
        Insert: { id?: string; habit_id: string; user_id?: string; day: string; created_at?: string; updated_at?: string };
        Update: { id?: string; habit_id?: string; user_id?: string; day?: string; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'habit_logs_habit_id_fkey'; columns: ['habit_id']; isOneToOne: false; referencedRelation: 'habits'; referencedColumns: ['id'] }, { foreignKeyName: 'habit_logs_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      habits: {
        Row: { id: string; name: string; weekly_target: number; remind_time: string | null; archived_at: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; weekly_target?: number; remind_time?: string | null; archived_at?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; weekly_target?: number; remind_time?: string | null; archived_at?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'habits_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'habits_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      hero_photos: {
        Row: { id: string; storage_path: string | null; media_id: string | null; focal_x: number; focal_y: number; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; storage_path?: string | null; media_id?: string | null; focal_x?: number; focal_y?: number; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; storage_path?: string | null; media_id?: string | null; focal_x?: number; focal_y?: number; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'hero_photos_media_id_fkey'; columns: ['media_id']; isOneToOne: false; referencedRelation: 'media_items'; referencedColumns: ['id'] }, { foreignKeyName: 'hero_photos_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'hero_photos_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      household_invitations: {
        Row: { id: string; household_id: string; email: string; token_hash: string; created_by: string | null; expires_at: string; accepted_at: string | null; created_at: string };
        Insert: { id?: string; household_id: string; email: string; token_hash: string; created_by?: string | null; expires_at?: string; accepted_at?: string | null; created_at?: string };
        Update: { id?: string; household_id?: string; email?: string; token_hash?: string; created_by?: string | null; expires_at?: string; accepted_at?: string | null; created_at?: string };
        Relationships: [{ foreignKeyName: 'household_invitations_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'household_invitations_created_by_fkey'; columns: ['created_by']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      household_members: {
        Row: { household_id: string; user_id: string; role: 'owner' | 'member'; created_at: string };
        Insert: { household_id: string; user_id: string; role?: 'owner' | 'member'; created_at?: string };
        Update: { household_id?: string; user_id?: string; role?: 'owner' | 'member'; created_at?: string };
        Relationships: [{ foreignKeyName: 'household_members_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'household_members_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      households: {
        Row: { id: string; name: string; weather_city: string | null; weather_lat: number | null; weather_lng: number | null; weekly_food_budget: number; ai_monthly_limit_usd: number; onedrive_root: string; created_at: string; updated_at: string };
        Insert: { id?: string; name?: string; weather_city?: string | null; weather_lat?: number | null; weather_lng?: number | null; weekly_food_budget?: number; ai_monthly_limit_usd?: number; onedrive_root?: string; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; weather_city?: string | null; weather_lat?: number | null; weather_lng?: number | null; weekly_food_budget?: number; ai_monthly_limit_usd?: number; onedrive_root?: string; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      integration_connections: {
        Row: { id: string; provider: 'microsoft' | 'google'; account_label: string | null; status: 'verbunden' | 'fehler'; last_error: string | null; drive_id: string | null; root_item_id: string | null; sync_cursor: string | null; last_sync_at: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; provider: 'microsoft' | 'google'; account_label?: string | null; status?: 'verbunden' | 'fehler'; last_error?: string | null; drive_id?: string | null; root_item_id?: string | null; sync_cursor?: string | null; last_sync_at?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; provider?: 'microsoft' | 'google'; account_label?: string | null; status?: 'verbunden' | 'fehler'; last_error?: string | null; drive_id?: string | null; root_item_id?: string | null; sync_cursor?: string | null; last_sync_at?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'integration_connections_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'integration_connections_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      integration_secrets: {
        Row: { connection_id: string; ciphertext: string; updated_at: string };
        Insert: { connection_id: string; ciphertext: string; updated_at?: string };
        Update: { connection_id?: string; ciphertext?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'integration_secrets_connection_id_fkey'; columns: ['connection_id']; isOneToOne: false; referencedRelation: 'integration_connections'; referencedColumns: ['id'] }];
      };
      meal_plan_items: {
        Row: { id: string; meal_plan_id: string; day: number; slot: 'mittag' | 'abend' | 'snack_herzhaft' | 'snack_suess'; title: string; recipe_id: string | null; servings: number; locked: boolean; to_freeze: boolean; storage_hint: string | null; ingredients: Json; steps: Json; kcal: number | null; protein_g: number | null; rating: number | null; created_at: string; updated_at: string };
        Insert: { id?: string; meal_plan_id: string; day: number; slot: 'mittag' | 'abend' | 'snack_herzhaft' | 'snack_suess'; title: string; recipe_id?: string | null; servings?: number; locked?: boolean; to_freeze?: boolean; storage_hint?: string | null; ingredients?: Json; steps?: Json; kcal?: number | null; protein_g?: number | null; rating?: number | null; created_at?: string; updated_at?: string };
        Update: { id?: string; meal_plan_id?: string; day?: number; slot?: 'mittag' | 'abend' | 'snack_herzhaft' | 'snack_suess'; title?: string; recipe_id?: string | null; servings?: number; locked?: boolean; to_freeze?: boolean; storage_hint?: string | null; ingredients?: Json; steps?: Json; kcal?: number | null; protein_g?: number | null; rating?: number | null; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'meal_plan_items_meal_plan_id_fkey'; columns: ['meal_plan_id']; isOneToOne: false; referencedRelation: 'meal_plans'; referencedColumns: ['id'] }, { foreignKeyName: 'meal_plan_items_recipe_id_fkey'; columns: ['recipe_id']; isOneToOne: false; referencedRelation: 'recipes'; referencedColumns: ['id'] }];
      };
      meal_plans: {
        Row: { id: string; week_start: string; status: 'entwurf' | 'bestaetigt'; source: 'manuell' | 'ki'; prep: Json | null; estimated_cost: number | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string; prepped_on: string | null };
        Insert: { id?: string; week_start: string; status?: 'entwurf' | 'bestaetigt'; source?: 'manuell' | 'ki'; prep?: Json | null; estimated_cost?: number | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string; prepped_on?: string | null };
        Update: { id?: string; week_start?: string; status?: 'entwurf' | 'bestaetigt'; source?: 'manuell' | 'ki'; prep?: Json | null; estimated_cost?: number | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string; prepped_on?: string | null };
        Relationships: [{ foreignKeyName: 'meal_plans_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'meal_plans_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      media_items: {
        Row: { id: string; drive_id: string; item_id: string; name: string; kind: 'foto' | 'video'; mime: string | null; size: number | null; taken_at: string; width: number | null; height: number | null; caption: string | null; description: string | null; place: string | null; tags: string[]; favorite: boolean; removed_at: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; drive_id: string; item_id: string; name: string; kind: 'foto' | 'video'; mime?: string | null; size?: number | null; taken_at: string; width?: number | null; height?: number | null; caption?: string | null; description?: string | null; place?: string | null; tags?: string[]; favorite?: boolean; removed_at?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; drive_id?: string; item_id?: string; name?: string; kind?: 'foto' | 'video'; mime?: string | null; size?: number | null; taken_at?: string; width?: number | null; height?: number | null; caption?: string | null; description?: string | null; place?: string | null; tags?: string[]; favorite?: boolean; removed_at?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'media_items_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'media_items_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      memory_entries: {
        Row: { id: string; month: string; kind: 'moment' | 'nachricht' | 'ort' | 'erfolg' | 'zusammenfassung' | 'reflexion'; body: string; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string; happened_on: string | null };
        Insert: { id?: string; month: string; kind: 'moment' | 'nachricht' | 'ort' | 'erfolg' | 'zusammenfassung' | 'reflexion'; body: string; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string; happened_on?: string | null };
        Update: { id?: string; month?: string; kind?: 'moment' | 'nachricht' | 'ort' | 'erfolg' | 'zusammenfassung' | 'reflexion'; body?: string; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string; happened_on?: string | null };
        Relationships: [{ foreignKeyName: 'memory_entries_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'memory_entries_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      monthly_reviews: {
        Row: { id: string; household_id: string; month: string; stats: Json; text: Json | null; note: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; household_id: string; month: string; stats: Json; text?: Json | null; note?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; household_id?: string; month?: string; stats?: Json; text?: Json | null; note?: string | null; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'monthly_reviews_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }];
      };
      notification_deliveries: {
        Row: { id: string; notification_id: string; channel: 'push' | 'email'; status: 'offen' | 'gesendet' | 'fehler' | 'uebersprungen'; attempts: number; next_attempt_at: string; last_error: string | null; created_at: string };
        Insert: { id?: string; notification_id: string; channel: 'push' | 'email'; status?: 'offen' | 'gesendet' | 'fehler' | 'uebersprungen'; attempts?: number; next_attempt_at?: string; last_error?: string | null; created_at?: string };
        Update: { id?: string; notification_id?: string; channel?: 'push' | 'email'; status?: 'offen' | 'gesendet' | 'fehler' | 'uebersprungen'; attempts?: number; next_attempt_at?: string; last_error?: string | null; created_at?: string };
        Relationships: [{ foreignKeyName: 'notification_deliveries_notification_id_fkey'; columns: ['notification_id']; isOneToOne: false; referencedRelation: 'notifications'; referencedColumns: ['id'] }];
      };
      notifications: {
        Row: { id: string; user_id: string; category: string; title: string; body: string | null; url: string | null; dedupe_key: string; read_at: string | null; created_at: string };
        Insert: { id?: string; user_id: string; category: string; title: string; body?: string | null; url?: string | null; dedupe_key: string; read_at?: string | null; created_at?: string };
        Update: { id?: string; user_id?: string; category?: string; title?: string; body?: string | null; url?: string | null; dedupe_key?: string; read_at?: string | null; created_at?: string };
        Relationships: [{ foreignKeyName: 'notifications_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      outings: {
        Row: { id: string; household_id: string; title: string; start_date: string; end_date: string | null; status: 'geplant' | 'erlebt' | 'abgesagt'; event_id: string | null; trip_id: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; household_id?: string; title: string; start_date: string; end_date?: string | null; status?: 'geplant' | 'erlebt' | 'abgesagt'; event_id?: string | null; trip_id?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; household_id?: string; title?: string; start_date?: string; end_date?: string | null; status?: 'geplant' | 'erlebt' | 'abgesagt'; event_id?: string | null; trip_id?: string | null; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'outings_event_id_fkey'; columns: ['event_id']; isOneToOne: false; referencedRelation: 'calendar_events'; referencedColumns: ['id'] }, { foreignKeyName: 'outings_trip_id_fkey'; columns: ['trip_id']; isOneToOne: false; referencedRelation: 'trips'; referencedColumns: ['id'] }, { foreignKeyName: 'outings_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }];
      };
      packing_items: {
        Row: { id: string; trip_id: string; title: string; done: boolean; assignee_id: string | null; position: number; created_at: string; updated_at: string };
        Insert: { id?: string; trip_id: string; title: string; done?: boolean; assignee_id?: string | null; position?: number; created_at?: string; updated_at?: string };
        Update: { id?: string; trip_id?: string; title?: string; done?: boolean; assignee_id?: string | null; position?: number; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'packing_items_assignee_id_fkey'; columns: ['assignee_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'packing_items_trip_id_fkey'; columns: ['trip_id']; isOneToOne: false; referencedRelation: 'trips'; referencedColumns: ['id'] }];
      };
      pantry_items: {
        Row: { id: string; name: string; norm_key: string; quantity: number; unit: string | null; location: string; expires_on: string | null; min_stock: number | null; barcode: string | null; notes: string | null; photo_path: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; norm_key?: string; quantity?: number; unit?: string | null; location?: string; expires_on?: string | null; min_stock?: number | null; barcode?: string | null; notes?: string | null; photo_path?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; norm_key?: string; quantity?: number; unit?: string | null; location?: string; expires_on?: string | null; min_stock?: number | null; barcode?: string | null; notes?: string | null; photo_path?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'pantry_items_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'pantry_items_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      product_stats: {
        Row: { id: string; household_id: string; norm_key: string; name: string; category: string | null; unit: string | null; price: number | null; times_bought: number; last_bought_at: string | null; favorite: boolean };
        Insert: { id?: string; household_id: string; norm_key: string; name: string; category?: string | null; unit?: string | null; price?: number | null; times_bought?: number; last_bought_at?: string | null; favorite?: boolean };
        Update: { id?: string; household_id?: string; norm_key?: string; name?: string; category?: string | null; unit?: string | null; price?: number | null; times_bought?: number; last_bought_at?: string | null; favorite?: boolean };
        Relationships: [{ foreignKeyName: 'product_stats_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }];
      };
      profiles: {
        Row: { id: string; first_name: string; avatar_path: string | null; accent: 'ocean' | 'rose' | 'sage' | 'champagne'; language: string; created_at: string; updated_at: string };
        Insert: { id: string; first_name: string; avatar_path?: string | null; accent?: 'ocean' | 'rose' | 'sage' | 'champagne'; language?: string; created_at?: string; updated_at?: string };
        Update: { id?: string; first_name?: string; avatar_path?: string | null; accent?: 'ocean' | 'rose' | 'sage' | 'champagne'; language?: string; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      push_subscriptions: {
        Row: { id: string; user_id: string; endpoint: string; p256dh: string; auth: string; device: string | null; created_at: string };
        Insert: { id?: string; user_id?: string; endpoint: string; p256dh: string; auth: string; device?: string | null; created_at?: string };
        Update: { id?: string; user_id?: string; endpoint?: string; p256dh?: string; auth?: string; device?: string | null; created_at?: string };
        Relationships: [{ foreignKeyName: 'push_subscriptions_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      rate_limits: {
        Row: { bucket: string; window_start: string; hits: number };
        Insert: { bucket: string; window_start: string; hits?: number };
        Update: { bucket?: string; window_start?: string; hits?: number };
        Relationships: [];
      };
      recipe_imports: {
        Row: { id: string; kind: string; source_url: string | null; status: 'pruefen' | 'gespeichert' | 'fehlgeschlagen'; draft: Json | null; error: string | null; recipe_id: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; kind: string; source_url?: string | null; status: 'pruefen' | 'gespeichert' | 'fehlgeschlagen'; draft?: Json | null; error?: string | null; recipe_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; kind?: string; source_url?: string | null; status?: 'pruefen' | 'gespeichert' | 'fehlgeschlagen'; draft?: Json | null; error?: string | null; recipe_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'recipe_imports_recipe_id_fkey'; columns: ['recipe_id']; isOneToOne: false; referencedRelation: 'recipes'; referencedColumns: ['id'] }, { foreignKeyName: 'recipe_imports_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'recipe_imports_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      recipe_ingredients: {
        Row: { id: string; recipe_id: string; name: string; quantity: number | null; unit: string | null; note: string | null; uncertain: boolean; position: number; created_at: string; updated_at: string };
        Insert: { id?: string; recipe_id: string; name: string; quantity?: number | null; unit?: string | null; note?: string | null; uncertain?: boolean; position?: number; created_at?: string; updated_at?: string };
        Update: { id?: string; recipe_id?: string; name?: string; quantity?: number | null; unit?: string | null; note?: string | null; uncertain?: boolean; position?: number; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'recipe_ingredients_recipe_id_fkey'; columns: ['recipe_id']; isOneToOne: false; referencedRelation: 'recipes'; referencedColumns: ['id'] }];
      };
      recipe_steps: {
        Row: { id: string; recipe_id: string; text: string; timer_min: number | null; temperature_c: number | null; uncertain: boolean; position: number; created_at: string; updated_at: string };
        Insert: { id?: string; recipe_id: string; text: string; timer_min?: number | null; temperature_c?: number | null; uncertain?: boolean; position?: number; created_at?: string; updated_at?: string };
        Update: { id?: string; recipe_id?: string; text?: string; timer_min?: number | null; temperature_c?: number | null; uncertain?: boolean; position?: number; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'recipe_steps_recipe_id_fkey'; columns: ['recipe_id']; isOneToOne: false; referencedRelation: 'recipes'; referencedColumns: ['id'] }];
      };
      recipes: {
        Row: { id: string; title: string; description: string | null; image_path: string | null; prep_min: number | null; cook_min: number | null; difficulty: 'einfach' | 'mittel' | 'anspruchsvoll'; servings: number; kcal: number | null; protein_g: number | null; carbs_g: number | null; fat_g: number | null; tags: string[]; allergens: string[]; favorite: boolean; excluded: boolean; source_url: string | null; source_creator: string | null; source_type: 'manuell' | 'web' | 'instagram' | 'bild' | 'video' | 'text' | 'ki'; fridge_days: number | null; freezable: boolean | null; storage_notes: string | null; meal_prep_ok: boolean; notes: string | null; rating: number | null; last_cooked_on: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; title: string; description?: string | null; image_path?: string | null; prep_min?: number | null; cook_min?: number | null; difficulty?: 'einfach' | 'mittel' | 'anspruchsvoll'; servings?: number; kcal?: number | null; protein_g?: number | null; carbs_g?: number | null; fat_g?: number | null; tags?: string[]; allergens?: string[]; favorite?: boolean; excluded?: boolean; source_url?: string | null; source_creator?: string | null; source_type?: 'manuell' | 'web' | 'instagram' | 'bild' | 'video' | 'text' | 'ki'; fridge_days?: number | null; freezable?: boolean | null; storage_notes?: string | null; meal_prep_ok?: boolean; notes?: string | null; rating?: number | null; last_cooked_on?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; title?: string; description?: string | null; image_path?: string | null; prep_min?: number | null; cook_min?: number | null; difficulty?: 'einfach' | 'mittel' | 'anspruchsvoll'; servings?: number; kcal?: number | null; protein_g?: number | null; carbs_g?: number | null; fat_g?: number | null; tags?: string[]; allergens?: string[]; favorite?: boolean; excluded?: boolean; source_url?: string | null; source_creator?: string | null; source_type?: 'manuell' | 'web' | 'instagram' | 'bild' | 'video' | 'text' | 'ki'; fridge_days?: number | null; freezable?: boolean | null; storage_notes?: string | null; meal_prep_ok?: boolean; notes?: string | null; rating?: number | null; last_cooked_on?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'recipes_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'recipes_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      recurring_rules: {
        Row: { id: string; freq: 'daily' | 'weekly' | 'monthly' | 'yearly'; interval_count: number; until: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; freq: 'daily' | 'weekly' | 'monthly' | 'yearly'; interval_count?: number; until?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; freq?: 'daily' | 'weekly' | 'monthly' | 'yearly'; interval_count?: number; until?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'recurring_rules_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'recurring_rules_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      reminders: {
        Row: { id: string; title: string; body: string | null; remind_at: string; sent_at: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; title: string; body?: string | null; remind_at: string; sent_at?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; title?: string; body?: string | null; remind_at?: string; sent_at?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'reminders_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'reminders_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      savings_deposits: {
        Row: { id: string; savings_goal_id: string; amount: number; note: string | null; deposited_on: string; created_at: string; updated_at: string };
        Insert: { id?: string; savings_goal_id: string; amount: number; note?: string | null; deposited_on?: string; created_at?: string; updated_at?: string };
        Update: { id?: string; savings_goal_id?: string; amount?: number; note?: string | null; deposited_on?: string; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'savings_deposits_savings_goal_id_fkey'; columns: ['savings_goal_id']; isOneToOne: false; referencedRelation: 'savings_goals'; referencedColumns: ['id'] }];
      };
      savings_goals: {
        Row: { id: string; title: string; target: number; saved: number; target_date: string | null; wish_id: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; title: string; target: number; saved?: number; target_date?: string | null; wish_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; title?: string; target?: number; saved?: number; target_date?: string | null; wish_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'savings_goals_wish_id_fkey'; columns: ['wish_id']; isOneToOne: false; referencedRelation: 'wishes'; referencedColumns: ['id'] }, { foreignKeyName: 'savings_goals_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'savings_goals_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      shopping_items: {
        Row: { id: string; list_id: string; name: string; norm_key: string; quantity: number | null; unit: string | null; note: string | null; category: string; store: string | null; price: number | null; image_path: string | null; done: boolean; done_at: string | null; done_by: string | null; added_by: string | null; meal_plan_id: string | null; cleared_at: string | null; position: number; created_at: string; updated_at: string };
        Insert: { id?: string; list_id: string; name: string; norm_key?: string; quantity?: number | null; unit?: string | null; note?: string | null; category?: string; store?: string | null; price?: number | null; image_path?: string | null; done?: boolean; done_at?: string | null; done_by?: string | null; added_by?: string | null; meal_plan_id?: string | null; cleared_at?: string | null; position?: number; created_at?: string; updated_at?: string };
        Update: { id?: string; list_id?: string; name?: string; norm_key?: string; quantity?: number | null; unit?: string | null; note?: string | null; category?: string; store?: string | null; price?: number | null; image_path?: string | null; done?: boolean; done_at?: string | null; done_by?: string | null; added_by?: string | null; meal_plan_id?: string | null; cleared_at?: string | null; position?: number; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'shopping_items_meal_plan_id_fkey'; columns: ['meal_plan_id']; isOneToOne: false; referencedRelation: 'meal_plans'; referencedColumns: ['id'] }, { foreignKeyName: 'shopping_items_list_id_fkey'; columns: ['list_id']; isOneToOne: false; referencedRelation: 'shopping_lists'; referencedColumns: ['id'] }, { foreignKeyName: 'shopping_items_done_by_fkey'; columns: ['done_by']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'shopping_items_added_by_fkey'; columns: ['added_by']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      shopping_lists: {
        Row: { id: string; name: string; position: number; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; position?: number; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; position?: number; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'shopping_lists_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'shopping_lists_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      subtasks: {
        Row: { id: string; task_id: string; title: string; done: boolean; position: number; created_at: string; updated_at: string };
        Insert: { id?: string; task_id: string; title: string; done?: boolean; position?: number; created_at?: string; updated_at?: string };
        Update: { id?: string; task_id?: string; title?: string; done?: boolean; position?: number; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'subtasks_task_id_fkey'; columns: ['task_id']; isOneToOne: false; referencedRelation: 'tasks'; referencedColumns: ['id'] }];
      };
      task_comments: {
        Row: { id: string; task_id: string; author_id: string; body: string; created_at: string; updated_at: string };
        Insert: { id?: string; task_id: string; author_id?: string; body: string; created_at?: string; updated_at?: string };
        Update: { id?: string; task_id?: string; author_id?: string; body?: string; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'task_comments_author_id_fkey'; columns: ['author_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'task_comments_task_id_fkey'; columns: ['task_id']; isOneToOne: false; referencedRelation: 'tasks'; referencedColumns: ['id'] }];
      };
      tasks: {
        Row: { id: string; title: string; description: string | null; category: string; priority: number; status: 'offen' | 'in_arbeit' | 'erledigt'; due_date: string | null; due_time: string | null; remind_minutes: number | null; assignee_id: string | null; position: number; completed_at: string | null; completed_by: string | null; archived_at: string | null; recurring_rule_id: string | null; next_task_id: string | null; goal_id: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; title: string; description?: string | null; category?: string; priority?: number; status?: 'offen' | 'in_arbeit' | 'erledigt'; due_date?: string | null; due_time?: string | null; remind_minutes?: number | null; assignee_id?: string | null; position?: number; completed_at?: string | null; completed_by?: string | null; archived_at?: string | null; recurring_rule_id?: string | null; next_task_id?: string | null; goal_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; title?: string; description?: string | null; category?: string; priority?: number; status?: 'offen' | 'in_arbeit' | 'erledigt'; due_date?: string | null; due_time?: string | null; remind_minutes?: number | null; assignee_id?: string | null; position?: number; completed_at?: string | null; completed_by?: string | null; archived_at?: string | null; recurring_rule_id?: string | null; next_task_id?: string | null; goal_id?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'tasks_assignee_id_fkey'; columns: ['assignee_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'tasks_completed_by_fkey'; columns: ['completed_by']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'tasks_recurring_rule_id_fkey'; columns: ['recurring_rule_id']; isOneToOne: false; referencedRelation: 'recurring_rules'; referencedColumns: ['id'] }, { foreignKeyName: 'tasks_next_task_id_fkey'; columns: ['next_task_id']; isOneToOne: false; referencedRelation: 'tasks'; referencedColumns: ['id'] }, { foreignKeyName: 'tasks_goal_id_fkey'; columns: ['goal_id']; isOneToOne: false; referencedRelation: 'goals'; referencedColumns: ['id'] }, { foreignKeyName: 'tasks_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'tasks_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      trip_activities: {
        Row: { id: string; trip_id: string; kind: 'aktivitaet' | 'flug' | 'unterkunft' | 'transport'; title: string; day: string | null; time: string | null; location: string | null; notes: string | null; booking_ref: string | null; cost: number | null; created_at: string; updated_at: string };
        Insert: { id?: string; trip_id: string; kind?: 'aktivitaet' | 'flug' | 'unterkunft' | 'transport'; title: string; day?: string | null; time?: string | null; location?: string | null; notes?: string | null; booking_ref?: string | null; cost?: number | null; created_at?: string; updated_at?: string };
        Update: { id?: string; trip_id?: string; kind?: 'aktivitaet' | 'flug' | 'unterkunft' | 'transport'; title?: string; day?: string | null; time?: string | null; location?: string | null; notes?: string | null; booking_ref?: string | null; cost?: number | null; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'trip_activities_trip_id_fkey'; columns: ['trip_id']; isOneToOne: false; referencedRelation: 'trips'; referencedColumns: ['id'] }];
      };
      trips: {
        Row: { id: string; title: string; destination: string | null; country_code: string | null; start_date: string | null; end_date: string | null; budget: number | null; notes: string | null; accommodation: string | null; status: 'traum' | 'geplant' | 'besucht'; cover_path: string | null; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string; is_outing: boolean };
        Insert: { id?: string; title: string; destination?: string | null; country_code?: string | null; start_date?: string | null; end_date?: string | null; budget?: number | null; notes?: string | null; accommodation?: string | null; status?: 'traum' | 'geplant' | 'besucht'; cover_path?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string; is_outing?: boolean };
        Update: { id?: string; title?: string; destination?: string | null; country_code?: string | null; start_date?: string | null; end_date?: string | null; budget?: number | null; notes?: string | null; accommodation?: string | null; status?: 'traum' | 'geplant' | 'besucht'; cover_path?: string | null; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string; is_outing?: boolean };
        Relationships: [{ foreignKeyName: 'trips_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'trips_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      user_preferences: {
        Row: { user_id: string; notifications: Json; channels: Json; quiet_from: string | null; quiet_to: string | null; lead_minutes: number; reminder_frequency: 'einmal' | 'taeglich'; diet: Json; fitness: Json; theme: 'system' | 'light' | 'dark'; ai_photo_consent: boolean; created_at: string; updated_at: string };
        Insert: { user_id: string; notifications?: Json; channels?: Json; quiet_from?: string | null; quiet_to?: string | null; lead_minutes?: number; reminder_frequency?: 'einmal' | 'taeglich'; diet?: Json; fitness?: Json; theme?: 'system' | 'light' | 'dark'; ai_photo_consent?: boolean; created_at?: string; updated_at?: string };
        Update: { user_id?: string; notifications?: Json; channels?: Json; quiet_from?: string | null; quiet_to?: string | null; lead_minutes?: number; reminder_frequency?: 'einmal' | 'taeglich'; diet?: Json; fitness?: Json; theme?: 'system' | 'light' | 'dark'; ai_photo_consent?: boolean; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'user_preferences_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      weekly_reviews: {
        Row: { id: string; household_id: string; week_start: string; stats: Json; text: Json | null; note: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; household_id: string; week_start: string; stats: Json; text?: Json | null; note?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; household_id?: string; week_start?: string; stats?: Json; text?: Json | null; note?: string | null; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'weekly_reviews_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }];
      };
      wish_collections: {
        Row: { id: string; name: string; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'wish_collections_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'wish_collections_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      wishes: {
        Row: { id: string; title: string; description: string | null; image_path: string | null; category: string; price: number | null; saved: number; url: string | null; priority: number; desired_on: string | null; status: 'inspiration' | 'geplant' | 'vorbereitung' | 'erfuellt'; collection_id: string | null; position: number; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; title: string; description?: string | null; image_path?: string | null; category?: string; price?: number | null; saved?: number; url?: string | null; priority?: number; desired_on?: string | null; status?: 'inspiration' | 'geplant' | 'vorbereitung' | 'erfuellt'; collection_id?: string | null; position?: number; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; title?: string; description?: string | null; image_path?: string | null; category?: string; price?: number | null; saved?: number; url?: string | null; priority?: number; desired_on?: string | null; status?: 'inspiration' | 'geplant' | 'vorbereitung' | 'erfuellt'; collection_id?: string | null; position?: number; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'wishes_collection_id_fkey'; columns: ['collection_id']; isOneToOne: false; referencedRelation: 'wish_collections'; referencedColumns: ['id'] }, { foreignKeyName: 'wishes_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'wishes_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      workout_plan_exercises: {
        Row: { id: string; plan_id: string; exercise_id: string; sets: number; reps: number; rest_s: number; position: number; created_at: string; updated_at: string };
        Insert: { id?: string; plan_id: string; exercise_id: string; sets?: number; reps?: number; rest_s?: number; position?: number; created_at?: string; updated_at?: string };
        Update: { id?: string; plan_id?: string; exercise_id?: string; sets?: number; reps?: number; rest_s?: number; position?: number; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'workout_plan_exercises_plan_id_fkey'; columns: ['plan_id']; isOneToOne: false; referencedRelation: 'workout_plans'; referencedColumns: ['id'] }, { foreignKeyName: 'workout_plan_exercises_exercise_id_fkey'; columns: ['exercise_id']; isOneToOne: false; referencedRelation: 'exercises'; referencedColumns: ['id'] }];
      };
      workout_plans: {
        Row: { id: string; name: string; weekdays: number[]; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; weekdays?: number[]; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; weekdays?: number[]; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'workout_plans_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'workout_plans_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
      workout_sessions: {
        Row: { id: string; plan_id: string | null; name: string; started_at: string; finished_at: string | null; duration_min: number | null; distance_km: number | null; notes: string | null; together: boolean; household_id: string; owner_id: string; visibility: 'private' | 'shared'; created_at: string; updated_at: string };
        Insert: { id?: string; plan_id?: string | null; name: string; started_at?: string; finished_at?: string | null; duration_min?: number | null; distance_km?: number | null; notes?: string | null; together?: boolean; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Update: { id?: string; plan_id?: string | null; name?: string; started_at?: string; finished_at?: string | null; duration_min?: number | null; distance_km?: number | null; notes?: string | null; together?: boolean; household_id?: string; owner_id?: string; visibility?: 'private' | 'shared'; created_at?: string; updated_at?: string };
        Relationships: [{ foreignKeyName: 'workout_sessions_plan_id_fkey'; columns: ['plan_id']; isOneToOne: false; referencedRelation: 'workout_plans'; referencedColumns: ['id'] }, { foreignKeyName: 'workout_sessions_household_id_fkey'; columns: ['household_id']; isOneToOne: false; referencedRelation: 'households'; referencedColumns: ['id'] }, { foreignKeyName: 'workout_sessions_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }];
      };
    };
    Views: Record<never, never>;
    Functions: {
      claim_run: { Args: { p_household: string; p_job: string; p_run: string }; Returns: string };
      create_household: { Args: { p_user: string; p_name: string }; Returns: string };
      finish_shopping: { Args: { p_list: string; p_to_pantry: boolean }; Returns: number };
      hit_rate_limit: { Args: { p_bucket: string; p_window_s: number; p_max: number }; Returns: boolean };
      log_joint_session: { Args: { p_goal: string; p_day: string; p_amount: number; p_joint: string }; Returns: undefined };
      release_account: { Args: { p_user: string }; Returns: undefined };
      setup_goal_year: { Args: { p_year: number; p_title: string; p_subtitle: string; p_categories: Json; p_goals: Json }; Returns: string };
      share_achievement: { Args: { p_id: string }; Returns: undefined };
      sync_meal_plan_shopping: { Args: { p_plan: string; p_list: string; p_items: Json }; Returns: number };
      write_letter: { Args: { p_title: string; p_body: string; p_opens: string; p_visibility: string }; Returns: string };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
export type Tables = Database['public']['Tables'];
export type Row<T extends keyof Tables> = Tables[T]['Row'];
export type Insert<T extends keyof Tables> = Tables[T]['Insert'];
export type Update<T extends keyof Tables> = Tables[T]['Update'];
