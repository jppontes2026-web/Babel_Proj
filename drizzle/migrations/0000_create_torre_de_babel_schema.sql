-- Salas
CREATE TABLE public.rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.rooms TO anon, authenticated;
GRANT ALL ON public.rooms TO service_role;

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view rooms"
  ON public.rooms
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Participantes
CREATE TABLE public.participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 1 AND 24),
  language TEXT NOT NULL CHECK (language IN ('pt', 'en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh', 'ru')),
  puppet TEXT NOT NULL CHECK (puppet IN ('pierrot', 'corvo', 'dama', 'relojoeiro')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_participants_room_id ON public.participants (room_id);

GRANT SELECT, INSERT ON public.participants TO anon, authenticated;
GRANT ALL ON public.participants TO service_role;

ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view participants in a room"
  ON public.participants
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can join an existing room as participant"
  ON public.participants
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.rooms r WHERE r.id = room_id)
    AND char_length(trim(display_name)) BETWEEN 1 AND 24
  );

-- Mensagens
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  original_text TEXT NOT NULL CHECK (char_length(trim(original_text)) BETWEEN 1 AND 500),
  source_language TEXT NOT NULL CHECK (source_language IN ('pt', 'en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh', 'ru')),
  gesture TEXT NOT NULL DEFAULT 'wave' CHECK (gesture IN ('wave', 'tilt', 'jump')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_room_created ON public.messages (room_id, created_at DESC);

GRANT SELECT, INSERT ON public.messages TO anon, authenticated;
GRANT ALL ON public.messages TO service_role;

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read room messages"
  ON public.messages
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Participants can send messages in their room"
  ON public.messages
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.participants p
      WHERE p.id = participant_id
        AND p.room_id = messages.room_id
    )
    AND char_length(trim(original_text)) BETWEEN 1 AND 500
  );

-- Traduções (escrita apenas pelo servidor via service_role)
CREATE TABLE public.translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  target_language TEXT NOT NULL CHECK (target_language IN ('pt', 'en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh', 'ru')),
  translated_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (message_id, target_language)
);

CREATE INDEX idx_translations_message_id ON public.translations (message_id);

GRANT SELECT ON public.translations TO anon, authenticated;
GRANT ALL ON public.translations TO service_role;

ALTER TABLE public.translations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read cached translations"
  ON public.translations
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Blocos da torre (limite rígido de 60 por sala)
CREATE TABLE public.tower_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK (language IN ('pt', 'en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh', 'ru')),
  position INTEGER NOT NULL CHECK (position >= 1 AND position <= 60),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (room_id, position),
  UNIQUE (room_id, message_id)
);

CREATE INDEX idx_tower_blocks_room_pos ON public.tower_blocks (room_id, position ASC);

CREATE OR REPLACE FUNCTION public.assign_tower_block_position()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  next_pos INTEGER;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(NEW.room_id::text));

  SELECT COALESCE(MAX(position), 0) + 1
  INTO next_pos
  FROM public.tower_blocks
  WHERE room_id = NEW.room_id;

  IF NEW.position IS NULL OR NEW.position <= 0 THEN
    NEW.position := next_pos;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_assign_tower_block_position
  BEFORE INSERT ON public.tower_blocks
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_tower_block_position();

GRANT SELECT, INSERT ON public.tower_blocks TO anon, authenticated;
GRANT ALL ON public.tower_blocks TO service_role;

ALTER TABLE public.tower_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view tower blocks"
  ON public.tower_blocks
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Participants can add tower blocks for messages in their room"
  ON public.tower_blocks
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.messages m
      WHERE m.id = message_id
        AND m.room_id = tower_blocks.room_id
    )
  );

-- Sala padrão única para v1
INSERT INTO public.rooms (id, name)
VALUES ('00000000-0000-0000-0000-000000000001', 'Sala Principal')
ON CONFLICT (id) DO NOTHING;

-- Realtime nas tabelas da sala
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.translations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tower_blocks;