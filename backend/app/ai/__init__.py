from app.ai.nlp_classifier import classify_complaint, recalculate_priority, DEPARTMENT_PROFILES
from app.ai.duplicate_detector import evaluate_duplicate, haversine_distance_meters, compute_text_similarity
from app.ai.officer_router import suggest_best_officer
from app.ai.civic_assistant import handle_civic_chat

__all__ = [
    'classify_complaint',
    'recalculate_priority',
    'DEPARTMENT_PROFILES',
    'evaluate_duplicate',
    'haversine_distance_meters',
    'compute_text_similarity',
    'suggest_best_officer',
    'handle_civic_chat'
]
