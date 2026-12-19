import assert from 'node:assert/strict';
import {
  advanceMatchResult,
  buildStandardSeedOrder,
  computeTournamentStandings,
  createBracketTournament,
  formatBracketShareText,
  getBracketPodium,
  getBracketProgress,
  getTotalRounds,
  reopenCompletedMatch,
  updateLiveMatchState,
} from '../src/shared/bracketEngine.ts';

// 1. Standard NCAA-style seed ordering
assert.deepEqual(buildStandardSeedOrder(4), [1, 4, 2, 3]);
assert.deepEqual(buildStandardSeedOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
assert.deepEqual(buildStandardSeedOrder(16), [
  1, 16, 8, 9, 4, 13, 5, 12, 2, 15, 7, 10, 3, 14, 6, 11,
]);

// 2. 6-team bracket automatically assigns 2 top-seed BYEs and advances #1 and #2 to semis
const sixNames = ['Simba', 'Twiga', 'Kifaru', 'Nyati', 'Chui', 'Ndovu'];
const sixTourney = createBracketTournament({
  title: 'Six Table Cup',
  teamNames: sixNames,
  teamCount: 6,
  seedingMode: 'seeded',
  packId: 'pub_night',
  questionsPerMatch: 3,
  includeThirdPlace: true,
});
assert.equal(sixTourney.bracketSlots, 8);
assert.equal(getTotalRounds(sixTourney.bracketSlots), 3);

const byeMatches = sixTourney.matches.filter((m) => m.status === 'bye');
assert.equal(byeMatches.length, 2, '6-team bracket must produce exactly 2 BYEs');

const semi0 = sixTourney.matches.find((m) => m.id === 'r1-0');
const semi1 = sixTourney.matches.find((m) => m.id === 'r1-1');
assert.equal(semi0?.teamA?.seed, 1, 'Seed #1 must auto-advance to Semifinal 1');
assert.equal(semi1?.teamA?.seed, 2, 'Seed #2 must auto-advance to Semifinal 2');

// Progress excludes BYEs from playableTotal (2 QF + 2 SF + 1 Final + 1 3rd-place = 6)
const initialProgress = getBracketProgress(sixTourney);
assert.equal(initialProgress.playableTotal, 6);
assert.equal(initialProgress.completedPlayable, 0);
assert.equal(initialProgress.readyCount, 2);

// 3. Full 4-team bracket live progression + 3rd-place playoff routing + podium
let t4 = createBracketTournament({
  title: 'Friday Pub Cup',
  teamNames: ['Alpha', 'Beta', 'Gamma', 'Delta'],
  teamCount: 4,
  seedingMode: 'seeded',
  packId: 'sports_classics',
  questionsPerMatch: 5,
  includeThirdPlace: true,
});

// Verify seeded R1 pairings: #1 Alpha vs #4 Delta, #2 Beta vs #3 Gamma
const r0m0 = t4.matches.find((m) => m.id === 'r0-0')!;
const r0m1 = t4.matches.find((m) => m.id === 'r0-1')!;
assert.equal(r0m0.teamA?.name, 'Alpha');
assert.equal(r0m0.teamB?.name, 'Delta');
assert.equal(r0m1.teamA?.name, 'Beta');
assert.equal(r0m1.teamB?.name, 'Gamma');

// Live score update marks match as 'live'
t4 = updateLiveMatchState(t4, 'r0-0', { scoreA: 2, scoreB: 1, currentQuestionIdx: 2 });
assert.equal(t4.matches.find((m) => m.id === 'r0-0')?.status, 'live');
assert.equal(t4.matches.find((m) => m.id === 'r0-0')?.scoreA, 2);

// Complete both semis (upset in semi 1: #4 Delta beats #1 Alpha)
t4 = advanceMatchResult(t4, 'r0-0', { winnerId: r0m0.teamB!.id, scoreA: 2, scoreB: 4 });
t4 = advanceMatchResult(t4, 'r0-1', { winnerId: r0m1.teamA!.id, scoreA: 3, scoreB: 1 });

// Grand final should be Delta vs Beta; 3rd-place should be Alpha vs Gamma
const grandFinal = t4.matches.find((m) => m.id === 'r1-0')!;
const thirdMatch = t4.matches.find((m) => m.id === 'third-place')!;
assert.equal(grandFinal.teamA?.name, 'Delta');
assert.equal(grandFinal.teamB?.name, 'Beta');
assert.equal(thirdMatch.teamA?.name, 'Alpha');
assert.equal(thirdMatch.teamB?.name, 'Gamma');

// Re-opening semi 1 while final & 3rd-place are still pending must succeed and clear downstream slots
const reopenOk = reopenCompletedMatch(t4, 'r0-0');
assert.equal(reopenOk.ok, true);
if (reopenOk.ok) {
  assert.equal(reopenOk.tournament.matches.find((m) => m.id === 'r1-0')?.teamA, null);
  assert.equal(reopenOk.tournament.matches.find((m) => m.id === 'third-place')?.teamA, null);
}

// Complete final & 3rd-place playoff
t4 = advanceMatchResult(t4, 'r1-0', { winnerId: grandFinal.teamA!.id, scoreA: 5, scoreB: 3 });
t4 = advanceMatchResult(t4, 'third-place', { winnerId: thirdMatch.teamA!.id, scoreA: 3, scoreB: 2 });

// Cannot re-open semi 1 once downstream final is completed
const blockedReopen = reopenCompletedMatch(t4, 'r0-0');
assert.equal(blockedReopen.ok, false);

const podium = getBracketPodium(t4);
assert.equal(podium.champion?.name, 'Delta');
assert.equal(podium.runnerUp?.name, 'Beta');
assert.equal(podium.thirdPlace?.name, 'Alpha');

const standings = computeTournamentStandings(t4);
assert.equal(standings[0].team.name, 'Delta');
assert.equal(standings[0].isChampion, true);
assert.equal(standings[0].pointsFor, 9);

const shareText = formatBracketShareText(t4, 'https://touchgrass.example');
assert.ok(shareText.includes('Delta (#4)'));
assert.ok(shareText.includes('Beta (#2)'));
assert.ok(shareText.includes('Alpha (#1)'));

// 4. 16-team manual bracket produces 15 playable matches
const sixteenNames = Array.from({ length: 16 }, (_, i) => `Table ${i + 1}`);
const t16 = createBracketTournament({
  teamNames: sixteenNames,
  teamCount: 16,
  seedingMode: 'manual',
  packId: 'all_star',
});
assert.equal(t16.bracketSlots, 16);
assert.equal(t16.matches.length, 15);
assert.equal(t16.matches[0].teamA?.name, 'Table 1');
assert.equal(t16.matches[0].teamB?.name, 'Table 2');

console.log('✅ bracketEngine tests passed');
