# Quick Deployment Guide

## Prerequisites
- Supabase account (free tier)
- Netlify account (free tier)
- GitHub account

## Step 1: Setup Supabase (5 minutes)

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for project to be ready (~2 minutes)
3. Go to SQL Editor and run the schema from `supabase-schema.sql`
4. Go to Database → Replication → Enable replication for `options` table
5. Go to Settings → API and copy:
   - Project URL
   - anon/public key

## Step 2: Deploy to Netlify (5 minutes)

### Via Netlify Dashboard:
1. Push your code to GitHub
2. Go to [netlify.com](https://netlify.com) → "Add new site" → "Import an existing project"
3. Connect your GitHub repository
4. Configure build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
5. Add environment variables:
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon key
6. Click "Deploy site"
7. Wait for deployment (~2 minutes)

### Via Netlify CLI:
```bash
npm install -g netlify-cli
netlify login
netlify init
netlify env:set VITE_SUPABASE_URL "your_url"
netlify env:set VITE_SUPABASE_ANON_KEY "your_key"
netlify deploy --prod
```

## Step 3: Test Your Deployment

1. Visit your Netlify URL
2. Create a test poll
3. Open the poll link in a new incognito window
4. Vote and verify real-time updates work
5. Try voting again to test anti-abuse mechanisms

## Troubleshooting

### Build fails
- Check that environment variables are set in Netlify
- Verify both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are present

### Real-time not working
- Go to Supabase Dashboard → Database → Replication
- Make sure `options` table has replication enabled

### Voting fails
- Verify the SQL schema was run completely
- Check Supabase logs for errors

## Your app is now live! 🎉
