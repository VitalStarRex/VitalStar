# VitalStar Games — Cloudflare Durable Objects migration

This folder adds the first Cloudflare multiplayer backend while retaining Firebase
Authentication and Firestore.

## Current migration status

- [x] Add a Cloudflare Worker entry point.
- [x] Add a SQLite-backed Durable Object, one instance per `game:room`.
- [x] Authenticate WebSocket sessions with Firebase ID tokens.
- [x] Add room join/leave, ready state, player-state messages and room chat.
- [x] Add a browser client SDK at `../cloudflare-realtime.js`.
- [ ] Port each game's existing Firebase Realtime Database paths and listeners.
- [ ] Port lobby discovery/public lobby chat and leaderboard writes.
- [ ] Test reconnect, room cleanup, multi-device matches and deployment.
- [ ] Remove Firebase Realtime Database scripts/config only after all tests pass.

**Important:** The existing game pages are deliberately still using their current
Realtime Database code. They have not yet been switched over. The existing pages
have game-specific room structures, query/listener behavior, disconnect handlers,
transactions, lobby chat and leaderboard logic. Replacing those scripts before
porting each flow would break online play. This backend is the safe first migration
step, not a claim that all eight games are already migrated.

## Deploy

1. Create a Cloudflare account and install Node.js on your computer.
2. Open this `cloudflare-worker` folder in a terminal.
3. Run `npm install`.
4. Run `npx wrangler login`.
5. Run `npm run dev` to test locally.
6. Run `npm run deploy` when ready.
7. Copy the deployed Worker URL, for example `https://vitalstar-games-realtime.<your-subdomain>.workers.dev`.

The Worker uses the Firebase project ID `vitalstargames`, taken from the
project's existing `firebase.js`. If the Firebase project ID changes, update
`FIREBASE_PROJECT_ID` in `src/index.js`.

## Browser client

Load `cloudflare-realtime.js` after Firebase Auth has been initialized. Then:

```js
const connection = await VitalStarRealtime.connect({
  endpoint: "https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev",
  game: "star-tank",
  room: roomCode,
  user: firebase.auth().currentUser,
  name: playerName
});

connection.on("room:state", ({ state }) => {
  console.log(state.players, state.chat);
});

connection.on("player:state", (message) => {
  // Update the remote player's visual state.
});

connection.on("chat:message", ({ item }) => {
  // Display the new room chat message.
});

connection.publishPlayerState({ x: 10, y: 20, direction: 1 });
connection.sendChat("Hello!");
connection.setReady(true);

// When leaving:
connection.leave();
```

Use Firebase Auth's current signed-in user. Never send a UID supplied by the
browser as proof of identity; the Worker derives the UID from the verified ID
token.

## Protocol currently implemented

Client to server:
- `auth` — first message, contains a Firebase ID token.
- `join`
- `ready` — `{ ready: true | false }`
- `player:state` — `{ state: object }`
- `chat:send` — `{ message: string }`
- `room:state`
- `leave`

Server to client:
- `authenticated`
- `room:state`
- `player:joined`
- `player:left`
- `player:ready`
- `player:state`
- `chat:message`
- `error`

The current starter limits a room to eight players, chat messages to 180
characters, and player state payloads to 4 KB. Adapt those limits to each
game's actual rules during the game-by-game port.

## Important production work still required

The starter establishes authenticated room transport. It does not yet implement
each game's authoritative game rules, public room directory, public lobby chat,
leaderboards, anti-cheat validation, match result persistence, or reconnect
grace periods. Those need to be ported from the existing game behavior and
tested before the old Realtime Database dependency is removed.
