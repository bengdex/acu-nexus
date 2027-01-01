<h1 align="center">ACU Nexus</h1>

<p align="center">
  <b>A 3D explorer, annotation and study tool for the 361 WHO standard acupoints</b>
</p>

<p align="center">
  新中医团队 (New TCM) · 2026
</p>

> **Note** — ACU Nexus is a derivative front end of the Acu361 project (<https://github.com/elwyn921/acu361>), which supplies the dataset and anatomical model unchanged; the dataset keeps its original name, Acu361. On top of it ACU Nexus adds a three-language interface (English, Simplified and Traditional Chinese) with search, region-based navigation (pick a body part, jump to five random points in it, front/back views, one-click re-centre), the eleven specific-point groupings, prescriptions, nearby points and the 27 proportional bone measurements, plus manual annotation (single point, through-needle, reference point, bilateral mirroring) with JSON export and import (append or overwrite), lineage tagging and filtering, table-based batch import that creates a lineage, its point groups and points in one paste, a daily review of ten four-choice questions scheduled on 1/3/5/7/14/28-day boxes, exportable as Anki-ready TSV, and a private formula section whose data lives outside the repository (`site/private/`, wired in through a Vite virtual module), so locally dictated formulas can be studied on a local build while the deployed site ships the mechanism and none of the content.

<p align="center">
  <a href="https://bengdex.github.io/acu-nexus/"><b>Explore in 3D</b></a> ·
  <a href="#files">Data</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#citation">Cite</a> ·
  <a href="README.zh-CN.md">中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="Data license: CC BY-SA 4.0" src="https://img.shields.io/badge/data-CC%20BY--SA%204.0-2f6f6a"></a>
  <a href="LICENSE-CODE"><img alt="Code license: MIT" src="https://img.shields.io/badge/code-MIT-2f6f6a"></a>
  <img alt="Version 1.24.0" src="https://img.shields.io/badge/version-1.24.0-555">
  <a href="https://doi.org/10.5281/zenodo.24448101"><img alt="DOI: 10.5281/zenodo.24448101" src="https://zenodo.org/badge/DOI/10.5281/zenodo.24448101.svg"></a>
</p>

<p align="center">
  <a href="https://bengdex.github.io/acu-nexus/">
    <img src="docs/figures/teaser.png" alt="Front, side and back views of the Acu361 body with all 670 acupoints coloured by meridian and the 14 meridian lines" width="100%">
  </a>
</p>

The **Acu361 dataset** is a precise reference for the locations of the 361 WHO standard acupoints (*WHO Standard Acupuncture Point Locations in the Western Pacific Region*, 2008). A panel of seven acupuncturists went through the points one by one, discussed each, and agreed on a single location for it. Each agreed location is recorded as a millimetre coordinate on the skin of an openly licensed anatomical model, the [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy) male body. The body has seven anatomical layers, so every point can be read against the muscles, bones, vessels and nerves beneath it. The data are released under CC BY-SA 4.0.

You can browse every point in the [online 3D explorer](https://bengdex.github.io/acu-nexus/) without installing anything.

## At a glance

| | |
|---|---|
| Locations | Consensus of a panel of seven acupuncturists, reached point by point |
| Acupoints | 361 WHO standard codes, 670 points (309 bilateral codes on both sides, 52 on the midline) |
| Meridians | 14, each with a line drawn over the skin through its points |
| Proportional measurements | 27 B-cun rulers from the WHO standard, measured on the body |
| Body | One adult male, standing, 1709.5 mm tall |
| Anatomy | 7 layers (skin, muscle, bone, ligament, organ, vessel, nerve), 2,812 named structures |
| Units and frame | Millimetres; +x toward the body's left, +y up, +z anterior |
| Formats | JSON, CSV and GLB |

## Figures

<p align="center">
  <img src="docs/figures/layers.png" alt="The same body shown from skin to muscle to bone, with the acupoints kept visible on each layer" width="100%">
</p>

Every point sits on the skin of a body that also has its deeper layers, from muscle down to bone.

<p align="center">
  <a href="https://bengdex.github.io/acu-nexus/">
    <img src="docs/figures/explorer.png" alt="Screenshot of the ACU Nexus online explorer with one acupoint selected and its information card open" width="100%">
  </a>
</p>

The [online explorer](https://bengdex.github.io/acu-nexus/): search by code, pinyin or Chinese name, switch layers on and off, and open any point by link.

## Files

| Path | Contents |
|---|---|
| `data/points.json`, `data/points.csv` | The 670 points: code, side, meridian, names, position, nearest bone and distance to it |
| `data/meridians.json` | Surface lines of the 14 meridians (66 segments, sampled about every 4 mm) |
| `data/rulers.json` | The 27 proportional bone measurements with their end points on the body |
| `data/body/*.glb` | The seven anatomical layers of the body |
| `data/manifest.json` | Size and SHA-256 of every data file, counts and the coordinate frame |
| `schema/` | JSON Schema for each JSON file and the conventions used in the GLB files |
| `scripts/validate.py` | Checks the whole package; standard library only |
| `site/` | Source of the online explorer |

Each point looks like this:

```json
{
  "id": "LU7_L",
  "code": "LU7",
  "side": "L",
  "meridian": "LU",
  "index": 7,
  "name_pinyin": "Lieque",
  "name_zh": "列缺",
  "pos": [289.03, 889.26, 12.34],
  "nearest_bone": "Radius.l",
  "bone_distance_mm": 8.6
}
```

`nearest_bone` is the name of a node in `data/body/bone.glb`, so a point can be linked to its bone directly.

## Quick start

Read the points in Python:

```python
import json

points = json.load(open("data/points.json"))["points"]
lu7 = next(p for p in points if p["id"] == "LU7_L")
print(lu7["name_pinyin"], lu7["pos"], lu7["nearest_bone"])
# Lieque [289.03, 889.26, 12.34] Radius.l
```

Or as a table:

```python
import pandas as pd

df = pd.read_csv("data/points.csv")
print(df.groupby("meridian").size())
```

Check that the package is intact:

```bash
python3 scripts/validate.py
```

The script verifies file hashes, the schemas, the point counts per meridian, left-right symmetry, that every point lies on the skin, and that every `nearest_bone` exists in the bone layer. It prints one PASS or FAIL line per check.

## Coordinate frame

All files share one frame. Units are millimetres. The body stands facing +z, with +x toward its own left and +y up; the soles are at y = 0 and the mid-sagittal plane is x = 0. This is the right-handed glTF convention, so the GLB files and the JSON coordinates line up without any transform.

## How the points were located

Each of the 361 acupoints was located by a panel of seven acupuncturists. The panel went through the points one by one. For every point, the members compared where they would place it, discussed the differences, and agreed on a single position. That agreed position was marked on the skin surface of the model in a 3D annotation tool built for this project, and it is the coordinate published here. No point rests on one person's judgment. The members of the panel are not named. Bilateral points are symmetric: each right-side point is the mirror image of its left-side counterpart.

The released coordinates were checked against the body:

- every point lies on the skin surface (median distance 0.005 mm, maximum 0.02 mm);
- left and right points mirror each other to within 0.03 mm;
- all 52 midline points lie within 1.2 mm of the mid-sagittal plane.

The meridian lines were computed from the points. Between consecutive points a line follows the shortest path over the skin, then is smoothed and lifted 1.2 mm off the surface so it renders cleanly.

## Scope and limitations

- The coordinates describe one adult male model. People differ in size and proportion, so using the points on another body requires registration to that body.
- `bone_distance_mm` is the straight-line distance from the skin point to the nearest bone surface in this model. It is a geometric quantity and should not be read as a needling depth.
- The meridian lines join the points over the skin. Internal pathways are not included.
- Proportional measurements are given as straight segments between their two ends, including the ones that follow a curved surface on a real body.
- The Acu361 dataset is a reference dataset for research and education. It is not medical advice and does not replace clinical training.

## Roadmap

| **Priority** | **Item**                         | **What it adds**                                                            |
|--------------|----------------------------------|-----------------------------------------------------------------------------|
| V2           | Lineage points                   | Add your own non-meridian points and tag them to one or more lineages; table-based batch import (lineage, group, code, indications, placed by body region), one-side-first mirroring and point repositioning; built-in templates read-only, personal ones editable. Shipped in V2. |
| V3           | Extra (non-standard) points      | All 40 textbook extra-point entries, 153 points (Jiaji 46 from C2 to L5, plus Baxie, Shixuan, Sifeng, Bafeng groups), with area annotations (a Jiaji band, the Sanjiaoju triangle) and group-name search. Shipped. |
| V4           | Textbook prescriptions           | All 195 formulas of the textbook, grouped by disease, with main/adjunct points and the modification notes. Shipped, together with the point-to-formula reverse index; annotation jumps now frame the surrounding body part, and area annotations can be clicked to focus; acupoint names inside the modification notes are clickable, each formula has a one-tap copy, formulas can be starred into a saved list, one more click lights up the modification points alongside the baseline, and each formula has a shareable deep link (`#rx=RX-TB-018`); data files and docs are checked in CI before every deploy. The 中風 group also carries an extra row with the chapter's eight symptom adjuncts, its other methods (head acupuncture, point injection, electroacupuncture) and a plain safety line, and a new contents section lists the textbook chapters, channel pages and the 第七章 disease pages so a page number can be looked up and a disease with formulas opened in one click. The whole 第七章 內科 chapter is in, so all 30 內科 diseases jump from the contents list. V5 adds 11 Ni Haixia class formulas as a separate panel, with the same jump / isolate / copy / deep-link affordances. |
| V5           | Ni Haixia prescriptions          | Tagged by lineage, each checked against its source                           |
| V6           | Tung's extra points              | Shipped as a separate 2D atlas at `/dongshi/` (94 charts, 57 single-point supplements, 17 views, searchable by name, group or region, one deep link per card) instead of a 3D annotation layer: the lineage's points are photographs and hand annotations, and they stay out of the WHO 361 coordinate table. |
| V7           | Tung-style prescription import   | The site can import Tung-style prescriptions once the points exist; it ships the format and the annotation, **not** the prescription contents |
| V9+          | Flashcard export                 | Specific points first, then all 361; exportable as Anki decks                |
| V12+         | Quiz and daily review            | In-site review queue; cards and questions link back to the 3D location. Seven kinds ask point→channel, point→location sentence, extra point→region and →indications, formula→points, formula→adjuncts and formula→modifications; the location-sentence set is the textbook's own 361 sentences, answered against same-channel neighbours. |

The dividing line is content, not platform. Point locations and group names are facts and can be public; a teacher's wording of indications, case notes, handouts, screenshots and video are expression and cannot be copied. Any prescription set that belongs to a lineage stays in a local-only layer (`prescriptions.local.json`, git-ignored) and never enters the build or the deployment. Whether to include a specific lineage's prescriptions is a separate decision, to be discussed when the source and permission are clear.

## Citation

Both entries live in [`CITATION.cff`](CITATION.cff): one for ACU Nexus itself, one for the Acu361 dataset it derives from (DOI [10.5281/zenodo.24448101](https://doi.org/10.5281/zenodo.24448101)). GitHub's "Cite this repository" button renders them in BibTeX, APA and plain text.

Reuse of the coordinates, meridian lines, bone measurements or body model follows the dataset's own licence; the full credit is in [License and attribution](#license-and-attribution).

## License and attribution

- Data (`data/`, `schema/`): [CC BY-SA 4.0](LICENSE). You may use, share and adapt the data as long as you give credit and release adaptations under the same license.
- Code (`scripts/`, `site/`): [MIT](LICENSE-CODE).

The body is adapted from Z-Anatomy, which is based on BodyParts3D:

- "Z-Anatomy - The libre 3D atlas of anatomy - CC-BY-SA 4.0"
- "BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan"

Point codes, the set of 361 points and the proportional measurements follow the WHO standard cited above. [`ATTRIBUTIONS.md`](ATTRIBUTIONS.md) lists the full credits and every change made to the upstream meshes.

## Acknowledgments

We thank the members of the panel.
