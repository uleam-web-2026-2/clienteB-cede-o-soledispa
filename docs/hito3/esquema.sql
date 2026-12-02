alter type public.estado_pedido add value if not exists 'pagado';

create table if not exists public.eventos_embudo (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid,
  origen text not null default '',
  llego_en timestamptz,
  registro_en timestamptz,
  completo_en timestamptz,
  cupon_usado text,
  pedido_id uuid references public.pedidos(id),
  creado_en timestamptz not null default now()
);

alter table public.eventos_embudo enable row level security;

create policy "usuario registra eventos propios"
on public.eventos_embudo
for insert
to authenticated
with check (usuario_id = auth.uid());

create policy "usuario lee eventos propios"
on public.eventos_embudo
for select
to authenticated
using (usuario_id = auth.uid());

revoke all on public.eventos_embudo from public, anon, authenticated;
grant insert, select on public.eventos_embudo to authenticated;
