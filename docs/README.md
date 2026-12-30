# Book Persona Analyzer — Backend

Turns a Goodreads library export into a "Wrapped"-style personality profile,
using closed-form math on the CSV's own fields. No ML, no external APIs
required (one optional static reference table is used for the Zeitgeist axis).

## Pipeline

```
CSV export
   │
   ▼
parser.py        → list[Book]            (clean, typed records)
   │
   ▼
features.py       → Features              (aggregate stats: entropy, rates, means)
   │
   ▼
scoring.py         → AxisScores            (8 axes, each 0-100, documented formula)
   │
   ▼
personas.py       → Persona(s)            (threshold rules over the axis scores)
   │
   ▼
report.py         → dict (JSON-ready)     (what an API endpoint would return)
```

## Run it

```bash
python3 -m analyzer.report path/to/goodreads_library_export.csv
```

Returns a JSON report: summary stats, all 8 axis scores, primary persona,
and up to 3 matching personas.

## The 8 axes

| Axis | What it measures | Key inputs |
|---|---|---|
| `classics_affinity` | Skew toward older original publication years | Original Publication Year, classics shelf tags |
| `zeitgeist` | Overlap with curated viral/BookTok-era titles+authors | Title, Author vs. static reference list |
| `genre_entropy_score` | Shannon entropy over shelf tags, normalized | Bookshelves |
| `completion` | Read vs. to-read/on-hold ratio | Exclusive Shelf |
| `page_stamina` | Log-scaled average page count | Number of Pages |
| `critic_index` | Rating harshness (100=harsh, 0=generous) | My Rating distribution |
| `comfort_reader` | Reread rate | Read Count |
| `tbr_spontaneity` | Speed from "added" to "read" | Date Added, Date Read |

Every formula is a plain function in `scoring.py` with a docstring explaining
the math — no fitted parameters, nothing that needs retraining.

## Personas

`personas.py` holds an ordered list of `Rule`s: each is a boolean condition
over the 8 axis scores (plus raw feature counts for context, e.g. minimum
sample size guards). First match wins for the "primary" persona;
`assign_top_personas` returns up to N matches for a multi-label view.
Add a new persona by adding one `Rule` — no other file needs to change.

## Known limitation / design choice

`zeitgeist` relies on `reference_data.py`, a hand-curated static list of
~50 viral-era titles/authors. This is a deliberate design choice to keep
the system 100% deterministic and offline. Options to extend later:
- Grow the curated list (easy, stays deterministic)
- Swap in a live "popularity" data source (Goodreads shelf counts, etc.)
  as an optional enrichment step — still not ML, just another number

## Next steps (not built yet)
- FastAPI/Flask wrapper exposing `build_report()` as `POST /analyze`
  (accepts uploaded CSV, returns JSON)
- React frontend rendering the report as shareable "Wrapped" cards
- Persistent storage if you want to compare profiles over time
