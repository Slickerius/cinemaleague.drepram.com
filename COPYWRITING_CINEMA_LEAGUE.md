# Cinema League copy inventory

Compiled from the current Cinema League UI, API responses, page metadata, and project documentation on 2026-12-22; home entry points to the stats pages added 2026-12-23. Static copy is quoted verbatim where practical. Dynamic values are shown in square brackets. Film titles and answer choices are generated catalogue content, not UI copy, so they are not enumerated here.

## Brand and navigation

- Brand: `Cinema League`
- Brand link accessible name: `Cinema League home`
- Home navigation: `Your stats` (phone menu), `Leaderboard` menu with `Players` and `Countries`
- The brand link is the way home from the queue and result screens.
- Mobile menu accessible names: `Open navigation`, `Close navigation`

## Mode cards

| Mode | Question prompt |
|---|---|
| A Bit of Everything | A little of everything. |
| Hidden Gems | A little of everything, less familiar. |
| Name That Film | Which film is this? |
| Who Directed It? | Who directed this film? |
| Where's It From? | Which country is this film associated with? |
| When Was It Made? | Which decade did it premiere? |

A Bit of Everything and Hidden Gems use the original four question prompts per round.

## Home screen

- Main heading: `Which country knows cinema best?`
- Intro: `Five film questions against a rival. Every right answer counts for your country.`
- Country selector label: `Playing for`
- Country status: `Detected from IP` with the server-detected country name.
- Country loading option: `Detecting location…`
- Main action, idle: `Find a live rival`
- Main action, waiting: `Finding a rival`
- Main action, country loading: `Detecting your country…`
- Friend action: `Play a friend`
- Friend panel heading: `Play someone you know`
- Friend panel description: `Create a private invite or enter a friend’s 8-character code. Friendly matches do not affect ratings.`
- Create-invite action, idle: `Create invite link`
- Create-invite action, loading: `Preparing invite…`
- Friend code accessible name: `Invite code`
- Friend code placeholder: `Friend’s code`
- Friend join action: `Join`
- Stats heading: `Your live stats`
- Stats: `[rating] Elo`, `[percent]% win rate`, `[wins]W [draws]D [losses]L`, `[average] of 5 answers right per game`
- Stats, new player: `No games yet`, `Five questions in every game`
- Day streak chip on the stats card (hidden with no running streak): flame and `[days]`; when today is still open also `Play today to keep it`
- Chip accessible text: `[days]-day streak, today is done`, `[days]-day streak, play today to keep it`
- Country table heading: `Country rankings`
- Country table description: `[Mode] · Ranked by Elo`
- Country table columns, below the first three places: `Rating`, `Games`
- Your country, not in first place: `[points] to pass [flag of the next country]`
- Your country, in first place: `[points] ahead of [flag of the second country]`
- Stats card (the whole card is the link): no action label; the link is the `Your live stats` heading
- Country and player places (the whole place is the link): no action label; accessible name `[name] stats`
- Own country link, shown when your country is outside the listed rows: `Your country: [country]`
- Country table loading: `Loading country ratings…`
- Country table unavailable: `Country ratings are unavailable right now.`
- Country table empty: `Country ratings appear after the first ranked match between different countries.`

## Player page: streaks

- Section heading: `Streaks`
- Section tooltip: `Ranked matches only, across all categories and all time, whatever the filters say. A day counts with one ranked match [you|they] did not forfeit. Days are UTC days. A draw or loss ends a win streak; a wrong or timed-out answer ends an answer streak. A new match can take a few seconds to show.`
- Cards: `Daily play`, `Wins in a row`, `Right answers in a row`; `[n] day(s)`, `[n] win(s) now`, `[n] answer(s) now`, `Best: [n]`
- Day status, own page: `Done for today. The next day starts at [time].`, `Play a ranked match before [time] to keep it.`, `Play a ranked match to start a new streak.`, `Play a ranked match to start your first streak.`
- Day status, another player: `Played today. The next day starts at [time] your time.`, `Not played today yet. The streak ends at [time] your time without a match.`, `No day streak running.`, `No day streak yet.`
- Day marks: axis `[date]` and `Today`; tooltip `[date]` or `Today, [date]` with `[n] ranked match(es)`, `Played`, `No ranked match yet`, `No ranked match`
- Milestones (3, 7, 14, 30, 50, 100, 365): `Next milestone: [n] days`, `[n] day(s) to go`, `Every milestone reached`
- States: `Loading streaks…`, `Streaks could not be loaded.` with `Try again`

## Public statistics notice (Terms and Privacy)

- Privacy heading: `Public profiles and statistics`
- Terms heading: `Public statistics`
- Legal pages date: `Last updated: December 23, 2026`

## Queue and invite screen

- Queue details, below the heading: `[Mode]`, `Worldwide matchmaking`
- Friend invite details, below the heading: `[Mode]`
- Stranger heading: `Finding a rival.`
- Friend heading: `Invite a friend.`
- Friend instruction: `Share this code or link. Your five-round unrated match begins when your friend joins.`
- Invite copy action: `Copy link`
- Invite share action: `Share`
- Queue description: `Your five-question match begins as soon as an opponent is available.`
- Queue cancel action: `Cancel search`
- Invite toast: `Invite link copied.`
- Invite fallback toast: `Invite created. Use the link below to share it.`
- Invite share text: `Join my Cinema League friend match.`

## Match screen

- Leave action: `Leave match`, or `Leave` on phones
- Score labels: `You`, `[Opponent country]`. Five marks for each player show the round and each right or wrong answer.
- Points for a right answer now: `+[points]`, from 200 down to 100
- The question mode is an icon beside the question, with the mode name as its accessible name.
- Two or more right answers in a row: `[count] in a row`
- Answer options use the numbers `1` to `4`, which are also their keyboard shortcuts.
- The selected option, correct option, and player flags communicate answer state. There is no separate “Answer sent” or “Round revealed” overlay.

## Result screen

- Outcome headings: `A win for your country.`, `A draw on the night.`, `The rival takes this one.`
- Forfeit headings: `You left the match.`, `Your rival left. You win.`
- Score summary template: `[You country] [score] — [opponent score] [Opponent country]`
- Result summary template: `You got [correct] of 5 right and scored [score] speed points.`
- Ranked forfeit summary: `Leaving a ranked match counts as a loss.`
- Forfeit rating note: `Your Elo loss was doubled for leaving the match.`
- Historical pair-cap note (legacy matches only): `This match was played before the repeat-opponent rating limit was removed, so it did not change either rating.`
- Rating change: `[after]` with an up or down arrow and `[points]`
- Rating messages: `Your best rating yet`, `Climbing`, `Win the next one to get it back`, `No change this time`
- Rating recorded fallback: `Your match rating has been recorded.`
- Streak line, ranked matches only: `Day streak: [days] day(s)`, `[wins] wins in a row` (from 2 wins), joined with `·`
- Friendly note: `Friendly match · ratings unchanged.`
- Round review heading: `Round-by-round answers`
- Review card template: `[Question prompt]`; `Correct answer: [answer] · Film: [title] ([year])`; then each player's flag and answer with `+[points]` and a check mark, or a cross. An unanswered question shows `Timed out`.
- Rematch states: `Rematch`, `Waiting for rival…`, `Rematch unavailable`, `Accept [mode] rematch`, `Request [mode] rematch`
- Rematch availability note: `A rematch is unavailable because one of you is already in another match.`
- Shared rematch proposal template: `Rematch proposed in [mode]. It starts when both players agree.`
- Mode mismatch template: `Category proposals differ ([mode A] / [mode B]). Choose one category and click Rematch; both players must agree.`
- Unsent category note: `Selected [mode]. Click Rematch to propose this category.`
- Result actions: `Play another stranger`, `Change category`, `Close categories`, `Share result`, `Share to X`
- Category chooser instruction: `Choose a category, then request a rematch in that mode. Your rival must agree to the same category.`

## Sharing text

- General share template: `I just put [country]'s film knowledge to the test 🎬 [country] [score] pts ([correct]/5) vs [rival] [score] pts ([correct]/5). Can your country do better?`
- X win hook: `[Your flag] [Your country] just took the cinema crown from [rival flag] [rival country].`
- X loss hook: `[Rival flag] [Rival country] just edged out [your flag] [your country] in a cinema showdown.`
- X draw hook: `[Your flag] [Your country] and [rival flag] [rival country] couldn't be separated in a cinema showdown.`
- X share template: `🎬 [result hook] [scoreline]. Think your country can do better?`
- Share destination: `https://cinemaleague.drepram.com`

## Notices and errors

- `Detecting your country. Try again in a moment.`
- `Live matchmaking is unavailable. Please reload and try again.`
- `VPS guest session is unavailable.`
- `VPS match service is unavailable.`
- `Could not reach live matchmaking. Please try again.`
- `Could not reach the invite service. Try again shortly.`
- `This invite could not be joined.`
- `The invite is being matched. Try joining again in a moment.`
- `Cancel your friend invite before entering public matchmaking.`
- `This invite expired. Create a new one.`
- `Invite status is unavailable.`
- `Connection to the match service was interrupted. Reconnecting…`
- `This match is not connected to the live service.`
- `The answer was not accepted. The round may have expired.`
- `The answer could not be sent.`
- `Enter the 8-character invite code.`
- `Could not request a rematch.`
- `A rematch is unavailable because one of you is already in another match.`
- `Invite link copied.`
- `Result copied. Ready to share.`
- Notice action: `Dismiss message`

## Footer, metadata, and social card

- Footer: `Film data and backdrops are provided by TMDB.`
- Footer: `This product uses the TMDB API but is not endorsed or certified by TMDB.`
- Footer link: `About TMDB`
- Page title: `Cinema League — Which country knows cinema best?`
- Page description: `Five film frames. One rival. Every answer counts. Play a live worldwide cinema duel and help your country climb the Cinema League rankings.`
- Open Graph description: `Five film frames. One rival. Every answer counts. Play a live worldwide cinema duel.`
- Twitter description: `Five film frames. One rival. Every answer counts.`
- OG image headline: `Which country knows cinema best?`
- OG image URL: `CINEMALEAGUE.DREPRAM.COM`

## Project README copy

- Product summary: `A responsive cinema-recognition game. The client can use the VPS API for device guest sessions, matchmaking, ratings and leaderboards. The API uses PostgreSQL for durable match/rating data and Redis for the TMDB cache, rate limiting, matchmaking queue, and leaderboard indexes.`
- Local API fallback: `If it cannot reach the API, it shows a connection error and live matches are unavailable.`
- TMDB description: `The API reads READ_ACCESS_TOKEN first and KEY as a fallback. Redis cache-aside keeps the private server catalogue for six hours, a stale copy for seven days, and a distributed lock prevents cache stampedes. The pool combines the balanced 300-film popularity mix with all 500 films from Letterboxd’s official top-500 list, matched to TMDB and deduplicated by TMDB ID. A Redis token bucket limits outbound TMDB requests. Backdrop selection prefers landscape images whose iso_639_1 is null.`
- Attribution: `Film data and backdrops are provided by TMDB.`
- Attribution disclaimer: `This product uses the TMDB API but is not endorsed or certified by TMDB.`

## API error copy

These are server messages shown to the client where applicable:

- `Send a valid UUID in X-Device-ID.`
- `Choose a supported country.`
- `Choose a supported trivia mode.`
- `Scope must be players or countries.`
- `Limit must be a positive whole number.`
- `The server is busy. Try again in a moment.`
- `Too many requests. Wait a moment and try again.`
- `The match service is temporarily unavailable. Try again shortly.`
- `Matchmaking is updating. Try creating the invite again in a moment.`
- `Finish your current match before creating an invite.`
- `Cancel or finish your current friend invite first.`
- `Could not create a friend invite. Try again.`
- `This friend invite expired or does not exist.`
- `Only the invite creator can check its status.`
- `Your existing invite is being joined. Try opening this link again shortly.`
- `Cancel your existing friend invite before joining this one.`
- `Enter the 8-character invite code.`
- `Open the invite link on a different device to join.`
- `This invite has already been used.`
- `Match not found.`
- `The invite creator is already in a match.`
- `Could not clear your previous match. Try joining again.`
- `Only the invite creator can cancel it.`
- `This device is not in this match.`
- `Finish the current match first.`
- `One of the players is already in another match.`
- `This match is not active.`
- `The active round has changed.`
- `The answer deadline has passed.`
- `Choose one of the displayed options.`
- `The answer was not accepted. The round may have expired.`
