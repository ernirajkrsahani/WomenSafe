-- SafeHer Backend Schema Migration:
-- Intelligent Guardian Coordination, Escalation & Personalized Safety Journey

create table if not exists public.sos_incidents (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  trigger_type text not null,
  status text not null default 'prepared',
  resolution_status text not null default 'active',
  is_test boolean not null default false,
  initial_latitude double precision,
  initial_longitude double precision,
  last_latitude double precision,
  last_longitude double precision,
  map_url text,
  message_body text not null,
  active_escalation_tier smallint not null default 1,
  escalation_timeout_seconds integer not null default 60,
  resolved_at timestamptz,
  resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.guardian_responses (
  id uuid primary key default gen_random_uuid(),
  incident_id text not null references public.sos_incidents(id) on delete cascade,
  guardian_id text not null,
  guardian_name text not null,
  guardian_phone text not null,
  priority_tier smallint not null default 1,
  delivery_status text not null default 'queued',
  delivered_at timestamptz,
  acknowledged_at timestamptz,
  response_action text check (response_action in ('coming', 'call_me', 'need_more_help')),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.guardian_assignments (
  id text primary key,
  incident_id text not null references public.sos_incidents(id) on delete cascade,
  guardian_id text not null,
  guardian_name text not null,
  responsibility text not null,
  status text not null default 'assigned',
  assigned_at timestamptz not null default now(),
  accepted_at timestamptz,
  completed_at timestamptz
);

create table if not exists public.incident_timeline_events (
  id text primary key,
  incident_id text not null references public.sos_incidents(id) on delete cascade,
  event_type text not null,
  title text not null,
  detail text not null,
  actor text,
  occurred_at timestamptz not null default now()
);

create table if not exists public.safety_journeys (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  start_location text not null,
  destination text not null,
  started_at timestamptz not null,
  expected_arrival_time timestamptz not null,
  check_in_interval_minutes integer not null default 15,
  next_check_in_time timestamptz not null,
  selected_guardian_ids jsonb not null default '[]'::jsonb,
  status text not null default 'in_progress',
  check_in_count integer not null default 0,
  last_check_in_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.sos_incidents enable row level security;
alter table public.guardian_responses enable row level security;
alter table public.guardian_assignments enable row level security;
alter table public.incident_timeline_events enable row level security;
alter table public.safety_journeys enable row level security;

create policy "Users manage own incidents" on public.sos_incidents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own incident guardian responses" on public.guardian_responses
  for all using (
    exists (
      select 1 from public.sos_incidents i where i.id = incident_id and i.user_id = auth.uid()
    )
  );

create policy "Users manage own guardian assignments" on public.guardian_assignments
  for all using (
    exists (
      select 1 from public.sos_incidents i where i.id = incident_id and i.user_id = auth.uid()
    )
  );

create policy "Users read own incident timeline" on public.incident_timeline_events
  for all using (
    exists (
      select 1 from public.sos_incidents i where i.id = incident_id and i.user_id = auth.uid()
    )
  );

create policy "Users manage own safety journeys" on public.safety_journeys
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
