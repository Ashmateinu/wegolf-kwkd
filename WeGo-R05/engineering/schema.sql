-- Research schema, synthetic rows only. Not a production migration.
CREATE TABLE rounds (id text PRIMARY KEY, revision integer NOT NULL CHECK (revision > 0), slot text NOT NULL, state text NOT NULL);
CREATE TABLE reservations (round_id text REFERENCES rounds(id), user_id text NOT NULL, slot text NOT NULL, seat integer CHECK (seat BETWEEN 1 AND 4), PRIMARY KEY(round_id,user_id), UNIQUE(slot,user_id), UNIQUE(round_id,seat));
CREATE TABLE payments (id text PRIMARY KEY, round_id text REFERENCES rounds(id), user_id text NOT NULL, revision integer NOT NULL, terms_hash text NOT NULL, amount_cents integer NOT NULL CHECK(amount_cents >= 0), refunded boolean NOT NULL DEFAULT false, UNIQUE(round_id,user_id,revision));
CREATE TABLE refunds (id text PRIMARY KEY, payment_id text UNIQUE REFERENCES payments(id), amount_cents integer CHECK(amount_cents >= 0));
CREATE TABLE attendance (round_id text REFERENCES rounds(id), user_id text, verified boolean NOT NULL, PRIMARY KEY(round_id,user_id), UNIQUE(round_id,user_id,verified));
CREATE TABLE stamps (round_id text, user_id text, verified boolean NOT NULL DEFAULT true CHECK(verified), PRIMARY KEY(round_id,user_id), FOREIGN KEY(round_id,user_id,verified) REFERENCES attendance(round_id,user_id,verified));
