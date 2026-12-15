-- MIK STORE — SUPABASE SCHEMA, RLS, RPCS, STORAGE & SEED (Project: ysigcmoaoxnctwwsdsxr)
-- Safe & idempotent: preserves existing tables, rows, and uploaded images.

create table if not exists public.categories (
id uuid primary key default gen_random_uuid(),
slug text unique not null,
name text not null,
name_ur text not null,
tagline text not null default '',
tagline_ur text not null default '',
image_url text,
svg_kind text not null default 'laptop',
sort_order integer not null default 0,
created_at timestamptz not null default now()
);

create table if not exists public.products (
id text primary key default ('mik-'||substr(gen_random_uuid()::text,1,8)),
slug text unique not null,
name text not null,
name_ur text not null,
brand text not null,
category_slug text not null references public.categories(slug) on update cascade on delete restrict,
price integer not null check (price>=0),
previous_price integer check (previous_price is null or previous_price>=0),
discount_percent integer check (discount_percent is null or discount_percent between 0 and 95),
rating numeric(2,1) not null default 4.8,
review_count integer not null default 0,
in_stock boolean not null default true,
stock_count integer not null default 0 check (stock_count>=0),
is_new boolean not null default false,
popularity_score integer not null default 80,
sections text[] not null default '{}',
short_description text not null default '',
short_description_ur text not null default '',
description text not null default '',
description_ur text not null default '',
image_url text,
gallery_urls text[] not null default '{}',
svg_kind text not null default 'headphones',
accent_hex text not null default '#064438',
colors jsonb not null default '[]'::jsonb,
sizes text[] not null default '{}',
specs jsonb not null default '[]'::jsonb,
reviews jsonb not null default '[]'::jsonb,
created_at timestamptz not null default now(),
updated_at timestamptz not null default now()
);

create table if not exists public.customers (
id uuid primary key references auth.users(id) on delete cascade,
email text not null,
full_name text not null default '',
phone text not null default '',
province text not null default 'Punjab',
city text not null default '',
address text not null default '',
postal_code text not null default '',
role text not null default 'customer' check (role in ('customer','admin')),
newsletter_subscribed boolean not null default false,
created_at timestamptz not null default now(),
updated_at timestamptz not null default now()
);

create table if not exists public.orders (
id uuid primary key default gen_random_uuid(),
order_number text unique not null,
customer_id uuid references public.customers(id) on delete set null,
customer_name text not null,
customer_phone text not null,
customer_email text not null default '',
province text not null default 'Punjab',
city text not null,
address text not null,
postal_code text not null default '',
payment_method text not null check (payment_method in ('cod','card')),
payment_status text not null default 'pending' check (payment_status in ('pending','gateway_pending','paid')),
status text not null default 'Confirmed' check (status in ('Confirmed','Preparing','Dispatched','Delivered','Cancelled')),
status_ur text not null default 'تصدیق شدہ',
subtotal integer not null check (subtotal>=0),
shipping integer not null default 0 check (shipping>=0),
discount integer not null default 0 check (discount>=0),
total integer not null check (total>=0),
coupon_code text,
created_at timestamptz not null default now()
);

create table if not exists public.order_items (
id uuid primary key default gen_random_uuid(),
order_id uuid not null references public.orders(id) on delete cascade,
product_id text references public.products(id) on delete set null,
product_name text not null,
product_name_ur text not null default '',
unit_price integer not null check (unit_price>=0),
quantity integer not null check (quantity>0),
selected_color text,
selected_size text,
line_total integer not null check (line_total>=0)
);

create table if not exists public.wishlists (
user_id uuid not null references public.customers(id) on delete cascade,
product_id text not null references public.products(id) on delete cascade,
created_at timestamptz not null default now(),
primary key (user_id, product_id)
);

create table if not exists public.store_settings (
id text primary key default 'default',
store_name text not null default 'MIK STORE',
whatsapp_number text not null default '923185333007',
support_email text not null default 'support@mikstore.pk',
free_shipping_threshold integer not null default 10000,
flat_shipping_fee integer not null default 350,
cod_enabled boolean not null default true,
card_gateway_enabled boolean not null default true,
announcement_en text not null default '',
announcement_ur text not null default '',
updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_slug);
create index if not exists idx_products_popularity on public.products(popularity_score desc);
create index if not exists idx_orders_customer on public.orders(customer_id);
create index if not exists idx_orders_created on public.orders(created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public as $$
select exists (select 1 from public.customers where id=auth.uid() and role='admin');
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at=now(); return new; end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at before update on public.products for each row execute function public.set_updated_at();
drop trigger if exists trg_customers_updated_at on public.customers;
create trigger trg_customers_updated_at before update on public.customers for each row execute function public.set_updated_at();
drop trigger if exists trg_store_settings_updated_at on public.store_settings;
create trigger trg_store_settings_updated_at before update on public.store_settings for each row execute function public.set_updated_at();

create or replace function public.prevent_role_self_escalation()
returns trigger language plpgsql security definer set search_path=public as $$
begin
if new.role is distinct from old.role and not public.is_admin()
and not (current_setting('mik.allow_first_admin',true)='true' and not exists(select 1 from public.customers where role='admin')) then
raise exception 'Only administrators may modify customer roles';
end if;
return new;
end;
$$;

drop trigger if exists trg_customers_role_guard on public.customers;
create trigger trg_customers_role_guard before update on public.customers for each row execute function public.prevent_role_self_escalation();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
insert into public.customers (id,email,full_name)
values (new.id, coalesce(new.email,''), coalesce(new.raw_user_meta_data->>'full_name',''))
on conflict (id) do nothing;
return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

insert into public.customers (id,email,full_name)
select id, coalesce(email,''), coalesce(raw_user_meta_data->>'full_name','') from auth.users
on conflict (id) do nothing;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.store_settings enable row level security;

drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read" on public.categories for select using (true);
drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write" on public.categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products for select using (true);
drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write" on public.products for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "settings_public_read" on public.store_settings;
create policy "settings_public_read" on public.store_settings for select using (true);
drop policy if exists "settings_admin_write" on public.store_settings;
create policy "settings_admin_write" on public.store_settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "customers_self_or_admin_read" on public.customers;
create policy "customers_self_or_admin_read" on public.customers for select using (id=auth.uid() or public.is_admin());
drop policy if exists "customers_self_insert" on public.customers;
create policy "customers_self_insert" on public.customers for insert with check (id=auth.uid() and role='customer');
drop policy if exists "customers_self_or_admin_update" on public.customers;
create policy "customers_self_or_admin_update" on public.customers for update using (id=auth.uid() or public.is_admin()) with check (id=auth.uid() or public.is_admin());

drop policy if exists "wishlists_owner_all" on public.wishlists;
create policy "wishlists_owner_all" on public.wishlists for all using (user_id=auth.uid()) with check (user_id=auth.uid());

drop policy if exists "orders_owner_or_admin_read" on public.orders;
create policy "orders_owner_or_admin_read" on public.orders for select using (customer_id=auth.uid() or public.is_admin());
drop policy if exists "orders_admin_manage" on public.orders;
create policy "orders_admin_manage" on public.orders for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "order_items_owner_or_admin_read" on public.order_items;
create policy "order_items_owner_or_admin_read" on public.order_items for select using (public.is_admin() or exists(select 1 from public.orders o where o.id=order_id and o.customer_id=auth.uid()));
drop policy if exists "order_items_admin_manage" on public.order_items;
create policy "order_items_admin_manage" on public.order_items for all using (public.is_admin()) with check (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.store_settings to anon;
grant select, insert, update, delete on public.categories, public.products, public.store_settings, public.orders, public.order_items, public.wishlists to authenticated;
grant select, insert, update on public.customers to authenticated;
grant all on all tables in schema public to service_role;

create or replace function public.create_mik_order(
p_customer_name text, p_customer_phone text, p_customer_email text,
p_province text, p_city text, p_address text, p_postal_code text,
p_payment_method text, p_coupon_code text, p_items jsonb
) returns jsonb language plpgsql security definer set search_path=public as $$
declare
v_oid uuid; v_ono text; v_sub int:=0; v_ship int:=0; v_disc int:=0; v_tot int:=0;
v_thr int:=10000; v_fee int:=350; v_cod boolean:=true; v_card boolean:=true;
v_it jsonb; v_pr record; v_qty int; v_cpn text:=upper(trim(coalesce(p_coupon_code,'')));
v_pstat text; v_cid uuid:=auth.uid();
begin
if trim(coalesce(p_customer_name,''))='' or trim(coalesce(p_customer_phone,''))='' or trim(coalesce(p_city,''))='' or trim(coalesce(p_address,''))='' then
raise exception 'Name, phone, city, and complete address are required.';
end if;
if p_payment_method not in ('cod','card') then raise exception 'Unsupported payment method.'; end if;
if p_items is null or jsonb_array_length(p_items)=0 then raise exception 'Order must contain at least one item.'; end if;
select free_shipping_threshold, flat_shipping_fee, cod_enabled, card_gateway_enabled into v_thr, v_fee, v_cod, v_card from public.store_settings where id='default';
v_thr:=coalesce(v_thr,10000); v_fee:=coalesce(v_fee,350);
if p_payment_method='cod' and not coalesce(v_cod,true) then raise exception 'Cash on Delivery is currently disabled.'; end if;
if p_payment_method='card' and not coalesce(v_card,true) then raise exception 'Online Card Payment is currently disabled.'; end if;
for v_it in select * from jsonb_array_elements(p_items) loop
v_qty:=greatest(1, coalesce((v_it->>'quantity')::int,1));
select id,name,name_ur,price,in_stock,stock_count into v_pr from public.products where id=(v_it->>'product_id') for update;
if not found then raise exception 'Product not found: %', (v_it->>'product_id'); end if;
if not v_pr.in_stock or v_pr.stock_count<v_qty then raise exception 'Insufficient stock for %', v_pr.name; end if;
v_sub:=v_sub+(v_pr.price*v_qty);
end loop;
v_ship:=case when v_sub>=v_thr then 0 else v_fee end;
if v_cpn='MIK10' then v_disc:=round(v_sub*0.10);
elsif v_cpn='EID15' then v_disc:=round(v_sub*0.15);
elsif v_cpn='WELCOME500' then v_disc:=least(500,v_sub);
end if;
v_tot:=greatest(0, v_sub+v_ship-v_disc);
loop
v_ono:='MIK-'||to_char(now(),'YYYY')||'-'||lpad((floor(1000+random()*8999))::text,4,'0');
exit when not exists(select 1 from public.orders where order_number=v_ono);
end loop;
v_pstat:=case when p_payment_method='card' then 'gateway_pending' else 'pending' end;
insert into public.orders (order_number,customer_id,customer_name,customer_phone,customer_email,province,city,address,postal_code,payment_method,payment_status,status,status_ur,subtotal,shipping,discount,total,coupon_code)
values (v_ono,v_cid,trim(p_customer_name),trim(p_customer_phone),coalesce(trim(p_customer_email),''),coalesce(nullif(trim(p_province),''),'Punjab'),trim(p_city),trim(p_address),coalesce(trim(p_postal_code),''),p_payment_method,v_pstat,'Confirmed','تصدیق شدہ',v_sub,v_ship,v_disc,v_tot,nullif(v_cpn,''))
returning id into v_oid;
for v_it in select * from jsonb_array_elements(p_items) loop
v_qty:=greatest(1, coalesce((v_it->>'quantity')::int,1));
select id,name,name_ur,price into v_pr from public.products where id=(v_it->>'product_id');
insert into public.order_items (order_id,product_id,product_name,product_name_ur,unit_price,quantity,selected_color,selected_size,line_total)
values (v_oid,v_pr.id,v_pr.name,v_pr.name_ur,v_pr.price,v_qty,v_it->>'selected_color',v_it->>'selected_size',v_pr.price*v_qty);
update public.products set stock_count=greatest(0,stock_count-v_qty), in_stock=(stock_count-v_qty)>0 where id=v_pr.id;
end loop;
return jsonb_build_object('id',v_oid,'order_number',v_ono,'created_at',to_char(now(),'YYYY-MM-DD'),'status','Confirmed','status_ur','تصدیق شدہ','payment_method',p_payment_method,'payment_status',v_pstat,'subtotal',v_sub,'shipping',v_ship,'discount',v_disc,'total',v_tot);
end;
$$;
grant execute on function public.create_mik_order(text,text,text,text,text,text,text,text,text,jsonb) to anon, authenticated;

create or replace function public.track_mik_order(p_order_number text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_o record; v_i jsonb;
begin
select id,order_number,created_at,status,status_ur,city,province,payment_method,total into v_o from public.orders where upper(order_number)=upper(trim(p_order_number));
if not found then return null; end if;
select coalesce(jsonb_agg(jsonb_build_object('product_name',product_name,'product_name_ur',product_name_ur,'quantity',quantity,'unit_price',unit_price)),'[]'::jsonb) into v_i from public.order_items where order_id=v_o.id;
return jsonb_build_object('order_number',v_o.order_number,'created_at',to_char(v_o.created_at,'YYYY-MM-DD'),'status',v_o.status,'status_ur',v_o.status_ur,'city',v_o.city,'province',v_o.province,'payment_method',v_o.payment_method,'total',v_o.total,'items',v_i);
end;
$$;
grant execute on function public.track_mik_order(text) to anon, authenticated;

create or replace function public.claim_first_admin()
returns boolean language plpgsql security definer set search_path=public as $$
declare v_uid uuid:=auth.uid();
begin
if v_uid is null then raise exception 'Please sign in first.'; end if;
if exists(select 1 from public.customers where role='admin') then raise exception 'An administrator already exists for this store.'; end if;
perform set_config('mik.allow_first_admin','true',true);
insert into public.customers (id,email,full_name,role)
select id,coalesce(email,''),coalesce(raw_user_meta_data->>'full_name',''),'admin' from auth.users where id=v_uid
on conflict (id) do update set role='admin';
perform set_config('mik.allow_first_admin','false',true);
return true;
end;
$$;
revoke all on function public.claim_first_admin() from public, anon;
grant execute on function public.claim_first_admin() to authenticated;

insert into storage.buckets (id,name,public) values ('product-images','product-images',true) on conflict (id) do update set public=true;
drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read" on storage.objects for select using (bucket_id='product-images');
drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert" on storage.objects for insert with check (bucket_id='product-images' and public.is_admin());
drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update" on storage.objects for update using (bucket_id='product-images' and public.is_admin());
drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete" on storage.objects for delete using (bucket_id='product-images' and public.is_admin());

insert into public.store_settings (id,store_name,whatsapp_number,support_email,free_shipping_threshold,flat_shipping_fee)
values ('default','MIK STORE','923185333007','support@mikstore.pk',10000,350)
on conflict (id) do nothing;

insert into public.categories (slug,name,name_ur,tagline,tagline_ur,image_url,svg_kind,sort_order) values
('electronics','Electronics','الیکٹرانکس','Precision laptops, tablets & studio displays','جدید لیپ ٹاپ، ٹیبلٹس اور آلات','/src/assets/images/promo_electronics_showcase_1797305186613.jpg','laptop',1),
('mobile-phones','Mobile Phones','موبائل فونز','Flagship AMOLED & 5G smartphones','فلیگ شپ ایمولیڈ اور 5G اسمارٹ فونز',null,'smartphone',2),
('audio-headphones','Audio & Headphones','آڈیو اور ہیڈ فونز','Active noise cancellation & Hi-Fi sound','ہائی فائی ساؤنڈ اور شور کم کرنے والے ہیڈ فونز','/src/assets/images/hero_flagship_headphones_1797305185424.jpg','headphones',3),
('smartwatches','Smartwatches','اسمارٹ واچز','Titanium chronographs & health trackers','ٹائٹینیم گھڑیاں اور ہیلتھ ٹریکرز','/src/assets/images/category_smartwatch_tech_1797305186909.jpg','smartwatch',4),
('fashion-clothing','Fashion & Clothing','فیشن اور ملبوسات','Tailored outerwear, tees & seasonal kurtas','نفیس اوور شرٹس، ٹی شرٹس اور کرتے','/src/assets/images/promo_fashion_collection_1797305186198.jpg','jacket',5),
('shoes-footwear','Shoes & Footwear','جوتے اور فٹ ویئر','Minimal leather sneakers & suede loafers','چمڑے کے اسنیکرز اور آرام دہ جوتے',null,'sneakers',6),
('beauty-personal-care','Beauty & Personal Care','بیوٹی اور پرسنل کیئر','Botanical serums, scents & barrier care','بوٹینیکل سیرم، خوشبو اور اسکن کیئر','/src/assets/images/category_beauty_skincare_1797305186786.jpg','serum',7),
('home-kitchen','Home & Kitchen','گھر اور کچن','Pour-over kettles, brewers & ambient lamps','پریسیژن کیٹلز، کافی میکرز اور لیمپس','/src/assets/images/category_home_lifestyle_1797305187653.jpg','kettle',8),
('accessories','Accessories','ایکسیسریز','Full-grain leather carry, eyewear & packs','چمڑے کے بیگز، چشمے اور روزمرہ کی اشیاء',null,'bag',9),
('sports-fitness','Sports & Fitness','اسپورٹس اور فٹنس','Precision weights, mats & insulated flasks','فٹنس ویٹس، میٹس اور تھرمل فلاسک',null,'dumbbell',10),
('toys-games','Toys & Games','کھلونے اور گیمز','Wireless controllers, drones & strategy sets','گیم کنٹرولرز، ڈرونز اور بورڈ گیمز',null,'controller',11),
('daily-essentials','Daily Essentials','روزمرہ کی ضروریات','Single-origin coffee, raw honey & fast power','کافی، خالص شہد اور فاسٹ پاور بینکس',null,'powerbank',12)
on conflict (slug) do nothing;

insert into public.products (id,slug,name,name_ur,brand,category_slug,price,previous_price,discount_percent,rating,review_count,in_stock,stock_count,is_new,popularity_score,sections,short_description,short_description_ur,description,description_ur,image_url,svg_kind,accent_hex,colors,sizes,specs)
select v.id,v.slug,v.name,v.name_ur,v.brand,v.category_slug,v.price,v.prev_price,v.disc_pct,v.rating,v.rev_cnt,v.in_stock,v.stock_cnt,v.is_new,v.pop_score,v.sections,v.short_desc,v.short_desc_ur,v.short_desc,v.short_desc_ur,v.img,v.svg_kind,v.accent_hex,
coalesce((select jsonb_agg(jsonb_build_object('name',e->>0,'nameUr',e->>1,'hex',e->>2) order by ord) from jsonb_array_elements(v.colors_arr) with ordinality as c(e,ord)),'[]'::jsonb),
v.sizes,
coalesce((select jsonb_agg(jsonb_build_object('label',e->>0,'labelUr',e->>1,'value',e->>2,'valueUr',e->>3) order by ord) from jsonb_array_elements(v.specs_arr) with ordinality as s(e,ord)),'[]'::jsonb)
from (values
('mik-aud-01','khyber-anc-studio-headphones','Khyber ANC Studio Headphones','خیبر اے این سی اسٹوڈیو ہیڈ فونز','Auratone','audio-headphones',38500,45000,14,4.9,142,true,18,true,98,'{featured,bestseller,new_arrival,trending}'::text[],'Brushed titanium over-ear wireless headphones with adaptive 45dB noise cancellation.','ٹائٹینیم فنش اور جدید نوائز کینسلیشن کے ساتھ وائرلیس اسٹوڈیو ہیڈ فونز۔','/src/assets/images/hero_flagship_headphones_1797305185424.jpg'::text,'headphones','#064438','[["Obsidian Titanium","اوبسیڈین ٹائٹینیم","#1E2422"],["Forest Emerald","گہرا سبز","#064438"],["Warm Sand","ریتیلا کریم","#D6D1C4"]]'::jsonb,'{}'::text[],'[["Driver Unit","ڈرائیور یونٹ","40mm Dynamic","40 ایم ایم ڈائنامک"],["Battery Life","بیٹری ٹائم","42 Hours ANC On","42 گھنٹے"]]'::jsonb),
('mik-aud-02','solis-pro-anc-earbuds','Solis Pro ANC Earbuds','سولس پرو ایئربڈز','Auratone','audio-headphones',16800,19500,14,4.7,89,true,34,false,91,'{bestseller,trending,special_offer}','Matte pebble charging case with dual-mic environmental call clarity.','میٹ کیس اور دوہرے مائیکروفون کے ساتھ صاف آواز والے ایئربڈز۔',null,'earbuds','#1D2926','[["Matte Graphite","میٹ گریفائٹ","#232826"],["Pearl Chalk","سفید موتی","#EAECE7"]]','{}','[["Water Resistance","پانی سے تحفظ","IPX5 Rated","IPX5"],["Case Playback","کیس پلے بیک","30 Hours Total","30 گھنٹے"]]'),
('mik-aud-03','nordic-monolith-bluetooth-speaker','Monolith Wireless Home Speaker','مونولیتھ وائرلیس ہوم اسپیکر','Vektor','audio-headphones',27900,null,null,4.8,54,true,12,true,84,'{new_arrival,recommended}','360-degree acoustic fabric enclosure with machined aluminum dial.','360 ڈگری آواز اور ایلومینیم ڈائل والا جدید اسپیکر۔',null,'speaker','#2B3A35','[["Pine Slate","پائن سلیٹ","#1E3D34"],["Stone Grey","سرمئی","#7A807D"]]','{}','[["Output Power","آؤٹ پٹ پاور","45W RMS","45 واٹ"],["Input","ان پٹ","Wi-Fi / Bluetooth / Aux","وائی فائی / بلوٹوتھ"]]'),
('mik-elc-01','zenbook-slate-14-ultrabook','Vektor Slate 14 Ultrabook','ویکٹر سلیٹ 14 الٹرا بک','Vektor','electronics',245000,268000,9,4.9,64,true,7,true,95,'{featured,new_arrival,special_offer}','Anodized 1.15kg aluminum chassis with 2.8K OLED reference display.','ہلکا پھلکا ایلومینیم لیپ ٹاپ اور 2.8K OLED اسکرین۔','/src/assets/images/promo_electronics_showcase_1797305186613.jpg','laptop','#0A352C','[["Deep Emerald Alloy","گہرا سبز ایلومینیم","#064438"],["Graphite Black","گریفائٹ بلیک","#1C201F"]]','{}','[["Display","اسکرین","14.0\" 2.8K 120Hz OLED","14 انچ 120Hz OLED"],["Memory / SSD","میموری / اسٹوریج","16GB / 1TB NVMe","16GB / 1TB"]]'),
('mik-elc-02','lumina-canvas-pro-tablet','Lumina Canvas 11 Tablet','لومینا کینوس 11 ٹیبلٹ','Vektor','electronics',118000,null,null,4.6,41,true,15,false,81,'{recommended,trending}','Anti-reflective matte glass tablet built for sketching and reading.','ڈرائنگ اور مطالعے کے لیے میٹ گلاس اسکرین والا جدید ٹیبلٹ۔',null,'tablet','#233631','[["Silver Mist","سلور مسٹ","#CFD6D2"],["Charcoal","چارکول","#2B302E"]]','{}','[["Screen","اسکرین","11.2\" Anti-Glare 120Hz","11.2 انچ 120Hz"],["Storage","اسٹوریج","256GB","256 جی بی"]]'),
('mik-elc-03','rangefinder-compact-mirrorless-camera','Kora M1 Compact Mirrorless Camera','کورا ایم 1 مررلیس کیمرہ','Kora','electronics',189000,205000,8,4.9,38,true,5,false,89,'{featured,special_offer}','APS-C sensor street camera with tactile anodized exposure dials.','اسٹریٹ فوٹوگرافی کے لیے کلاسک ڈائلز والا مررلیس کیمرہ۔',null,'camera','#182421','[["Black / Silver","سیاہ اور سلور","#232625"]]','{}','[["Sensor","سینسر","26MP APS-C CMOS","26 میگا پکسل"],["Video","ویڈیو","4K 60p 10-bit","4K 60p"]]'),
('mik-mob-01','apex-x1-pro-5g-smartphone','Apex X1 Pro 5G Smartphone','ایپکس X1 پرو 5G اسمارٹ فون','Apex Mobile','mobile-phones',198000,215000,8,4.8,126,true,14,true,97,'{featured,bestseller,new_arrival,trending}','6.7" LTPO AMOLED display, titanium frame, and 50MP triple-lens array.','6.7 انچ ایمولیڈ اسکرین، ٹائٹینیم فریم اور 50MP ٹرپل کیمرہ۔',null,'smartphone','#043B31','[["Forest Titanium","سبز ٹائٹینیم","#064438"],["Obsidian Matte","سیاہ میٹ","#1B1E1D"]]','{256GB,512GB}','[["Display","ڈسپلے","6.7\" 120Hz LTPO AMOLED","6.7 انچ 120Hz"],["PTA Status","پی ٹی اے سٹیٹس","Demo Approved Showcase","ڈیمو منظور شدہ"]]'),
('mik-mob-02','apex-lite-5g-edition','Apex Lite 5G Everyday Phone','ایپکس لائٹ 5G اسمارٹ فون','Apex Mobile','mobile-phones',89500,null,null,4.5,73,true,29,false,86,'{recommended,bestseller}','Featherweight 175g body with 120Hz OLED screen and dual stereo speakers.','ہلکا پھلکا ڈیزائن، 120Hz اسکرین اور ڈوئل اسپیکرز۔',null,'smartphone','#253D36','[["Sage Mist","سیج مسٹ","#6B8279"],["Slate Ink","سلیٹ انک","#232C2A"]]','{128GB,256GB}','[["Display","اسکرین","6.5\" 120Hz OLED","6.5 انچ"],["Weight","وزن","175g","175 گرام"]]'),
('mik-mob-03','kora-fold-pocket-edition','Kora Fold Compact Smartphone','کورا فولڈ کمپیکٹ فون','Kora','mobile-phones',232000,255000,9,4.7,31,true,6,true,82,'{new_arrival,special_offer}','Precision titanium hinge clamshell with full cover notification OLED.','ٹائٹینیم ہنج اور کور اسکرین والا جدید فولڈ ایبل فون۔',null,'smartphone','#152B26','[["Emerald Carbon","ایمرالڈ کاربن","#0A3E34"]]','{256GB}','[["Hinge Rating","ہنج معیار","200,000 Folds","200,000 فولڈز"],["Cover Screen","کور اسکرین","3.6\" OLED","3.6 انچ"]]'),
('mik-wat-01','karakoram-titanium-chronograph-watch','Karakoram Titanium Smartwatch','قراقرم ٹائٹینیم اسمارٹ واچ','Horologix','smartwatches',42000,49500,15,4.9,118,true,21,true,96,'{featured,bestseller,new_arrival,special_offer}','Sapphire crystal glass, brushed titanium bezel & olive fluoroelastomer band.','سیفائر گلاس، ٹائٹینیم بیزل اور زیتونی اسپورٹس اسٹریپ کے ساتھ۔','/src/assets/images/category_smartwatch_tech_1797305186909.jpg','smartwatch','#3A4636','[["Olive Titanium","زیتونی ٹائٹینیم","#4B5842"],["Deep Charcoal","گہرا چارکول","#232726"]]','{44mm,47mm}','[["Case Material","کیس میٹریل","Grade 5 Titanium","گریڈ 5 ٹائٹینیم"],["Crystal","شیشہ","Sapphire Glass","سیفائر گلاس"]]'),
('mik-wat-02','pulse-fit-amoled-band','Pulse Fit AMOLED Tracker','پلس فٹ ایمولیڈ ٹریکر','Horologix','smartwatches',12900,null,null,4.5,67,true,42,false,85,'{recommended,trending}','Slim curved AMOLED fitness wearable with sleep and recovery insights.','سلم ایمولیڈ فٹنس بینڈ نیند اور صحت کے ریکارڈ کے لیے۔',null,'smartwatch','#0F4B3E','[["Forest Green","جنگلی سبز","#064438"],["Graphite","گریفائٹ","#222625"]]','{}','[["Battery","بیٹری","12 Days","12 دن"],["Sensors","سینسرز","SpO2 & Optical HR","دل کی دھڑکن اور آکسیجن"]]'),
('mik-wat-03','meridian-minimal-dress-watch','Meridian Analog-Smart Hybrid Watch','میریڈین ہائبرڈ کلائی گھڑی','Horologix','smartwatches',29500,34000,13,4.7,44,true,11,false,79,'{special_offer,recommended}','Physical mechanical hands paired with subtle hidden E-ink notifications.','اصلی سوئیوں اور خفیہ نوٹیفکیشن ڈسپلے والی خوبصورت گھڑی۔',null,'watch_classic','#2C3834','[["Brushed Steel / Tan","اسٹیل اور ٹین","#A47D55"]]','{}','[["Diameter","قطر","41mm Stainless Steel","41 ایم ایم"],["Strap","پٹا","Italian Vegetable-Tanned Leather","اصلی چمڑا"]]'),
('mik-fsh-01','emerald-merino-wool-overshirt','Emerald Brushed Wool Overshirt','ایمرالڈ وول اوور شرٹ','Sartor PK','fashion-clothing',11500,13500,15,4.8,93,true,25,true,92,'{featured,new_arrival,trending}','Structured deep forest overshirt tailored from breathable wool-cotton twill.','نفیس سلائی اور آرام دہ وول کاٹن سے تیار کردہ اوور شرٹ۔','/src/assets/images/promo_fashion_collection_1797305186198.jpg','jacket','#064438','[["Deep Forest","گہرا سبز","#064438"],["Charcoal Slate","چارکول","#2B302E"]]','{S,M,L,XL}','[["Fabric","کپڑا","60% Merino Wool / 40% Cotton","60% اون / 40% کاٹن"],["Fit","فٹنگ","Relaxed Tailored","موزوں سلائی"]]'),
('mik-fsh-02','supima-heavyweight-crew-tee','Heavyweight Organic Cotton Crew Tee','آرگینک کاٹن کرو ٹی شرٹ','Sartor PK','fashion-clothing',3400,null,null,4.7,158,true,65,false,90,'{bestseller,recommended}','260 GSM combed organic cotton jersey with structured collar rib.','260 GSM خالص کاٹن سے بنی مضبوط اور آرام دہ ٹی شرٹ۔',null,'tee','#E5E2D7','[["Natural Ecru","کریم سفید","#EFECE2"],["Deep Forest","گہرا سبز","#032C25"],["Obsidian","سیاہ","#1B1E1D"]]','{S,M,L,XL}','[["Weight","وزن","260 GSM Combed Cotton","260 جی ایس ایم کاٹن"],["Origin","تیاری","Crafted in Faisalabad","فیصل آباد"]]'),
('mik-fsh-03','noor-textured-cotton-kurta','Noor Textured Egyptian Cotton Kurta','نور ٹیکسچرڈ کاٹن کرتا','Sartor PK','fashion-clothing',7800,9200,15,4.9,110,true,30,false,93,'{bestseller,special_offer,recommended}','Minimalist band-collar kurta in breathable slub cotton weave.','ہوا دار سلب کاٹن میں سادہ اور نفیس بین کالر کرتا۔',null,'kurta','#0F4D40','[["Deep Pine","گہرا سبز","#08483C"],["Ivory Stone","آئیوری","#EAE7DD"]]','{S,M,L,XL}','[["Weave","بناوٹ","100% Slub Cotton","100% سلب کاٹن"],["Collar","کالر","Structured Band Collar","بین کالر"]]'),
('mik-sho-01','kanso-minimal-leather-sneaker','Kanso Full-Grain Leather Sneakers','کانسو چمڑے کے اسنیکرز','Stride Lab','shoes-footwear',14500,17000,15,4.8,102,true,19,true,94,'{featured,bestseller,new_arrival}','Hand-stitched court silhouette with Ortho-foam insole and cupsole rubber.','ہاتھ سے سلے ہوئے چمڑے کے اسنیکرز آرام دہ انسول کے ساتھ۔',null,'sneakers','#D8DDD7','[["Chalk White","سفید چاک","#F3F4F0"],["Forest Heel","سبز ہیل","#064438"]]','{40,41,42,43,44}','[["Upper","اوپری حصہ","Full-Grain Calfskin","خالص چمڑا"],["Sole","تلا","Stitched Natural Rubber","قدرتی ربڑ"]]'),
('mik-sho-02','velocity-carbon-knit-runner','Velocity Knit Tempo Runners','ویلاسٹی نِٹ رننگ شوز','Stride Lab','shoes-footwear',16200,null,null,4.6,57,true,24,false,83,'{trending,recommended}','Dual-density nitrogen midsole and breathable engineered mesh upper.','ہوا دار میش اور آرام دہ کشن سول کے ساتھ رننگ شوز۔',null,'sneakers','#064438','[["Emerald / Lime","سبز اور لائم","#064438"],["Slate Black","سیاہ","#1E2221"]]','{40,41,42,43,44}','[["Drop","ہیل ڈراپ","8mm Cushion Drop","8 ایم ایم"],["Weight","وزن","245g (Size 42)","245 گرام"]]'),
('mik-sho-03','multan-suede-penny-loafers','Multan Soft Suede Loafers','ملتان سوفٹ سوئیڈ لوفرز','Stride Lab','shoes-footwear',13800,15900,13,4.8,49,true,14,false,80,'{special_offer,recommended}','Unlined velvety suede slip-ons with flexible Blake-stitched sole.','نرم سوئیڈ چمڑے کے آرام دہ سلپ آن لوفرز۔',null,'loafers','#6F5843','[["Espresso Suede","ایسپریسو براؤن","#5D4836"],["Olive Moss","زیتونی سبز","#3D4C3E"]]','{40,41,42,43,44}','[["Construction","سلائی","Blake Stitched","بلیک اسٹیچڈ"],["Lining","استر","Soft Calfskin","نرم چمڑا"]]'),
('mik-bty-01','botanical-vitamin-c-amber-serum','Botanical 15% Vitamin C Radiance Serum','بوٹینیکل وٹامن سی ریڈیئنس سیرم','Verda Botanics','beauty-personal-care',4200,4950,15,4.9,174,true,48,true,95,'{featured,bestseller,new_arrival,special_offer}','UV-protected amber glass dropper with stabilized ascorbic acid & ferulic.','امبر گلاس بوتل میں وٹامن سی اور قدرتی اجزاء والا سیرم۔','/src/assets/images/category_beauty_skincare_1797305186786.jpg','serum','#9A5B25','[]','{30ml,50ml}','[["Key Actives","اہم اجزاء","15% L-Ascorbic + Hyaluronic","15% وٹامن سی"],["Formulation","فارمولا","Fragrance-Free","خوشبو سے پاک"]]'),
('mik-bty-02','verda-cedar-bergamot-eau-de-parfum','Cedar & Bergamot Eau de Parfum','سیڈر اینڈ برگاموٹ پرفیوم','Verda Botanics','beauty-personal-care',9800,null,null,4.8,81,true,22,false,88,'{trending,recommended}','Crisp citrus opening settled on warm cedarwood, vetiver, and white musk.','تازہ سٹرس، سیڈر ووڈ اور ویٹیور کی خوشبو والا پرفیوم۔',null,'fragrance','#B69447','[]','{50ml,100ml}','[["Concentration","ارتکاز","22% Eau de Parfum","22% پرفیوم آئل"],["Notes","خوشبو","Bergamot · Atlas Cedar · Vetiver","برگاموٹ اور سیڈر"]]'),
('mik-bty-03','ceramide-barrier-recovery-cream','Ceramide Barrier Recovery Cream','سیرامائیڈ بیریئر ریکوری کریم','Verda Botanics','beauty-personal-care',3650,null,null,4.7,62,true,39,false,82,'{recommended,bestseller}','Whipped ceramic-jar moisturizer enriched with 5 essential ceramides & squalane.','جلد کی نمی بحال رکھنے والی سیرامائیڈ موئسچرائزنگ کریم۔',null,'moisturizer','#D8D4C9','[]','{50g}','[["Skin Type","جلد کی قسم","Dry to Combination","خشک تا نارمل"],["Packaging","پیکنگ","Refillable Ceramic Jar","سیرامک جار"]]'),
('mik-hom-01','atelier-gooseneck-pour-over-kettle','Atelier Matte Forest Gooseneck Kettle','ایٹیلیئر میٹ فاریسٹ کافی کیٹل','Atelier Home','home-kitchen',15900,18500,14,4.9,78,true,16,true,93,'{featured,new_arrival,special_offer}','PID temperature-controlled stainless steel kettle with walnut handle.','درجہ حرارت کنٹرول اور اخروٹ کے ہینڈل والی پریسیژن کیٹل۔','/src/assets/images/category_home_lifestyle_1797305187653.jpg','kettle','#2E4C3E','[["Matte Forest","میٹ سبز","#2B4C3E"],["Brushed Steel","اسٹیل","#9BA29E"]]','{}','[["Capacity","گنجائش","900 ml","900 ملی لیٹر"],["Heating","ہیٹنگ","1200W Quick Boil","1200 واٹ"]]'),
('mik-hom-02','barista-compact-espresso-brewer','Compact 15-Bar Espresso Brewer','کمپیکٹ ایسپریسو کافی میکر','Atelier Home','home-kitchen',54000,62000,13,4.8,47,true,8,false,87,'{bestseller,special_offer}','Brushed stainless body with commercial 58mm portafilter and steam wand.','اسٹینلیس اسٹیل باڈی اور اسٹیم وانڈ والا کافی میکر۔',null,'espresso','#333C39','[]','{}','[["Pump Pressure","پریشر","15 Bar Italian Pump","15 بار"],["Water Tank","ٹینک","1.4 Liters Removable","1.4 لیٹر"]]'),
('mik-hom-03','aloe-cordless-architectural-lamp','Solstice Cordless Brass Desk Lamp','سولسٹیس کورڈلیس ڈیسک لیمپ','Atelier Home','home-kitchen',11200,null,null,4.7,53,true,20,false,80,'{recommended,trending}','Touch-dimmable warm 2700K LED lamp with USB-C rechargeable base.','ٹچ کنٹرول اور ری چارج ایبل بیٹری والا خوبصورت ڈیسک لیمپ۔',null,'lamp','#064438','[["Deep Forest","گہرا سبز","#064438"],["Warm Brass","پیتل گولڈ","#B39356"]]','{}','[["Runtime","بیٹری ٹائم","Up to 36 Hours","36 گھنٹے تک"],["Color Temp","روشنی کا رنگ","2700K Warm","2700K گرم روشنی"]]'),
('mik-acc-01','khyber-structured-leather-crossbody','Structured Full-Grain Crossbody Bag','اسٹرکچرڈ چمڑے کا کراس باڈی بیگ','Sartor PK','accessories',18500,21500,14,4.9,68,true,13,true,90,'{featured,new_arrival,trending}','Minimalist architectural flap bag in drum-dyed leather with brass clasp.','خالص چمڑے اور نفیس پیتل کے بکل والا جدید بیگ۔',null,'bag','#1F2422','[["Obsidian Black","سیاہ","#181B1A"],["Chestnut Tan","براؤن","#7A4F30"]]','{}','[["Material","میٹریل","Full-Grain Cowhide","خالص چمڑا"],["Dimensions","پیمائش","24 × 16 × 7 cm","24 × 16 × 7 سینٹی میٹر"]]'),
('mik-acc-02','solis-acetate-polarized-sunglasses','Acetate Polarized Navigator Sunglasses','پولرائزڈ سن گلاسز','Kora','accessories',6900,null,null,4.6,45,true,27,false,78,'{recommended}','Hand-polished Italian acetate frames with UV400 anti-glare CR-39 lenses.','UV400 تحفظ اور اینٹی گلیئر لینز کے ساتھ دھوپ کے چشمے۔',null,'sunglasses','#2D3A33','[["Tortoise Olive","زیتونی ٹارٹوائز","#3D4838"],["Matte Black","میٹ بلیک","#1B1D1C"]]','{}','[["Protection","تحفظ","UV400 Polarized","UV400 پولرائزڈ"],["Hinges","قفل","5-Barrel Steel","مضبوط اسٹیل ہنج"]]'),
('mik-acc-03','slim-rfid-leather-card-wallet','Slim RFID Leather Card Wallet','سلم چمڑے کا کارڈ والٹ','Sartor PK','accessories',4500,5500,18,4.8,112,true,55,false,86,'{bestseller,special_offer}','Ultra-thin 6-slot cardholder with pull-tab access and RFID lining.','جیب میں آسانی سے آنے والا چمڑے کا پتلا کارڈ والٹ۔',null,'wallet','#113A30','[["Forest Green","گہرا سبز","#064438"],["Espresso","گہرا براؤن","#4B3527"]]','{}','[["Capacity","گنجائش","6–8 Cards + Bills","6 تا 8 کارڈز"],["Thickness","موٹائی","7mm Slim Profile","7 ایم ایم"]]'),
('mik-spt-01','matte-cast-hex-dumbbell-pair','Matte Urethane Hex Dumbbell Set (2×10kg)','میٹ یوریتھین ڈمبل سیٹ (10 کلو جوڑی)','IronPeak','sports-fitness',14900,null,null,4.8,59,true,17,false,84,'{bestseller,recommended}','Knurled chrome handles with floor-safe matte urethane hexagonal heads.','گھر پر ورزش کے لیے مضبوط گرفت اور فرش کو محفوظ رکھنے والے ڈمبلز۔',null,'dumbbell','#202624','[]','{}','[["Total Weight","کل وزن","20 kg (Pair)","20 کلوگرام (جوڑی)"],["Coating","کوٹنگ","Odorless Matte Urethane","بغیر بو کے میٹ کوٹنگ"]]'),
('mik-spt-02','vacuum-insulated-trail-flask','Apex Vacuum Insulated Trail Flask 1L','تھرمل اسپورٹس فلاسک 1 لیٹر','IronPeak','sports-fitness',3800,4400,14,4.9,140,true,60,true,91,'{bestseller,new_arrival,special_offer}','Double-wall 18/8 stainless steel keeps water icy cold for 24 hours.','ڈبل وال اسٹینلیس اسٹیل فلاسک جو پانی کو 24 گھنٹے ٹھنڈا رکھے۔',null,'bottle','#064438','[["Forest Matte","گہرا سبز","#064438"],["Neon Lime Cap","لائم کیپ","#C7FF45"]]','{}','[["Capacity","گنجائش","1000 ml","1000 ملی لیٹر"],["Material","میٹریل","BPA-Free 18/8 Steel","فوڈ گریڈ اسٹیل"]]'),
('mik-spt-03','alignment-cork-rubber-yoga-mat','Natural Cork & Rubber Training Mat','قدرتی کارک اور ربڑ یوگا میٹ','IronPeak','sports-fitness',7500,null,null,4.7,36,true,22,false,76,'{recommended}','High-grip antimicrobial cork surface with 5mm natural tree-rubber base.','5 ایم ایم قدرتی ربڑ اور پھسلن سے بچانے والی کارک سطح۔',null,'mat','#9C805B','[]','{}','[["Thickness","موٹائی","5 mm High Density","5 ایم ایم"],["Size","سائز","183 × 68 cm","183 × 68 سینٹی میٹر"]]'),
('mik-toy-01','pro-hall-effect-wireless-controller','Apex Hall-Effect Wireless Controller','وائرلیس گیمنگ کنٹرولر','PlayForge','toys-games',13500,15800,15,4.8,84,true,28,true,89,'{trending,new_arrival,special_offer}','Zero-drift magnetic thumbsticks, 1000Hz polling, and tactile triggers.','زیرو ڈرفٹ میگنیٹک جوائے اسٹکس اور تیز رسپانس والا کنٹرولر۔',null,'controller','#1F2825','[["Stealth Lime","اسٹیلتھ لائم","#064438"],["Chalk Grey","چاک گرے","#DCE0DC"]]','{}','[["Sticks","اسٹکس","Magnetic Hall-Effect","ہال ایفیکٹ"],["Battery","بیٹری","24 Hours USB-C","24 گھنٹے"]]'),
('mik-toy-02','skyview-4k-foldable-hobby-drone','SkyView Mini Foldable Camera Drone','اسکائی ویو منی فولڈ ایبل ڈرون','PlayForge','toys-games',68000,null,null,4.7,33,true,9,false,85,'{featured,trending}','Sub-249g foldable quadcopter with 3-axis stabilized gimbal camera.','249 گرام سے کم وزن اور 3 ایکسس اسٹیبلائزڈ کیمرہ ڈرون۔',null,'drone','#2B3532','[]','{}','[["Weight","وزن","246g Ultra-Light","246 گرام"],["Flight Time","فلائٹ ٹائم","28 Minutes","28 منٹ"]]'),
('mik-toy-03','walnut-magnetic-strategy-chess-set','Handcrafted Walnut Strategy Chess Set','اخروٹ کی لکڑی کا شطرنج سیٹ','PlayForge','toys-games',8900,null,null,4.9,41,true,19,false,77,'{recommended}','Weighted Staunton wooden pieces with folding velvet-lined storage board.','وزنی لکڑی کے مہرے اور فولڈنگ بورڈ والا معیاری شطرنج سیٹ۔',null,'boardgame','#63442D','[]','{}','[["Board Size","بورڈ سائز","15 × 15 Inches","15 × 15 انچ"],["Material","لکڑی","Walnut & Maple","اخروٹ اور میپل"]]'),
('mik-ess-01','gan-100w-compact-powerbank-20000','Vektor 20,000mAh 100W PD Power Bank','ویکٹر 100 واٹ فاسٹ پاور بینک','Vektor','daily-essentials',11800,13900,15,4.9,165,true,38,true,96,'{bestseller,trending,special_offer,new_arrival}','Laptop-grade USB-C Power Delivery with crisp digital wattage readout.','لیپ ٹاپ اور فون تیز چارج کرنے والا 100 واٹ پاور بینک۔',null,'powerbank','#182421','[]','{}','[["Capacity","گنجائش","20,000 mAh / 74Wh","20,000 ایم اے ایچ"],["Max Output","زیادہ سے زیادہ آؤٹ پٹ","100W USB-C PD","100 واٹ"]]'),
('mik-ess-02','swat-raw-wildflower-sidr-honey','Swat Valley Raw Sidr Honey (500g)','وادی سوات کا خالص بیری شہد (500 گرام)','PureOrigins','daily-essentials',4400,null,null,4.9,98,true,44,false,88,'{bestseller,recommended}','Cold-extracted unfiltered single-origin Sidr honey in UV glass jar.','شیشے کے جار میں پیک وادی سوات کا خالص اور غیر فلٹر شدہ شہد۔',null,'honey','#A76B1E','[]','{}','[["Net Weight","خالص وزن","500 Grams","500 گرام"],["Harvest","علاقہ","Swat Region","سوات"]]'),
('mik-ess-03','highland-arabica-whole-bean-coffee','Medium Roast Single-Origin Whole Beans','میڈیم روسٹ کافی بینز','PureOrigins','daily-essentials',3900,null,null,4.7,72,true,31,false,83,'{recommended}','Balanced dark chocolate & roasted almond tasting notes (340g bag).','ڈارک چاکلیٹ اور بادام کے ذائقے والے تازہ بھنے ہوئے کافی بینز۔',null,'coffee','#3A2A20','[]','{}','[["Roast Profile","روسٹ","Medium City Roast","میڈیم روسٹ"],["Weight","وزن","340g Whole Bean","340 گرام"]]'),
('mik-acc-04','urban-waterproof-commuter-backpack','Vektor Weatherproof 20L Commuter Pack','واٹر پروف کمپیوٹر بیک پیک 20 لیٹر','Vektor','accessories',15400,17900,14,4.8,88,true,20,false,89,'{featured,special_offer}','Ballistic matte nylon backpack with suspended 16-inch laptop sleeve.','16 انچ لیپ ٹاپ کے محفوظ خانے والا واٹر پروف بیک پیک۔',null,'backpack','#0F362E','[["Deep Forest","گہرا سبز","#064438"],["Jet Black","سیاہ","#1B1D1C"]]','{}','[["Volume","گنجائش","20 Liters","20 لیٹر"],["Laptop Fit","لیپ ٹاپ سائز","Up to 16\"","16 انچ تک"]]'),
('mik-ess-04','gan-65w-3port-wall-charger','GaN 65W Ultra-Slim 3-Port Charger','65 واٹ تھری پورٹ فاسٹ چارجر','Vektor','daily-essentials',6200,7500,17,4.8,109,true,45,false,90,'{bestseller,special_offer}','Compact UK/PK 3-pin plug charging laptop, phone, and earbuds together.','لیپ ٹاپ، موبائل اور ایئربڈز ایک ساتھ چارج کرنے والا چھوٹا چارجر۔',null,'charger','#232C2A','[]','{}','[["Ports","پورٹس","2× USB-C + 1× USB-A","2 USB-C اور 1 USB-A"],["Plug Type","پلگ","Type G (Pakistan Standard)","پاکستانی معیاری پلگ"]]'),
('mik-fsh-04','tailored-chino-field-trousers','Stretch Twill Tailored Chinos','اسٹریچ ٹوئل ٹیلرڈ پینٹ','Sartor PK','fashion-clothing',6800,null,null,4.6,77,true,33,false,81,'{recommended,trending}','Tapered clean-front cotton twill trousers with hidden zip coin pocket.','آرام دہ کاٹن ٹوئل سے تیار کردہ جدید کٹ چینو پینٹ۔',null,'jacket','#35423C','[["Sage Charcoal","سیج گرے","#4B5752"],["Khaki Stone","خاکی","#B4A994"]]','{30,32,34,36}','[["Composition","کپڑا","98% Cotton / 2% Elastane","98% کاٹن / 2% اسٹریچ"]]'),
('mik-bty-04','mineral-invisible-spf50-fluid','Invisible Daily Defense SPF 50 Fluid','ڈیلی ڈیفنس ایس پی ایف 50 سن اسکرین','Verda Botanics','beauty-personal-care',3200,null,null,4.8,132,false,0,false,87,'{bestseller}','Zero white-cast broad-spectrum fluid engineered for humid climates.','بغیر کسی سفید نشان کے ہلکی اور تیز جذب ہونے والی سن اسکرین۔',null,'sanitizer','#C5C9BF','[]','{}','[["Protection","تحفظ","SPF 50+ PA++++","SPF 50+"],["Finish","فنش","Satin Natural","قدرتی فنش"]]'),
('mik-hom-04','handthrown-stoneware-mug-duo','Ribbed Stoneware Coffee Mug Set (2pcs)','سیرامک کافی مگ سیٹ (2 عدد)','Atelier Home','home-kitchen',4600,null,null,4.9,64,true,26,true,84,'{new_arrival,recommended}','Speckled mineral glaze ceramic cups crafted for espresso and chai.','کافی اور چائے کے لیے خوبصورت منرل گلیز سیرامک مگ۔',null,'kettle','#C9C4B5','[]','{}','[["Capacity","گنجائش","280 ml Each","280 ملی لیٹر فی مگ"],["Care","صفائی","Dishwasher Safe","ڈش واشر سیف"]]'),
('mik-aud-04','studio-usb-condenser-microphone','Auratone Studio USB-C Podcast Mic','اسٹوڈیو یو ایس بی پوڈکاسٹ مائیک','Auratone','audio-headphones',21500,24500,12,4.8,51,true,15,false,82,'{trending,special_offer}','Cardioid broadcast capsule with internal pop filter and mute touch ring.','پوڈکاسٹ اور ریکارڈنگ کے لیے واضح آواز والا اسٹوڈیو مائیک۔',null,'speaker','#1C2422','[]','{}','[["Sample Rate","سیمپل ریٹ","24-bit / 96kHz","24 بٹ / 96kHz"],["Mount","اسٹینڈ","Weighted Desk Stand","ڈیسک اسٹینڈ شامل"]]')
) as v(id,slug,name,name_ur,brand,category_slug,price,prev_price,disc_pct,rating,rev_cnt,in_stock,stock_cnt,is_new,pop_score,sections,short_desc,short_desc_ur,img,svg_kind,accent_hex,colors_arr,sizes,specs_arr)
on conflict (id) do nothing;

notify pgrst, 'reload schema';
