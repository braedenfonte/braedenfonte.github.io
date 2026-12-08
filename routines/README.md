# Routines

The instructions for Braeden's scheduled tasks live here, one file per task.
Each scheduled task's own prompt is only one line: "follow routines/<file>.md".
To change or fix a routine, edit its file here. Nothing else needs to be rebuilt.

| File | When it runs | What it does |
|---|---|---|
| `nightly-prep.md` | Daily 6:43 PM ET (stops early when there is no class tomorrow) | Prep sheets for tomorrow's classes, archived on the site |
| `daily-presentation.md` | Daily 3:20 AM ET | Narrated daily presentation (Alana voice) + a tool, at /present/<date>/ |
| `morning-update.md` | Daily 5:58 AM ET | Football, Bills, place of the day, markets, finance, study decks, flights |
| `health-check.md` | 7:43 PM + 8:13 AM daily | Checks the routine that just ran, re-runs it once if it failed, alerts if it fails twice |
| `morning-text.md` | Daily 6:34 AM ET | Texts Braeden the day: day code, classes, what's due, today's presentation link, song, quote |
| `text-inbox.md` | Hourly 7 AM-11 PM ET | Answers his texts (add/remove to-dos, what's due, today), Sunday CIS ping, fires the L&A tracker on "go" |
| `texting.md` | (read by the two above) | How to text him through Inkbox |
| `common.md` | (read by all) | Shared rules: Canvas, run log, alerts, how to commit |
| `runs.log` | (written by all) | One line per run: what worked, what failed and why |

Fixing a broken routine: open `runs.log`, find the FAIL line, fix the step in that routine's file.
No keys or passwords ever go in these files. The Canvas key is a network secret in the
"Routines" cloud environment.
