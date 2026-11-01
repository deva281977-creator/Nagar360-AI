def suggest_best_officer(officers, department_id, ward=None, city=None):
    """
    Ranks eligible municipal officers using transparent multi-criteria rule scoring:
    1. Department match (Prerequisite)
    2. Availability (Prerequisite: is_available == True)
    3. Caseload headroom (40% weight): (max_active - current_active) / max_active
    4. Ward / Geographic Coverage match (35% weight)
    5. Officer Performance Rating (25% weight)
    """
    eligible = [o for o in officers if o.department_id == department_id and o.is_available]
    if not eligible:
        # Fallback to any officer in the department even if busy
        eligible = [o for o in officers if o.department_id == department_id]
        if not eligible:
            return None, "No officers registered in this department"
            
    scored_candidates = []
    
    for off in eligible:
        # 1. Caseload headroom (0 - 40 pts)
        max_cases = max(1, off.max_active_cases)
        active_cases = off.active_cases_count
        capacity_ratio = max(0.0, (max_cases - active_cases) / max_cases)
        caseload_points = capacity_ratio * 40.0
        
        # 2. Ward / Geographic coverage (0 - 35 pts)
        coverage = (off.ward_coverage or '').lower()
        ward_str = (ward or '').lower()
        if ward_str and ward_str in coverage:
            geo_points = 35.0
            geo_reason = f"Direct ward match ({ward})"
        elif 'all' in coverage or 'central' in coverage:
            geo_points = 25.0
            geo_reason = "City-wide / zonal coverage"
        else:
            geo_points = 10.0
            geo_reason = "Nearby ward coverage"
            
        # 3. Rating score (0 - 25 pts)
        rating = off.rating or 4.0
        rating_points = (min(5.0, max(1.0, rating)) / 5.0) * 25.0
        
        total_score = round(caseload_points + geo_points + rating_points, 1)
        
        explanation = (
            f"Selected {off.user.name if off.user else 'Officer'} ({off.designation}): "
            f"{geo_reason}, active caseload {active_cases}/{max_cases} "
            f"({round(capacity_ratio*100)}% free capacity), rating {rating}★"
        )
        
        scored_candidates.append({
            'officer': off,
            'officer_id': off.id,
            'total_score': total_score,
            'caseload_points': caseload_points,
            'geo_points': geo_points,
            'rating_points': rating_points,
            'explanation': explanation
        })
        
    scored_candidates.sort(key=lambda x: x['total_score'], reverse=True)
    best = scored_candidates[0]
    return best['officer'], best['explanation']
