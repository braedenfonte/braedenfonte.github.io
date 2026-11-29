// Run with:  node build.js
// Makes ONE self-contained file, ../index.html, from template.html + engine.js
// + a saved copy of the 2026 schedule (used only if the live data can't load).
var fs = require('fs'), E = require('./engine.js');
var games = E.gamesFromRows(E.parseCSV(fs.readFileSync(__dirname + '/data/games.csv', 'utf8')), 2026);
var html = fs.readFileSync(__dirname + '/template.html', 'utf8')
  .replace('/*ENGINE*/', function () { return fs.readFileSync(__dirname + '/engine.js', 'utf8'); })
  .replace('/*SNAPSHOT*/', function () { return JSON.stringify(games); });
fs.writeFileSync(__dirname + '/../index.html', html);
console.log('Wrote bills-seed/index.html (' + Math.round(html.length / 1024) + ' KB, ' + games.length + ' games in snapshot)');
