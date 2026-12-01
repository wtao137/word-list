#!/usr/bin/env python3
"""
Lexicon Studio Data Serializer & Parallel Shard Packer (v437)

Serializes repetitive JSON tables into compact columnar format ({ __col: 1, f, r })
and splits all lexicon, editorial, specialty data, and HTML partials into 8 balanced
gzip-9 shards under data/shards/ for concurrent multi-stream browser decompression.

Usage:
  python3 scripts/pack-data.py          # Pack & verify 100% lossless round-trip
  python3 scripts/pack-data.py --unpack # Unpack shards back into plain JSON files
"""

import argparse
import gzip
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
SHARD_DIR = DATA_DIR / "shards"
PARTIALS_DIR = ROOT / "partials"

PARTIAL_FILES = [
    "dialect.html",
    "prepositions.html",
    "learner.html",
    "roots.html",
    "semantics.html",
    "collections.html",
    "reading.html",
    "senses.html",
    "review.html",
    "practice.html",
    "analytics.html",
    "report.html",
]

COLUMNAR_KEYS = [
    "reading_lessons",
    "sense_units",
    "contrast_guides",
    "semantic_networks",
    "word_family_guides",
    "academic_expressions",
    "academic_choices",
    "construction_production",
    "paragraph_production",
]

CORE_EDITORIAL_KEYS = [
    "version",
    "description",
    "quality_note",
    "pairs",
    "usage_examples",
    "supplemental_words",
]

READING_A_KEYS = [
    "reading_tracks",
    "reading_inflected_forms",
    "reading_transfer_links",
    "reading_context_senses",
    "reading_sense_transfer",
]

READING_B_KEYS = [
    "reading_recap_exercises",
    "reading_recap_variants",
    "reading_english_recap_clues",
    "delayed_production",
    "delayed_production_alternates",
]


def pack_columnar(items):
    """Pack a list of uniform dicts into compact { __col: 1, f: [...], r: [...] }."""
    if not isinstance(items, list) or not items or not all(isinstance(x, dict) for x in items):
        return items
    keys = []
    seen = set()
    for obj in items:
        for k in obj.keys():
            if k not in seen:
                seen.add(k)
                keys.append(k)
    # Use sentinel "__U__" only if None actually appears in values; otherwise None = absent
    has_explicit_null = any(v is None for obj in items for v in obj.values())
    if has_explicit_null:
        return items  # keep lossless if explicit nulls exist
    rows = []
    for obj in items:
        row = [obj.get(k, None) for k in keys]
        # Trim trailing None values to save bytes
        while row and row[-1] is None:
            row.pop()
        rows.append(row)
    return {"__col": 1, "f": keys, "r": rows}


def unpack_columnar(val):
    if isinstance(val, dict) and val.get("__col") == 1:
        keys = val["f"]
        out = []
        for row in val["r"]:
            obj = {}
            for i, v in enumerate(row):
                if v is not None:
                    obj[keys[i]] = v
            out.append(obj)
        return out
    return val


def write_gz(path: Path, obj):
    raw = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    compressed = gzip.compress(raw, compresslevel=9, mtime=0)
    path.write_bytes(compressed)
    return len(raw), len(compressed)


def read_gz(path: Path):
    return json.loads(gzip.decompress(path.read_bytes()).decode("utf-8"))


def split_words_payload(payload, num_shards=4):
    """Split columnar word payload { f, g, r } into N balanced independent shards."""
    fields = payload["f"]
    global_glosses = payload["g"]
    rows = payload["r"]
    gloss_idx = fields.index("glosses") if "glosses" in fields else -1

    total = len(rows)
    chunk_size = (total + num_shards - 1) // num_shards
    shards = []

    for s in range(num_shards):
        chunk = rows[s * chunk_size : (s + 1) * chunk_size]
        local_glosses = []
        gloss_map = {}
        new_rows = []
        for row in chunk:
            r = list(row)
            if gloss_idx >= 0 and gloss_idx < len(r) and isinstance(r[gloss_idx], list):
                remapped = []
                for g in r[gloss_idx]:
                    if isinstance(g, int):
                        gstr = global_glosses[g]
                        if gstr not in gloss_map:
                            gloss_map[gstr] = len(local_glosses)
                            local_glosses.append(gstr)
                        remapped.append(gloss_map[gstr])
                    else:
                        remapped.append(g)
                r[gloss_idx] = remapped
            new_rows.append(r)
        shards.append({"f": fields, "g": local_glosses, "r": new_rows})
    return shards


def unpack_word_shard(payload):
    fields = payload["f"]
    glosses = payload["g"]
    out = []
    for row in payload["r"]:
        w = {}
        for i, v in enumerate(row):
            if v is not None:
                w[fields[i]] = v
        if "glosses" in w:
            w["glosses"] = [glosses[x] if isinstance(x, int) else x for x in w["glosses"]]
        out.append(w)
    return out


def pack_all():
    SHARD_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Load & shard words-v28.json.gz -> 4 parallel shards
    words_src = DATA_DIR / "words-v28.json.gz"
    words_payload = read_gz(words_src)
    orig_words = unpack_word_shard(words_payload)
    word_shards = split_words_payload(words_payload, 4)

    stats = []
    reconstructed_words = []
    for i, shard in enumerate(word_shards):
        out_path = SHARD_DIR / f"words-{i}.bin.gz"
        raw_sz, gz_sz = write_gz(out_path, shard)
        stats.append((f"words-{i}.bin.gz", raw_sz, gz_sz))
        reconstructed_words.extend(unpack_word_shard(read_gz(out_path)))

    assert reconstructed_words == orig_words, "Word shards round-trip mismatch!"

    # 2. Load the 8 JSON datasets + 12 HTML partials
    editorial = json.loads((DATA_DIR / "curated-bilingual-v424.json").read_text("utf-8"))
    regional = json.loads((DATA_DIR / "regional-differences-v28.json").read_text("utf-8"))
    prepositions = json.loads((DATA_DIR / "prepositions.json").read_text("utf-8"))
    learner_content = json.loads((DATA_DIR / "learner-content.json").read_text("utf-8"))
    morphology = json.loads((DATA_DIR / "morphology.json").read_text("utf-8"))
    semantics = json.loads((DATA_DIR / "semantics.json").read_text("utf-8"))
    editorial_supps = json.loads((DATA_DIR / "editorial-supplements.json").read_text("utf-8"))
    sense_relations = json.loads((DATA_DIR / "sense-relations.json").read_text("utf-8"))

    partials = {}
    for pf in PARTIAL_FILES:
        partials[pf] = (PARTIALS_DIR / pf).read_text("utf-8")

    # Split reading_lessons in half across reading-a and reading-b for balanced shard sizes
    lessons = editorial["reading_lessons"]
    mid = len(lessons) // 2

    core_ed_shard = {
        "editorial": {k: editorial[k] for k in CORE_EDITORIAL_KEYS if k in editorial},
        "editorialSupplements": editorial_supps,
    }

    reading_a_shard = {
        "reading_lessons_a": pack_columnar(lessons[:mid]),
        "editorial": {k: editorial[k] for k in READING_A_KEYS if k in editorial},
    }

    reading_b_shard = {
        "reading_lessons_b": pack_columnar(lessons[mid:]),
        "editorial": {k: editorial[k] for k in READING_B_KEYS if k in editorial},
    }

    used_ed_keys = set(CORE_EDITORIAL_KEYS) | set(READING_A_KEYS) | set(READING_B_KEYS) | {"reading_lessons"}
    rem_editorial = {}
    for k, v in editorial.items():
        if k in used_ed_keys:
            continue
        rem_editorial[k] = pack_columnar(v) if k in COLUMNAR_KEYS else v

    regional_rows = regional["data"] if isinstance(regional, dict) and isinstance(regional.get("data"), list) else regional

    studio_sections_shard = {
        "editorial": rem_editorial,
        "dialectRows": pack_columnar(regional_rows),
        "prepositions": prepositions,
        "learnerContent": {
            k: pack_columnar(v) if isinstance(v, list) else v for k, v in learner_content.items()
        },
        "morphology": morphology,
        "semantics": semantics,
        "senseRelations": sense_relations,
        "partials": partials,
    }

    for name, obj in [
        ("core-editorial.bin.gz", core_ed_shard),
        ("reading-a.bin.gz", reading_a_shard),
        ("reading-b.bin.gz", reading_b_shard),
        ("studio-sections.bin.gz", studio_sections_shard),
    ]:
        out_path = SHARD_DIR / name
        raw_sz, gz_sz = write_gz(out_path, obj)
        stats.append((name, raw_sz, gz_sz))

    # 3. Verify 100% lossless round-trip of editorial + all 7 specialty datasets + partials!
    c_in = read_gz(SHARD_DIR / "core-editorial.bin.gz")
    ra_in = read_gz(SHARD_DIR / "reading-a.bin.gz")
    rb_in = read_gz(SHARD_DIR / "reading-b.bin.gz")
    ss_in = read_gz(SHARD_DIR / "studio-sections.bin.gz")

    rebuilt_editorial = {}
    rebuilt_editorial.update(c_in["editorial"])
    rebuilt_editorial.update(ra_in["editorial"])
    rebuilt_editorial.update(rb_in["editorial"])
    for k, v in ss_in["editorial"].items():
        rebuilt_editorial[k] = unpack_columnar(v)
    rebuilt_editorial["reading_lessons"] = unpack_columnar(ra_in["reading_lessons_a"]) + unpack_columnar(
        rb_in["reading_lessons_b"]
    )

    assert rebuilt_editorial == editorial, "Editorial round-trip mismatch!"
    assert unpack_columnar(ss_in["dialectRows"]) == regional_rows, "Dialect round-trip mismatch!"
    assert ss_in["prepositions"] == prepositions, "Prepositions round-trip mismatch!"
    rebuilt_learner = {k: unpack_columnar(v) for k, v in ss_in["learnerContent"].items()}
    assert rebuilt_learner == learner_content, "Learner content round-trip mismatch!"
    assert ss_in["morphology"] == morphology, "Morphology round-trip mismatch!"
    assert ss_in["semantics"] == semantics, "Semantics round-trip mismatch!"
    assert c_in["editorialSupplements"] == editorial_supps, "Editorial supplements round-trip mismatch!"
    assert ss_in["senseRelations"] == sense_relations, "Sense relations round-trip mismatch!"
    assert ss_in["partials"] == partials, "Partials round-trip mismatch!"

    print("=== 8 PARALLEL GZIP-9 SHARDS PACKED & VERIFIED (100% LOSSLESS) ===")
    tot_raw = tot_gz = 0
    for name, raw_sz, gz_sz in stats:
        tot_raw += raw_sz
        tot_gz += gz_sz
        print(f"  {name:24s} | raw={raw_sz/1024:7.1f} KB | gz9={gz_sz/1024:7.1f} KB ({100*gz_sz/raw_sz:4.1f}%)")
    print(f"  {'TOTAL':24s} | raw={tot_raw/1024:7.1f} KB | gz9={tot_gz/1024:7.1f} KB ({100*tot_gz/tot_raw:4.1f}%)")


def unpack_all():
    # Reconstruct words-v28.json.gz from words-0..3.bin.gz
    fields = None
    global_glosses = []
    gloss_map = {}
    all_rows = []
    gloss_idx = -1
    for i in range(4):
        s_in = read_gz(SHARD_DIR / f"words-{i}.bin.gz")
        if fields is None:
            fields = s_in["f"]
            gloss_idx = fields.index("glosses") if "glosses" in fields else -1
        local_glosses = s_in["g"]
        for row in s_in["r"]:
            r = list(row)
            if gloss_idx >= 0 and gloss_idx < len(r) and isinstance(r[gloss_idx], list):
                remapped = []
                for g in r[gloss_idx]:
                    gstr = local_glosses[g] if isinstance(g, int) else g
                    if gstr not in gloss_map:
                        gloss_map[gstr] = len(global_glosses)
                        global_glosses.append(gstr)
                    remapped.append(gloss_map[gstr])
                r[gloss_idx] = remapped
            all_rows.append(r)
    write_gz(DATA_DIR / "words-v28.json.gz", {"f": fields, "g": global_glosses, "r": all_rows})

    c_in = read_gz(SHARD_DIR / "core-editorial.bin.gz")
    ra_in = read_gz(SHARD_DIR / "reading-a.bin.gz")
    rb_in = read_gz(SHARD_DIR / "reading-b.bin.gz")
    ss_in = read_gz(SHARD_DIR / "studio-sections.bin.gz")

    editorial = {}
    editorial.update(c_in["editorial"])
    editorial.update(ra_in["editorial"])
    editorial.update(rb_in["editorial"])
    for k, v in ss_in["editorial"].items():
        editorial[k] = unpack_columnar(v)
    editorial["reading_lessons"] = unpack_columnar(ra_in["reading_lessons_a"]) + unpack_columnar(
        rb_in["reading_lessons_b"]
    )

    (DATA_DIR / "curated-bilingual-v424.json").write_text(
        json.dumps(editorial, ensure_ascii=False, separators=(",", ":")), "utf-8"
    )
    (DATA_DIR / "regional-differences-v28.json").write_text(
        json.dumps({"data": unpack_columnar(ss_in["dialectRows"])}, ensure_ascii=False, separators=(",", ":")),
        "utf-8",
    )
    (DATA_DIR / "prepositions.json").write_text(
        json.dumps(ss_in["prepositions"], ensure_ascii=False, separators=(",", ":")), "utf-8"
    )
    learner = {k: unpack_columnar(v) for k, v in ss_in["learnerContent"].items()}
    (DATA_DIR / "learner-content.json").write_text(
        json.dumps(learner, ensure_ascii=False, separators=(",", ":")), "utf-8"
    )
    (DATA_DIR / "morphology.json").write_text(
        json.dumps(ss_in["morphology"], ensure_ascii=False, separators=(",", ":")), "utf-8"
    )
    (DATA_DIR / "semantics.json").write_text(
        json.dumps(ss_in["semantics"], ensure_ascii=False, separators=(",", ":")), "utf-8"
    )
    (DATA_DIR / "editorial-supplements.json").write_text(
        json.dumps(c_in["editorialSupplements"], ensure_ascii=False, separators=(",", ":")), "utf-8"
    )
    (DATA_DIR / "sense-relations.json").write_text(
        json.dumps(ss_in["senseRelations"], ensure_ascii=False, separators=(",", ":")), "utf-8"
    )
    print("Unpacked all 8 shards back to data/words-v28.json.gz + data/*.json successfully.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--unpack", action="store_true", help="Unpack shards back to plain JSON files")
    args = parser.parse_args()
    if args.unpack:
        unpack_all()
    else:
        pack_all()
