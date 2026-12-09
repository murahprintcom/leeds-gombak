# Leeds Gombak FC app

Live: https://leeds-gombak.pages.dev

Team app for Leeds Gombak FC: fixtures, results, head-to-head, top scorers and assists, player profiles,
news, gallery, and secret post-match player ratings. It can be installed to a phone's home screen.

## Where things live

| Part | Where |
|---|---|
| Team data (players, matches, news, gallery) | Google Sheet "Leeds Gombak FC data". Edit the sheet and refresh the app, no deploy needed. |
| App page, icons, photos | `site/` |
| Rating API and file server | `worker/worker.js` (Cloudflare Pages advanced mode) |
| Votes | Cloudflare D1 database `leeds-gombak-votes` (table `votes2`; old `votes` table kept as a backup), bound to the Pages project as `DB` |

## Ratings

- Voting opens at midnight on match day and closes 12 hours after the match ends (Malaysia time). The end time comes from the Kick-off column (e.g. "9pm – 10pm"); if it is blank, 11pm is assumed.
- Players vote 0 to 10 in half points, one team-mate per screen, for players in the confirmed line-up. A new vote replaces the voter's earlier one.
- Averages are only shown after voting closes and when at least 2 people voted.

API: `GET /api/ratings`, `POST /api/vote` with `{match, voter, ratings}`. The match key is `YYYY-MM-DD|opponent name in lowercase`.

## Opponent logos

Put an image in `site/teams/` and its path (or any `https://` image link) in the **Opponent logo** column of the Matches tab.

## Deploy

```bash
CF_TOKEN=<cloudflare api token> ./worker/deploy.sh
```

Everything in `site/` is bundled into one `_worker.js` and uploaded through the Pages deployments API.
Do not upload a zip from the Cloudflare dashboard: that deploys static files only and removes the rating API.

## Player ratings pitch view

Played matches with ratings get a **Player ratings** button that shows the 2-1-2 formation with each player's average,
goals and assists. Fill the **Formation** column of the Matches tab in this order:
`keeper, left defender, right defender, midfield, left striker, right striker`.
Use `Aslam/Awie` when two players shared a spot. Line-up players not in the formation appear under Subs.
