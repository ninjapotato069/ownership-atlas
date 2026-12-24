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

`wide.txt` lists companies known to have no controlling owner.
