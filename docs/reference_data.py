"""
reference_data.py
Static, hand-curated lookup tables used by the scoring engine.
These are fixed data tables (not learned models) — swap or extend freely.
"""

# Titles widely associated with viral BookTok/BookTube popularity (2018-2025 era).
# Matched case-insensitively against the book title (series suffixes stripped).
ZEITGEIST_TITLES = {
    "the song of achilles", "circe", "fourth wing", "iron flame",
    "a court of thorns and roses", "a court of mist and fury",
    "a court of wings and ruin", "a court of frost and starlight",
    "a court of silver flames", "it ends with us", "it starts with us",
    "the seven husbands of evelyn hugo", "the love hypothesis",
    "verity", "ugly love", "reminders of him", "the hunger games",
    "throne of glass", "crown of midnight", "heir of fire",
    "shadow and bone", "six of crows", "crooked kingdom",
    "the cruel prince", "the invisible life of addie larue",
    "people we meet on vacation", "beach read", "book lovers",
    "twisted love", "haunting adeline", "the housemaid",
    "where the crawdads sing", "the silent patient", "the maid",
    "daisy jones & the six", "tomorrow, and tomorrow, and tomorrow",
    "babel", "a little life", "normal people", "conversations with friends",
    "red white & royal blue", "the atlas six", "legendborn",
    "powerless", "divine rivals", "ruthless vows", "hello beautiful",
    "the woman in me", "yellowface", "iron widow",
}

ZEITGEIST_AUTHORS = {
    "colleen hoover", "sarah j. maas", "rebecca yarros", "taylor jenkins reid",
    "emily henry", "freida mcfadden", "ali hazelwood", "madeline miller",
    "v.e. schwab", "leigh bardugo", "holly black", "elena armas",
    "ana huang", "tarryn fisher", "rin chupeco", "casey mcquiston",
}

# Shelf/genre tags treated as "classics" signals when present, independent of pub year.
CLASSICS_SHELF_HINTS = {"classic", "classics", "literary-fiction", "literature"}

CURRENT_YEAR = 2026
