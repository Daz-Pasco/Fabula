from sklearn.feature_extraction.text import TfidfVectorizer

_word_ngrams = TfidfVectorizer(
    ngram_range=(1, 2), strip_accents="unicode"
).build_analyzer()


def thematic_terms(fields):
    if isinstance(fields, str):
        fields = [fields]
    return (term for field in fields for term in _word_ngrams(field))
