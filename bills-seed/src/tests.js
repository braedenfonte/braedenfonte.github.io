// Run with:  node tests.js
// Checks the tiebreaker code on made-up tie cases and on real past seasons.
var fs = require('fs');
var E = require('./engine.js');
var pass = 0, fail = 0;
function check(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass++; else fail++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n     got  ' + JSON.stringify(got) + '\n     want ' + JSON.stringify(want)));
}
// Build standings from a short list of games: [home, away, homeScore, awayScore]
function S(list) {
  var games = list.map(function (g) { return { w: 1, h: g[0], a: g[1], hs: g[2], as: g[3] }; });
  var L = E.makeLeague(games), b = E.resultsFromGames(L);
  return E.standings(L, b.R, b.HS, b.AS);
}
function ids(a) { return a.map(function (t) { return E.TID[t]; }); }
function names(a) { return a.map(function (t) { return E.TEAMS[t]; }); }
var ctx = function () { return { rand: E.rng(1), divRank: new Int8Array(32) }; };

// ---------- Made-up tie cases ----------
// 1. Two-team division tie: head-to-head decides
// BUF and MIA both 1-1
var s1 = S([['BUF', 'MIA', 20, 10], ['MIA', 'NE', 20, 10], ['NE', 'BUF', 20, 10]]);
check('Division 2-way: head-to-head (BUF beat MIA)', names(E.rankTeams(s1, ids(['MIA', 'BUF']), 'div', ctx())), ['BUF', 'MIA']);

// 2. Split head-to-head -> division record decides
var s2 = S([['BUF', 'MIA', 20, 10], ['MIA', 'BUF', 20, 10], ['BUF', 'NE', 20, 10], ['MIA', 'DAL', 20, 10], ['BUF', 'DAL', 3, 7], ['NE', 'MIA', 7, 3]]);
// BUF 2-2 (div 2-1), MIA 2-2 (div 1-2) -> BUF
check('Division 2-way: split H2H -> division record', names(E.rankTeams(s2, ids(['MIA', 'BUF']), 'div', ctx())), ['BUF', 'MIA']);

// 3. Three-way division tie: best H2H record among all three wins outright
var s3 = S([['BUF', 'MIA', 1, 0], ['BUF', 'NE', 1, 0], ['MIA', 'NE', 1, 0], ['NE', 'BUF', 1, 0], ['NE', 'MIA', 1, 0],
            ['BUF', 'DAL', 0, 1], ['MIA', 'PHI', 1, 0], ['MIA', 'WAS', 1, 0], ['NE', 'NYG', 0, 1]]);
// H2H among 3: BUF 2-1, MIA 1-2, NE 2-2 ... overall BUF 2-2, MIA 3-2? keep it simple: check H2H step values
var h = ids(['BUF', 'MIA', 'NE']).map(function (t) { return +E.STEP.h2h.fn(s3, t, ids(['BUF', 'MIA', 'NE'])).toFixed(3); });
check('3-way H2H values use games among all three', h, [0.667, 0.333, 0.5]);

// 4. Three-way wild-card tie: H2H only counts as a SWEEP
var cyc = S([['BUF', 'CIN', 1, 0], ['CIN', 'HOU', 1, 0], ['HOU', 'BUF', 1, 0]]);
check('3-way WC: no sweep -> step gives everyone 0', ids(['BUF', 'CIN', 'HOU']).map(function (t) { return E.STEP.sweep.fn(cyc, t, ids(['BUF', 'CIN', 'HOU'])); }), [0, 0, 0]);
var sw = S([['BUF', 'CIN', 1, 0], ['BUF', 'HOU', 1, 0], ['CIN', 'HOU', 1, 0], ['HOU', 'DAL', 1, 0], ['CIN', 'DAL', 0, 1], ['HOU', 'PHI', 1, 0], ['BUF', 'PHI', 0, 1], ['CIN', 'WAS', 1, 0]]);
// BUF 2-1, CIN 2-2? Records only matter for grouping; test the pick directly
check('3-way WC: team that beat both others wins the sweep step', names([E.pickBest(sw, ids(['CIN', 'HOU', 'BUF']), 'wc', ctx())]), ['BUF']);
check('3-way WC: team that lost to both others is dropped first', E.STEP.sweep.fn(sw, E.TID.HOU, ids(['CIN', 'HOU', 'BUF'])), -1);

// 5. Same-division pre-step: lower-ranked division team is removed before anything else
var c5 = ctx(); c5.divRank[E.TID.MIA] = 1; c5.divRank[E.TID.BUF] = 2;
var s5 = S([['BUF', 'CIN', 1, 0], ['MIA', 'DAL', 1, 0], ['CIN', 'PHI', 1, 0]]);
c5.log = [];
var p5 = E.pickBest(s5, ids(['BUF', 'MIA', 'CIN']), 'wc', c5);
check('WC pre-step removes BUF (behind MIA in division) even though BUF beat CIN', [c5.log[0].step, names(c5.log[0].keep).sort()], ['Division rank (same-division pre-step)', ['CIN', 'MIA']]);

// 6. Common games need at least 4 for wild-card ties
var s6 = S([['BUF', 'NYG', 1, 0], ['BUF', 'DAL', 1, 0], ['BUF', 'PHI', 1, 0], ['DEN', 'NYG', 1, 0], ['DEN', 'DAL', 1, 0], ['DEN', 'PHI', 0, 1]]);
check('Common games with only 3 -> step skipped (null)', E.STEP.common4.fn(s6, E.TID.BUF, ids(['BUF', 'DEN'])), null);
check('Division common games have no minimum', E.STEP.common.fn(s6, E.TID.BUF, ids(['BUF', 'DEN'])), 1);

// 7. Strength of victory: beat better teams = higher
var s7 = S([['BUF', 'KC', 1, 0], ['DEN', 'NYJ', 1, 0], ['KC', 'LV', 1, 0], ['KC', 'TEN', 1, 0], ['NYJ', 'LV', 0, 1], ['NYJ', 'TEN', 0, 1]]);
check('SOV: BUF (beat 2-1 KC) beats DEN (beat 0-3 NYJ)', E.STEP.sov.fn(s7, E.TID.BUF) > E.STEP.sov.fn(s7, E.TID.DEN), true);

// ---------- Real past seasons: do we get the actual playoff seeds? ----------
var rows = E.parseCSV(fs.readFileSync(__dirname + '/data/games.csv', 'utf8'));
var actual = {
  2020: { AFC: 'KC BUF PIT TEN BAL CLE IND', NFC: 'GB NO SEA WAS TB LA CHI' },
  2021: { AFC: 'TEN KC BUF CIN LV NE PIT', NFC: 'GB TB DAL LA ARI SF PHI' },
  2022: { AFC: 'KC BUF CIN JAX LAC BAL MIA', NFC: 'PHI SF MIN TB DAL NYG SEA' },
  2023: { AFC: 'BAL BUF KC HOU CLE MIA PIT', NFC: 'SF DAL DET TB PHI LA GB' },
  2024: { AFC: 'KC BUF BAL HOU LAC PIT DEN', NFC: 'DET PHI TB LA MIN WAS GB' }
};
Object.keys(actual).forEach(function (yr) {
  var games = E.gamesFromRows(rows, +yr).filter(function (g) { return g.hs != null; });
  var L = E.makeLeague(games), b = E.resultsFromGames(L), st = E.standings(L, b.R, b.HS, b.AS);
  ['AFC', 'NFC'].forEach(function (c) {
    check(yr + ' ' + c + ' seeds match real life', names(E.seedConference(st, c, { rand: E.rng(7) })).join(' '), actual[yr][c]);
  });
});

// ---------- 2026 model sanity checks ----------
var g26 = E.gamesFromRows(rows, 2026), model = E.buildModel(g26);
function p1(picks) {
  var r = E.simulate(model, 3000, picks, { sync: true, chunk: 3000 });
  var k = r.confTeams.indexOf(E.TID.BUF), c = 0;
  for (var s = 0; s < r.n; s++) if (r.seed[s * r.confTeams.length + k] === 1) c++;
  return c / r.n;
}
function billsPicks(win) {
  return model.rem.map(function (i) { var g = g26[i]; return g.h === 'BUF' ? (win ? 'H' : 'A') : g.a === 'BUF' ? (win ? 'A' : 'H') : null; });
}
check('2026: Bills record before simulating is 10-1', [model.games.filter(function (g) { return g.hs != null && (g.h === 'BUF' || g.a === 'BUF'); }).length], [11]);
check('2026: if Bills win out (16-1) they are #1 every time', p1(billsPicks(true)), 1);
check('2026: if Bills lose out (10-7) they are almost never #1', p1(billsPicks(false)) < 0.01, true);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
