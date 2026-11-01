import math
import re
from collections import Counter

def haversine_distance_meters(lat1, lon1, lat2, lon2):
    """
    Calculate the great circle distance in meters between two coordinates.
    """
    if lat1 is None or lon1 is None or lat2 is None or lon2 is None:
        return 999999.0  # unknown distance
        
    R = 6371000  # Radius of Earth in meters
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)
    
    a = math.sin(delta_phi / 2.0)**2 + \
        math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0)**2
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    
    return round(R * c, 1)

def compute_text_similarity(text1, text2):
    """
    Computes semantic and lexical similarity between two descriptions
    using TF-IDF term vector cosine similarity + n-gram overlap.
    """
    if not text1 or not text2:
        return 0.0
        
    def get_terms(s):
        s_clean = re.sub(r'[^\w\s]', ' ', s.lower())
        tokens = [w for w in s_clean.split() if len(w) > 2]
        # Generate word unigrams and bigrams
        unigrams = tokens
        bigrams = [f"{tokens[i]}_{tokens[i+1]}" for i in range(len(tokens)-1)]
        return Counter(unigrams + bigrams)
        
    t1 = get_terms(text1)
    t2 = get_terms(text2)
    
    all_keys = set(t1.keys()).union(set(t2.keys()))
    if not all_keys:
        return 0.0
        
    dot_product = sum(t1.get(k, 0) * t2.get(k, 0) for k in all_keys)
    magnitude1 = math.sqrt(sum(v**2 for v in t1.values()))
    magnitude2 = math.sqrt(sum(v**2 for v in t2.values()))
    
    if magnitude1 == 0 or magnitude2 == 0:
        return 0.0
        
    cosine = dot_product / (magnitude1 * magnitude2)
    
    # Also calculate Jaccard set overlap on root words
    words1 = set(w for w in re.sub(r'[^\w\s]', ' ', text1.lower()).split() if len(w) > 2)
    words2 = set(w for w in re.sub(r'[^\w\s]', ' ', text2.lower()).split() if len(w) > 2)
    jaccard = len(words1.intersection(words2)) / len(words1.union(words2)) if words1.union(words2) else 0.0
    
    # Combined lexical and n-gram similarity
    return round((0.70 * cosine) + (0.30 * jaccard), 3)

def evaluate_duplicate(new_complaint, candidate_master):
    """
    Compares a new complaint with an active candidate master complaint.
    Returns composite score, distance, text similarity, and duplicate match verdict.
    """
    # 1. Geographic distance
    distance_meters = haversine_distance_meters(
        new_complaint.get('latitude'),
        new_complaint.get('longitude'),
        candidate_master.latitude,
        candidate_master.longitude
    )
    
    # Distance scoring (0 to 1)
    if distance_meters <= 50.0:
        spatial_score = 1.0
    elif distance_meters <= 150.0:
        spatial_score = 0.85
    elif distance_meters <= 350.0:
        spatial_score = 0.65
    elif distance_meters <= 600.0:
        spatial_score = 0.35
    elif distance_meters <= 1000.0:
        spatial_score = 0.15
    else:
        spatial_score = 0.0
        
    # 2. Text semantic similarity
    text1 = f"{new_complaint.get('title', '')} {new_complaint.get('description', '')}"
    text2 = f"{candidate_master.title} {candidate_master.description}"
    text_similarity = compute_text_similarity(text1, text2)
    
    # 3. Department and Category matching
    dept_match = 1.0 if new_complaint.get('department_id') == candidate_master.department_id else 0.0
    category_match = 1.0 if (new_complaint.get('category') or '').lower() == (candidate_master.category or '').lower() else 0.4
    cat_dept_score = (0.6 * dept_match) + (0.4 * category_match)
    
    # If departments do not match, cannot be a duplicate
    if dept_match == 0:
        return {
            'is_duplicate': False,
            'is_candidate': False,
            'composite_score': 0.0,
            'distance_meters': distance_meters,
            'text_similarity': text_similarity,
            'reason': 'Different municipal departments'
        }
        
    # Weighted composite score
    composite_score = round(
        (0.50 * text_similarity) + (0.35 * spatial_score) + (0.15 * cat_dept_score),
        3
    )
    
    # Decision thresholds
    # High confidence: distance < 350m AND composite >= 0.62 (or same category within 150m and text_sim > 0.45)
    is_auto_duplicate = (distance_meters <= 350.0 and composite_score >= 0.62) or \
                        (distance_meters <= 150.0 and category_match == 1.0 and text_similarity >= 0.42)
                        
    # Candidate for review
    is_candidate = composite_score >= 0.48 and distance_meters <= 600.0
    
    reason = ""
    if is_auto_duplicate:
        reason = f"High spatial ({round(distance_meters)}m) & semantic similarity ({round(text_similarity*100)}%) with Master #{candidate_master.master_code}"
    elif is_candidate:
        reason = f"Potential match ({round(distance_meters)}m, {round(text_similarity*100)}% sim) flagged for review"
    else:
        reason = "Distinct civic issue"
        
    return {
        'is_duplicate': is_auto_duplicate,
        'is_candidate': is_candidate,
        'composite_score': composite_score,
        'distance_meters': distance_meters,
        'text_similarity': text_similarity,
        'spatial_score': spatial_score,
        'reason': reason
    }
