# Raja Mantri Chor Sipahi

The chit game from childhood, on everyone’s own phone.

**Play it: https://raja-mantri-dun.vercel.app**

![Raja Mantri Chor Sipahi](screenshot.png)

## How to play

One person starts a game and sends the link to friends. Everyone gets a secret chit. The Raja and the Sipahi are known; the Sipahi has to work out who the Chor is while everyone else says they are innocent. Five rounds, four to six people. Computer players fill the empty seats, so you can try it alone.

## How it works

The rules are in `lib/game.js`. The server only sends each phone what that player is allowed to know, so nobody can look up the Chor. Rooms live in a small Turso database and are deleted after a day.

## Run it

Runs on Vercel with a Turso database. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`, then:

```
npm test
vercel dev
```
