# Spectator Swap

Share your spectator ticket with others. Only using your ticket for the morning? Let someone else use it in the afternoon.

## Setup

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com) and create a free project.

### 2. Run the database migration

In your Supabase dashboard, go to **SQL Editor** and run the contents of:

- `supabase/migrations/001_schema.sql` — creates the tables and matching function
- `supabase/seed.sql` — adds the event dates (May 28 – June 7)

### 3. Configure environment variables

Copy the example env file and fill in your Supabase credentials (found in Supabase → Settings → API):

```bash
cp .env.local.example .env.local
```

### 4. Run the dev server

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## How it works

1. Pick an event date
2. Choose "I have a ticket" or "I need a ticket"
3. Select your time slot (morning, afternoon, or full day)
4. Enter your name and contact info
5. If there's a match, you'll see their contact info immediately
6. No match yet? Bookmark your status page and check back later

### Full-day matching

When a full-day listing matches with a half-day listing, the system automatically creates a residual listing for the remaining half. For example, if you offer a full day and someone claims the morning, your afternoon is automatically re-listed.
