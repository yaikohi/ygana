# KANJIDIC2 notice

The bundled dictionary payload (`data/kanjidic2.json.gz`) is derived from KANJIDIC2, copyright the Electronic Dictionary Research and Development Group (EDRDG).

- Source: https://www.edrdg.org/kanjidic/kanjidic2.xml.gz
- Project: https://www.edrdg.org/wiki/index.php/KANJIDIC_Project
- License: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0), https://creativecommons.org/licenses/by-sa/4.0/
- EDRDG license information: https://www.edrdg.org/edrdg/licence.html

## Modifications

The source XML was transformed for Ygana into a compact JSON object keyed by kanji literal. Each entry keeps only the KANJIDIC2 `ja_on` readings, `ja_kun` readings, and up to four English meanings, then the JSON is compressed with gzip. Other fields from the source, such as stroke counts, grades, variant references, and non-English meanings, are omitted.

## Distribution

This notice and the derived payload are distributed under the same CC BY-SA 4.0 terms as KANJIDIC2. The Ygana extension source code remains under the MIT license in the repository root (`LICENSE`).
