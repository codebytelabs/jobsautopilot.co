# Employer board starter sample

`initial_slugs.csv` is a starter sample of public Greenhouse, Lever, and Ashby boards. It is not a 3000-row scrape.

Columns:

- `brand_name`
- `normalized_name`
- `domain`
- `hq_country` (ISO-3166 alpha-2, stored as `tracked_employers.hq_country_code`)
- `ats_type` (matches `tracked_employers.ats_type`: `greenhouse`, `lever_us`, `lever_eu`, `ashby`, `smartrecruiters`, `personio`, `recruitee`, `workable`)
- `ats_slug` (matches `tracked_employers.ats_slug`, the public board token)

Unlicensed all-rights-reserved job-board catalogs are banned. Do not paste rows from them. Add a slug only when that company publishes a public board you have checked.

`seed_loader.py` parses this column shape. The loader accepts a 3000-row file, and this committed file stays a short checked sample.
