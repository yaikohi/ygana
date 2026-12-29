# JMdict notice

The bundled word dictionary payload (`data/jmdict.json.gz`) is derived from JMdict, copyright the Electronic Dictionary Research and Development Group (EDRDG).

- Source: https://www.edrdg.org/pub/Nihongo/JMdict_e.gz
- Project: https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project
- License: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0), https://creativecommons.org/licenses/by-sa/4.0/
- EDRDG license information: https://www.edrdg.org/edrdg/licence.html

## Modifications

The source XML was transformed for Ygana into a compact JSON object keyed by kanji-bearing surface form. The first priority-tagged JMdict entry for each surface is kept, with up to four readings and up to four English meanings, then the JSON is compressed with gzip. Other entries and fields from the source, including part-of-speech tags, examples, cross-references, and non-English glosses, are omitted.

## Distribution

This notice and the derived payload are distributed under the same CC BY-SA 4.0 terms as JMdict. The Ygana extension source code remains under the MIT license in the repository root (`LICENSE`).
