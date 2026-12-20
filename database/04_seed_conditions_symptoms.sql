-- 04_seed_conditions_symptoms.sql
-- Starting data: 19 health conditions and 15 symptoms (names only).
-- Run this last. It is safe to run twice (existing names are skipped).
-- To rename or add one, change it here and in Supabase.

insert into public.conditions (name) values
  ('Anxiety'),
  ('Arthritis'),
  ('Asthma'),
  ('Celiac disease'),
  ('Chronic kidney disease'),
  ('Depression'),
  ('Fatty liver disease'),
  ('Gout'),
  ('Heart disease'),
  ('High blood pressure'),
  ('High cholesterol'),
  ('Irritable bowel syndrome (IBS)'),
  ('Migraine'),
  ('Obesity'),
  ('Polycystic ovary syndrome (PCOS)'),
  ('Sleep apnea'),
  ('Thyroid disorder'),
  ('Type 1 diabetes'),
  ('Type 2 diabetes')
on conflict (name) do nothing;

insert into public.symptoms (name) values
  ('Anxiety'),
  ('Bloating'),
  ('Brain fog'),
  ('Dizziness'),
  ('Fatigue'),
  ('Headache'),
  ('Heartburn'),
  ('Increased thirst'),
  ('Joint pain'),
  ('Low mood'),
  ('Muscle pain'),
  ('Nausea'),
  ('Poor sleep'),
  ('Shortness of breath'),
  ('Stomach pain')
on conflict (name) do nothing;
