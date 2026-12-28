ALTER TABLE public.crew_vehicles ADD COLUMN roco_max INTEGER NOT NULL DEFAULT 0 CHECK (roco_max BETWEEN 0 AND 10);
UPDATE public.crew_vehicles SET roco_max = roco_slots;
UPDATE public.crew_vehicles SET roco_slots = 1, roco_max = 1 WHERE name = 'RÜST 2';
UPDATE public.crew_vehicles SET roco_slots = 2, roco_max = 4 WHERE name = 'LAST 1';