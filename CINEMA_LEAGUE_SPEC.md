# Cinema League product notes

## Landing page

The landing screen follows the compact quiz-page information order documented in `USER_FLOW.md`: brand and guest status, trivia choices, country identity, primary match action, local stats, country table, and film catalogue. It uses a deep green field with warm yellow actions and outlined mode controls. Cinema League keeps its own name, copy, assets, and visual details.

## Guest identity

- Guest play is available without registration; optional Google OAuth links profiles for cross-device ratings and match history.
- On first load, the browser creates a UUID and saves it as `cinenations-device-id` in local storage.
- The browser stores the guest device ID; the API assigns country from the IP-based location header.
- This ID is a pseudonymous browser identifier, not a secure credential. It does not authenticate server-side actions or sync across browsers.
- A future multiplayer service must issue a server-controlled, HttpOnly guest-session cookie and bind the device ID to that session. It must not trust a client-provided ID by itself.

## Film pool

- The six play modes use four question types: film, director, production country, and decade. A Bit of Everything randomly combines those types. Hidden Gems combines the types with films selected from the low-audience tail of the popularity distribution.
- The API builds and caches its TMDB discovery pool, enriches candidates with director, production-country, vote-count, and backdrop metadata, and accepts landscape backdrops whose TMDB image language is null.
- The build checks the checked-in Letterboxd-to-TMDB mapping, but never exports the answer catalogue as a public static asset. The server uses the private catalogue to generate match questions.
- Hidden Gems selects from the lower audience-size tail of log-scaled popularity data. TMDB vote counts are the available fallback until Letterboxd viewer counts are added to the source data.

## Current multiplayer scope

The five-question stranger match and private friend match use the VPS API. Ranked stranger matches update player and country Elo. Friend matches and bot scrimmages are unranked. Guest ratings remain tied to the browser's device identifier and do not sync across devices.
