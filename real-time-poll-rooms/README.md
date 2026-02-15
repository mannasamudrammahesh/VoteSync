# Real-Time Poll Rooms

A web application for creating and sharing real-time polls with live vote updates.

## Features

- ✅ Create polls with custom questions and multiple options
- ✅ Share polls via unique URLs
- ✅ Real-time vote updates (no page refresh needed)
- ✅ Anonymous voting (no login required)
- ✅ Two anti-abuse mechanisms
- ✅ Mobile responsive design

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router
- **Backend**: Netlify Serverless Functions
- **Database**: Supabase (PostgreSQL)
- **Real-time**: Supabase Realtime (WebSocket)

## Anti-Abuse Mechanisms

### 1. Browser-Based Prevention (Client-Side)
**Implementation**: localStorage tracking

**How it works**: When a user votes, the poll ID is stored in browser localStorage. On page load, the app checks if the user has already voted and disables the voting UI if found.

**Prevents**: Casual repeat voting, accidental double-voting

**Limitations**: Can be bypassed by clearing browser data, incognito mode, or using different browsers/devices

### 2. IP-Based Rate Limiting (Server-Side)
**Implementation**: Database-backed IP tracking

**How it works**: Netlify captures the client's IP address. Before recording a vote, the server checks if this IP has already voted on the poll. Duplicate votes are rejected with a 403 error.

**Prevents**: Multiple votes from the same network, automated voting scripts

**Limitations**: Can be bypassed with VPN/proxy, multiple users behind same NAT share an IP, dynamic IPs may change

## Quick Setup

### 1. Install Dependencies
```bash
npm install --legacy-peer-deps
```

### 2. Configure Supabase

Create a Supabase project at [supabase.com](https://supabase.com), then:

1. Run the SQL schema in your Supabase SQL Editor:
```sql
-- Create polls table
CREATE TABLE IF NOT EXISTS polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create options table
CREATE TABLE IF NOT EXISTS options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID REFERENCES polls(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  vote_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create votes table
CREATE TABLE IF NOT EXISTS votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID REFERENCES polls(id) ON DELETE CASCADE,
  option_id UUID REFERENCES options(id) ON DELETE CASCADE,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_votes_poll_ip ON votes(poll_id, ip_address);
CREATE INDEX IF NOT EXISTS idx_options_poll_id ON options(poll_id);

-- RPC function for atomic vote counting
CREATE OR REPLACE FUNCTION increment_vote_count(option_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE options SET vote_count = vote_count + 1 WHERE id = option_id;
END;
$$ LANGUAGE plpgsql;

-- Enable Row Level Security
ALTER TABLE polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE options ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- Create policies for public access
CREATE POLICY "Anyone can view polls" ON polls FOR SELECT USING (true);
CREATE POLICY "Anyone can create polls" ON polls FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view options" ON options FOR SELECT USING (true);
CREATE POLICY "Anyone can create options" ON options FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update options" ON options FOR UPDATE USING (true);
CREATE POLICY "Anyone can view votes" ON votes FOR SELECT USING (true);
CREATE POLICY "Anyone can create votes" ON votes FOR INSERT WITH CHECK (true);

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE options;
```

2. Enable Realtime for the `options` table:
   - Go to Database → Replication
   - Enable replication for `options` table

3. Get your credentials from Settings → API

### 3. Environment Variables

Create a `.env` file:
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Run Locally
```bash
npm run dev
```

## Deploy to Netlify

### Option 1: Netlify Dashboard
1. Push code to GitHub
2. Go to [Netlify](https://netlify.com) → "Add new site"
3. Connect your GitHub repository
4. Configure build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
5. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Deploy

### Option 2: Netlify CLI
```bash
npm install -g netlify-cli
netlify login
netlify init
netlify env:set VITE_SUPABASE_URL "your_url"
netlify env:set VITE_SUPABASE_ANON_KEY "your_key"
netlify deploy --prod
```

## Project Structure

```
real-time-poll-rooms/
├── src/
│   ├── components/
│   │   ├── CreatePoll.jsx       # Poll creation
│   │   └── PollVoting.jsx       # Voting & results
│   ├── services/
│   │   └── supabase.js          # Supabase client
│   ├── App.jsx                  # Main app
│   ├── main.jsx                 # Entry point
│   └── index.css                # Styles
├── netlify/
│   └── functions/
│       ├── createPoll.js        # Create poll API
│       ├── getPoll.js           # Fetch poll API
│       └── vote.js              # Vote recording API
├── netlify.toml                 # Netlify config
├── supabase-schema.sql          # Database schema
└── package.json                 # Dependencies
```

## License

MIT
