# Touch Grass

The Kenyan quiz and party game, played on a shared screen or only on phones. One TV or laptop hosts, or the host plays along on their own phone; everyone joins with a 4-letter room code, a QR code or a link. Rounds cover Kitendawili riddles, Sheng bluffing, KCPE nostalgia, matatu and market trivia, music, the 47 counties, and icebreakers, in Sheng, Swahili and English.

### How icebreakers are won

You score by matching the room, never by being popular. The rule is shown on the TV and on every phone before anybody chooses, and lives in `src/shared/icebreakerRules.ts`.

| Icebreaker | Who scores |
| --- | --- |
| Most likely to | Players who named the room's top pick (at least two votes). You cannot name yourself, unless only two are playing. |
| Would you rather | The bigger side. An even split pays everyone 50. |
| Couple match | Both players if they pick the same. Different answers pay 50 each. |
| Dares | One named player performs and the others judge. At least half must say yes. Passing costs nothing. |

### Una Uhakika? (the twist round)

"Are you sure?" takes questions every Kenyan thinks they already know and adds a catch, so players learn something at the reveal. It has three kinds of question:

| Kind | How it plays |
|---|---|
| Trap | A normal four-option question where the obvious answer is wrong. |
| Myth or Fact | Players vote Kweli (fact) or Uongo (myth) on a popular belief. |
| Closest Guess | Players type a number on their phone. The nearest guess wins full points, and near misses earn partial points. |

Every reveal ends with an "Ulijua?" (did you know?) note. The questions live in `src/shared/twistDeck.ts`, and the scoring rules in `src/shared/twistScoring.ts`. All questions are marked `reviewed: false` until someone has checked the facts against a source. Lite pass-and-play has no number box, so Closest Guess questions fall back to four options there.

### Difficulty

The host picks Easy, Mixed or Hard, separately from the mood (Relaxed, Lively, No limits). Easy leaves out hard questions, Hard leaves out easy ones while harder ones remain, and Mixed starts gently and climbs. The harder questions live in `src/shared/hardDeck.ts`; `test/difficulty.test.ts` checks the setting and catches new questions that give away their own answer.

### Quiz duel

One friend picks categories and a length (7, 12 or 20 questions) and gets a six-number code and a link. When the other joins with either, both phones get the same question at the same moment, with 20 seconds to answer. The server deals, keeps the clock and marks the answers (`src/server/duels.ts`); the rules both sides share are in `src/shared/duel.ts`. The deal avoids questions either phone has shown before. If somebody loses connection, the duel waits for them before the next question. Duels are held in memory, so restarting the server ends them. `test/duels.test.ts` covers all of this.

- **Duel hour:** every day from 9 to 10 PM Kenyan time, everybody looking for a stranger is asked to come at once (`src/shared/duelHour.ts`). It is kept in UTC, so it is the same moment in every time zone. It changes no rules: "Anyone online" works all day. `/9pm` opens it, "Remind me" adds a daily event to the player's own calendar (Google Calendar, or `/api/duel-hour.ics` on an iPhone), and "Invite others" writes a WhatsApp message.
- **Playing a friend again:** once two phones have duelled, each remembers the other's name and animal in its own storage, with a shared id worked out from both phones' secret keys. Both phones see "Here now" while the other has the game open and is not playing (`src/lib/duelFriends.tsx`, pages in `FREE_FOR_DUELS` in `src/App.tsx`), unless either has turned it off or removed the other. "Invite" shows a card over whatever page the friend has open, with Play and Not now. There are no notifications to closed phones, and the server forgets a phone as soon as it leaves.
- **Strangers:** "Anyone online" matches two waiting phones at once, for seven mixed questions without 18+ ones. They see an animal and a name from our own list (`src/lib/nicknameGenerator.ts`), never anything typed, and there is no chat. Whoever leaves and is not back in 20 seconds loses.
- **Nobody waiting:** the page says so and offers the computer, which is always named as the computer. While somebody plays it, they are told when a real person starts looking.

### Group boards and Ranked nights

A group (`/groups/<id>`) is a name and its results; who is in it is never saved. Whoever starts one gets a private key in that browser, which is the only way to start its Ranked nights or delete it. A Ranked night is one question from each category in `RANKED_FORMATS`, never fitted to the room. Its points are the share of right answers from everyone present, and the best three nights of a month are added up. The first complete game of an evening counts, with at least three players. A group joins the public board only after its name is approved under Groups on the admin page. Each month is a season: the group on top of the public board when the month ends (05:00 on the 1st, Kenyan time) is fixed as its champion in the `group_seasons` collection, which holds ids and points but no names. The Hall of Fame shows champions that are still on the public board. A group with at least three nights in a year gets a recap with a picture to share; in January it shows the year before. Records are in the `groups` collection, nights are deleted after 400 days and quiet groups after 90 days, except champions on the public board. The rules are in `src/shared/groups.ts` and `src/server/groups.ts`, and `test/groups.test.ts` covers them.

The weekly board on the daily quiz is for single players who are 18 or over. A player is a nickname, a private key held by the browser and points for each day, all deleted when the week closes (Sunday midnight in Kenya). The server marks the answers; the best five days count. Nicknames the game gives out, rude ones and look-alikes of taken ones are refused, three reports hide one, and the Players tab on the admin page takes one down. One list splits into leagues at 60 players. The rules are in `src/shared/weekly.ts` and `src/server/weeklyPlayers.ts`, and `test/weekly.test.ts` covers them.

### How the game learns

It works like chess ratings, with the room playing against the question. A question that rooms keep missing gets tougher; a room that does better than expected gets harder questions. The sums are in `src/shared/questionRating.ts`.

- **During a game**, the next question is swapped for one in the same category that suits the room, if the planned one does not. One round in five is left alone, so there are surprises. If somebody has missed three in a row, the next question is easier.
- **Between games**, each question's totals are saved in the `question_totals` collection (answers, right answers, passes and games). After 30 answers, the learned difficulty replaces the mark its writer gave it. The host's Easy setting still never deals a question written as hard.
- **No player is ever rated or saved.** The room's level is forgotten when the game ends.
- **Not rated:** icebreakers, Closest Guess, AI rounds and the host's own questions. The daily quiz and friend duels do not use ratings, because everyone must get the same questions.
- **Repeats:** every device remembers the questions it has shown, in that browser. When a phone joins a room it sends its list, so a new game skips what anyone present has seen, whoever is hosting. The server keeps the lists without names and forgets them with the room. A question comes back only when nothing new is left in its category. `src/shared/repeats.ts` holds the rules, and a list of question pairs that ask the same thing in two categories: add to it when you find another. `test/repeats.test.ts` and `test/events.test.ts` check this.
- **Lite pass-and-play** gets the fairer dealing but does not adapt or send totals, because it works without a connection.

On the admin page, **Question Check** lists questions that fewer people get right than blind guessing would give. The answer may be wrong, or it may be a good trick. "Answer is right" takes it off the list; "I corrected it" starts its count again.

### Events and categories

"Host a game" opens the list of ready-made games (Family gathering, Pub quiz and so on), which ends with "Choose your own". The next screen switches categories on or off and sets the length, difficulty and language; "Get the room code" opens the room. Pressing a category on the home page starts the same screen with only that one chosen. The rows of categories are in `src/shared/categoryGroups.ts`. A round is one question; the standard game has 12, and a host can pick 7, 12, 15, 20, 30 or 50. The Marathon plays 50 questions from every category. Every chosen category gets a round, and the rest go where the most questions are still new to that screen. **Change the game** in the lobby and on the final screen picks another theme (one of the ready-made games), other categories or another length, from the TV or the phone in control (`src/components/ChangeGameDialog.tsx`). A theme also sets the difficulty and the mood. Scores are kept or cleared separately. Date night is only offered to two players, and a Ranked night cannot be changed.

A host can also write their own questions. "Add your own questions" on that screen shows a QR code; the phone that scans it opens `/write/<id>`, where the questions are written and sent to the TV. They are always all played, and the chosen categories fill the remaining rounds. Up to 12 questions, each with one to three wrong answers. They belong to that event only: they are saved with it, and never join the game's own questions. The rules are in `src/shared/ownQuestions.ts`, and `test/ownQuestions.test.ts` checks them.

An event can be saved to use again. It stays on that device, or with the host's account when they are signed in and the database is connected (`FIREBASE_SERVICE_ACCOUNT_JSON`).

To change what a ready-made event contains, edit `EVENT_TEMPLATES` in `src/shared/events.ts`. A new round appears on the category screen by itself, in a row called "More" until it is given a group. `test/events.test.ts` checks that every event can fill its game.

### Running the pub cup from the moderator's phone

The pub cup (`/brackets`) runs on one screen, and a phone is optional. "Moderator's phone" shows a QR code. The phone that scans it opens `/moderate/<id>` and shows a two-digit number; it gets control only when somebody picks that number on the TV, so a player who scans the code gets nothing. The TV then shows the crowd the question, score, bracket or standings, while the phone holds the private answer and every control.

The TV owns the cup. The phone sends requests and the server only passes them on (`src/shared/cupLink.ts`, `src/server/cupLinks.ts`, `src/lib/cupSocket.ts`). If the phone is lost, the score stays and the remote takes over with one press. Phone control needs the internet on both devices and WebSockets on the server at `/ws/cup`; without them the cup still runs from the TV. `test/cupLinks.test.ts` checks who gets control and what survives a lost connection.

### Close choices, bluffing, puzzles and music history

Wrong answers should make people argue. County questions offer neighbouring counties, listed in `src/shared/countyChoices.ts`; where a neighbour would also be right, the choices there are picked by hand. `test/choices.test.ts` checks this.

| Round | File | What it is |
| --- | --- | --- |
| Kenyan Music History | `src/shared/musicHistoryDeck.ts` | The people and stories behind the songs, from taarab and mugithi to benga and genge. |
| Where We Come From | `src/shared/rootsDeck.ts` | How the languages, communities and names of East Africa began. Origin stories are told as tradition, not as proven history. |
| Made in Africa | `src/shared/madeInAfricaDeck.ts` | The companies behind Kenyan, East African and other African brands: where they come from, who started them and what the name means. Old adverts and billboards are not in this round. |
| East African stories | `src/shared/deepCutsDeck.ts` | True stories spread over the other rounds and tagged funny, surprising, moving or proud. Games of five rounds or more include one that is moving or proud and one that is funny. |
| More riddles and proverbs | `src/shared/riddlesDeck.ts` | Kiswahili riddles, and riddles and proverbs from the Kikuyu, Kamba, Maasai, Luo, Meru and Somali. |
| More slang | `src/shared/slangDeck.ts` | New and old Sheng. Only easy and medium slang is dealt, so do not mark a card `ngumu`. |
| County stories | `src/shared/countyStoriesDeck.ts` | What happened in a county and why, instead of "which county?". |
| Everyday Kenya | `src/shared/everydayDeck.ts` | More for the road, food, school, bluffing, names, puzzle and sports rounds, one list for each. |
| Work It Out | `src/shared/thinkingDeck.ts` | Short puzzles where the first answer is usually wrong. The reveal shows the reasoning. |
| Fool Your Friends | `src/shared/bluffFactsDeck.ts` | True stories that sound made up. With three or more players, everyone writes a fake answer first. |
| Football | `src/shared/footballDeck.ts` | Harambee Stars and Kenyan clubs, African football, the big leagues and the World Cup. |
| Movies & Series | `src/shared/moviesDeck.ts` | Kenyan and African films, streaming series, superheroes and anime. |
| Pop Culture | `src/shared/popCultureDeck.ts` | Gengetone, arbantone, Afrobeats, amapiano, music stars and fashion. |
| Online & Gaming | `src/shared/onlineDeck.ts` | Memes, sayings, apps and video games. |

The last four are for a younger crowd, and "Gen Z night" plays them together. Ask about things that have already happened and give the year; avoid "who holds the record?" or "who plays for?", because the answer changes. A question whose source is written as `{ lookUp: ... }` stays out of the game until somebody has read that page and confirmed the fact; then replace it with the plain address.

The three "more" and "stories" files for riddles, slang and counties join the packs those rounds already have. The East African stories are spread over other rounds; every other round above has its own pack. To add a question, copy one in the file and put the right answer first; the game shuffles them. New questions stay `reviewed: false` until someone checks them.

### Guess the Reference (cartoons and adverts)

Each question is a written clue beside a real photograph, for example pineapples and "He lives inside one of these, at the bottom of the sea." Characters and adverts belong to their companies, so the photo never shows one: it shows an ordinary thing that points to the answer. There are 60 questions, enough for five full games of 12 before one repeats. They live in `src/shared/referenceDeck.ts` and photos in `public/pictures`.

### Photographs and credits

Round pictures, player animals and photo clues are real photographs under open licences. The licences require a credit, so every photo must have its title, photographer and source in `src/shared/gamePhotos.ts` or `src/shared/referenceDeck.ts`. The Photo Credits page (`/credits`) is built from those lists.

### Using a TV remote

The arrows jump the highlight from button to button and OK presses it. On a
dropdown, press OK, change the choice with the arrows, then press OK again.

Some TV browsers draw their own pointer, and a web page cannot turn that off.
There OK presses the next step (Start game, Show answer, Next) wherever the
pointer was left. To press something else, move the pointer onto or beside it.
If a TV is not recognised, open the site once with `?tv=1`
at the end of the address (`?tv=0` turns it off).

A new screen must mark its next step with `data-tv-primary`. Leave the mark off
anything that wipes results, such as a cup's rematch.

### Another game in the same room

The final screen asks whether to carry on with the scores or start from zero.
OK on the remote carries on, because that can still be undone before the next
game with **Start from zero**; wiping the points always takes its own press.
Points add up from game to game, while awards and streaks are for one game only.
Somebody new starts at zero. A player whose phone drops out between games keeps
their points; one who presses Leave does not. A Ranked night always starts from
zero, and the server enforces it. A pub cup is a knockout, so a rematch is a new
cup. Rooms and scores are held in memory, so restarting or redeploying the
server ends every room. The TV and the phones then say **This room has ended** and
show the last scores. `test/playAgain.test.ts` covers this.

### Running the game from a phone

Some TV browsers send nothing at all while their cursor moves, so the remote stays
slow there. Once the room is open, the remote is not needed: the first player to
join gets the buttons to start, pause, show answers and go on. Under **Run by
phone** on the TV the host can choose another player, or nobody. At a pub quiz
nobody gets the buttons until the host chooses, because strangers may join first.
If that phone drops out, the other players are offered the controls.

### Playing without a TV

"Host a game" first asks where people are playing. **On our phones** makes a room with
no shared screen: the host joins as the first player and has the controls. Two people
choose Couples or Quiz in the waiting room; with a third the chosen game is played. A
quiz for two leaves out "most likely to" and dares, which need a group. The host's place
is kept while they send the link, and they can take the controls back after a dropout.
After each question every phone shows who wrote which fake answer, who chose it and who
scored. The rules are in `src/server/gameEngine.ts` (look for `onPhones`), and
`test/onPhones.test.ts` checks them.

## Keeping questions hidden

Players meet a question only when a game asks it, and see its answer only once it is revealed. All questions stay on the server: no file that holds them may be imported by the app. `test/hiddenQuestions.test.ts` follows every import from `src/main.tsx` and fails if one does; it also plays every question through a room and reads what is sent.

- **The daily quiz** arrives one question at a time from `POST /api/daily`, and each answer after the choice. It needs internet. A refresh carries on where the player was. Each day asks 6 hard and 4 very hard questions, hardest last, about a month before any comes back (`src/server/dailyQuiz.ts`). `src/server/dailyPicks.ts` says which questions are left out, which count as very hard, and which must not share a day. Changing the questions or these lists changes the quiz from the moment it is deployed, and days already played this week then no longer match, so deploy such a change just after midnight on a Monday, Kenyan time, or give it a start date like `HARD_QUIZ_FROM`.
- **Games on one device** ask `POST /api/deal` for one game's questions, scrambled (`src/shared/sealed.ts`).
- **An installed game** keeps a small scrambled set for playing without internet, renewed every three days. Scrambling stops a curious player, not a determined programmer.
- **A question shown in a picture or an example** on a public page must be taken out of its deck.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint       # type-check
```

## Deploy (any host that builds from a Git repo)

This is a long-running Node server with WebSockets, not a static site.

| Setting | Value |
|---|---|
| Node version | 22 or newer |
| Install and build command | `npm install && npm run build` |
| Start command | `npm start` |
| Port | The server reads `PORT` (default 3000) |
| Instances | Exactly 1 (game rooms are held in server memory) |
| WebSockets | Must be enabled; the game uses the `/ws` path |
| Health check path | `/api/health` |
| HTTPS | Required for phones |

### Being found by search engines and AI assistants

AI assistants, and some search engines, read a page without running it. So the server writes each public page's title, description, address and words into the HTML it sends.

- **Public pages** are listed in `src/shared/pages.ts`, with the title and description each shows in search results. Add a new page there and it joins `/sitemap.xml` by itself. Every other address (rooms, duels, question sheets, admin) is marked `noindex`.
- **"How it works"** (`/about`) and `/llms.txt` take their facts from `src/shared/aboutGame.ts`. Correct that file when player limits, languages or prices change.
- **The game's name** comes from `src/shared/brand.ts`. The web address comes from `APP_URL`; if the address changes, the old one should redirect to the new one.

`test/findable.test.ts` checks all of this.

### Deploy with Docker (Coolify, Murzak, or any container host)

The repository includes a `Dockerfile`, so a host can build from it instead of guessing
the build steps (useful because Nixpacks is no longer actively developed).

- In Coolify, choose the **Dockerfile** build pack. Set the port to `3000` and add the
  `ADMIN_PASSWORD` variable.
- To try it by hand: `docker build -t touch-grass .` then
  `docker run -p 3000:3000 -e ADMIN_PASSWORD=choose-a-password touch-grass`.
- The image runs as an unprivileged user and reports health through `/api/health`.
- The image includes `curl`, because Coolify's own health check needs it. If a log says "New container is not
  healthy, rolling back to the old container", the old version is still live: read the lines above it for the reason.
- Run exactly one container. Game rooms are held in memory.

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `ADMIN_PASSWORD` | Yes | Enables the `/admin` moderation console. Use a strong value. |
| `GEMINI_API_KEY` | No | Powers the optional AI custom round feature. |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | No | Persists community riddles and reports. Without it they are lost on restart. |
| `APP_URL` | No | Public address of the site, for example `https://play.example.com`. A value that is not a web address is ignored. |

Set secrets in the host's dashboard, never in the repository. See `.env.example`.

### Test and live side by side

Create two apps from the same repo: a test app that follows a feature branch, and a live app that follows `main`. Rooms are in memory, so the two never interfere.

### Check that the game server is really running

If the live site shows the home page but "Host Shared Screen" says it could not reach the game server, the host is serving only the static files and not running `npm start` (on Coolify, make sure the application is not set to "Static Site").

1. Open `https://YOUR-SITE/api/health` in a browser. You should see a short piece of data, not the home page.
2. Open `https://YOUR-SITE/api/community-riddles`. You should see a list of riddles as plain data.
3. Host a room on a laptop and join it from two phones on mobile data. This also proves the WebSocket connection gets through.

Any unknown `/api/...` address now answers with a JSON "Not found" error, and any unknown page address shows a "Page not found" screen, so a wrong address can no longer be mistaken for a working one.

### Corrected questions and the database

When `FIREBASE_SERVICE_ACCOUNT_JSON` is set, the first start copies the bundled County Clash questions into the database. On later starts the server now merges the two: the wording in this repository wins (so corrections go live), while the database keeps the admin's review status. A question whose wording changed returns to "not reviewed".
