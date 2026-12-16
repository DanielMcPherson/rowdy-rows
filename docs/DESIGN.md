# Rowdy Rows — design notes (prototype, Dec 16 2026)

A two-player lane battle game. Each side builds an economy and defences in its home area and sends attackers down five rows to break into the other side's base. Two humans on one keyboard (or mouse/touch), two humans online in separate browsers, one human against the computer, or two computers.

## Rules

- **Board:** 5 rows × 15 columns. Columns 1–6 are the left player's home area, 7–9 are the middle no-man's land, 10–15 are the right player's home area.
- **Energy:** each side starts with 150. Everyone gets 18 every 4 seconds for free. The energy maker (Glow Kelp, Snowball Packer, …) costs 75 and pays out 25 about every 11 seconds. Each extra energy maker you own costs 50 more than the last, so a big economy is a real investment.
- **Breach bonus:** every point of damage your attackers do to the enemy base pays you 40 energy, so pressure keeps paying.
- **Pieces** (energy maker, blocker, shooter, close fighter, lobber, trap) go on an empty square in your own home area. Every card has a recharge time after you play it. Shooters take 4 seconds and close fighters 3 seconds to set up; while they set up they start at 40% health, grow to full and don't fight, so you can't drop a defender in front of an attacker at the last second.
- **Attackers** come out of your gate in the row you pick and walk toward the enemy base. They walk past your own pieces. When one meets an enemy piece or an enemy attacker coming the other way in the same row, it stops and fights, so attackers double as defence.
- **Base:** each base has 12 health. An attacker that walks off the far edge gets in and knocks off 1 (the heavy attacker knocks off 2). Empty a base to win.
- **Frenzy:** at 4½ minutes, attackers hit pieces twice as hard, move 25% faster, and each one that gets in counts double. This stops matches from stalling behind walls of defenders.
- **Time limit:** at 9 minutes, the side with more base health wins; if equal, the side that knocked out more enemies; otherwise a draw.

### Special abilities
- **Blocker:** lots of health, does nothing else.
- **Shooter:** fires down its row at attackers up to 7 squares ahead.
- **Close fighter:** hits any attacker right next to it.
- **Lobber:** lobs a splash shot that slows everything it hits to half speed for 3 seconds.
- **Trap:** takes 8 seconds to set, then blows up the first attacker to step on it (and anything close). Attackers can't see a set trap, so they don't stop for it.
- **Heavy attacker:** slow and very tough, hits pieces 1.5× as hard, and counts double when it gets in.
- **Ranged attacker:** stops about 4½ squares away and shoots.
- **Jumper:** leaps over the first piece that blocks it, once.
- **Bomber:** blows up on the first thing it meets, with splash damage.

## Themes and roster

Themes only change the art and names. Every theme uses the same numbers, so balance work applies to all four.

| Role | Cost | Tidepool Tussle | Snow Fort Showdown | Anthill Uprising | Tinker's Tussle |
|---|---|---|---|---|---|
| Makes energy | 75 | Glow Kelp | Snowball Packer | Aphid Ranch | Kettle Boiler |
| Blocker | 50 | Barnacle Rock | Snow Wall | Acorn Bunker | Anvil Block |
| Shooter | 100 | Pistol Shrimp | Snowball Slinger | Bombardier Beetle | Cork Cannon |
| Close fighter | 75 | Giant Clam | Broom Snowman | Mantis Sentry | Jack-in-the-Box |
| Lobs, slows | 150 | Ink Octopus | Slush Catapult | Spittlebug | Bellows Mortar |
| Trap | 25 | Sea Urchin | Ice Patch | Antlion Pit | Mousetrap |
| Fast attacker | 40 | Sand Crab | Sled Rider | Scout Ant | Wind-up Mouse |
| Attacker | 75 | Lobster Brawler | Puffy Coat Brawler | Soldier Ant | Tin Soldier |
| Heavy attacker | 200 | Hermit Hulk | Snow Golem | Rhino Beetle | Steam Tractor |
| Ranged attacker | 110 | Archerfish | Slingshot Kid | Stink Bug | Pop-gun Robot |
| Jumps a blocker | 100 | Flying Fish | Ski Jumper | Grasshopper | Pogo Bot |
| Blows up | 90 | Puffer Popper | Toboggan Crasher | Boomer Ant | Overwound Toy |

- **Tidepool Tussle:** Coral Crew vs Kelp Clan. Energy is shimmer; the base is the Grotto. Two reef colonies fight over a sunlit tide pool. Glow Kelp soaks up sunlight and puffs out shimmer.
- **Snow Fort Showdown:** Mitten Gang vs Scarf Squad. Energy is snowballs; the base is the Snow Fort. Snow day! Two neighbourhood crews defend their forts. Snowball Packers keep the crew stocked with snowballs.
- **Anthill Uprising:** Ember Colony vs Indigo Colony. Energy is honeydew; the base is the Anthill. Two backyard colonies clash across the flower bed. Ants keep herds of aphids that drip sweet honeydew.
- **Tinker's Tussle:** Brass Works vs Silver Works. Energy is steam; the base is the Toy Chest. Two toymakers set their wind-up armies loose across the workbench. Kettle Boilers build up steam to power every toy.

Full stats are in `src/sim.js` (`LB.CARDS`).

## Online play

- **Rooms:** one player makes a room and gets a 5-character code (no I, O, 0 or 1) and an invite link; the other joins. The room maker plays the left side and picks the theme.
- **No game server:** PeerJS's free public service introduces the two browsers, then they connect directly over WebRTC.
- **Lockstep:** both browsers run the same simulation. Each sends only its own moves, tagged with the tick they take effect on, 6 ticks (0.3 s) ahead. A tick runs once both sides' moves for it have arrived. The simulation only uses exact arithmetic, so every browser computes the same result; a checksum is compared every 40 ticks, and the game says so if they ever differ.
- **Same version:** both browsers must run the same build; if not, they're told to reload.
- **Pausing:** online, Esc opens a menu but the match keeps running. If nothing arrives from the other browser for a while, the game says so and offers to leave.
- **Limits:** some strict networks block direct browser links. A TURN relay service would fix that if it comes up.

## Phones

- Any screen whose short side is under 560 CSS pixels gets the phone layout: 1280 x 592 instead of 1280 x 720 (about the shape of a phone held sideways), with the board a little higher and, when one person is playing, one row of 12 bigger cards. Two players sharing a phone get two smaller trays.
- Held upright, the game shows a "turn your phone sideways" screen.
- Menus fit the shorter screen; the character gallery is drawn scaled down.
- Full screen button on Android; on iPhone, Add to Home Screen opens it full screen (a web manifest and icons are included).
- Sound can be switched off from the pause menu, since phones have no M key.

## Choices I made

- **Plain JavaScript and canvas, not Godot.** It runs on a Claude page with nothing to install, and the same rules file runs headless in Node for computer-vs-computer balance testing. The rules (`src/sim.js`) and computer player (`src/ai.js`) are kept separate from drawing, so porting the rules to Godot later is a straight translation.
- **Original themes and art.** All four themes are drawn from scratch as code (SVG), facing right, and flipped for the right-hand side. Nothing is copied from any existing game.
- **Attackers ignore your own pieces** and walk through them, so you can put defenders anywhere without blocking your own offence.
- **Units vs units:** opposing attackers in the same row stop and fight, as you suggested.
- **Rising energy-maker cost**, **frenzy**, **set-up time** and the **breach bonus** were added after balance testing (see below).
- **Name:** "Rowdy Rows" is a working title.

## Computer player

Five play styles: balanced (the normal opponent), turtle (heavy defence, late big pushes), rusher (attacks from the first second), greedy (builds lots of energy makers, only defends when attacked, then sends big waves) and sniper (ranged attackers). Three levels change how fast it reacts and how often it slips up. In the game: Easy and Normal play the balanced style. Hard picks rush, balanced or economy at random each match, so you can't beat it with one plan, and the game-over screen tells you which plan it used.

## Balance

`node tools/balance.js --games 20 --level hard` plays every style against every other on both sides (400 matches at hard level).

| Style | Win rate (now) | Before rebalance |
|---|---|---|
| Greedy (economy) | 67% | 88% |
| Rusher | 63% | 31% |
| Turtle | 44% | 73% |
| Balanced | 39% | 40% |
| Sniper (ranged) | 37% | 19% |

Median match is about 6 minutes; 376 of 400 end with a base broken, 24 on time, 1 draw. Energy makers get about a fifth of all energy spent; every card gets used.

The styles now form a loop rather than a ladder: rushing beats economy (25 to 15), economy beats balanced (28 to 12) and turtling (35 to 5), and turtling and balanced hold off ranged-heavy play. That's what I was aiming for: no single plan wins everything.

What changed it:
- **Set-up time on shooters and close fighters** was the big one. The economy bot used to win by placing cheap defenders just as attackers arrived. Now it has to defend ahead of time, which costs it tempo.
- **Breach bonus** (40 energy per point of base damage) makes early pressure pay for itself.
- **Pricier energy makers** (75, +50 each) with **more free income** (18 every 4 seconds) shrink the payoff from going all-in on economy.
- **Ranged attackers** got longer range (4½ squares), more health and a lower cost.
- The starting energy is very touchy: 150 gives rushing a fair chance, 175 or 200 swings it back to economy.

Ideas to try next, depending on how it plays for you: a slightly stronger balanced bot, and a cap on energy makers if economy still feels too strong against people.

## Art and animation

Each theme's characters are drawn as code (SVG) and pre-rendered. Pieces pop in when placed, show a set-up ring while they build, pulse when they make energy, and recoil when they shoot. Attackers waddle as they walk, lean into hits, get knocked back, and spin off the board when knocked out. Energy flies up to your counter when collected. Sound effects are synthesised in the browser; M mutes.

## Files

- `src/sim.js` rules and simulation; `src/ai.js` computer player
- `src/art.js` and `src/themes/*.js` artwork and names for each theme
- `src/render.js` board drawing and effects; `src/ui.js` screens, controls and match loop; `src/main.js` browser setup and sound
- `tools/build.py` bundles everything into `dist/index.html`
- `src/lockstep.js` keeps two online games in step; `src/net.js` connects the two browsers (PeerJS, in `vendor/`)
- `tools/nettest.js` checks two lockstep games stay matched under random lag
- `tools/balance.js` headless computer-vs-computer matches; `tools/shot.js` and `tools/sheet.js` render screenshots and character sheets (need `@napi-rs/canvas`)
