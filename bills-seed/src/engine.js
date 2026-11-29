/* ================================================================
   BILLS #1 SEED ENGINE  (plain JavaScript, no libraries)
   Used by the web page AND by the Node tests (tests.js).

   Big picture, in plain words:
   1. Read every game of the season (finished ones have scores).
   2. For each unfinished game, work out a win chance:
        betting moneyline  ->  betting spread  ->  our power ratings
      (we use the first one that exists for that game).
   3. Simulate the rest of the season many times (Monte Carlo).
      Each simulated season, every team's strength drifts a little
      week to week, because we are never sure how good teams are.
   4. For every simulated season, build the final standings and apply
      the official NFL tiebreakers to get the 7 AFC playoff seeds.
   5. Count how often the Bills end up #1.
   ================================================================ */
(function (root) {
  'use strict';

  // ---------- Teams and divisions ----------
  var DIVS = {
    'AFC East': ['BUF', 'MIA', 'NE', 'NYJ'], 'AFC North': ['BAL', 'CIN', 'CLE', 'PIT'],
    'AFC South': ['HOU', 'IND', 'JAX', 'TEN'], 'AFC West': ['DEN', 'KC', 'LAC', 'LV'],
    'NFC East': ['DAL', 'NYG', 'PHI', 'WAS'], 'NFC North': ['CHI', 'DET', 'GB', 'MIN'],
    'NFC South': ['ATL', 'CAR', 'NO', 'TB'], 'NFC West': ['ARI', 'LA', 'SEA', 'SF']
  };
  var TEAMS = [], DIV_OF = [], CONF_OF = [], TID = {};
  Object.keys(DIVS).forEach(function (d) {
    DIVS[d].forEach(function (t) {
      TID[t] = TEAMS.length; TEAMS.push(t); DIV_OF.push(d); CONF_OF.push(d.slice(0, 3));
    });
  });
  // Old abbreviations in the historical file -> today's
  var ALIAS = { OAK: 'LV', SD: 'LAC', STL: 'LA', LAR: 'LA' };
  function tid(abbr) { return TID[ALIAS[abbr] || abbr]; }

  var EPS = 1e-9;
  var SD = 13.5;          // spread of NFL game margins around the line (points)
  var TIE_P = 0.004;      // chance a game ends in a tie (about 1 in 250)

  // ---------- Small math helpers ----------
  function normCdf(x) { // standard normal CDF
    var t = 1 / (1 + 0.2316419 * Math.abs(x));
    var d = 0.3989423 * Math.exp(-x * x / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - p : p;
  }
  function normInv(p) { // inverse normal CDF (Acklam's approximation)
    var a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    var b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    var c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    var d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    var q, r;
    if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - 0.02425) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  function rng(seed) { // small seeded random number generator (mulberry32)
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0; var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { var u = r() || 1e-12, v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v); }
  // American moneyline -> implied probability (still includes the bookmaker's cut)
  function mlProb(ml) { return ml < 0 ? -ml / (-ml + 100) : 100 / (ml + 100); }

  // ---------- CSV reading ----------
  function parseCSV(text) {
    var rows = [], row = [], f = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    var head = rows.shift();
    return rows.filter(function (r) { return r.length === head.length; }).map(function (r) {
      var o = {}; head.forEach(function (h, k) { o[h] = r[k]; }); return o;
    });
  }
  function num(x) { return x === '' || x === 'NA' || x == null ? null : +x; }
  // Turn nflverse rows for one regular season into our simple game objects
  function gamesFromRows(rows, season) {
    return rows.filter(function (r) { return +r.season === season && r.game_type === 'REG'; }).map(function (r) {
      return {
        w: +r.week, day: r.gameday, h: ALIAS[r.home_team] || r.home_team, a: ALIAS[r.away_team] || r.away_team,
        hs: num(r.home_score), as: num(r.away_score), neutral: r.location === 'Neutral',
        sp: num(r.spread_line), mlh: num(r.home_moneyline), mla: num(r.away_moneyline), tot: num(r.total_line)
      };
    });
  }

  // ---------- League structure ----------
  // results: R[i] = 1 home win, 0 away win, 0.5 tie, NaN not played
  function makeLeague(games) {
    var n = games.length, H = new Int16Array(n), A = new Int16Array(n), tg = TEAMS.map(function () { return []; });
    games.forEach(function (g, i) { H[i] = tid(g.h); A[i] = tid(g.a); tg[H[i]].push(i); tg[A[i]].push(i); });
    return { games: games, n: n, H: H, A: A, tg: tg };
  }
  function resultsFromGames(L) {
    var R = new Float64Array(L.n), HS = new Float64Array(L.n), AS = new Float64Array(L.n);
    L.games.forEach(function (g, i) {
      if (g.hs == null) { R[i] = NaN; return; }
      HS[i] = g.hs; AS[i] = g.as; R[i] = g.hs > g.as ? 1 : g.hs < g.as ? 0 : 0.5;
    });
    return { R: R, HS: HS, AS: AS };
  }
  // Standings from a set of results. w counts a tie as half a win.
  function standings(L, R, HS, AS) {
    var N = TEAMS.length, w = new Float64Array(N), g = new Float64Array(N), pf = new Float64Array(N), pa = new Float64Array(N);
    for (var i = 0; i < L.n; i++) {
      var r = R[i]; if (r !== r) continue;
      var h = L.H[i], a = L.A[i];
      w[h] += r; w[a] += 1 - r; g[h]++; g[a]++;
      pf[h] += HS[i]; pa[h] += AS[i]; pf[a] += AS[i]; pa[a] += HS[i];
    }
    var pct = new Float64Array(N);
    for (var t = 0; t < N; t++) pct[t] = g[t] ? w[t] / g[t] : 0;
    return { L: L, R: R, HS: HS, AS: AS, w: w, g: g, pf: pf, pa: pa, pct: pct, cache: {} };
  }
  // Loop over one team's finished games: fn(opponent, myResult, myPts, oppPts)
  function eachGame(S, t, fn) {
    var list = S.L.tg[t];
    for (var k = 0; k < list.length; k++) {
      var i = list[k], r = S.R[i]; if (r !== r) continue;
      if (S.L.H[i] === t) fn(S.L.A[i], r, S.HS[i], S.AS[i]); else fn(S.L.H[i], 1 - r, S.AS[i], S.HS[i]);
    }
  }
  function recordVs(S, t, ok) { // [score, games, netPoints] vs opponents where ok(opp) is true
    var s = 0, n = 0, net = 0;
    eachGame(S, t, function (o, r, p, q) { if (ok(o)) { s += r; n++; net += p - q; } });
    return [s, n, net];
  }
  function commonOpps(S, grp) {
    var sets = grp.map(function (t) { var m = {}; eachGame(S, t, function (o) { m[o] = 1; }); return m; });
    return function (o) { for (var k = 0; k < sets.length; k++) if (!sets[k][o]) return false; return true; };
  }
  function combinedRank(S, t, confOnly) { // points-scored rank + points-allowed rank (lower is better)
    var a = 1, b = 1;
    for (var u = 0; u < TEAMS.length; u++) {
      if (confOnly && CONF_OF[u] !== CONF_OF[t]) continue;
      if (S.pf[u] > S.pf[t] + EPS) a++;
      if (S.pa[u] < S.pa[t] - EPS) b++;
    }
    return a + b;
  }

  // ---------- Tiebreaker steps ----------
  // Each step gives every tied team a number (bigger = better), or null = "step does not apply, skip it".
  function pctOrNull(x) { return x[1] ? x[0] / x[1] : null; }
  var STEP = {
    h2h: { name: 'Head-to-head', fn: function (S, t, grp) {
      return pctOrNull(recordVs(S, t, function (o) { return o !== t && grp.indexOf(o) >= 0; }));
    } },
    sweep: { name: 'Head-to-head sweep', fn: function (S, t, grp) {
      // only counts if a team beat ALL the others (+1) or lost to ALL the others (-1)
      var beatAll = true, lostAll = true;
      for (var k = 0; k < grp.length; k++) {
        var o = grp[k]; if (o === t) continue;
        var rec = recordVs(S, t, function (x) { return x === o; });
        if (!rec[1]) return 0;
        if (rec[0] < rec[1]) beatAll = false;
        if (rec[0] > 0) lostAll = false;
      }
      return beatAll ? 1 : lostAll ? -1 : 0;
    } },
    div: { name: 'Division record', fn: function (S, t) { return pctOrNull(recordVs(S, t, function (o) { return DIV_OF[o] === DIV_OF[t]; })); } },
    conf: { name: 'Conference record', fn: function (S, t) { return pctOrNull(recordVs(S, t, function (o) { return CONF_OF[o] === CONF_OF[t]; })); } },
    common: { name: 'Common games', fn: function (S, t, grp) { return pctOrNull(recordVs(S, t, commonOpps(S, grp))); } },
    common4: { name: 'Common games (min. 4)', fn: function (S, t, grp) {
      var ok = commonOpps(S, grp);
      for (var k = 0; k < grp.length; k++) if (recordVs(S, grp[k], ok)[1] < 4) return null;
      return pctOrNull(recordVs(S, t, ok));
    } },
    sov: { name: 'Strength of victory', fn: function (S, t) {
      var W = 0, G = 0; eachGame(S, t, function (o, r) { if (r === 1) { W += S.w[o]; G += S.g[o]; } });
      return G ? W / G : 0;
    } },
    sos: { name: 'Strength of schedule', fn: function (S, t) {
      var W = 0, G = 0; eachGame(S, t, function (o) { W += S.w[o]; G += S.g[o]; });
      return G ? W / G : 0;
    } },
    rankConf: { name: 'Points rank (conference)', fn: function (S, t) { return -combinedRank(S, t, true); } },
    rankAll: { name: 'Points rank (league)', fn: function (S, t) { return -combinedRank(S, t, false); } },
    netCommon: { name: 'Net points, common games', fn: function (S, t, grp) { return recordVs(S, t, commonOpps(S, grp))[2]; } },
    netConf: { name: 'Net points, conference games', fn: function (S, t) { return recordVs(S, t, function (o) { return CONF_OF[o] === CONF_OF[t]; })[2]; } },
    netAll: { name: 'Net points, all games', fn: function (S, t) { return S.pf[t] - S.pa[t]; } },
    // Net touchdowns is skipped: the file has no touchdown counts (it almost never matters).
    coin: { name: 'Coin toss', fn: function (S, t, grp, ctx) { return ctx.rand(); } }
  };
  var DIV_STEPS = ['h2h', 'div', 'common', 'conf', 'sov', 'sos', 'rankConf', 'rankAll', 'netCommon', 'netAll', 'coin'];
  var WC2_STEPS = ['h2h', 'conf', 'common4', 'sov', 'sos', 'rankConf', 'rankAll', 'netConf', 'netAll', 'coin'];
  var WC3_STEPS = ['sweep', 'conf', 'common4', 'sov', 'sos', 'rankConf', 'rankAll', 'netConf', 'netAll', 'coin'];

  // Find the single best team in a tied group.
  // kind = 'div' (division tie) or 'wc' (wild card / seeding tie).
  // Rule used by the NFL: go step by step; the moment a step separates ANY teams,
  // keep only the teams that are best on that step and START OVER at step 1
  // (with the two-team list if only two are left).
  function pickBest(S, grp, kind, ctx) {
    if (grp.length === 1) return grp[0];
    if (kind === 'wc') {
      // Pre-step: if two+ tied teams share a division, keep only the one ranked highest in that division.
      var best = {}, reduced = [];
      grp.forEach(function (t) { var d = DIV_OF[t]; if (best[d] === undefined || ctx.divRank[t] < ctx.divRank[best[d]]) best[d] = t; });
      grp.forEach(function (t) { if (best[DIV_OF[t]] === t) reduced.push(t); });
      if (reduced.length < grp.length) {
        if (ctx.log) ctx.log.push({ step: 'Division rank (same-division pre-step)', grp: grp.slice(), keep: reduced.slice() });
        return pickBest(S, reduced, kind, ctx);
      }
    }
    var steps = kind === 'div' ? DIV_STEPS : (grp.length === 2 ? WC2_STEPS : WC3_STEPS);
    for (var s = 0; s < steps.length; s++) {
      var st = STEP[steps[s]], vals = [], skip = false;
      for (var k = 0; k < grp.length; k++) { var v = st.fn(S, grp[k], grp, ctx); if (v === null) { skip = true; break; } vals.push(v); }
      if (skip) continue;
      var mx = Math.max.apply(null, vals);
      var keep = grp.filter(function (t, k) { return vals[k] > mx - EPS; });
      if (keep.length < grp.length) {
        if (ctx.log) ctx.log.push({ step: st.name, grp: grp.slice(), keep: keep.slice() });
        return pickBest(S, keep, kind, ctx);
      }
    }
    return grp[0];
  }
  // Order a list of teams: by win %, then tiebreakers. Pull out the best, then repeat for the rest.
  function rankTeams(S, teams, kind, ctx) {
    var sorted = teams.slice().sort(function (x, y) { return S.pct[y] - S.pct[x]; }), out = [], i = 0;
    while (i < sorted.length) {
      var j = i; while (j < sorted.length && Math.abs(S.pct[sorted[j]] - S.pct[sorted[i]]) < EPS) j++;
      var grp = sorted.slice(i, j);
      while (grp.length) { var b = pickBest(S, grp, kind, ctx); out.push(b); grp.splice(grp.indexOf(b), 1); }
      i = j;
    }
    return out;
  }
  // The 7 playoff seeds for one conference. Returns team indexes [seed1..seed7].
  // ctx.onTop (optional) gets the tiebreak log for the #1-seed decision.
  function seedConference(S, conf, ctx) {
    ctx = ctx || {};
    if (!ctx.rand) ctx.rand = Math.random;
    ctx.divRank = ctx.divRank || new Int8Array(TEAMS.length);
    var winners = [], others = [];
    Object.keys(DIVS).forEach(function (d) {
      if (d.slice(0, 3) !== conf) return;
      var order = rankTeams(S, DIVS[d].map(function (t) { return TID[t]; }), 'div', { rand: ctx.rand });
      order.forEach(function (t, k) { ctx.divRank[t] = k; });
      winners.push(order[0]); others = others.concat(order.slice(1));
    });
    // Division winners are seeds 1-4. Log the tiebreak for the top spot only.
    var topPct = Math.max.apply(null, winners.map(function (t) { return S.pct[t]; }));
    var topGrp = winners.filter(function (t) { return S.pct[t] > topPct - EPS; });
    var logCtx = { rand: ctx.rand, divRank: ctx.divRank, log: topGrp.length > 1 ? [] : null };
    var first = pickBest(S, topGrp, 'wc', logCtx);
    if (ctx.onTop && topGrp.length > 1) ctx.onTop(topGrp, first, logCtx.log);
    var restW = winners.filter(function (t) { return t !== first; });
    var seeds = [first].concat(rankTeams(S, restW, 'wc', { rand: ctx.rand, divRank: ctx.divRank }));
    var wc = rankTeams(S, others, 'wc', { rand: ctx.rand, divRank: ctx.divRank });
    return seeds.concat(wc.slice(0, 3));
  }

  // ---------- Power ratings tuned to the betting market ----------
  // Find one number per team (points better than average) so that
  //   spread = homeField + rating(home) - rating(away)
  // matches the season's betting spreads as closely as possible.
  // Recent weeks count more. Ratings are pulled gently toward 0.
  function fitRatings(games, nowWeek) {
    var N = TEAMS.length, r = new Float64Array(N), hfa = 1.5, obs = [];
    games.forEach(function (g) {
      if (g.sp == null) return;
      var age = Math.max(0, nowWeek - g.w);
      obs.push({ h: tid(g.h), a: tid(g.a), y: g.sp, n: g.neutral, wt: Math.pow(0.9, age) });
    });
    var lr = 0.05, lambda = 0.3;
    for (var it = 0; it < 3000; it++) {
      var grad = new Float64Array(N), gh = 0, wsum = new Float64Array(N);
      obs.forEach(function (o) {
        var e = (o.n ? 0 : hfa) + r[o.h] - r[o.a] - o.y;
        grad[o.h] += o.wt * e; grad[o.a] -= o.wt * e; wsum[o.h] += o.wt; wsum[o.a] += o.wt;
        if (!o.n) gh += o.wt * e;
      });
      for (var t = 0; t < N; t++) r[t] -= lr * (grad[t] + lambda * r[t]) / (wsum[t] + lambda || 1);
      hfa -= lr * gh / obs.length;
    }
    return { r: r, hfa: hfa, nObs: obs.length };
  }

  // ---------- The model: one "expected margin" per unplayed game ----------
  // opts.source: 'market' (default: moneyline > spread > ratings) or 'ratings' (ratings only)
  function buildModel(games, opts) {
    opts = opts || {};
    var L = makeLeague(games), base = resultsFromGames(L);
    var rem = [], played = 0;
    games.forEach(function (g, i) { if (g.hs == null) rem.push(i); else played++; });
    var nowWeek = rem.length ? Math.min.apply(null, rem.map(function (i) { return games[i].w; })) : 19;
    var R = fitRatings(games, nowWeek);
    var mean = new Float64Array(rem.length), src = [], pHome = new Float64Array(rem.length);
    rem.forEach(function (i, k) {
      var g = games[i], m, s;
      var rate = (g.neutral ? 0 : R.hfa) + R.r[tid(g.h)] - R.r[tid(g.a)];
      if (opts.source !== 'ratings' && g.mlh != null && g.mla != null) {
        var ph = mlProb(g.mlh), pa = mlProb(g.mla), p = ph / (ph + pa);   // remove the bookmaker's cut
        m = SD * normInv(p); s = 'Moneyline';
      } else if (opts.source !== 'ratings' && g.sp != null) { m = g.sp; s = 'Spread'; }
      else { m = rate; s = 'Power rating'; }
      mean[k] = m; src.push(s); pHome[k] = normCdf(m / SD);
    });
    return { games: games, L: L, base: base, rem: rem, played: played, nowWeek: nowWeek, ratings: R, mean: mean, src: src, pHome: pHome };
  }

  // ---------- Monte Carlo ----------
  // picks: array (one per unplayed game) of null / 'H' / 'A' to force a winner.
  // opts: drift (points per week a team's rating can wander), seed, team (default BUF), conf
  function simulate(model, nSims, picks, opts, onProgress, done) {
    opts = opts || {};
    var drift = opts.drift == null ? 0.9 : opts.drift;
    var team = TID[opts.team || 'BUF'], conf = CONF_OF[team];
    var r = rng(opts.seed || 12345), L = model.L, rem = model.rem, nR = rem.length;
    var confTeams = []; for (var t = 0; t < TEAMS.length; t++) if (CONF_OF[t] === conf) confTeams.push(t);
    var R = new Float64Array(L.n), HS = new Float64Array(L.n), AS = new Float64Array(L.n);
    var weeks = rem.map(function (i) { return model.games[i].w; });
    var w0 = model.nowWeek, maxW = 18;
    var shock = new Float64Array(TEAMS.length * (maxW + 2));
    var res = {
      n: nSims, nRem: nR, conf: conf, confTeams: confTeams, team: team,
      out: new Uint8Array(nSims * nR),                         // 0 home win, 1 away win, 2 tie
      seed: new Int8Array(nSims * confTeams.length),           // 0 = missed playoffs
      wins2: new Int8Array(nSims * confTeams.length),          // wins*2 (ties count 1)
      tieStep: [], tieOpp: [], tieWon: []                      // tiebreak details when the team is tied for #1
    };
    var idxInConf = {}; confTeams.forEach(function (t, k) { idxInConf[t] = k; });
    var s = 0, CH = opts.chunk || 2500;
    function runChunk() {
      var end = Math.min(nSims, s + CH);
      for (; s < end; s++) {
        R.set(model.base.R); HS.set(model.base.HS); AS.set(model.base.AS);
        // 1) every team's strength drifts a little each week (random walk)
        for (var t = 0; t < TEAMS.length; t++) {
          var c = 0; for (var w = w0; w <= maxW; w++) { if (w > w0) c += drift * gauss(r); shock[t * (maxW + 2) + w] = c; }
        }
        // 2) play every unplayed game
        for (var k = 0; k < nR; k++) {
          var i = rem[k], h = L.H[i], a = L.A[i], wk = weeks[k];
          var m = model.mean[k] + shock[h * (maxW + 2) + wk] - shock[a * (maxW + 2) + wk];
          var mg = m + SD * gauss(r), pk = picks ? picks[k] : null, o;
          if (pk === 'H') mg = Math.abs(mg) < 0.5 ? 3 : Math.abs(mg);
          else if (pk === 'A') mg = Math.abs(mg) < 0.5 ? -3 : -Math.abs(mg);
          else if (pk === 'T' || r() < TIE_P) mg = 0;
          else if (Math.abs(mg) < 0.5) mg = mg < 0 ? -1 : 1;
          mg = Math.round(mg);
          var tot = model.games[i].tot || 44, hs = Math.round((tot + mg) / 2), as = hs - mg;
          if (as < 0) { as = 0; hs = mg; } if (hs < 0) { hs = 0; as = -mg; }
          HS[i] = hs; AS[i] = as;
          if (mg > 0) { R[i] = 1; o = 0; } else if (mg < 0) { R[i] = 0; o = 1; } else { R[i] = 0.5; o = 2; }
          res.out[s * nR + k] = o;
        }
        // 3) standings + tiebreakers -> seeds
        var S = standings(L, R, HS, AS);
        var sim = s;
        var seeds = seedConference(S, conf, {
          rand: r,
          onTop: function (grp, winner, log) {
            if (grp.indexOf(team) < 0) return;
            var step = 'Coin toss';
            for (var q = log.length - 1; q >= 0; q--) if (log[q].grp.indexOf(team) >= 0) { step = log[q].step; break; }
            var opp = 0; grp.forEach(function (x) { if (x !== team) opp |= 1 << idxInConf[x]; });
            res.tieStep.push(step); res.tieOpp.push(opp); res.tieWon.push(winner === team ? 1 : 0); res.tieSim = res.tieSim || []; res.tieSim.push(sim);
          }
        });
        seeds.forEach(function (t, k) { res.seed[s * confTeams.length + idxInConf[t]] = k + 1; });
        confTeams.forEach(function (t, k) { res.wins2[s * confTeams.length + k] = Math.round(S.w[t] * 2); });
      }
      if (onProgress) onProgress(s / nSims);
      if (s < nSims) { if (opts.sync) runChunk(); else setTimeout(runChunk, 0); }
      else if (done) done(res);
    }
    runChunk();
    return res;
  }

  var api = {
    DIVS: DIVS, TEAMS: TEAMS, TID: TID, DIV_OF: DIV_OF, CONF_OF: CONF_OF, SD: SD,
    parseCSV: parseCSV, gamesFromRows: gamesFromRows, makeLeague: makeLeague, resultsFromGames: resultsFromGames,
    standings: standings, seedConference: seedConference, rankTeams: rankTeams, pickBest: pickBest, STEP: STEP,
    recordVs: recordVs, fitRatings: fitRatings, buildModel: buildModel, simulate: simulate,
    normCdf: normCdf, normInv: normInv, mlProb: mlProb, rng: rng
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(this);
