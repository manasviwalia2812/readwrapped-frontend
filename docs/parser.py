"""
parser.py
Loads a Goodreads library export CSV into a list of clean Book records.
No external calls, no ML — just careful parsing of a famously messy CSV format.
"""

from __future__ import annotations
import csv
import re
from dataclasses import dataclass, field
from datetime import date
from typing import Optional


@dataclass
class Book:
    goodreads_id: str
    title: str
    author: str
    my_rating: float                    # 0 = not rated
    pages: Optional[int]
    year_published: Optional[int]
    original_pub_year: Optional[int]
    date_read: Optional[date]
    date_added: Optional[date]
    shelves: list[str] = field(default_factory=list)
    exclusive_shelf: str = ""           # read / to-read / currently-reading / on-hold
    read_count: int = 0
    is_series: bool = False             # title contains "(Series, #N)" style marker
    series_index: Optional[float] = None


_SERIES_RE = re.compile(r"#\s*(\d+(\.\d+)?)")


def _clean_isbn(raw: str) -> str:
    # Goodreads exports ISBNs as ="1234567890" to prevent Excel mangling
    return raw.strip().strip('="').strip('"')


def _parse_int(raw: str) -> Optional[int]:
    raw = (raw or "").strip()
    if not raw or not raw.isdigit():
        return None
    return int(raw)


def _parse_date(raw: str) -> Optional[date]:
    raw = (raw or "").strip()
    if not raw:
        return None
    try:
        y, m, d = raw.split("/")
        return date(int(y), int(m), int(d))
    except (ValueError, AttributeError):
        return None


def _parse_series(title: str) -> tuple[bool, Optional[float]]:
    match = _SERIES_RE.search(title)
    if not match:
        return False, None
    return True, float(match.group(1))


def load_books(csv_path: str) -> list[Book]:
    """Parse a Goodreads export CSV into a list of Book objects."""
    books: list[Book] = []

    with open(csv_path, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            title = (row.get("Title") or "").strip()
            is_series, series_idx = _parse_series(title)

            shelves_raw = (row.get("Bookshelves") or "").strip()
            shelves = [s.strip() for s in shelves_raw.split(",") if s.strip()]

            try:
                rating = float(row.get("My Rating") or 0)
            except ValueError:
                rating = 0.0

            try:
                read_count = int(row.get("Read Count") or 0)
            except ValueError:
                read_count = 0

            books.append(
                Book(
                    goodreads_id=(row.get("Book Id") or "").strip(),
                    title=title,
                    author=(row.get("Author") or "").strip(),
                    my_rating=rating,
                    pages=_parse_int(row.get("Number of Pages", "")),
                    year_published=_parse_int(row.get("Year Published", "")),
                    original_pub_year=_parse_int(row.get("Original Publication Year", "")),
                    date_read=_parse_date(row.get("Date Read", "")),
                    date_added=_parse_date(row.get("Date Added", "")),
                    shelves=shelves,
                    exclusive_shelf=(row.get("Exclusive Shelf") or "").strip(),
                    read_count=read_count,
                    is_series=is_series,
                    series_index=series_idx,
                )
            )
    return books


def only_read(books: list[Book]) -> list[Book]:
    """Filter to books the user has actually finished."""
    return [b for b in books if b.exclusive_shelf == "read"]
