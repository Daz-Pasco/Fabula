import csv
import gzip
import random
import statistics
import subprocess
import urllib.request
from collections import Counter, defaultdict

import orjson

from common import BASE, CFG, FILES, PRIVATE, RAW, REPORT, read, sha, timed, write


def acquire():
    expected = REPORT / "manifest.json"
    published = read(expected)["sources"] if expected.exists() else {}
    sources = {}
    for name in FILES:
        path = RAW / name
        url = BASE + name
        with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=60) as reply:
            size = int(reply.headers["Content-Length"])
            modified = reply.headers["Last-Modified"]
        if not path.exists():
            part = path.with_suffix(path.suffix + ".part")
            if not part.exists() or part.stat().st_size != size:
                subprocess.run(["curl", "--fail", "--location", "--silent", "--show-error",
                                "--retry", "4", "--continue-at", "-", "--output", str(part), url],
                               check=True)
            if part.stat().st_size != size:
                raise ValueError(f"Incomplete download of {name}")
            part.replace(path)
        if path.stat().st_size != size:
            raise ValueError(f"Cached size differs for {name}")
        sources[name] = {"url": url, "bytes": size, "last_modified": modified, "sha256": sha(path)}
        if published and published[name]["sha256"] != sources[name]["sha256"]:
            raise ValueError(f"Official file differs from the published run: {name}")
    return sources


def records(name):
    with gzip.open(RAW / name, "rb") as stream:
        for line in stream:
            yield orjson.loads(line)


def observations(stats):
    population = CFG["population_size"]
    users = random.Random(CFG["split_seed"]).sample(range(population), CFG["sample_users"])
    selected = {str(user).encode(): user for user in users}
    observed = bytearray(population)
    chosen = {u: set() for u in users}
    with (RAW / FILES[0]).open("rb") as stream:
        assert stream.readline().strip() == b"user_id,book_id,is_read,rating,is_reviewed"
        previous, user = None, None
        total = 0
        for line in stream:
            total += 1
            key, _, tail = line.partition(b",")
            if key != previous:
                numeric = int(key)
                if not 0 <= numeric < population:
                    raise ValueError("CSV user population mismatch")
                observed[numeric] = 1
                user = selected.get(key)
                previous = key
            if user is not None:
                book, is_read, rating, reviewed = map(int, tail.split(b","))
                if not 0 <= rating <= 5:
                    raise ValueError("Invalid rating")
                stats["sampled_csv_rows"] += 1
                chosen[user].add((book, is_read, rating, reviewed))
    if sum(observed) != population:
        raise ValueError("Sampling frame did not equal distinct users in complete CSV")
    stats.update({"source_csv_rows": total, "source_distinct_users": sum(observed),
                  "sampled_users": len(users), "distinct_rows": sum(map(len, chosen.values()))})
    stats["duplicate_rows"] = stats["sampled_csv_rows"] - stats["distinct_rows"]
    return chosen


def metadata(needed, stats):
    mapping = {}
    with (RAW / FILES[1]).open(newline="", encoding="utf-8") as stream:
        for row in csv.DictReader(stream):
            short = int(row["book_id_csv"])
            if short in needed:
                book = row["book_id"]
                mapping[short] = book if mapping.get(short, book) == book else None
    ids = set(mapping.values())
    editions = {}
    for book in records(FILES[2]):
        key = book["book_id"]
        if key in ids:
            row = (book.get("work_id") or "", (book.get("title") or "").strip(),
                   tuple(sorted({a["author_id"] for a in book["authors"]})),
                   (book.get("description") or "").strip(), (book.get("language_code") or "").strip())
            editions[key] = row if editions.get(key, row) == row else None

    wanted = {r[0] for r in editions.values() if r and r[0]}
    originals = {}
    for work in records(FILES[3]):
        key = work["work_id"]
        if key in wanted:
            title = (work.get("original_title") or "").strip()
            originals[key] = title if originals.get(key, title) == title else None
    wanted_authors = {a for r in editions.values() if r for a in r[2]}
    names = {a["author_id"]: a["name"].strip() for a in records(FILES[4])
             if a["author_id"] in wanted_authors and a.get("name")}

    documents, links, excluded = {}, {}, {}
    for short in sorted(needed):
        row = editions.get(mapping.get(short))
        if short not in mapping:
            reason = "missing_book_mapping"
        elif mapping[short] is None:
            reason = "conflicting_book_mapping"
        elif mapping[short] not in editions:
            reason = "missing_edition"
        elif row is None:
            reason = "conflicting_edition"
        elif not row[0] or row[0] not in originals:
            reason = "missing_work"
        elif originals[row[0]] is None:
            reason = "conflicting_work"
        elif not (row[1] or originals[row[0]]):
            reason = "no_title"
        else:
            work, title, authors, desc, language = row
            links[short] = work
            fields = documents.setdefault(work, {k: set() for k in ("titles", "authors", "descriptions", "languages")})
            fields["titles"].update(filter(None, (title, originals[work])))
            fields["authors"].update(names[a] for a in authors if a in names)
            if desc:
                fields["descriptions"].add(desc)
            if language:
                fields["languages"].add(language)
            continue
        excluded[short] = reason
    stats["sampled_edition_ids"] = len(needed)
    stats["excluded_editions"] = dict(Counter(excluded.values()))
    return {k: {f: sorted(v) for f, v in row.items()} for k, row in documents.items()}, links, excluded


def normalize(chosen, docs, links, excluded, stats):
    interactions = {}
    reasons, popularity, levels = Counter(), Counter(), Counter()
    for user in sorted(chosen):
        ratings = defaultdict(list)
        for book, _, rating, _ in sorted(chosen[user]):
            if book not in links:
                reasons[excluded[book]] += 1
                continue
            votes = ratings[links[book]]
            if rating:
                votes.append(rating)
        stats["discordant_user_works"] += sum(len(set(v)) > 1 for v in ratings.values())
        merged = {w: statistics.median(v) if v else 0 for w, v in ratings.items()}
        interactions[str(user)] = merged
        popularity.update(w for w, r in merged.items() if r >= 4)
        levels.update(merged.values())
    pairs = sum(map(len, interactions.values()))
    stats.update({"excluded_distinct_rows": dict(reasons), "works": len(docs), "user_work_pairs": pairs,
                  "density_observed": pairs / (len(interactions) * len(docs)),
                  "density_positive": sum(popularity.values()) / (len(interactions) * len(docs)),
                  "merged_observations": stats["distinct_rows"] - sum(reasons.values()) - pairs,
                  "rating_distribution": {str(k): v for k, v in sorted(levels.items())},
                  "users_without_usable_observations": sum(not v for v in interactions.values()),
                  "missing_by_work": {k: sum(not row[k] for row in docs.values()) for k in next(iter(docs.values()))},
                  "work_language_counts_nonexclusive": dict(Counter(v for row in docs.values() for v in row["languages"])),
                  "distinct_positive_users_per_work_histogram": dict(Counter(popularity[w] for w in docs)),
                  "positive_works_per_user_histogram": dict(Counter(sum(v >= 4 for v in row.values())
                                                                     for row in interactions.values()))})
    return interactions


def main():
    stats, costs = {"sampled_csv_rows": 0, "discordant_user_works": 0}, []
    with timed(costs, "source_verification_or_acquisition"):
        sources = acquire()
    with timed(costs, "stream_all_interactions"):
        chosen = observations(stats)
    with timed(costs, "stream_mapping_and_metadata"):
        needed = {book for obs in chosen.values() for book, *_ in obs}
        docs, links, excluded = metadata(needed, stats)
    with timed(costs, "normalize_and_serialize"):
        interactions = normalize(chosen, docs, links, excluded, stats)
        write(PRIVATE / "catalog.json", docs)
        write(PRIVATE / "interactions.json", interactions)
    write(PRIVATE / "population.json", {"population": dict(stats), "sources": sources,
                                        "costs": costs})
    print(f"Prepared {len(interactions)} users and {len(docs)} works.")


if __name__ == "__main__":
    main()
