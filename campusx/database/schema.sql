-- Run once per database. All application writes go through the API.
create schema if not exists campusx;
revoke all on schema campusx from public;

create table campusx.colleges (
  id uuid primary key default gen_random_uuid(),
  name text not null, city text not null,
  code text unique not null, official_email text unique not null,
  status text not null default 'APPROVED' check (status in ('APPROVED','SUSPENDED')),
  next_roll integer not null default 1,
  created_at timestamptz not null default now()
);
create table campusx.applications (
  id uuid primary key default gen_random_uuid(),
  name text not null, email text not null, city text not null,
  admin text not null, admin_email text not null, phone text not null,
  password_hash text,
  status text not null default 'PENDING' check (status in ('PENDING','APPROVED','REJECTED')),
  created_at timestamptz not null default now(), reviewed_at timestamptz,
  check ((status = 'PENDING') = (password_hash is not null))
);
create unique index one_pending_app on campusx.applications(admin_email) where status='PENDING';

create table campusx.users (
  id uuid primary key default gen_random_uuid(),
  college_id uuid references campusx.colleges,
  role text not null check (role in ('SUPER_ADMIN','COLLEGE_ADMIN','STUDENT','PARENT','TEACHER')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE','PENDING','SUSPENDED')),
  name text not null, email text not null unique check (email = lower(email)),
  mobile text, password_hash text, google_sub text unique,
  linked_student_id uuid, roll text, class_name text, employee_id text,
  parent_phone text, consent_at timestamptz,
  created_at timestamptz not null default now(),
  unique(college_id, id), unique(college_id,roll), unique(college_id,employee_id),
  foreign key(college_id, linked_student_id) references campusx.users(college_id, id),
  check ((role='SUPER_ADMIN') = (college_id is null)),
  check (role='SUPER_ADMIN' or (mobile is not null and password_hash is not null)),
  check ((role='PARENT') = (linked_student_id is not null)),
  check (role <> 'STUDENT' or (roll is not null and parent_phone is not null and class_name is not null))
);
create unique index one_super_admin on campusx.users(role) where role='SUPER_ADMIN';
create index users_parent on campusx.users(college_id,linked_student_id);

create table campusx.sessions (
  token_hash text primary key,
  user_id uuid not null references campusx.users on delete cascade,
  expires_at timestamptz not null
);
create index session_expiry on campusx.sessions(expires_at);
create index session_owner on campusx.sessions(user_id);
create table campusx.challenges (
  token_hash text primary key, user_id uuid unique not null references campusx.users on delete cascade,
  verification_sid text not null, destination_hash text not null, google_sub text,
  setup boolean not null, attempts integer not null default 0,
  expires_at timestamptz not null
);
create index challenge_expiry on campusx.challenges(expires_at);
create table campusx.limits (
  key_hash text primary key, hits integer not null, expires_at timestamptz not null
);
create index limit_expiry on campusx.limits(expires_at);

create table campusx.subjects (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references campusx.colleges, name text not null, code text not null,
  unique(college_id,id), unique(college_id,code)
);
create table campusx.notices (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references campusx.colleges, title text not null, body text not null,
  created_at timestamptz not null default now()
);
create index notices_by_college on campusx.notices(college_id,created_at);
create table campusx.assignments (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null, subject_id uuid not null, teacher_id uuid not null,
  title text not null, description text not null, due date not null,
  created_at timestamptz not null default now(),
  unique(college_id,id),
  foreign key(college_id,subject_id) references campusx.subjects(college_id,id),
  foreign key(college_id,teacher_id) references campusx.users(college_id,id)
);
create index assignment_teacher on campusx.assignments(college_id,teacher_id);
create index assignment_subject on campusx.assignments(college_id,subject_id);
create table campusx.submissions (
  college_id uuid not null, assignment_id uuid not null, student_id uuid not null, file text not null,
  created_at timestamptz not null default now(),
  primary key(college_id,assignment_id,student_id),
  foreign key(college_id,assignment_id) references campusx.assignments(college_id,id),
  foreign key(college_id,student_id) references campusx.users(college_id,id)
);
create index submitted_by on campusx.submissions(college_id,student_id);
create table campusx.marks (
  id uuid primary key default gen_random_uuid(), college_id uuid not null,
  subject_id uuid not null, student_id uuid not null, teacher_id uuid not null,
  exam text not null, score integer not null, max integer not null check (max>0 and score between 0 and max),
  created_at timestamptz not null default now(),
  foreign key(college_id,subject_id) references campusx.subjects(college_id,id),
  foreign key(college_id,teacher_id) references campusx.users(college_id,id),
  foreign key(college_id,student_id) references campusx.users(college_id,id)
);
create index marks_student on campusx.marks(college_id,student_id);
create index marks_teacher on campusx.marks(college_id,teacher_id);
create index marks_subject on campusx.marks(college_id,subject_id);
create table campusx.attendance (
  id uuid primary key default gen_random_uuid(), college_id uuid not null,
  subject_id uuid not null, student_id uuid not null, teacher_id uuid not null,
  date date not null, status text not null check(status in ('PRESENT','ABSENT','LATE','EXCUSED')),
  unique(college_id,student_id,subject_id,date),
  foreign key(college_id,subject_id) references campusx.subjects(college_id,id),
  foreign key(college_id,teacher_id) references campusx.users(college_id,id),
  foreign key(college_id,student_id) references campusx.users(college_id,id)
);
create index attendance_teacher on campusx.attendance(college_id,teacher_id);
create index attendance_subject on campusx.attendance(college_id,subject_id);
create table campusx.sms (
  id uuid primary key default gen_random_uuid(),
  attendance_id uuid unique not null references campusx.attendance,
  phone text not null, message text not null, student_name text not null,
  status text not null default 'PENDING'
    check(status in ('PENDING','SENDING','ACCEPTED','SENT','DELIVERED','FAILED','UNKNOWN','CANCELLED')),
  provider_sid text unique, attempt_id uuid, attempts integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index sms_queue on campusx.sms(status,created_at);

-- The application uses the database owner via a server-only pooled connection.
-- All unprivileged roles are denied unless explicitly allowed by a separate policy.
do $block$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname='campusx' loop
    execute format('alter table campusx.%I enable row level security', t.tablename);
  end loop;
end
$block$;
