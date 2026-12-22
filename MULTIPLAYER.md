# Multiplayer mechanics and synchronization

## Observed mode split

### Stranger matchmaking

**Observed:** Guest action “Play a stranger” showed “Finding a stranger…” and ultimately a live match. Product copy says the opponent is a random stranger somewhere in the world and the game consists of five questions. Match screen showed both sides' country/score/rating, a question number and a numeric timer. Opponent progress changed while the session remained open. This is consistent with a shared match state but does not reveal transport or exact synchronization semantics.

**Scoring/rating:** Country leaderboard is described as chess-style rating; low-volume ratings remain near 1500. Match UI shows individual score and rating. In an unattended match, all five questions expired and the result was `0–5`, `0 of 5 right`, displayed `0–648`, player rating `1182 (-18)`, opponent rating 1227. This shows that inaction can lead to a loss and rating change in a ranked stranger match; it does not establish point or rating formula. Landing copy says every answer counts for the player's country.

### Friend matches

**Observed:** Clicking Play a friend sets a URL like `https://smartestcountry.com/?vs=uferrka4pq`, then shows a waiting state with URL textbox, Copy link, share control, and a cancel button. It says link-open starts a match. It explicitly excludes friend games and rematches from ratings/country ranking.

**Unverified:** independent invite acceptance; room capacity; private/public status; token expiry; duplicate join; host leave; rematch handshake; spectators; timeout; reconnect; whether both sides can configure category/country; whether friend mode needs auth. Ranked result exposed Rematch and Play another stranger, but rematch was not clicked.

## Player registration / identity

Guest play is presented. Google sign-in is offered for profile and chat. Profile benefits stated: stats retained on every device, photo/banner and following friends. Sign-in modal says it stores display name, pictures, game stats and follows, not email/real name. No Google sign-in was performed. The in-match identity “You” suggests a guest may be labeled without a display profile. `sc_pass` cookie was observed, but cannot be equated confidently to player identity or session token.

## Lifecycle and reconnect product rule

Visible copy: leaving during a question counts as wrong; connection drop has 15 seconds to come back. This suggests short reconnect grace and a deadline-managed question. Whether a reconnect preserves a socket/match, how a missed question is recorded, and if tab close is distinguishable from temporary network loss are unknown. Do not assume actual implementation conforms until verified.

## Independent session experiment

An invite was created in a Chrome user session; the invite URL was opened in a separate headless browser profile/context with independent cookies. That page also rendered a “Waiting for your friend…” screen for the same `?vs=` token. No match start was observed. Plausible explanations include a host-only URL interpretation, join requiring another action, signed/session binding, elapsed/expired room, or limitations of the headless environment. The result is unresolved and does not prove friend mode is broken.

## Architecture recommendation for comparable multiplayer

- Treat server as authoritative for room membership, question assignment/order, deadline, accepted answer, score, result, rating transaction, and rematch state.
- Create a durable match ID plus opaque unguessable invite token. Token scopes only to invite join; check expiry and max two players atomically.
- Model each answer as idempotent `(match_id, player_id, question_index)`; accept only once, before server deadline, in the correct state. Return canonical state/version.
- Use WebSocket (or managed realtime service) to push `match_found`, `player_joined`, `question_started`, `answer_accepted`, `opponent_answered`, `question_result`, `match_completed`, `reconnected`, `player_disconnected`, `rematch_requested`.
- Client renders timer from server `deadline_at` and periodic server offset calibration; do not trust client timer for scoring.
- Heartbeat + leases; soft disconnect enters 15-second `reconnect_grace`; resume with signed reconnect credential and latest state. On expiry, deterministic forfeit/timeout transition.
- Never expose correct answer before submission/deadline if competitive integrity matters. Limit public room metadata and avoid participant identifiers that reveal private profile data.
- Send events with monotonically increasing state version and event ID. On a gap/reconnect, client requests a full state snapshot. Persist critical transitions before broadcast (transactional outbox or equivalent).
- Ranked strangers update country rating once match completion is committed. Friend matches use a `ranked=false` flag and cannot mutate ranked aggregate tables.

## Mermaid lifecycle and event flow

```mermaid
stateDiagram-v2
  [*] --> Landing
  Landing --> Queueing: stranger start
  Queueing --> Matched: pair allocated
  Queueing --> Landing: cancel/timeout
  Landing --> FriendWaiting: create invite
  FriendWaiting --> Ready: valid opponent joins
  FriendWaiting --> Expired: TTL elapsed
  FriendWaiting --> Cancelled: host cancels
  Matched --> QuestionActive: match initialized
  Ready --> QuestionActive: both ready / start policy
  QuestionActive --> QuestionResolved: answers or deadline
  QuestionResolved --> QuestionActive: next question (if < 5)
  QuestionResolved --> Completed: fifth resolved
  QuestionActive --> ReconnectGrace: transport lost
  ReconnectGrace --> QuestionActive: resume before 15s (copy-described)
  ReconnectGrace --> QuestionResolved: grace expires / forfeit policy
  Completed --> RematchPending: rematch request
  RematchPending --> QuestionActive: both accept
  Completed --> Landing: leave
```

```mermaid
sequenceDiagram
  participant A as Player A browser
  participant S as Match service (proposed)
  participant B as Player B browser
  A->>S: queue/join or create invite
  S-->>A: queue status / lobby snapshot
  B->>S: join invite / queue
  S-->>A: matched + authoritative match snapshot
  S-->>B: matched + authoritative match snapshot
  S-->>A: question_started(id, index, deadline, options)
  S-->>B: question_started(id, index, deadline, options)
  A->>S: answer(match, question, option, idempotency key)
  S-->>A: accepted + state version
  S-->>B: opponent_answered (no answer contents)
  B->>S: answer or deadline passes
  S-->>A: question_result / next question
  S-->>B: question_result / next question
  S-->>A: completion + result/rating delta
  S-->>B: completion + result/rating delta
```

The sequence is a recommendation, not a claim about the existing site.
