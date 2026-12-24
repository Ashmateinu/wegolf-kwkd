-- R02 synthetic-only privacy policy; no real identities, no raw chat or notes.
CREATE TABLE IF NOT EXISTS agent_scope (
 actor text NOT NULL CHECK(actor IN ('u1','u2','u3','u4')),
 purpose text NOT NULL CHECK(purpose IN ('matching','receive_invites','show_common','research')),
 enabled boolean NOT NULL, revision int NOT NULL CHECK(revision>0),
 expires_at bigint NOT NULL, PRIMARY KEY(actor,purpose));
CREATE TABLE IF NOT EXISTS agent_request (
 id text PRIMARY KEY, actor text NOT NULL, grant_revision int NOT NULL,
 status text NOT NULL CHECK(status IN ('pending','cancelled','handed_off')),
 created_at bigint NOT NULL, UNIQUE(id,actor));
CREATE TABLE IF NOT EXISTS agent_invite (
 id text PRIMARY KEY, request_id text NOT NULL, sender text NOT NULL, receiver text NOT NULL,
 receiver_revision int NOT NULL, status text NOT NULL CHECK(status IN ('pending','cancelled')),
 CHECK(sender<>receiver), FOREIGN KEY(request_id,sender) REFERENCES agent_request(id,actor));
CREATE TABLE IF NOT EXISTS agent_feedback (
 actor text PRIMARY KEY, grant_revision int NOT NULL, helpful boolean NOT NULL);
CREATE TABLE IF NOT EXISTS agent_policy_event (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor text NOT NULL,
 action text NOT NULL, purpose text, revision int, at_ms bigint NOT NULL);
