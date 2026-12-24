# Curated owners of listed companies

Who controls or holds a large stake in listed companies that the daily list adds by itself. Compiled from company
filings and shareholding patterns as known in October 2026; stakes are rounded and approximate. `build/build.js`
turns every line into ownership links, and stops the build when a name does not resolve.

    SYMBOL: owner stake, owner stake ...          # a comment

* **SYMBOL** is the listing on the market list (`NSE:PERSISTENT`). A listing that has left the list is skipped.
* **owner** is an id of the hand-built atlas (`tata_sons`), another listing (`=NSE:LT`), or a new owner, defined where
  it is first used: `key{Name; CC; type}` with type `fam` (family or person, the default), `fund`, `gov` or `pvu` (private company).
  `%CC` is the state of a country.
* **stake** is a percentage of the shares, `stake/votes` where voting power differs. Letters after it: `f` founder, promoter or
  family; `C` controls the votes; a stake can be left out (`C` alone).

A line may also start with a name in quotes (`"KKCG": …`), as it appears in the atlas: who stands behind a parent company.
Such a line replaces what Wikidata says about that company.

| File | What it holds |
|---|---|
| `india.txt`, `us.txt`, `world.txt` | The first pass, October 2026 |
| `review.txt` | December 2026: the largest companies, where Wikidata was wrong or gave no stake |
| `float.txt` | Companies whose reported free float hides a controlling holder |
| `founders.txt` | Companies of the hand-built atlas whose controlling holder had been missing |
| `more.txt` | The largest companies that still had no owner, and well-known subsidiaries |
| `parents.txt` | Who stands behind parent companies |
| `wide.txt` | Companies known to have no controlling owner |

A company in none of these files counts as "no controlling owner" only when more than 80% of its shares are reported as
free float in a country where that figure was found reliable (`FLOAT_OK` in `build/build.js`). Otherwise the app says that
its owner is not recorded. Never read a missing owner as "nobody".
