# Rowdy Rows

A two-player lane battle game: build energy makers and defenders in your home area, send attackers down five rows, and break into the other side's base. Play against the computer, against a friend on the same keyboard, against a friend online, or watch two computers play. Four original themes: tide pool, snow fort, anthill and toy workshop.

**Play:** https://danielmcpherson.github.io/rowdy-rows/

## Online play

Pick **Online** on the main menu. One player makes a room and sends the 5-letter code or the invite link; the other joins with it. The two browsers then talk directly (WebRTC). [PeerJS](https://peerjs.com/)'s free public server only introduces them, so there is no game server to run.

Both browsers run the same simulation in lockstep: each sends only its own moves, which take effect 0.3 seconds later in both games, and they compare a checksum every 2 seconds. Some strict networks block direct browser-to-browser links; a TURN relay would be the fix if that comes up.

## Building

`python3 tools/build.py` bundles `src/` into one page, `dist/index.html`. Pushing to `main` builds and publishes it to GitHub Pages (`.github/workflows/pages.yml`).

Tools (Node): `node tools/balance.js` plays computer-vs-computer matches for balance testing; `node tools/nettest.js` checks that two online games stay in step under random lag. Rules, roster and balance notes are in `docs/DESIGN.md`.

PeerJS is included in `vendor/` under its MIT license.
