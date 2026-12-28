-- Imita lo mínimo de Supabase (roles, auth y storage) para probar schema.sql en un Postgres local vacío.
create role anon nologin; create role authenticated nologin; create role authenticator login password 'x' noinherit; grant anon,authenticated to authenticator;
create schema auth; create table auth.users(id uuid primary key default gen_random_uuid(), email text unique, pw text, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims',true)::jsonb->>'sub','')::uuid $$;
grant usage on schema auth to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;
create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text,metadata jsonb); alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
grant usage on schema storage to anon,authenticated; grant all on storage.objects to anon,authenticated;
-- como en Supabase: las funciones nuevas quedan ejecutables para todos
alter default privileges in schema public grant execute on functions to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
