insert into public.categories (slug, name_i18n, piece) values
  ('informacion', '{"es":"Información","en":"Information","gl":"Información"}'::jsonb, 'pawn'),
  ('jugar', '{"es":"Jugar","en":"Play","gl":"Xogar"}'::jsonb, 'knight'),
  ('aprender', '{"es":"Aprender","en":"Learn","gl":"Aprender"}'::jsonb, 'bishop'),
  ('entrenar', '{"es":"Entrenar","en":"Train","gl":"Adestrar"}'::jsonb, 'rook'),
  ('comprar', '{"es":"Comprar","en":"Buy","gl":"Mercar"}'::jsonb, 'queen'),
  ('competir', '{"es":"Competir","en":"Compete","gl":"Competir"}'::jsonb, 'king'),
  ('organizar', '{"es":"Organizar","en":"Organize","gl":"Organizar"}'::jsonb, 'knight'),
  ('analizar-ia', '{"es":"Analizar con IA","en":"Analyze with AI","gl":"Analizar con IA"}'::jsonb, 'queen'),
  ('ninos', '{"es":"Niños","en":"Kids","gl":"Nenos"}'::jsonb, 'pawn')
on conflict (slug) do update
  set name_i18n = excluded.name_i18n,
      piece = excluded.piece;

insert into public.sections (slug, name_i18n, piece) values
  ('novedades', '{"es":"Novedades","en":"New","gl":"Novidades"}'::jsonb, 'pawn'),
  ('base-datos', '{"es":"Base de datos","en":"Database","gl":"Base de datos"}'::jsonb, 'rook'),
  ('aperturas', '{"es":"Aperturas","en":"Openings","gl":"Aperturas"}'::jsonb, 'knight'),
  ('ranking', '{"es":"Ranking","en":"Ranking","gl":"Ranking"}'::jsonb, 'queen'),
  ('torneos', '{"es":"Torneos","en":"Tournaments","gl":"Torneos"}'::jsonb, 'king'),
  ('partidas-en-vivo', '{"es":"Partidas en vivo","en":"Live games","gl":"Partidas en vivo"}'::jsonb, 'bishop'),
  ('estudios-finales', '{"es":"Estudios/finales","en":"Studies/endgames","gl":"Estudos/finais"}'::jsonb, 'rook'),
  ('comunidad-foros', '{"es":"Comunidad/foros","en":"Community/forums","gl":"Comunidade/foros"}'::jsonb, 'pawn'),
  ('tv-streaming', '{"es":"TV/streaming","en":"TV/streaming","gl":"TV/streaming"}'::jsonb, 'knight'),
  ('noticias', '{"es":"Noticias","en":"News","gl":"Novas"}'::jsonb, 'bishop')
on conflict (slug) do update
  set name_i18n = excluded.name_i18n,
      piece = excluded.piece;
