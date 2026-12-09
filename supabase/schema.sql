-- إشارة — Supabase schema (اختياري، مش مطلوب للنسخة الأولى)
-- ---------------------------------------------------------------------------
-- النسخة الأولى من التطبيق local-first: كل تقدم المتعلم محفوظ في المتصفح
-- (IndexedDB) ومفيش تسجيل دخول. الملف ده هو المسار الاختياري لما تحب تضيف
-- مزامنة بين الأجهزة لاحقًا. التشغيل: supabase db reset أو نفّذ الملف في
-- SQL Editor ثم scripts/generate-seed.mjs + scripts/seed-supabase.mjs.
--
-- الفكرة الأساسية:
--   * محتوى تعليمي عام (levels/modules/lessons/dictionary/achievements)
--     مقروء للجميع، والكتابة عليه للمشرفين بس.
--   * كل سجل خاص بالمتعلم (تقدم، ملاحظات، مفضلة، محاولات، جدول مراجعة)
--     مربوط بـ auth.uid() ومحدش يقدر يقراه غيره.
-- ---------------------------------------------------------------------------

create extension if not exists "pgcrypto";

-- ===========================================================================
-- 1) الهوية والملفات الشخصية
-- ===========================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  learner_level text not null default 'beginner'
    check (learner_level in ('beginner', 'some', 'experienced')),
  daily_goal_minutes int not null default 10 check (daily_goal_minutes between 1 and 240),
  role text not null default 'learner' check (role in ('learner', 'admin')),
  font_scale numeric not null default 1 check (font_scale between 1 and 1.4),
  high_contrast boolean not null default false,
  reduced_motion boolean not null default false,
  notify_daily boolean not null default true,
  notify_review boolean not null default true,
  notify_achievements boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- إنشاء ملف شخصي تلقائيًا مع كل مستخدم جديد.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- دالة مساعدة: هل المستخدم الحالي مشرف؟
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- ===========================================================================
-- 2) المحتوى التعليمي العام
-- ===========================================================================

create table if not exists public.learning_levels (
  id text primary key,
  order_index int not null,
  title text not null,
  subtitle text,
  description text,
  color text,
  icon text,
  created_at timestamptz not null default now()
);

create table if not exists public.modules (
  id text primary key,
  level_id text not null references public.learning_levels (id) on delete cascade,
  order_index int not null,
  title text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id text primary key,
  level_id text not null references public.learning_levels (id) on delete cascade,
  module_id text references public.modules (id) on delete set null,
  order_index int not null,
  title text not null,
  intro text,
  minutes int not null default 5 check (minutes >= 0),
  objectives jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  vocab jsonb not null default '[]'::jsonb,
  face_notes jsonb not null default '[]'::jsonb,
  mistakes jsonb not null default '[]'::jsonb,
  examples jsonb not null default '[]'::jsonb,
  related jsonb not null default '[]'::jsonb,
  practice jsonb not null default '[]'::jsonb,
  revision jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id text primary key,
  title text not null,
  icon text,
  color text,
  order_index int not null default 0
);

create table if not exists public.dictionary_entries (
  id text primary key,
  word text not null,
  category_id text references public.categories (id) on delete set null,
  meaning text,
  usage_example text,
  aliases jsonb not null default '[]'::jsonb,
  related jsonb not null default '[]'::jsonb,
  level_id text references public.learning_levels (id) on delete set null,
  created_at timestamptz not null default now()
);

-- صور/وسائط الإشارات. في النسخة الأولى الصور بس، والحقل type بيسيب الباب
-- مفتوح للفيديو من غير تغيير في الشكل.
create table if not exists public.lesson_media (
  id text primary key,
  lesson_id text references public.lessons (id) on delete cascade,
  entry_id text references public.dictionary_entries (id) on delete cascade,
  type text not null default 'image' check (type in ('image', 'video')),
  storage_path text not null,
  poster_path text,
  captions_path text,
  alt_text text,
  credit_name text,
  credit_url text,
  dialect text,
  verified boolean not null default false,
  verified_by text,
  verified_at date,
  created_at timestamptz not null default now()
);

create table if not exists public.quiz_questions (
  id text primary key,
  lesson_id text not null references public.lessons (id) on delete cascade,
  order_index int not null default 0,
  kind text not null default 'mcq' check (kind in ('mcq', 'true_false')),
  question text not null,
  options jsonb not null default '[]'::jsonb,
  answer_index int not null,
  explanation text
);

create table if not exists public.achievements (
  id text primary key,
  title text not null,
  description text,
  icon text,
  tier text not null default 'bronze' check (tier in ('bronze', 'silver', 'gold', 'platinum')),
  xp int not null default 0,
  condition jsonb not null default '{}'::jsonb
);

-- ===========================================================================
-- 3) سجلات المتعلم الخاصة
-- ===========================================================================

create table if not exists public.user_lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id text not null references public.lessons (id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz,
  minutes_spent int not null default 0,
  practice_done jsonb not null default '[]'::jsonb,
  last_opened_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id text not null references public.lessons (id) on delete cascade,
  score int not null check (score >= 0),
  total int not null check (total > 0),
  answers jsonb not null default '[]'::jsonb,
  minutes int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.practice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_id text references public.dictionary_entries (id) on delete set null,
  mode text not null default 'flashcards',
  correct boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.user_favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_id text not null references public.dictionary_entries (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, entry_id)
);

create table if not exists public.user_notes (
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_id text not null,
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, entry_id)
);

create table if not exists public.user_achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_id text not null references public.achievements (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table if not exists public.daily_activity (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  minutes int not null default 0,
  lessons_completed int not null default 0,
  quizzes int not null default 0,
  reviews int not null default 0,
  xp int not null default 0,
  primary key (user_id, day)
);

create table if not exists public.review_schedule (
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_id text not null,
  due_on date not null default current_date,
  interval_index int not null default 0,
  ease numeric not null default 2.5,
  correct_streak int not null default 0,
  last_reviewed_at timestamptz,
  primary key (user_id, entry_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'info',
  title text not null,
  body text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- المجتمع: مش مستخدم في النسخة الأولى (اتشال بطلب المستخدم). الجداول موجودة
-- لو رجع القسم بعدين، ومقفولة بـ RLS على صاحب المنشور.
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

-- ===========================================================================
-- 4) الفهارس
-- ===========================================================================

create index if not exists modules_level_idx on public.modules (level_id, order_index);
create index if not exists lessons_level_idx on public.lessons (level_id, order_index);
create index if not exists lessons_module_idx on public.lessons (module_id, order_index);
create index if not exists dictionary_category_idx on public.dictionary_entries (category_id);
create index if not exists dictionary_word_idx on public.dictionary_entries (word);
create index if not exists lesson_media_lesson_idx on public.lesson_media (lesson_id);
create index if not exists lesson_media_entry_idx on public.lesson_media (entry_id);
create index if not exists quiz_questions_lesson_idx on public.quiz_questions (lesson_id, order_index);
create index if not exists quiz_attempts_user_idx on public.quiz_attempts (user_id, created_at desc);
create index if not exists practice_user_idx on public.practice_sessions (user_id, created_at desc);
create index if not exists review_due_idx on public.review_schedule (user_id, due_on);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
create index if not exists daily_activity_user_idx on public.daily_activity (user_id, day desc);

-- ===========================================================================
-- 5) RLS — القراءة العامة للمحتوى، والملكية الكاملة لسجلات المتعلم
-- ===========================================================================

alter table public.profiles enable row level security;
alter table public.learning_levels enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.categories enable row level security;
alter table public.dictionary_entries enable row level security;
alter table public.lesson_media enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.achievements enable row level security;
alter table public.user_lesson_progress enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.practice_sessions enable row level security;
alter table public.user_favorites enable row level security;
alter table public.user_notes enable row level security;
alter table public.user_achievements enable row level security;
alter table public.daily_activity enable row level security;
alter table public.review_schedule enable row level security;
alter table public.notifications enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;

-- --- profiles: كل واحد بيقرأ ويعدّل ملفه، والمشرف بيشوف الكل ---
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert with check (id = auth.uid());

-- --- المحتوى العام: قراءة للجميع (حتى الزائر)، كتابة للمشرف بس ---
do $$
declare t text;
begin
  foreach t in array array[
    'learning_levels', 'modules', 'lessons', 'categories',
    'dictionary_entries', 'lesson_media', 'quiz_questions', 'achievements'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', t || '_read_all', t);
    execute format(
      'create policy %I on public.%I for select using (true)', t || '_read_all', t
    );
    execute format('drop policy if exists %I on public.%I', t || '_write_admin', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      t || '_write_admin', t
    );
  end loop;
end;
$$;

-- --- جداول المتعلم: صاحب السجل بس ---
do $$
declare t text;
begin
  foreach t in array array[
    'user_lesson_progress', 'quiz_attempts', 'practice_sessions', 'user_favorites',
    'user_notes', 'user_achievements', 'daily_activity', 'review_schedule', 'notifications'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', t || '_owner_all', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())',
      t || '_owner_all', t
    );
  end loop;
end;
$$;

-- --- المجتمع (غير مستخدم حاليًا): القراءة للمسجلين، الكتابة لصاحب المنشور ---
drop policy if exists community_posts_read on public.community_posts;
create policy community_posts_read on public.community_posts
  for select to authenticated using (true);

drop policy if exists community_posts_write_own on public.community_posts;
create policy community_posts_write_own on public.community_posts
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists community_posts_update_own on public.community_posts;
create policy community_posts_update_own on public.community_posts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists community_posts_delete_own on public.community_posts;
create policy community_posts_delete_own on public.community_posts
  for delete to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists community_comments_read on public.community_comments;
create policy community_comments_read on public.community_comments
  for select to authenticated using (true);

drop policy if exists community_comments_write_own on public.community_comments;
create policy community_comments_write_own on public.community_comments
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists community_comments_delete_own on public.community_comments;
create policy community_comments_delete_own on public.community_comments
  for delete to authenticated using (user_id = auth.uid() or public.is_admin());

-- ===========================================================================
-- 6) تحديث updated_at تلقائيًا
-- ===========================================================================

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists user_notes_touch on public.user_notes;
create trigger user_notes_touch before update on public.user_notes
  for each row execute function public.touch_updated_at();

-- ===========================================================================
-- 7) Storage للوسائط (اختياري): bucket عام للصور الموثّقة
--    شغّل السطور دي في SQL Editor بعد إنشاء الـ bucket من الواجهة أو من هنا.
-- ===========================================================================
-- insert into storage.buckets (id, name, public)
-- values ('sign-media', 'sign-media', true)
-- on conflict (id) do nothing;
--
-- create policy "sign media public read" on storage.objects
--   for select using (bucket_id = 'sign-media');
-- create policy "sign media admin write" on storage.objects
--   for insert to authenticated with check (bucket_id = 'sign-media' and public.is_admin());
