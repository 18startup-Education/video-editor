# 18startup illustration library

Style bible: `assets/brand/motion graphics initial 20.png`. Brand colours only (`C` in Illustrations.tsx).
Every asset is a React SVG component in `Illustrations.tsx`, made of separate parts that draw on (outline) then fill.
Use from `edit.json` -> `whiteboards[].art` with `{kind, x, y, s, at, ...}`.

| kind | Component | Parts | Options | Used in |
|---|---|---|---|---|
| person | Person | body/shirt, collar, head, ears, hair, eyes (blink), brows, nose, mouth (talks), arm + hand | shirt orange / yellow / blazer; hair curly / long / white; glasses; pose talk / confused / idle; flip | Startup Manual: founder (talk, confused), investor, customer |
| laptop | Laptop | screen, base, AI sparkle, text lines | screen ai / lines | Startup Manual scene 1 |
| phone | Phone | body, speaker, check badge, tick, lines | blank (no check badge) | Startup Manual scene 1 |
| heart | HeartBubble | bubble, heart | - | Startup Manual scene 1 |
| speech | SpeechDots | bubble, 3 dots (middle orange) | pops in | Startup Manual scene 2 |
| thought | ThoughtScribble | cloud, scribble, 2 trailing dots | - | Startup Manual scene 2 |
| q | QMark | handwritten orange "?" | rot | Startup Manual scene 2 |
| road | Road | black edge, yellow surface, grey centre dashes | d (path), dur | Startup Manual scene 3 |
| flag | Flag | pole, orange pennant, ground tick | - | Startup Manual scene 3 |
| rocket | Rocket | body, orange nose, window, fins, yellow flame (hovers) | - | Startup Manual scene 3 |
| alarm | AlarmClock | body, 2 orange bells, hands, ticks, legs (rings briefly) | - | How to build a startup: day timeline, cab panel |
| cab | Cab | yellow body, orange roof sign, windows, wheels | - | day timeline, everyday problems |
| office | Office | tower, yellow window grid, orange door, ground | - | day timeline |
| meeting | Meeting | 3 heads + shirts, orange table, legs | - | day timeline |
| house | House | orange roof, walls, yellow door, window | - | day timeline |
| shoe | Shoe | white upper, orange stripe, black sole, laces, pain marks | pain (time the marks appear) | jogging example |
| shop | Shop | striped awning, wall, counter, stacked yellow boxes | - | everyday problems, shop owners |
| notebook | Notebook | page, spiral rings, grey ruled lines, orange margin, pencil | pencil | 24-hour exercise, your task |
| tick | Tick | one orange check stroke | - | ask yourself, 10 problems |
| cross | Cross | two orange strokes | - | no reply, searching for ideas |
| bulb | Bulb | yellow glass, filament, base, glow ticks | - | split-screen opener |
| tv | TV | antenna, set, yellow screen with tiny pitch scene, knobs, stand | - | inspiration everywhere |
| podium | Podium | orange front, top board, mic on stem (put a Person behind) | - | founders' speeches |
| newspaper | Newspaper | page, headline, yellow photo with rising arrow, text lines | - | business stories |

Diagram pieces (Whiteboard.tsx): nodes (boxes white / yellow / orange), arrows (ink / accent), texts (write-on, `swash` highlighter, underline), accents (3-tick bursts).

Text labels: `swash: true` + `swashColor: 'yellow' | 'orange'` (alternate for lists). Scenes: `fadeIn` / `fadeOut` in frames (0 = none). Split-screen opener: `splitIntro` in edit.json (`SplitTitle` in Whiteboard.tsx).

- **deck** (TestimonialArt.tsx, Ads / Pitch Building 3, Dec 2026): pitch deck - two slides stacked behind a front slide with a yellow title bar, orange bar chart, rising orange arrow and a small stand (local ~320 x 240).
- **videocall** (TestimonialArt.tsx, Ads / Pitch Building 3, Dec 2026): online group session - monitor with a video call: big yellow mentor tile (glasses, orange blazer, talking, pointing at a pitch slide), 2x3 participant grid popping in, LIVE tag, call controls, raised hand (local ~820 x 510).
- **stick** (StickArt.tsx, Ads / Perfect Product Building Trap, Dec 2026): black-and-white stick figure from the user's reference sheet - big round head, blinking oval eyes, brows, open-mouth smile that lip-syncs in `talk` windows, breathing bob, grey ground shadow, oval shoes. Poses explain (hand on hip + palm up), think (hand on chin, nods), aha (finger up), point, stop, scratch, shrug, carry, run; `mood` happy / calm / worried; `ticks` (3 motion lines); `bubble` {kind bulb / q / rupee / pain / heart / box, at, side} springs in. Local ~150 x 320, feet on y 0.
- **productbox** (StickArt.tsx): isometric product box, yellow top + orange ribbon + twinkling sparkles; `basic` = plain box with a 'v1' scribble (local ~200 x 200).
- **skateboard** (StickArt.tsx, Dec 2026): orange deck, trucks, two wheels (local ~220 x 66, deck top y 14 - a stick figure can stand on it). MVP stage 1.
- **bicycle** (StickArt.tsx, Dec 2026): two wheels, orange frame, seat, handlebar (local ~240 x 150). MVP stage 3. MVP row = skateboard -> scooter -> bicycle -> car.
- **robot** (TestimonialArt.tsx, Testimonials / Tushar, Dec 2026): AI agent - antenna with orange bulb, rounded head, dot eyes (blink every ~3 s), smile, yellow ear bolts, boxy body with orange chest light, mitten arms, orange energy ticks (local ~240 x 300).
- **memory** (TestimonialArt.tsx, Testimonials / Tushar, Dec 2026): memory store / database - three stacked discs (middle yellow), data lines, orange tick badge top right = "never forgets" (local ~220 x 270).
- **chick** (TestimonialArt.tsx, Testimonials / Tushar, Dec 2026): original "cute but strong" mascot - round yellow chick, feather tuft, shiny dot eyes, orange beak and feet, one wing flexing a bicep, energy ticks (local ~300 x 300). Stand-in for a named cartoon character.
- **gauge** (TestimonialArt.tsx, Ads / Fundability Check #1, Dec 2026): score dial / fundability meter - half-round dial with white, yellow and orange bands, a needle that swings from low into the orange zone (at+0.8 to at+1.7), orange energy ticks (local ~360 x 210).
