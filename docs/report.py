"""
report.py
Top-level orchestration: CSV path in, structured report dict out.
This is the function a backend API endpoint (or CLI) should call.
"""

from __future__ import annotations
from dataclasses import asdict

from .parser import load_books
from .features import extract_features
from .scoring import compute_axis_scores
from .personas import assign_persona, assign_top_personas


def build_report(csv_path: str, top_n_personas: int = 3) -> dict:
    books = load_books(csv_path)
    features = extract_features(books)
    scores = compute_axis_scores(features)
    primary = assign_persona(scores, features)
    top_personas = assign_top_personas(scores, features, n=top_n_personas)

    return {
        "summary": {
            "books_read": features.n_read,
            "total_shelved": features.n_shelved_total,
            "total_pages_read": features.total_pages,
            "avg_pages_per_book": round(features.avg_pages, 1),
            "avg_rating_given": round(features.avg_rating_given, 2),
            "distinct_genres": features.n_distinct_shelves,
            "top_genres": features.top_shelves,
        },
        "scores": asdict(scores),
        "primary_persona": asdict(primary),
        "top_personas": [asdict(p) for p in top_personas],
    }


if __name__ == "__main__":
    import sys
    import json

    path = sys.argv[1] if len(sys.argv) > 1 else "goodreads_library_export.csv"
    report = build_report(path)
    print(json.dumps(report, indent=2))
