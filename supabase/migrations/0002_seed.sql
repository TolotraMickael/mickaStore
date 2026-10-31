-- Données de démonstration (catalogue).
-- Les comptes de démonstration restent dans localStorage tant que la migration
-- des modèles n'est pas terminée.

insert into public.games (id, name, image, cover_image, currency, type, description, sort_order)
values
  (
    'freefire',
    'Free Fire',
    './images/games/freefire.png',
    './images/games/freefire-bg.png',
    'Diamonds',
    'mobile',
    'Rechargez vos diamants Free Fire instantanément avec votre UID.',
    1
  ),
  (
    'pubg',
    'PUBG Mobile',
    './images/games/pubg.png',
    './images/games/pubg-bg.png',
    'UC',
    'mobile',
    'Achetez vos UC PUBG Mobile au meilleur prix instantanément.',
    2
  ),
  (
    'mlbb',
    'Mobile Legends',
    './images/games/mlbb.png',
    './images/games/mlbb-bg.png',
    'Diamonds',
    'mobile',
    'Recharge rapide de vos diamants Mobile Legends Bang Bang.',
    3
  )
on conflict (id) do update set
  name = excluded.name,
  image = excluded.image,
  cover_image = excluded.cover_image,
  currency = excluded.currency,
  type = excluded.type,
  description = excluded.description,
  sort_order = excluded.sort_order;

insert into public.products (id, game_id, amount, price_ar, badge, sort_order)
values
  ('ff-100', 'freefire', '100 Diamonds', 5000, 'CHEAPEST', 1),
  ('ff-210', 'freefire', '210 Diamonds', 10000, null, 2),
  ('ff-530', 'freefire', '530 Diamonds', 25000, 'POPULAIRE', 3),
  ('ff-1080', 'freefire', '1080 Diamonds', 50000, 'HOT', 4),
  ('pubg-60', 'pubg', '60 UC', 6000, null, 1),
  ('pubg-325', 'pubg', '325 UC', 30000, 'POPULAIRE', 2),
  ('pubg-660', 'pubg', '660 UC', 60000, 'BEST', 3),
  ('mlbb-86', 'mlbb', '86 Diamonds', 9000, null, 1),
  ('mlbb-172', 'mlbb', '172 Diamonds', 18000, null, 2),
  ('mlbb-257', 'mlbb', '257 Diamonds', 25000, 'POPULAIRE', 3),
  ('mlbb-706', 'mlbb', '706 Diamonds', 65000, 'HOT', 4)
on conflict (id) do update set
  game_id = excluded.game_id,
  amount = excluded.amount,
  price_ar = excluded.price_ar,
  badge = excluded.badge,
  sort_order = excluded.sort_order;
