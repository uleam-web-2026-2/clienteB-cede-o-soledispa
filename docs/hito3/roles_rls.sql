-- Ejecutar después de docs/hito2_esquema.sql y docs/hito3/esquema.sql.
-- Los roles se asignan en public.perfiles y no son editables desde el cliente.

alter type public.estado_pedido add value if not exists 'pagado';
alter type public.estado_pedido add value if not exists 'cancelado';

-- The current payment module is simulated; production payments need server-verified confirmation.
alter table public.pedidos
  add column if not exists estado_pago text not null default 'pendiente';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'pedidos_estado_pago_check'
      and conrelid = 'public.pedidos'::regclass
  ) then
    alter table public.pedidos
      add constraint pedidos_estado_pago_check
      check (estado_pago in ('pendiente', 'pagado'));
  end if;
end;
$$;

update public.pedidos
set estado_pago = 'pagado'
where estado::text = 'pagado'
  and estado_pago = 'pendiente';

create table if not exists public.perfiles (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  rol text not null check (rol in ('cliente', 'florista')),
  creado_en timestamptz not null default now()
);

alter table public.perfiles enable row level security;

alter table public.clientes
  add column if not exists usuario_id uuid references auth.users(id) on delete set null;

alter table public.ramos
  add column if not exists usuario_id uuid references auth.users(id) on delete set null;

create index if not exists clientes_usuario_id_idx on public.clientes(usuario_id);
create index if not exists ramos_usuario_id_idx on public.ramos(usuario_id);

insert into public.perfiles (usuario_id, rol)
select id, 'cliente'
from auth.users
on conflict (usuario_id) do nothing;

create or replace function public.crear_perfil_cliente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (usuario_id, rol)
  values (new.id, 'cliente')
  on conflict (usuario_id) do nothing;
  return new;
end;
$$;

revoke all on function public.crear_perfil_cliente() from public, anon, authenticated;

drop trigger if exists crear_perfil_cliente_despues_registro on auth.users;
create trigger crear_perfil_cliente_despues_registro
after insert on auth.users
for each row execute function public.crear_perfil_cliente();

create or replace function public.rol_actual()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.rol
  from public.perfiles p
  where p.usuario_id = auth.uid()
$$;

create or replace function public.es_propietario_cliente(p_cliente_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.clientes c
    where c.id = p_cliente_id
      and c.usuario_id = auth.uid()
  )
$$;

create or replace function public.es_propietario_pedido(p_pedido_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.pedidos p
    join public.clientes c on c.id = p.cliente_id
    where p.id = p_pedido_id
      and c.usuario_id = auth.uid()
  )
$$;

revoke all on function public.rol_actual() from public, anon;
revoke all on function public.es_propietario_cliente(uuid) from public, anon;
revoke all on function public.es_propietario_pedido(uuid) from public, anon;
grant execute on function public.rol_actual() to authenticated;
grant execute on function public.es_propietario_cliente(uuid) to authenticated;
grant execute on function public.es_propietario_pedido(uuid) to authenticated;

create or replace function public.validar_transicion_estado_pedido()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rol text;
  transicion_permitida boolean := false;
begin
  rol := public.rol_actual();

  if new.estado_pago is distinct from old.estado_pago then
    if rol = 'cliente'
      and public.es_propietario_pedido(old.id)
      and old.estado_pago = 'pendiente'
      and new.estado_pago = 'pagado'
      and new.estado is not distinct from old.estado
      and old.estado::text not in ('pagado', 'cancelado')
    then
      return new;
    end if;

    raise exception 'Solo el cliente propietario puede registrar el pago pendiente del pedido.'
      using errcode = '42501';
  end if;

  if new.estado is not distinct from old.estado then
    return new;
  end if;

  if rol = 'florista' then
    transicion_permitida :=
      old.estado_pago = 'pagado'
      and (
        (old.estado::text = 'recibido' and new.estado::text = 'confirmado')
        or (old.estado::text = 'confirmado' and new.estado::text = 'en_preparacion')
        or (old.estado::text = 'en_preparacion' and new.estado::text = 'listo')
      );
  elsif rol = 'cliente' and public.es_propietario_pedido(old.id) then
    transicion_permitida :=
      old.estado_pago = 'pendiente'
      and old.estado::text = 'recibido'
      and new.estado::text = 'cancelado';
  end if;

  if not transicion_permitida then
    raise exception 'Transición de estado no permitida para este usuario.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.validar_transicion_estado_pedido() from public, anon, authenticated;

drop trigger if exists validar_transicion_estado_pedido on public.pedidos;
create trigger validar_transicion_estado_pedido
before update of estado on public.pedidos
for each row execute function public.validar_transicion_estado_pedido();

alter table public.clientes enable row level security;
alter table public.ramos enable row level security;
alter table public.pedidos enable row level security;
alter table public.personalizaciones enable row level security;
alter table public.detalles_pedido enable row level security;

drop policy if exists "lectura publica de clientes" on public.clientes;
drop policy if exists "crear clientes con sesion" on public.clientes;
drop policy if exists "lectura publica de ramos" on public.ramos;
drop policy if exists "crear ramos con sesion" on public.ramos;
drop policy if exists "lectura publica de pedidos" on public.pedidos;
drop policy if exists "crear pedidos con sesion" on public.pedidos;
drop policy if exists "cambiar pedidos con sesion" on public.pedidos;
drop policy if exists "lectura publica de personalizaciones" on public.personalizaciones;
drop policy if exists "crear personalizaciones con sesion" on public.personalizaciones;
drop policy if exists "lectura publica de detalles" on public.detalles_pedido;
drop policy if exists "crear detalles con sesion" on public.detalles_pedido;
drop policy if exists "perfil propio" on public.perfiles;
drop policy if exists "clientes propios o florista" on public.clientes;
drop policy if exists "crear cliente propio" on public.clientes;
drop policy if exists "ramos propios o de pedidos visibles" on public.ramos;
drop policy if exists "crear ramo propio" on public.ramos;
drop policy if exists "pedidos propios o todos para florista" on public.pedidos;
drop policy if exists "crear pedido propio" on public.pedidos;
drop policy if exists "florista cambia estado" on public.pedidos;
drop policy if exists "cliente cancela o paga pedido propio" on public.pedidos;
drop policy if exists "cliente cancela pedido propio" on public.pedidos;
drop policy if exists "cliente paga pedido propio" on public.pedidos;
drop policy if exists "personalizaciones de pedidos visibles" on public.personalizaciones;
drop policy if exists "crear personalizacion propia" on public.personalizaciones;
drop policy if exists "detalles de pedidos visibles" on public.detalles_pedido;
drop policy if exists "crear detalle propio" on public.detalles_pedido;

create policy "perfil propio"
on public.perfiles
for select to authenticated
using (usuario_id = auth.uid());

create policy "clientes propios o florista"
on public.clientes
for select to authenticated
using (public.rol_actual() = 'florista' or usuario_id = auth.uid());

create policy "crear cliente propio"
on public.clientes
for insert to authenticated
with check (public.rol_actual() = 'cliente' and usuario_id = auth.uid());

create policy "ramos propios o de pedidos visibles"
on public.ramos
for select to authenticated
using (
  public.rol_actual() = 'florista'
  or usuario_id = auth.uid()
  or exists (
    select 1
    from public.pedidos p
    where p.ramo_id = ramos.id
      and public.es_propietario_pedido(p.id)
  )
);

create policy "crear ramo propio"
on public.ramos
for insert to authenticated
with check (public.rol_actual() = 'cliente' and usuario_id = auth.uid());

create policy "pedidos propios o todos para florista"
on public.pedidos
for select to authenticated
using (
  public.rol_actual() = 'florista'
  or public.es_propietario_cliente(cliente_id)
);

create policy "crear pedido propio"
on public.pedidos
for insert to authenticated
with check (
  public.rol_actual() = 'cliente'
  and estado::text = 'recibido'
  and public.es_propietario_cliente(cliente_id)
);

create policy "florista cambia estado"
on public.pedidos
for update to authenticated
using (public.rol_actual() = 'florista')
with check (public.rol_actual() = 'florista');

create policy "cliente cancela pedido propio"
on public.pedidos
for update to authenticated
using (
  public.rol_actual() = 'cliente'
  and public.es_propietario_pedido(id)
  and estado::text = 'recibido'
  and estado_pago = 'pendiente'
)
with check (
  public.rol_actual() = 'cliente'
  and public.es_propietario_pedido(id)
  and estado::text = 'cancelado'
  and estado_pago = 'pendiente'
);

create policy "cliente paga pedido propio"
on public.pedidos
for update to authenticated
using (
  public.rol_actual() = 'cliente'
  and public.es_propietario_pedido(id)
  and estado::text in ('recibido', 'confirmado', 'en_preparacion', 'listo')
  and estado_pago = 'pendiente'
)
with check (
  public.rol_actual() = 'cliente'
  and public.es_propietario_pedido(id)
  and estado::text in ('recibido', 'confirmado', 'en_preparacion', 'listo')
  and estado_pago = 'pagado'
);

create policy "personalizaciones de pedidos visibles"
on public.personalizaciones
for select to authenticated
using (
  public.rol_actual() = 'florista'
  or public.es_propietario_pedido(pedido_id)
);

create policy "crear personalizacion propia"
on public.personalizaciones
for insert to authenticated
with check (
  public.rol_actual() = 'cliente'
  and public.es_propietario_pedido(pedido_id)
);

create policy "detalles de pedidos visibles"
on public.detalles_pedido
for select to authenticated
using (
  public.rol_actual() = 'florista'
  or public.es_propietario_pedido(pedido_id)
);

create policy "crear detalle propio"
on public.detalles_pedido
for insert to authenticated
with check (
  public.rol_actual() = 'cliente'
  and public.es_propietario_pedido(pedido_id)
);

revoke all on public.perfiles, public.clientes, public.ramos, public.pedidos,
  public.personalizaciones, public.detalles_pedido, public.eventos_embudo
from PUBLIC, anon, authenticated;

grant select on public.perfiles to authenticated;
grant select, insert on public.clientes, public.ramos,
  public.personalizaciones, public.detalles_pedido to authenticated;
grant insert, select on public.eventos_embudo to authenticated;
grant select on public.pedidos to authenticated;
grant insert (cliente_id, ramo_id) on public.pedidos to authenticated;
grant update (estado, estado_pago) on public.pedidos to authenticated;

do $$
declare
  identity_sequence text;
begin
  identity_sequence := pg_get_serial_sequence('public.pedidos', 'numero');
  if identity_sequence is not null then
    execute format('revoke all on sequence %s from PUBLIC, anon', identity_sequence);
    execute format('grant usage, select on sequence %s to authenticated', identity_sequence);
  end if;
end;
$$;
