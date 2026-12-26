/**
 * Regression: disconnected ("ghost") players must not lock real guests out.
 *   npm test
 *
 * Reported: when inviting others to a squad, guests get "restricted" and cannot
 * get on. Cause: room capacity was checked against room.players.size, which
 * includes players whose phone disconnected and who are never removed. Every
 * app-switch, page reload, or link opened in a second browser (for example
 * WhatsApp's in-app browser, then Chrome) left one permanent ghost behind, so
 * a squad filled up (8) and a couple filled up (2) with people who were gone.
 */
import { GameEngine } from '../src/server/gameEngine.ts';
import { AVATAR_OPTIONS } from '../src/shared/types.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; console.log('  ok:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function section(name: string) { console.log(`\n# ${name}`); }

/** Minimal stand-in for a ws WebSocket: records what the server sends it. */
function fakeSocket() {
  const sock: any = {
    OPEN: 1,
    readyState: 1,
    sent: [] as any[],
    send(raw: string) { this.sent.push(JSON.parse(raw)); },
  };
  return sock;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const engine: any = new GameEngine();
  const sendMsg = (ws: any, code: string, msg: Record<string, unknown>) =>
    engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, ...msg }));

  const makeRoom = (mode: string) => {
    const r = engine.createRoom({ mode, occasion: 'squad', energy: 'lit', languageMix: 'english', totalRounds: 5 });
    return { code: r.code as string, secret: r.hostSecret as string };
  };

  /** Join with a brand-new socket (no saved session), like a fresh browser. */
  const join = (code: string, name: string) => {
    const ws = fakeSocket();
    sendMsg(ws, code, { type: 'player:join', name });
    const assigned = ws.sent.find((m: any) => m.type === 'player:assigned');
    const error = ws.sent.find((m: any) => m.type === 'error');
    return { ws, assigned, error };
  };
  const playerCount = (code: string) => engine.getRoomSummary(code).playerCount as number;

  section('1. squad: ghosts from disconnected phones do not fill the room');
  {
    const { code } = makeRoom('squad');
    for (let i = 0; i < 8; i++) {
      const j = join(code, `Ghost${i}`);
      ok(!!j.assigned, `ghost ${i} joins`);
      engine.handleSocketClose(j.ws); // phone switched app / reloaded / opened elsewhere
    }
    const fresh = join(code, 'RealGuest');
    ok(!!fresh.assigned && !fresh.error, 'a real guest can still join after 8 disconnects');
    ok(!/full/i.test(fresh.error?.message ?? ''), 'no "Room is full" for a room with zero connected players');
  }

  section('2. squad: a genuinely full room (8 connected) still refuses a 9th');
  {
    const { code } = makeRoom('squad');
    const socks = [];
    for (let i = 0; i < 8; i++) { const j = join(code, `P${i}`); socks.push(j.ws); ok(!!j.assigned, `player ${i} joins`); }
    const ninth = join(code, 'Ninth');
    ok(!ninth.assigned && /full/i.test(ninth.error?.message ?? ''), 'the 9th connected player is refused with "Room is full"');
  }

  section('3. couples: one real player + one ghost leaves room for the partner');
  {
    const { code } = makeRoom('couples');
    const first = join(code, 'Asha');
    const ghost = join(code, 'AshaAgain'); // same person, second browser
    engine.handleSocketClose(ghost.ws);
    const partner = join(code, 'Brian');
    ok(!!first.assigned && !!partner.assigned && !partner.error, 'partner can join alongside one real player and one ghost');
    const third = join(code, 'Chris');
    ok(!third.assigned && /full/i.test(third.error?.message ?? ''), 'a third connected player is still refused in couples mode');
  }

  section('4. big room: ghosts do not push new guests to audience');
  {
    const { code } = makeRoom('big_room');
    for (let i = 0; i < 8; i++) engine.handleSocketClose(join(code, `S${i}`).ws);
    const fresh = join(code, 'Newcomer');
    const me = engine.rooms.get(code).players.get(fresh.assigned.playerId);
    ok(me && me.isAudience !== true, 'a new guest joins the stage, not the audience, when the stage is empty');
  }

  section('5. lobby ghosts are removed after a grace period');
  {
    engine.lobbyGhostGraceMs = 80;
    const { code } = makeRoom('squad');
    const stays = join(code, 'Stays');
    const leaves = join(code, 'Leaves');
    engine.handleSocketClose(leaves.ws);
    ok(playerCount(code) === 2, 'right after disconnecting the ghost is still listed (a brief drop is forgiven)');
    await sleep(160);
    ok(playerCount(code) === 1, 'after the grace period the lobby ghost is removed from the roster');
    ok(engine.rooms.get(code).players.has(stays.assigned.playerId), 'the connected player is untouched');
  }

  section('6. reconnecting within the grace period keeps the same player');
  {
    engine.lobbyGhostGraceMs = 120;
    const { code } = makeRoom('squad');
    const a = join(code, 'Wanjiku');
    engine.handleSocketClose(a.ws);
    const back = fakeSocket();
    sendMsg(back, code, {
      type: 'player:join', name: 'Wanjiku',
      playerId: a.assigned.playerId, reconnectToken: a.assigned.reconnectToken,
    });
    const again = back.sent.find((m: any) => m.type === 'player:assigned');
    ok(again && again.playerId === a.assigned.playerId, 'verified reconnect returns the SAME player id');
    await sleep(250);
    ok(playerCount(code) === 1, 'a reconnected player is not pruned by the earlier disconnect timer');
  }

  section('7. a stale timer must not prune a player who dropped again later');
  {
    engine.lobbyGhostGraceMs = 200;
    const { code } = makeRoom('squad');
    const a = join(code, 'Otieno');
    engine.handleSocketClose(a.ws);          // t=0, would prune at t=200
    await sleep(120);
    const back = fakeSocket();
    sendMsg(back, code, { type: 'player:join', name: 'Otieno', playerId: a.assigned.playerId, reconnectToken: a.assigned.reconnectToken });
    engine.handleSocketClose(back);           // t=120, should prune at t=320
    await sleep(120);                         // t=240: first timer fired, second not yet due
    ok(playerCount(code) === 1, 'dropping again restarts the grace period (not removed early)');
  }

  section('8. ghosts are kept once the game has started (scores must survive)');
  {
    engine.lobbyGhostGraceMs = 60;
    const { code, secret } = makeRoom('squad');
    const a = join(code, 'Amina');
    const b = join(code, 'Kamau');
    sendMsg(fakeSocket(), code, { type: 'host:start_game', hostSecret: secret });
    ok(engine.rooms.get(code).phase !== 'LOBBY', 'game started');
    engine.handleSocketClose(b.ws);
    await sleep(160);
    ok(engine.rooms.get(code).players.has(b.assigned.playerId), 'a mid-game disconnect keeps the player (their score is preserved)');
    ok(engine.rooms.get(code).players.has(a.assigned.playerId), 'the other player is untouched');
  }

  section('9. starting the game removes players who have already dropped');
  {
    engine.lobbyGhostGraceMs = 60_000; // long: prove START removes them, not the timer
    const { code, secret } = makeRoom('squad');
    const stays1 = join(code, 'Wanjiku');
    const stays2 = join(code, 'Otieno');
    const dropped = join(code, 'Zawadi');
    engine.handleSocketClose(dropped.ws);
    ok(playerCount(code) === 3, 'before start the dropped guest is still listed (grace period)');
    sendMsg(fakeSocket(), code, { type: 'host:start_game', hostSecret: secret });
    const room = engine.rooms.get(code);
    ok(room.phase !== 'LOBBY', 'game started');
    ok(!room.players.has(dropped.assigned.playerId), 'the dropped guest is not carried into the game');
    ok(room.players.has(stays1.assigned.playerId) && room.players.has(stays2.assigned.playerId),
      'connected players are all kept');
    ok(playerCount(code) === 2, 'roster for the game is exactly the connected players');
  }

  section('10. starting with nobody connected is refused and removes nobody');
  {
    engine.lobbyGhostGraceMs = 60_000;
    const { code, secret } = makeRoom('squad');
    const only = join(code, 'Amina');
    engine.handleSocketClose(only.ws);
    const host = fakeSocket();
    sendMsg(host, code, { type: 'host:start_game', hostSecret: secret });
    ok(engine.rooms.get(code).phase === 'LOBBY', 'game does not start with zero connected players');
    ok(host.sent.some((m: any) => m.type === 'error'), 'host is told why');
    ok(engine.rooms.get(code).players.has(only.assigned.playerId), 'the dropped player keeps their seat so they can still return');
  }

  section('11. players who choose no emblem get different ones');
  {
    const { code } = makeRoom('squad');
    const chose = fakeSocket();
    sendMsg(chose, code, { type: 'player:join', name: 'Wanjiku', avatarId: AVATAR_OPTIONS[1].id });
    for (let i = 1; i < AVATAR_OPTIONS.length; i++) {
      sendMsg(fakeSocket(), code, { type: 'player:join', name: `Guest ${i}` });
    }
    const players: any[] = Array.from(engine.rooms.get(code).players.values());
    ok(players[0].avatarId === AVATAR_OPTIONS[1].id, 'a chosen emblem is kept');
    ok(players.length === 8 && new Set(players.map((p) => p.avatarId)).size === 8, 'eight players have eight different emblems');
  }

  console.log(`\nJOIN CAPACITY: ${passed} passed, ${failed} failed`);
  if (failed) process.exit(1);
  console.log('ALL GREEN');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
