"""
features.py
Turns a list of Book objects into aggregate numeric features.
Pure arithmetic — every function here is auditable by hand.
"""

from __future__ import annotations
import math
from collections import Counter
from dataclasses import dataclass

from .parser import Book
from .reference_data import (
    ZEITGEIST_TITLES, ZEITGEIST_AUTHORS, CLASSICS_SHELF_HINTS, CURRENT_YEAR
)


def _strip_series_suffix(title: str) -> str:
    # "Circe" stays as is; "Six of Crows (Six of Crows, #1)" -> "six of crows"
    base = title.split(" (")[0]
    return base.strip().lower()


@dataclass
class Features:
    n_read: int
    n_shelved_total: int
    n_to_read: int

    avg_pages: float
    total_pages: int
    median_pages: float

    avg_original_year: float
    pct_pre_1970: float
    classics_shelf_hits: int

    zeitgeist_hits: int
    pct_zeitgeist: float

    genre_entropy: float                # 0 = one genre only, higher = more varied
    n_distinct_shelves: int
    top_shelves: list[tuple[str, int]]

    completion_rate: float              # read / (read + to_read + on_hold)

    avg_rating_given: float
    rating_stddev: float
    n_five_star: int
    pct_five_star: float

    reread_rate: float                  # fraction with read_count > 1
    n_rereads: int

    series_rate: float                  # fraction of read books that are series entries
    avg_tbr_days: float                 # avg days between date_added and date_read
    n_dated_pairs: int


def _mean(values: list[float]) -> float:
    return sum(values) / len(values) if values else 0.0


def _stddev(values: list[float]) -> float:
    if len(values) < 2:
        return 0.0
    m = _mean(values)
    var = sum((v - m) ** 2 for v in values) / (len(values) - 1)
    return math.sqrt(var)


def _median(values: list[float]) -> float:
    if not values:
        return 0.0
    s = sorted(values)
    n = len(s)
    mid = n // 2
    return s[mid] if n % 2 else (s[mid - 1] + s[mid]) / 2


def extract_features(all_books: list[Book]) -> Features:
    read = [b for b in all_books if b.exclusive_shelf == "read"]
    to_read = [b for b in all_books if b.exclusive_shelf == "to-read"]
    on_hold = [b for b in all_books if b.exclusive_shelf == "on-hold"]

    n_read = len(read)

    # --- Pages ---
    pages = [b.pages for b in read if b.pages]
    avg_pages = _mean(pages)
    total_pages = sum(pages)
    median_pages = _median(pages)

    # --- Era / classics ---
    years = [b.original_pub_year for b in read if b.original_pub_year]
    avg_original_year = _mean(years)
    pre_1970 = [y for y in years if y < 1970]
    pct_pre_1970 = (len(pre_1970) / len(years) * 100) if years else 0.0
    classics_shelf_hits = sum(
        1 for b in read if set(s.lower() for s in b.shelves) & CLASSICS_SHELF_HINTS
    )

    # --- Zeitgeist / booktok ---
    zeitgeist_hits = 0
    for b in read:
        title_key = _strip_series_suffix(b.title)
        author_key = b.author.strip().lower()
        if title_key in ZEITGEIST_TITLES or author_key in ZEITGEIST_AUTHORS:
            zeitgeist_hits += 1
    pct_zeitgeist = (zeitgeist_hits / n_read * 100) if n_read else 0.0

    # --- Genre entropy (Shannon entropy over shelf tags, excluding admin shelves) ---
    admin_shelves = {"read", "to-read", "currently-reading", "on-hold"}
    shelf_counter: Counter[str] = Counter()
    for b in read:
        for s in b.shelves:
            key = s.strip().lower()
            if key and key not in admin_shelves and not key.startswith("to-read"):
                shelf_counter[key] += 1

    total_tags = sum(shelf_counter.values())
    genre_entropy = 0.0
    if total_tags:
        for count in shelf_counter.values():
            p = count / total_tags
            genre_entropy -= p * math.log2(p)
    top_shelves = shelf_counter.most_common(5)

    # --- Completion rate ---
    denom = len(read) + len(to_read) + len(on_hold)
    completion_rate = (len(read) / denom * 100) if denom else 0.0

    # --- Ratings ---
    ratings = [b.my_rating for b in read if b.my_rating > 0]
    avg_rating_given = _mean(ratings)
    rating_stddev = _stddev(ratings)
    n_five_star = sum(1 for r in ratings if r == 5.0)
    pct_five_star = (n_five_star / len(ratings) * 100) if ratings else 0.0

    # --- Rereads ---
    rereads = [b for b in read if b.read_count and b.read_count > 1]
    n_rereads = len(rereads)
    reread_rate = (n_rereads / n_read * 100) if n_read else 0.0

    # --- Series bingeing ---
    series_books = [b for b in read if b.is_series]
    series_rate = (len(series_books) / n_read * 100) if n_read else 0.0

    # --- TBR behavior: days between adding and reading ---
    tbr_days = []
    for b in read:
        if b.date_added and b.date_read:
            delta = (b.date_read - b.date_added).days
            if delta >= 0:
                tbr_days.append(delta)
    avg_tbr_days = _mean(tbr_days)

    return Features(
        n_read=n_read,
        n_shelved_total=len(all_books),
        n_to_read=len(to_read),
        avg_pages=avg_pages,
        total_pages=total_pages,
        median_pages=median_pages,
        avg_original_year=avg_original_year,
        pct_pre_1970=pct_pre_1970,
        classics_shelf_hits=classics_shelf_hits,
        zeitgeist_hits=zeitgeist_hits,
        pct_zeitgeist=pct_zeitgeist,
        genre_entropy=genre_entropy,
        n_distinct_shelves=len(shelf_counter),
        top_shelves=top_shelves,
        completion_rate=completion_rate,
        avg_rating_given=avg_rating_given,
        rating_stddev=rating_stddev,
        n_five_star=n_five_star,
        pct_five_star=pct_five_star,
        reread_rate=reread_rate,
        n_rereads=n_rereads,
        series_rate=series_rate,
        avg_tbr_days=avg_tbr_days,
        n_dated_pairs=len(tbr_days),
    )
