"""
Quick sanity tests — run with: python3 -m pytest test_analyzer.py -v
(or just: python3 test_analyzer.py)
"""
from datetime import date
from analyzer.parser import Book
from analyzer.features import extract_features
from analyzer.scoring import compute_axis_scores
from analyzer.personas import assign_persona


def make_book(**kwargs) -> Book:
    defaults = dict(
        goodreads_id="1", title="Test Book", author="Test Author",
        my_rating=0, pages=300, year_published=2020, original_pub_year=2020,
        date_read=None, date_added=None, shelves=[], exclusive_shelf="read",
        read_count=1, is_series=False, series_index=None,
    )
    defaults.update(kwargs)
    return Book(**defaults)


def test_classics_heavy_reader_scores_high():
    books = [make_book(original_pub_year=y, shelves=["classic"]) for y in
              [1850, 1880, 1900, 1920, 1950]]
    f = extract_features(books)
    s = compute_axis_scores(f)
    assert s.classics_affinity > 70, f"expected high classics score, got {s.classics_affinity}"


def test_single_genre_loyalist_has_zero_entropy():
    books = [make_book(shelves=["fantasy"]) for _ in range(10)]
    f = extract_features(books)
    s = compute_axis_scores(f)
    assert s.genre_entropy_score == 0.0


def test_perfect_completion_rate():
    books = [make_book(exclusive_shelf="read") for _ in range(5)]
    f = extract_features(books)
    s = compute_axis_scores(f)
    assert s.completion == 100.0


def test_all_five_star_ratings_gives_low_critic_index():
    books = [make_book(my_rating=5.0) for _ in range(10)]
    f = extract_features(books)
    s = compute_axis_scores(f)
    assert s.critic_index < 10, f"expected generous/cheerleader score, got {s.critic_index}"


def test_instant_reads_score_high_spontaneity():
    books = [make_book(date_added=date(2024, 1, 1), date_read=date(2024, 1, 2))
             for _ in range(5)]
    f = extract_features(books)
    s = compute_axis_scores(f)
    assert s.tbr_spontaneity > 90


def test_persona_assignment_runs_without_error():
    books = [make_book(shelves=["fantasy"], my_rating=5.0) for _ in range(10)]
    f = extract_features(books)
    s = compute_axis_scores(f)
    persona = assign_persona(s, f)
    assert persona.name  # just confirm it returns something


if __name__ == "__main__":
    import sys
    tests = [v for k, v in list(globals().items()) if k.startswith("test_")]
    failed = 0
    for t in tests:
        try:
            t()
            print(f"PASS  {t.__name__}")
        except AssertionError as e:
            failed += 1
            print(f"FAIL  {t.__name__}: {e}")
    sys.exit(1 if failed else 0)
