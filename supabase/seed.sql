-- Seed: one clearly synthetic demo project. Real data never comes from seed files.
insert into projects (name, is_synthetic, is_demo)
values ('Demo project (synthetic)', true, true)
on conflict (name) do nothing;
