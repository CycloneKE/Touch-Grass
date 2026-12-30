/**
 * Running the game from a player's phone: who gets control, and what it allows.
 *   npm test
 */
import { GameEngine } from '../src/server/gameEngine.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; console.log('  ok:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function section(name: string) { console.log(`\n# ${name}`); }

function fakeSocket() {
  return {
    OPEN: 1,
    readyState: 1,
    sent: [] as any[],
    send(raw: string) { this.sent.push(JSON.parse(raw)); },
  } as any;
}

const engine: any = new GameEngine();
const send = (ws: any, code: string, msg: Record<string, unknown>) =>
  engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, ...msg }));

function setup(mode = 'squad', occasion = 'squad') {
  const { code, hostSecret } = engine.createRoom({
    mode, occasion, energy: 'lit', languageMix: 'english', totalRounds: 5,
  });
  const tv = fakeSocket();
  send(tv, code, { type: 'host:attach', hostSecret });
  const state = () => tv.sent.filter((m: any) => m.type === 'room:state').at(-1).state;
  const join = (name: string) => {
    const ws = fakeSocket();
    send(ws, code, { type: 'player:join', name });
    const { playerId, reconnectToken } = ws.sent.find((m: any) => m.type === 'player:assigned');
    return { ws, id: playerId as string, token: reconnectToken as string };
  };
  type P = ReturnType<typeof join>;
  const control = (p: P, action: string, extra: Record<string, unknown> = {}) =>
    send(p.ws, code, {
      type: 'player:control', playerId: p.id, reconnectToken: p.token, action,
      phase: state().phase, roundIndex: state().roundIndex, ...extra,
    });
  const host = (type: string, extra: Record<string, unknown> = {}) =>
    send(tv, code, { type: `host:${type}`, hostSecret, ...extra });
  return { code, tv, state, join, control, host };
}

section('1. the first player in runs the game');
{
  const g = setup();
  ok(g.state().controllerId === null, 'an empty room has nobody in control');
  const asha = g.join('Asha');
  const brian = g.join('Brian');
  ok(g.state().controllerId === asha.id, 'the first player gets control');
  ok(!JSON.stringify(asha.ws.sent).includes('hostSecret'), 'the phone is never given the host secret');
  g.control(brian, 'start_game');
  ok(g.state().phase === 'LOBBY', 'another player cannot start the game');
  g.control(asha, 'update_config', { difficulty: 'hard', energy: 'savage', mode: 'couples' });
  ok(g.state().difficulty === 'hard', 'the phone can change the difficulty');
  ok(g.state().energy === 'lit' && g.state().mode === 'squad', 'but not the mood or the group');
  g.control(asha, 'start_game');
  ok(g.state().phase !== 'LOBBY', 'the phone in control starts the game');

  let steps = 0;
  const action: Record<string, string> = {
    TEGA_RITUAL: 'open_riddle', BLUFF_WRITE: 'skip_prompt', QUESTION_ACTIVE: 'skip_prompt',
    ROUND_REVEAL: 'next_step', SCOREBOARD: 'next_step',
  };
  while (g.state().phase !== 'GAME_OVER' && steps++ < 60) g.control(asha, action[g.state().phase]);
  ok(g.state().phase === 'GAME_OVER', 'a whole game is played from the phone');
  g.control(asha, 'play_again');
  ok(g.state().phase === 'LOBBY', 'and started over');
}

section('2. late and unknown presses do nothing');
{
  const g = setup();
  const asha = g.join('Asha');
  g.control(asha, 'start_game');
  while (g.state().phase !== 'ROUND_REVEAL') {
    g.control(asha, g.state().phase === 'TEGA_RITUAL' ? 'open_riddle' : 'skip_prompt');
  }
  g.control(asha, 'next_step', { phase: 'SCOREBOARD' });
  ok(g.state().phase === 'ROUND_REVEAL', 'a press meant for another screen is ignored');
  g.control(asha, 'attach');
  g.control(asha, 'assign_team');
  ok(g.state().phase === 'ROUND_REVEAL', 'actions outside the list are ignored');
}

section('3. passing control on');
{
  const g = setup();
  const asha = g.join('Asha');
  const brian = g.join('Brian');
  send(brian.ws, g.code, { type: 'player:take_control', playerId: brian.id, reconnectToken: brian.token });
  ok(g.state().controllerId === asha.id, 'control cannot be taken while its phone is here');
  g.control(asha, 'set_controller', { targetPlayerId: brian.id });
  ok(g.state().controllerId === brian.id, 'the phone in control can hand over');
  g.control(brian, 'start_game');
  engine.handleSocketClose(brian.ws);
  ok(g.state().controllerId === brian.id, 'a phone that drops out keeps its place at first');
  send(asha.ws, g.code, { type: 'player:take_control', playerId: asha.id, reconnectToken: asha.token });
  ok(g.state().controllerId === asha.id, 'and somebody else can then carry on');
  g.host('set_controller', { playerId: null });
  ok(g.state().controllerId === null, 'the host can turn phone control off');
  g.control(asha, 'next_step');
  g.join('Cate');
  ok(g.state().controllerId === null, 'and it stays off when more people join');
}

section('4. a pub quiz waits for the host to choose');
{
  const family = setup('big_room', 'family');
  const aunt = family.join('Aunt');
  ok(family.state().controllerId === aunt.id, 'a big family gathering does not have to');
  const g = setup('big_room', 'pub');
  g.join('Stranger');
  const mod = g.join('Moderator');
  ok(g.state().controllerId === null, 'the first stranger does not get control');
  send(mod.ws, g.code, { type: 'player:take_control', playerId: mod.id, reconnectToken: mod.token });
  ok(g.state().controllerId === null, 'nor can anyone take it');
  g.host('set_controller', { playerId: mod.id });
  ok(g.state().controllerId === mod.id, 'the host picks somebody');
}

section('5. questions shown lately are remembered for a start from the phone');
{
  const g = setup();
  g.host('remember', { recentIds: ['a', 'b', 7] });
  ok(JSON.stringify(engine.rooms.get(g.code).recentIds) === '["a","b"]', 'the screen passes on what it showed');
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
