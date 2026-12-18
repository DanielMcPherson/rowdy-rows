# Rowdy Rows

A two-player lane battle game: build energy makers and defenders in your home area, send attackers down five rows, and break into the other side's base. Play against the computer, against a friend on the same keyboard, against a friend online, or watch two computers play. Four original themes: tide pool, snow fort, anthill and toy workshop.

**Play:** https://danielmcpherson.github.io/rowdy-rows/

## On a phone

Hold the phone sideways. Phones get their own layout: a shorter screen with one big row of cards for you. On Android, the Full screen button on the main menu hides the browser bars. On iPhone, use Share, then Add to Home Screen, and open it from there to play full screen.

## Android app

`tools/android/build_apk.py` wraps the game in a small Android app (APK) that runs offline, locked sideways and full screen. It needs no Android SDK: the script writes the manifest, the icon's resource table and the app's code itself, then signs the APK.

```
python3 tools/build.py
python3 tools/android/build_apk.py --make-key KEY.pem --cert CERT.pem    # once; keep the key private
python3 tools/android/build_apk.py --key KEY.pem --cert CERT.pem          # writes dist/rowdy-rows.apk
```

Sign every build with the same key, or Android won't install the new copy over the old one. Online play works between the app and the web page as long as both come from the same version of the game; invite links from the app open the web page.

## Online play

Pick **Online** on the main menu. One player makes a room and sends the 5-letter code or the invite link; the other joins with it. The two browsers then talk directly (WebRTC). [PeerJS](https://peerjs.com/)'s free public server only introduces them, so there is no game server to run.

Both browsers run the same simulation in lockstep: each sends only its own moves, which take effect 0.3 seconds later in both games, and they compare a checksum every 2 seconds. Some strict networks block direct browser-to-browser links; a TURN relay would be the fix if that comes up.

## Building

`python3 tools/build.py` bundles `src/` into one page, `dist/index.html`. Pushing to `main` builds and publishes it to GitHub Pages (`.github/workflows/pages.yml`).

Tools (Node): `PHONE=1 node tools/shot.js` renders the phone layout; `node tools/icon.js` remakes the home-screen icons; `node tools/balance.js` plays computer-vs-computer matches for balance testing; `node tools/nettest.js` checks that two online games stay in step under random lag. Rules, roster and balance notes are in `docs/DESIGN.md`.

PeerJS is included in `vendor/` under its MIT license.
