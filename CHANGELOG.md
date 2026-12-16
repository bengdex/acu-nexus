# Changelog

## 1.1.0 (2026-12-16)

- V2 lineage layer: personal points can carry one or more lineages; the 3D view draws a segmented hollow ring per lineage and the panel filters by lineage.
- Table-based batch import: paste a table (tab, CSV or Markdown pipe) to create a lineage, point groups, points, codes and indications in one go; points are placed on the body by division and spread out automatically.
- One side first: build the left points, correct them, then mirror a single point or fill every opposite side; points can be repositioned by clicking another place on the surface.
- Storage schema v3 (`acu-nexus.annotations.v3`); v2 and v1 keys stay readable and are kept, nothing is deleted on upgrade.
- Repeatable tests: `node tests/run.mjs` runs the unit suites in the repository, `node tests/e2e/v2-lineage.mjs` runs the headless import → mirror → export → overwrite → restore flow.

## 1.0.1 (2026-11-24)

- Documentation: states how the points were located (point-by-point consensus of a panel of seven acupuncturists) and retitles the dataset accordingly.
- No coordinate changed. The version fields and the annotation note in the data files were updated.

## 1.0.0 (2026-11-22)

First public release.

- `data/points.json`, `data/points.csv`: 361 WHO 2008 point codes, 670 points (309 bilateral codes x 2 + 52 midline codes) on the Z-Anatomy male standing body, with the nearest bone and the distance to it.
- `data/meridians.json`: surface lines of the 14 meridians on the skin (66 segments).
- `data/rulers.json`: 27 proportional bone (skeletal) measurements of WHO 2008 with 31 instances on the body and 19 derived landmarks.
- `data/body/*.glb`: seven anatomical layers of the Z-Anatomy body (2,812 objects).
- `data/manifest.json`, `schema/`, `scripts/validate.py`.
