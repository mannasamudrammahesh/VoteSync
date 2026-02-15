CREATE TABLE IF NOT EXISTS polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID REFERENCES polls(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  vote_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID REFERENCES polls(id) ON DELETE CASCADE,
  option_id UUID REFERENCES options(id) ON DELETE CASCADE,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_votes_poll_ip ON votes(poll_id, ip_address);

CREATE INDEX IF NOT EXISTS idx_options_poll_id ON options(poll_id);

CREATE OR REPLACE FUNCTION increment_vote_count(option_id UUID)
RETURNS void AS $
BEGIN
  UPDATE options SET vote_count = vote_count + 1 WHERE id = option_id;
END;
$ LANGUAGE plpgsql;

ALTER TABLE polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE options ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view polls" ON polls
  FOR SELECT USING (true);

CREATE POLICY "Anyone can create polls" ON polls
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can view options" ON options
  FOR SELECT USING (true);

CREATE POLICY "Anyone can create options" ON options
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update options" ON options
  FOR UPDATE USING (true);

CREATE POLICY "Anyone can view votes" ON votes
  FOR SELECT USING (true);

CREATE POLICY "Anyone can create votes" ON votes
  FOR INSERT WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE options;
