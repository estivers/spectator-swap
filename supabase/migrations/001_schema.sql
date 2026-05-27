-- Events table
CREATE TABLE events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  date date NOT NULL,
  location text NOT NULL
);

-- Listings table
CREATE TABLE listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id),
  name text NOT NULL,
  email text,
  phone text,
  type text NOT NULL CHECK (type IN ('offering', 'seeking')),
  slot text NOT NULL CHECK (slot IN ('morning', 'afternoon', 'full_day')),
  quantity int NOT NULL CHECK (quantity >= 1),
  quantity_remaining int NOT NULL CHECK (quantity_remaining >= 0),
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'matched')),
  parent_listing uuid REFERENCES listings(id),
  access_token uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT email_or_phone CHECK (email IS NOT NULL OR phone IS NOT NULL),
  CONSTRAINT remaining_lte_quantity CHECK (quantity_remaining <= quantity)
);

CREATE INDEX idx_listings_matching ON listings (event_id, slot, type, status)
  WHERE status = 'waiting';
CREATE INDEX idx_listings_access_token ON listings (access_token);
CREATE INDEX idx_listings_parent ON listings (parent_listing);

-- Each row records one pairing between an offerer listing and a seeker listing.
-- A single listing can appear in many match rows (partial fills).
CREATE TABLE matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offerer_listing_id uuid NOT NULL REFERENCES listings(id),
  seeker_listing_id  uuid NOT NULL REFERENCES listings(id),
  quantity int NOT NULL CHECK (quantity >= 1),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_matches_offerer ON matches (offerer_listing_id);
CREATE INDEX idx_matches_seeker  ON matches (seeker_listing_id);

-- Atomic matching function.
-- Loops through compatible waiting listings to fill as much of the new
-- listing's quantity as possible. Handles full_day <-> half-day residuals.
CREATE OR REPLACE FUNCTION match_listing(p_listing_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
  v_listing       listings%ROWTYPE;
  v_match         listings%ROWTYPE;
  v_transfer      int;
  v_residual_slot text;
  v_total_matched int := 0;
  v_matches       json[] := '{}';
BEGIN
  -- Lock the new listing
  SELECT * INTO v_listing
    FROM listings
   WHERE id = p_listing_id AND status = 'waiting'
     FOR UPDATE;

  IF NOT FOUND THEN
    RETURN json_build_object('matched', false, 'reason', 'listing_not_found');
  END IF;

  -- Keep matching until our listing is fully filled or no more candidates
  WHILE v_listing.quantity_remaining > 0 LOOP

    -- Priority 1: exact slot + opposite type
    SELECT * INTO v_match
      FROM listings
     WHERE event_id = v_listing.event_id
       AND slot     = v_listing.slot
       AND type    != v_listing.type
       AND status   = 'waiting'
       AND id      != v_listing.id
     ORDER BY created_at ASC
     LIMIT 1
       FOR UPDATE;

    -- Priority 2: half-day listing matched by a full_day counterpart
    IF NOT FOUND AND v_listing.slot IN ('morning', 'afternoon') THEN
      SELECT * INTO v_match
        FROM listings
       WHERE event_id = v_listing.event_id
         AND slot     = 'full_day'
         AND type    != v_listing.type
         AND status   = 'waiting'
         AND id      != v_listing.id
       ORDER BY created_at ASC
       LIMIT 1
         FOR UPDATE;
    END IF;

    -- Priority 3: full_day listing matched by any half-day counterpart
    IF NOT FOUND AND v_listing.slot = 'full_day' THEN
      SELECT * INTO v_match
        FROM listings
       WHERE event_id = v_listing.event_id
         AND slot    IN ('morning', 'afternoon')
         AND type    != v_listing.type
         AND status   = 'waiting'
         AND id      != v_listing.id
       ORDER BY created_at ASC
       LIMIT 1
         FOR UPDATE;
    END IF;

    IF NOT FOUND THEN
      EXIT;
    END IF;

    -- Transfer the lesser of the two remaining quantities
    v_transfer := LEAST(v_listing.quantity_remaining, v_match.quantity_remaining);

    -- Record the match
    INSERT INTO matches (offerer_listing_id, seeker_listing_id, quantity)
    VALUES (
      CASE WHEN v_listing.type = 'offering' THEN v_listing.id ELSE v_match.id END,
      CASE WHEN v_listing.type = 'seeking'  THEN v_listing.id ELSE v_match.id END,
      v_transfer
    );

    -- Decrement both listings
    UPDATE listings
       SET quantity_remaining = quantity_remaining - v_transfer,
           status = CASE WHEN quantity_remaining - v_transfer = 0 THEN 'matched' ELSE status END
     WHERE id = v_listing.id;

    UPDATE listings
       SET quantity_remaining = quantity_remaining - v_transfer,
           status = CASE WHEN quantity_remaining - v_transfer = 0 THEN 'matched' ELSE status END
     WHERE id = v_match.id;

    -- Create residual listing when full_day pairs with half-day
    IF v_listing.slot = 'full_day' AND v_match.slot IN ('morning', 'afternoon') THEN
      v_residual_slot := CASE WHEN v_match.slot = 'morning' THEN 'afternoon' ELSE 'morning' END;
      INSERT INTO listings (event_id, name, email, phone, type, slot, quantity, quantity_remaining, status, parent_listing)
      VALUES (v_listing.event_id, v_listing.name, v_listing.email, v_listing.phone,
              v_listing.type, v_residual_slot, v_transfer, v_transfer, 'waiting', v_listing.id);

    ELSIF v_match.slot = 'full_day' AND v_listing.slot IN ('morning', 'afternoon') THEN
      v_residual_slot := CASE WHEN v_listing.slot = 'morning' THEN 'afternoon' ELSE 'morning' END;
      INSERT INTO listings (event_id, name, email, phone, type, slot, quantity, quantity_remaining, status, parent_listing)
      VALUES (v_match.event_id, v_match.name, v_match.email, v_match.phone,
              v_match.type, v_residual_slot, v_transfer, v_transfer, 'waiting', v_match.id);
    END IF;

    -- Track for the response
    v_total_matched := v_total_matched + v_transfer;
    v_matches := v_matches || json_build_object(
      'name',     v_match.name,
      'email',    v_match.email,
      'phone',    v_match.phone,
      'slot',     v_match.slot,
      'type',     v_match.type,
      'quantity',  v_transfer
    );

    -- Refresh our local copy of remaining
    v_listing.quantity_remaining := v_listing.quantity_remaining - v_transfer;

  END LOOP;

  RETURN json_build_object(
    'total_matched', v_total_matched,
    'quantity_remaining', v_listing.quantity_remaining,
    'matches', array_to_json(v_matches)
  );
END;
$$;
