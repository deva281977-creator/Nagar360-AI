import re
import math
from collections import Counter

# 12 Municipal Departments Keyword Profiles
DEPARTMENT_PROFILES = {
    'ELEC': {
        'name': 'Electrical Department',
        'keywords': ['light', 'streetlight', 'lamp', 'pole', 'electric', 'electricity', 'wire', 'cable', 'transformer',
                     'spark', 'sparking', 'blackout', 'power', 'bulb', 'meter', 'shock', 'hanging wire', 'fuse', 'dark',
                     'phase', 'current', 'eb', 'tneb', 'junction box', 'illumination', 'streetlight not working',
                     'தெருவிளக்கு', 'மின்சாரம்', 'மின்கம்பம்', 'கம்பம்', 'மின் கம்பி', 'ஸ்பார்க்', 'இருட்டு', 'மின் தடை', 'விளக்கு'],
        'default_category': 'Streetlight Malfunction',
        'categories': ['Streetlight Malfunction', 'Hanging Electric Cable', 'Transformer Sparking', 'Damaged Electric Pole', 'Frequent Power Outage', 'Exposed Underground Cable']
    },
    'SANI': {
        'name': 'Sanitation & Drainage Department',
        'keywords': ['garbage', 'trash', 'waste', 'dump', 'dustbin', 'bin', 'debris', 'cleaning', 'sweep', 'sweeper',
                     'litter', 'smell', 'foul', 'rotting', 'overflowing bin', 'solid waste', 'plastic', 'carcass', 'sanitary',
                     'drainage blockage', 'sewage', 'drain', 'drainage',
                     'குப்பை', 'கழிவு', 'குப்பைத்தொட்டி', 'தூய்மை', 'நாற்றம்', 'துர்நாற்றம்', 'அழுக்கு', 'துப்புரவு'],
        'default_category': 'Overflowing Garbage Bin',
        'categories': ['Overflowing Garbage Bin', 'Uncollected Street Waste', 'Illegal Debris Dumping', 'Public Littering', 'Dead Animal Carcass Removal', 'Biomedical Waste Disposal']
    },
    'WATR': {
        'name': 'Water Supply Department',
        'keywords': ['pipe', 'pipeline', 'leak', 'leakage', 'burst', 'drinking water', 'contamination', 'dirty water',
                     'low pressure', 'no water', 'tanker', 'valve', 'main line', 'water supply', 'smelly water', 'chlorine', 'metro water', 'water leakage',
                     'குடிநீர்', 'தண்ணீர்', 'குழாய்', 'கசிவு', 'குழாய் உடைப்பு', 'தண்ணீர் இல்லை', 'குடிநீர் கசிவு'],
        'default_category': 'Drinking Water Pipe Leakage',
        'categories': ['Drinking Water Pipe Leakage', 'Water Supply Interruption', 'Contaminated Drinking Water', 'Low Water Pressure', 'Damaged Valve / Sluice', 'Illegal Borewell / Extraction']
    },
    'DRAN': {
        'name': 'Sanitation & Drainage Department',
        'keywords': ['drain', 'drainage', 'sewer', 'sewerage', 'gutter', 'manhole', 'overflow', 'clog', 'clogged',
                     'blockage', 'sewage', 'stagnant water', 'dirty water', 'choked', 'stormwater', 'backflow', 'suction', 'drainage blockage',
                     'சாக்கடை', 'வடிகால்', 'கழிவுநீர்', 'மேன்ஹோல்', 'அடைப்பு', 'தேங்கிய நீர்', 'பாதாள சாக்கடை'],
        'default_category': 'Blocked Stormwater Drain',
        'categories': ['Blocked Stormwater Drain', 'Sewage Manhole Overflow', 'Broken Manhole Cover', 'Stagnant Gutter Water', 'Underground Sewer Blockage', 'Flooded Subway / Culvert']
    },
    'ROAD': {
        'name': 'Roads & Infrastructure Department',
        'keywords': ['road', 'pothole', 'potholes', 'asphalt', 'tar', 'crater', 'broken road', 'cave in', 'speed breaker',
                     'pavement', 'footpath', 'curb', 'trench', 'dug', 'damaged road', 'uneven', 'resurfacing', 'paver blocks', 'road pothole',
                     'சாலை', 'பள்ளம்', 'குழி', 'தார் சாலை', 'சேதமடைந்த சாலை', 'நடைபாதை', 'ரோடு'],
        'default_category': 'Deep Road Pothole',
        'categories': ['Deep Road Pothole', 'Damaged Road Surface', 'Dangerous Road Cave-in', 'Illegal Speed Breaker', 'Broken Footpath Paver', 'Unfilled Cable Trench']
    },
    'TRFF': {
        'name': 'Traffic',
        'keywords': ['traffic', 'signal', 'light', 'junction', 'congestion', 'sign', 'signboard', 'zebra', 'crossing',
                     'median', 'divider', 'illegal parking', 'encroachment', 'jam', 'barrier', 'u turn', 'roundabout', 'sensor',
                     'போக்குவரத்து', 'சிக்னல்', 'நெரிசல்', 'தடுப்பு'],
        'default_category': 'Defective Traffic Signal',
        'categories': ['Defective Traffic Signal', 'Damaged Median / Barrier', 'Missing Caution Signboard', 'Obstructed Zebra Crossing', 'Persistent Gridlock Hotspot', 'Damaged Convex Mirror']
    },
    'PUBH': {
        'name': 'Public Health Department',
        'keywords': ['health', 'mosquito', 'dengue', 'malaria', 'fogging', 'spraying', 'clinic', 'hospital', 'disease',
                     'infection', 'food safety', 'unhygienic', 'hotel', 'stale food', 'larva', 'larvae', 'contagious', 'rats', 'pest',
                     'breeding', 'mosquito breeding', 'public health', 'epidemic', 'sanitation health', 'health risk', 'health hazard', 'stagnant water mosquito',
                     'கொசு', 'டெங்கு', 'மலேரியா', 'மருத்துவமனை', 'தொற்று', 'மருந்து தெளிப்பு', 'கொசு உற்பத்தி'],
        'default_category': 'Mosquito Breeding & Fogging Request',
        'categories': ['Mosquito Breeding & Fogging Request', 'Public Health Hazard', 'Stagnant Water Mosquito Breeding', 'Unhygienic Food Stall', 'Rodent / Pest Infestation', 'Defective Primary Health Centre']
    },
    'ANIM': {
        'name': 'Animal Control',
        'keywords': ['dog', 'dogs', 'stray', 'stray dogs', 'bite', 'biting', 'barking', 'rabies', 'cattle', 'cow', 'cows',
                     'bull', 'monkey', 'menace', 'animal', 'pig', 'stray cattle', 'aggressive dog', 'puppies', 'corpse',
                     'நாய்', 'தெருநாய்', 'மாடு', 'கால்நடை', 'குரங்கு', 'கடி', 'வெறிநாய்'],
        'default_category': 'Aggressive Stray Dog Pack',
        'categories': ['Aggressive Stray Dog Pack', 'Stray Cattle Causing Traffic Hazard', 'Rabid Animal Alert', 'Monkey Menace in Residential Area', 'Injured Stray Animal Rescue', 'Animal Birth Control (ABC) Request']
    },
    'PARK': {
        'name': 'Parks and Horticulture',
        'keywords': ['park', 'tree', 'branch', 'fallen tree', 'pruning', 'branches', 'garden', 'grass', 'lawn', 'bench',
                     'children play', 'swing', 'slide', 'horticulture', 'sapling', 'overgrown', 'weeds', 'jogging track',
                     'பூங்கா', 'மரம்', 'கிளை', 'விழுந்த மரம்', 'புல்வெளி', 'ஊஞ்சல்'],
        'default_category': 'Dangerous Overhanging Tree Branch',
        'categories': ['Dangerous Overhanging Tree Branch', 'Fallen Tree Blocking Road', 'Damaged Park Children Play Equipment', 'Unmaintained Park Lawn & Weeds', 'Broken Park Benches / Lights', 'Defective Walking Track']
    },
    'TOWN': {
        'name': 'Town Planning',
        'keywords': ['construction', 'building', 'illegal building', 'unauthorized', 'plan', 'setback', 'deviation',
                     'demolition', 'floor', 'zoning', 'permit', 'violation', 'compound wall', 'commercial', 'structural',
                     'கட்டிடம்', 'கட்டுமானம்', 'அங்கீகரிக்கப்படாத'],
        'default_category': 'Unauthorized Building Construction',
        'categories': ['Unauthorized Building Construction', 'Violation of Building Plan / Setback', 'Hazardous Dilapidated Structure', 'Illegal Commercial Conversion', 'Unauthorized Mobile Tower', 'Compound Wall Encroachment']
    },
    'REV': {
        'name': 'Revenue and Encroachment',
        'keywords': ['encroachment', 'hawker', 'footpath shop', 'vendor', 'eviction', 'government land', 'property tax',
                     'tax', 'survey', 'patta', 'ownership', 'illegal occupation', 'shed', 'temporary shop', 'tarp',
                     'ஆக்கிரமிப்பு', 'வரி', 'சாலையோர கடை', 'நடைபாதை கடை'],
        'default_category': 'Footpath Encroachment by Hawkers',
        'categories': ['Footpath Encroachment by Hawkers', 'Government Land Encroachment', 'Illegal Permanent Shop Extension', 'Property Tax Assessment Discrepancy', 'Obstructed Public Pathway', 'Unauthorized Hoardings / Banners']
    },
    'EDUC': {
        'name': 'Education',
        'keywords': ['school', 'corporation school', 'classroom', 'student', 'teacher', 'desk', 'bench', 'blackboard',
                     'school toilet', 'drinking water school', 'midday meal', 'noon meal', 'playground school', 'compound school',
                     'பள்ளி', 'மாணவர்', 'வகுப்பறை', 'பள்ளி கழிப்பறை'],
        'default_category': 'Municipal School Facility Repair',
        'categories': ['Municipal School Facility Repair', 'School Sanitation & Restroom Issue', 'Drinking Water Shortage at School', 'School Compound Wall Damage', 'Defective Classroom Lights / Fans', 'Playground Maintenance']
    }
}

SEVERITY_KEYWORDS = {
    'critical': ['fire', 'spark', 'sparking', 'live wire', 'open wire', 'collapsed', 'cave in', 'hospital',
                 'danger', 'death', 'casualty', 'drowning', 'manhole open', 'poisonous', 'dengue', 'rabies',
                 'burst', 'emergency', 'life threatening', 'school kids', 'children', 'urgent', 'disaster',
                 'hanging wire', 'hanging wires',
                 'தீ', 'மின் அதிர்ச்சி', 'ஆபத்து', 'உயிருக்கு ஆபத்து', 'மரண', 'அவசரம்'],
    'high': ['flood', 'flooded', 'flooding', 'blackout', 'blocked completely', 'accident', 'overflowing sewage',
             'deep', 'stray cattle', 'dog bite', 'no water', 'major', 'impassable', 'contaminated', 'broken pole',
             'foul smell', 'epidemic', 'not working', 'pitch dark', 'dark', 'dangerous',
             'வெள்ளம்', 'இருட்டு', 'வேலை செய்யவில்லை', 'நாய் கடி', 'கடும் நாற்றம்', 'முழு அடைப்பு', 'இருட்டாக'],
    'medium': ['pothole', 'leaking', 'clogged', 'garbage', 'debris', 'flickering', 'broken', 'smell', 'hawkers',
               'tree branch', 'darkness', 'delay', 'rough', 'uneven', 'damaged', 'பள்ளம்', 'குப்பை', 'கசிவு', 'சேதம்'],
    'low': ['pruning', 'minor', 'cosmetic', 'faded', 'suggestion', 'dim', 'slow', 'dustbin full', 'request', 'clean', 'சின்ன', 'சுத்தம்']
}

def clean_text(text):
    if not text:
        return ""
    return re.sub(r'[^\w\s]', ' ', text.lower())

def tokenize(text):
    words = clean_text(text).split()
    # Remove standard English stopwords
    stopwords = {'a', 'an', 'the', 'is', 'are', 'was', 'were', 'at', 'by', 'for', 'in', 'of', 'on', 'to', 'with', 'and', 'or', 'near', 'from', 'our', 'this', 'that', 'there', 'please'}
    return [w for w in words if w not in stopwords and len(w) > 1]

def classify_complaint(title, description):
    """
    Classifies a civic complaint:
    1. Identifies the most relevant department.
    2. Suggests specific category.
    3. Calculates severity (Low, Medium, High, Critical).
    4. Calculates priority score (0-100) and factors.
    """
    full_text = f"{title or ''} {description or ''}".lower()
    tokens = tokenize(full_text)
    token_counts = Counter(tokens)
    
    title_text = (title or '').lower()
    
    # 1. Department Scoring
    dept_scores = {}
    for code, dept in DEPARTMENT_PROFILES.items():
        score = 0
        for kw in dept['keywords']:
            # Exact phrase match in title gets 10 points, in full text gets 4 points
            if kw in title_text:
                score += 10
            elif kw in full_text:
                score += 4
            # Individual token matches
            kw_tokens = kw.split()
            for kt in kw_tokens:
                if kt in title_text:
                    score += token_counts.get(kt, 0) * 3.0
                else:
                    score += token_counts.get(kt, 0) * 1.5
        dept_scores[code] = score
        
    # Domain anchor overrides for high-specificity keywords
    if any(k in full_text for k in ['mosquito', 'dengue', 'malaria', 'fogging', 'larva', 'larvae', 'கொசு', 'டெங்கு']):
        dept_scores['PUBH'] = dept_scores.get('PUBH', 0) + 20
    if any(k in full_text for k in ['streetlight', 'electric pole', 'wire sparking', 'தெருவிளக்கு', 'மின்கம்பம்']):
        dept_scores['ELEC'] = dept_scores.get('ELEC', 0) + 20
    if any(k in full_text for k in ['pothole', 'potholes', 'damaged road', 'தார் சாலை', 'பள்ளம்']):
        dept_scores['ROAD'] = dept_scores.get('ROAD', 0) + 20
    if any(k in full_text for k in ['pipe leak', 'pipeline leak', 'drinking water', 'குடிநீர் கசிவு']):
        dept_scores['WATR'] = dept_scores.get('WATR', 0) + 20
    if any(k in full_text for k in ['sewage overflow', 'drainage blockage', 'clogged drain', 'சாக்கடை']):
        dept_scores['DRAN'] = dept_scores.get('DRAN', 0) + 20
        
    # Pick top department
    best_dept_code = max(dept_scores, key=dept_scores.get)
    best_score = dept_scores[best_dept_code]
    
    # If no keywords matched, default to Sanitation or Road
    if best_score <= 1:
        if any(w in full_text for w in ['street', 'area', 'lane']):
            best_dept_code = 'ROAD'
        else:
            best_dept_code = 'SANI'
            
    matched_dept = DEPARTMENT_PROFILES[best_dept_code]
    confidence = min(0.98, max(0.65, best_score / (best_score + 8.0)))
    
    # 2. Category matching
    suggested_category = matched_dept['default_category']
    for cat in matched_dept['categories']:
        cat_lower = cat.lower()
        cat_tokens = cat_lower.split()
        match_count = sum(1 for ct in cat_tokens if ct in full_text)
        if match_count >= 2:
            suggested_category = cat
            break
            
    # 3. Severity Analysis
    severity = 'medium'
    severity_points = 50
    severity_matched = []
    
    # Check critical
    crit_matches = [w for w in SEVERITY_KEYWORDS['critical'] if w in full_text]
    if crit_matches:
        severity = 'critical'
        severity_points = 92
        severity_matched = crit_matches
    else:
        high_matches = [w for w in SEVERITY_KEYWORDS['high'] if w in full_text]
        if high_matches:
            severity = 'high'
            severity_points = 75
            severity_matched = high_matches
        else:
            low_matches = [w for w in SEVERITY_KEYWORDS['low'] if w in full_text]
            med_matches = [w for w in SEVERITY_KEYWORDS['medium'] if w in full_text]
            if low_matches and not med_matches:
                severity = 'low'
                severity_points = 25
                severity_matched = low_matches
            else:
                severity = 'medium'
                severity_points = 50
                severity_matched = med_matches or ['standard civic defect']

    # 4. Priority Score Calculation
    # Dynamic priority: Base Severity (40%) + Citizen Impact (20%) + Confirmations (25%) + Overdue (15%)
    base_score = severity_points * 0.40
    citizen_factor = 1 * 5.0  # 1 initial citizen = 5 points
    confirmation_factor = 0   # 0 initial confirmations
    urgency_factor = 10.0     # Initial freshness
    
    calculated_score = round(base_score + citizen_factor + confirmation_factor + urgency_factor, 1)
    
    if calculated_score >= 80:
        priority_level = 'critical'
    elif calculated_score >= 60:
        priority_level = 'high'
    elif calculated_score >= 35:
        priority_level = 'medium'
    else:
        priority_level = 'low'
        
    reasons = [
        f"Base Severity: {severity.upper()} ({severity_points}/100) based on detected civic hazard triggers [{', '.join(severity_matched[:3])}]",
        f"Domain Classifier: Routed to {matched_dept['name']} ({best_dept_code}) with {round(confidence * 100)}% NLP confidence",
        f"Community Impact Weight: 1 citizen report recorded",
        f"Service Level: Category classified as '{suggested_category}'"
    ]

    return {
        'dept_code': best_dept_code,
        'department_name': matched_dept['name'],
        'category': suggested_category,
        'confidence': round(confidence, 2),
        'severity': severity,
        'priority_level': priority_level,
        'priority_score': calculated_score,
        'priority_reasons': reasons,
        'severity_triggers': severity_matched
    }

def recalculate_priority(severity, affected_citizens=1, confirmations=0, worsened_count=0, hours_unresolved=0):
    """
    Dynamic priority recalculation when duplicates link, citizens confirm, or ticket ages.
    """
    severity_map = {'critical': 95, 'high': 75, 'medium': 50, 'low': 25}
    base = severity_map.get(severity.lower(), 50)
    
    # 40% Severity weight
    s_component = base * 0.40
    # 25% Community Confirmations & Worsened Reports
    c_component = min(25.0, (confirmations * 4.0) + (worsened_count * 8.0))
    # 20% Citizen Count Impact
    u_component = min(20.0, affected_citizens * 4.5)
    # 15% Unresolved Time Decay
    t_component = min(15.0, (hours_unresolved / 24.0) * 3.5)
    
    total = round(s_component + c_component + u_component + t_component, 1)
    total = max(10.0, min(100.0, total))
    
    if total >= 80:
        level = 'critical'
    elif total >= 60:
        level = 'high'
    elif total >= 35:
        level = 'medium'
    else:
        level = 'low'
        
    reasons = [
        f"Base Severity: {severity.upper()} contributing {round(s_component, 1)} pts",
        f"Community Confirmations: {confirmations} confirmations & {worsened_count} worsened alerts (+{round(c_component, 1)} pts)",
        f"Affected Citizens: {affected_citizens} linked reports (+{round(u_component, 1)} pts)",
        f"Aging Factor: {round(hours_unresolved, 1)} hours unresolved (+{round(t_component, 1)} pts)"
    ]
    
    return {
        'priority_score': total,
        'priority_level': level,
        'reasons': reasons
    }
