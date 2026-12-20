-- Lagune Tech — Données de démonstration réalistes (Côte d'Ivoire)
-- Exécuter après supabase/migrations/001_schema.sql

insert into public.categories (name, slug, description, image_url, is_active, sort_order) values
  ('Ordinateurs portables', 'ordinateurs-portables', 'Ultrabooks professionnels et stations mobiles.', '', true, 1),
  ('Composants PC', 'composants-pc', 'Cartes graphiques, processeurs, RAM DDR5 et refroidissement.', '', true, 2),
  ('Écrans et moniteurs', 'ecrans-moniteurs', 'Dalles IPS 4K calibrées et moniteurs bureautiques.', '', true, 3),
  ('Claviers, souris et audio', 'peripheriques-audio', 'Claviers mécaniques, souris ergonomiques et casques studio.', '', true, 4),
  ('Stockage SSD et HDD', 'stockage-ssd-hdd', 'Disques NVMe PCIe 4.0 et SSD externes chiffrés.', '', true, 5),
  ('Réseau et Wi-Fi', 'reseau-wifi', 'Routeurs Wi-Fi 6E et systèmes mesh professionnels.', '', true, 6)
on conflict (slug) do nothing;

insert into public.brands (name, slug) values
  ('Dell', 'dell'),
  ('Lenovo', 'lenovo'),
  ('HP', 'hp'),
  ('ASUS', 'asus'),
  ('AMD', 'amd'),
  ('NVIDIA', 'nvidia'),
  ('Samsung', 'samsung'),
  ('Logitech', 'logitech'),
  ('TP-Link', 'tp-link'),
  ('Corsair', 'corsair')
on conflict (slug) do nothing;

insert into public.delivery_zones (name, region, fee_fcfa, estimated_delay, is_active) values
  ('Cocody (Angré, Deux-Plateaux, Riviera)', 'Abidjan', 2000, '24 h ouvrées', true),
  ('Plateau', 'Abidjan', 1500, 'Sous 24 h', true),
  ('Marcory / Zone 4 / Biétry', 'Abidjan', 1500, 'Même jour ou 24 h', true),
  ('Treichville / Koumassi', 'Abidjan', 2000, '24 h ouvrées', true),
  ('Yopougon / Abobo / Adjamé', 'Abidjan', 3000, '24 à 48 h', true),
  ('Port-Bouët / Grand-Bassam', 'Grand Abidjan', 3500, '24 à 48 h', true),
  ('Yamoussoukro / Bouaké', 'Intérieur', 5000, '48 à 72 h', true),
  ('San-Pédro / Korhogo / Daloa', 'Intérieur', 6000, '72 h ouvrées', true)
on conflict (name) do nothing;

insert into public.site_settings (store_name, description, phone, email, address, currency) values
  ('Lagune Tech', 'Matériel informatique neuf, composants de précision et équipements réseau en Côte d’Ivoire.', '+225 07 08 45 12 30', 'contact@lagunetech.ci', 'Boulevard Valéry Giscard d’Estaing, Marcory Zone 4, Abidjan', 'FCFA');

insert into public.homepage_sections (section_key, title, is_enabled, sort_order, publication_status) values
  ('hero', 'Bannière principale', true, 1, 'published'),
  ('features', 'Engagements boutique', true, 2, 'published'),
  ('categories', 'Catégories phares', true, 3, 'published'),
  ('testimonials', 'Témoignages clients', true, 4, 'published'),
  ('newsletter', 'Newsletter', true, 5, 'published')
on conflict (section_key) do nothing;
