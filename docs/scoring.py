"""
scoring.py
Converts raw Features into eight 0-100 axis scores.
Every formula here is closed-form and documented — no fitting, no training data,
no black boxes. Change a constant, the score changes predictably.
"""

from __future__ import annotations
import math
from dataclasses import dataclass

from .features import Features
from .reference_data import CURRENT_YEAR


def _clip(x: float, lo: float = 0.0, hi: float = 100.0) -> float:
    return max(lo, min(hi, x))


@dataclass
class AxisScores:
    classics_affinity: float
    zeitgeist: float
    genre_entropy_score: float      # normalized 0-100 version of Shannon entropy
    completion: float
    page_stamina: float
    critic_index: float             # 100 = harsh critic, 0 = generous cheerleader
    comfort_reader: float           # reread rate, scaled
    tbr_spontaneity: float          # 100 = reads the moment it's added, 0 = huge backlog


def score_classics_affinity(f: Features) -> float:
    """
    Log-decay curve on how far the average book's original publication year
    sits from the present, blended with explicit 'classics' shelf tagging.
    A single ancient outlier won't dominate; a *pattern* of old books will.
    """
    if f.avg_original_year == 0:
        return 0.0
    age = max(0, CURRENT_YEAR - f.avg_original_year)
    # 0 years old -> 0, ~50 years old -> ~60, ~150+ years old -> ~95+
    age_component = _clip(100 * (1 - math.exp(-age / 60)))
    pre1970_component = _clip(f.pct_pre_1970)
    shelf_component = _clip(f.classics_shelf_hits / max(f.n_read, 1) * 100 * 3)
    return _clip(0.45 * age_component + 0.35 * pre1970_component + 0.20 * shelf_component)


def score_zeitgeist(f: Features) -> float:
    """
    Share of the read list matching a curated list of viral-era titles/authors,
    scaled up since even devoted trend-followers rarely hit 100% overlap.
    """
    return _clip(f.pct_zeitgeist * 2.2)


def score_genre_entropy(f: Features) -> float:
    """
    Normalizes Shannon entropy against the theoretical max for however many
    distinct shelves this reader actually used (log2(n_shelves)).
    High score = reads broadly across genres. Low score = one-genre loyalist.
    """
    if f.n_distinct_shelves <= 1:
        return 0.0
    max_entropy = math.log2(f.n_distinct_shelves)
    if max_entropy == 0:
        return 0.0
    return _clip((f.genre_entropy / max_entropy) * 100)


def score_completion(f: Features) -> float:
    return _clip(f.completion_rate)


def score_page_stamina(f: Features) -> float:
    """
    Log-scaled average page count: 150pp -> low, 400pp -> ~60, 800pp+ -> ~90+.
    Log scaling avoids letting one 1000-page book skew an otherwise light reader.
    """
    if f.avg_pages == 0:
        return 0.0
    return _clip(100 * (1 - math.exp(-(f.avg_pages - 100) / 250))) if f.avg_pages > 100 else 0.0


def score_critic_index(f: Features) -> float:
    """
    100 = rates harshly and selectively (low average, tight distribution around
    lower stars). 0 = gives everything 5 stars. Blends average rating (inverted)
    with the *rate* of 5-star ratings.
    """
    if f.avg_rating_given == 0:
        return 50.0  # no signal -> neutral
    avg_component = _clip((5 - f.avg_rating_given) / 4 * 100)
    five_star_component = _clip(100 - f.pct_five_star)
    return _clip(0.6 * avg_component + 0.4 * five_star_component)


def score_comfort_reader(f: Features) -> float:
    """Reread rate, scaled up (rereading even 15% of a library is a strong signal)."""
    return _clip(f.reread_rate * 4)


def score_tbr_spontaneity(f: Features) -> float:
    """
    Inverse-log of average days-on-TBR. Same-day/near-instant reads score high
    (impulsive/mood reader); multi-year backlogs score low (deliberate planner).
    """
    if f.n_dated_pairs == 0:
        return 50.0  # no dated data -> neutral, not penalized
    days = f.avg_tbr_days
    return _clip(100 * math.exp(-days / 180))


def compute_axis_scores(f: Features) -> AxisScores:
    return AxisScores(
        classics_affinity=round(score_classics_affinity(f), 1),
        zeitgeist=round(score_zeitgeist(f), 1),
        genre_entropy_score=round(score_genre_entropy(f), 1),
        completion=round(score_completion(f), 1),
        page_stamina=round(score_page_stamina(f), 1),
        critic_index=round(score_critic_index(f), 1),
        comfort_reader=round(score_comfort_reader(f), 1),
        tbr_spontaneity=round(score_tbr_spontaneity(f), 1),
    )
