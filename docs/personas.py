"""
personas.py
Threshold-based persona assignment. Rules are checked in order; the first
matching rule wins. This is intentionally simple and fully inspectable —
a product person should be able to read this file and know exactly why
a user got their result, and tune it by editing numbers.
"""

from __future__ import annotations
from dataclasses import dataclass

from .scoring import AxisScores
from .features import Features


@dataclass
class Persona:
    name: str
    tagline: str
    reason: str


@dataclass
class Rule:
    persona_name: str
    tagline: str
    condition: callable          # (AxisScores, Features) -> bool
    reason_fn: callable          # (AxisScores, Features) -> str


def _bt(a: AxisScores, f: Features) -> bool:
    return a.zeitgeist >= 55 and a.completion >= 60


def _classics(a: AxisScores, f: Features) -> bool:
    return a.classics_affinity >= 65 and a.genre_entropy_score <= 60


def _explorer(a: AxisScores, f: Features) -> bool:
    return a.genre_entropy_score >= 75


def _loyalist(a: AxisScores, f: Features) -> bool:
    return a.genre_entropy_score <= 25 and f.n_distinct_shelves >= 1


def _completionist(a: AxisScores, f: Features) -> bool:
    return a.completion >= 90 and f.n_read >= 10


def _mood_reader(a: AxisScores, f: Features) -> bool:
    return a.tbr_spontaneity >= 70


def _planner(a: AxisScores, f: Features) -> bool:
    return a.tbr_spontaneity <= 25 and f.n_dated_pairs >= 5


def _tome_slayer(a: AxisScores, f: Features) -> bool:
    return a.page_stamina >= 75


def _harsh_critic(a: AxisScores, f: Features) -> bool:
    return a.critic_index >= 70


def _cheerleader(a: AxisScores, f: Features) -> bool:
    return a.critic_index <= 25 and f.avg_rating_given > 0


def _comfort_reader(a: AxisScores, f: Features) -> bool:
    return a.comfort_reader >= 40


def _series_binger(a: AxisScores, f: Features) -> bool:
    return f.series_rate >= 55


RULES: list[Rule] = [
    Rule(
        "The BookToker",
        "Your shelf reads like the FYP.",
        _bt,
        lambda a, f: f"{f.zeitgeist_hits} of your {f.n_read} reads are certified viral-era hits, "
                     f"and you finish what you start ({a.completion:.0f}% completion).",
    ),
    Rule(
        "The Classicist",
        "You'd rather argue with a dead author than trend with a live one.",
        _classics,
        lambda a, f: f"Your average book was originally published around {f.avg_original_year:.0f}, "
                     f"and {f.pct_pre_1970:.0f}% of your reads predate 1970.",
    ),
    Rule(
        "The Tome Slayer",
        "Page counts are a suggestion you routinely ignore.",
        _tome_slayer,
        lambda a, f: f"You average {f.avg_pages:.0f} pages per book across {f.total_pages:,} total pages read.",
    ),
    Rule(
        "The Genre Explorer",
        "Loyalty is for other readers.",
        _explorer,
        lambda a, f: f"Your shelf spans {f.n_distinct_shelves} distinct genres with no single one dominating.",
    ),
    Rule(
        "The Genre Loyalist",
        "You found your lane and you're staying in it.",
        _loyalist,
        lambda a, f: f"Your top genre is '{f.top_shelves[0][0]}'" if f.top_shelves
                     else "You keep tightly within a small set of genres.",
    ),
    Rule(
        "The Harsh Critic",
        "Five stars is earned, not given.",
        _harsh_critic,
        lambda a, f: f"You average {f.avg_rating_given:.1f}/5 stars and only {f.pct_five_star:.0f}% of "
                     f"your ratings are perfect scores.",
    ),
    Rule(
        "The Cheerleader",
        "Every book is somebody's favorite, and you agree.",
        _cheerleader,
        lambda a, f: f"You average {f.avg_rating_given:.1f}/5 stars — generosity is your love language.",
    ),
    Rule(
        "The Comfort Rereader",
        "Why read something new when an old favorite is right there?",
        _comfort_reader,
        lambda a, f: f"{f.n_rereads} of your books have been read more than once.",
    ),
    Rule(
        "The Series Binger",
        "One book was never going to be enough.",
        _series_binger,
        lambda a, f: f"{f.series_rate:.0f}% of what you read belongs to a numbered series.",
    ),
    Rule(
        "The Impulse Reader",
        "It goes on the shelf and gets read practically the same day.",
        _mood_reader,
        lambda a, f: f"You read books an average of {f.avg_tbr_days:.0f} days after adding them.",
    ),
    Rule(
        "The Meticulous Planner",
        "Your TBR is a long-term investment strategy.",
        _planner,
        lambda a, f: f"Books sit on your list for an average of {f.avg_tbr_days:.0f} days before you get to them.",
    ),
    Rule(
        "The Completionist",
        "If it's on the list, it gets finished.",
        _completionist,
        lambda a, f: f"You've completed {a.completion:.0f}% of everything you've ever shelved.",
    ),
]

DEFAULT_PERSONA = Persona(
    name="The Balanced Reader",
    tagline="No single axis dominates — which is its own kind of rare.",
    reason="Your scores are spread evenly across categories rather than spiking in one direction.",
)


def assign_persona(scores: AxisScores, features: Features) -> Persona:
    for rule in RULES:
        if rule.condition(scores, features):
            return Persona(
                name=rule.persona_name,
                tagline=rule.tagline,
                reason=rule.reason_fn(scores, features),
            )
    return DEFAULT_PERSONA


def assign_top_personas(scores: AxisScores, features: Features, n: int = 3) -> list[Persona]:
    """Return up to n matching personas (for a 'you're a mix of X, Y, Z' view)."""
    matches = []
    for rule in RULES:
        if rule.condition(scores, features):
            matches.append(Persona(
                name=rule.persona_name,
                tagline=rule.tagline,
                reason=rule.reason_fn(scores, features),
            ))
        if len(matches) >= n:
            break
    return matches or [DEFAULT_PERSONA]
