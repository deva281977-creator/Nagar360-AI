import time
import requests
from flask import Blueprint, request, jsonify
from app import db
from app.models.complaint import Complaint
from app.models.master_complaint import MasterComplaint
from app.ai.duplicate_detector import haversine_distance_meters

geo_bp = Blueprint('geo', __name__)

# In-memory LRU cache to respect Nominatim rate limit (1 request/sec) and prevent redundant lookups
_GEO_CACHE = {}
_LAST_REQUEST_TIMESTAMP = 0

KNOWN_TAMIL_NADU_LANDMARKS = [
    {'name': 'Panagal Park, T. Nagar', 'ward': 'Ward 117 (T. Nagar)', 'city': 'Chennai', 'lat': 13.0418, 'lng': 80.2341},
    {'name': 'Pondy Bazaar, T. Nagar', 'ward': 'Ward 117 (T. Nagar)', 'city': 'Chennai', 'lat': 13.0401, 'lng': 80.2376},
    {'name': 'Anna Nagar Tower Park', 'ward': 'Ward 104 (Anna Nagar)', 'city': 'Chennai', 'lat': 13.0850, 'lng': 80.2101},
    {'name': 'Velachery Lake / Main Road', 'ward': 'Ward 178 (Velachery)', 'city': 'Chennai', 'lat': 12.9815, 'lng': 80.2180},
    {'name': 'Marina Beach Promenade', 'ward': 'Ward 115 (Mylapore)', 'city': 'Chennai', 'lat': 13.0500, 'lng': 80.2824},
    {'name': 'Guindy Industrial Estate / Station', 'ward': 'Ward 170 (Guindy)', 'city': 'Chennai', 'lat': 13.0067, 'lng': 80.2021},
    {'name': 'Goripalayam Junction', 'ward': 'Ward 42 (Goripalayam)', 'city': 'Madurai', 'lat': 9.9298, 'lng': 78.1287},
    {'name': 'Meenakshi Amman Temple Area', 'ward': 'Ward 50 (Central)', 'city': 'Madurai', 'lat': 9.9195, 'lng': 78.1193},
    {'name': 'RS Puram East Arokiasamy Road', 'ward': 'Ward 23 (RS Puram)', 'city': 'Coimbatore', 'lat': 11.0089, 'lng': 76.9511},
    {'name': 'Gandhipuram Bus Stand', 'ward': 'Ward 31 (Gandhipuram)', 'city': 'Coimbatore', 'lat': 11.0168, 'lng': 76.9673},
]

@geo_bp.route('/reverse-geocode', methods=['GET'])
def reverse_geocode():
    """
    Reverse geocodes latitude & longitude into a human-readable address.
    Uses OpenStreetMap Nominatim with caching, rate-limit throttling,
    proper attribution, and a local Tamil Nadu fallback resolver.
    """
    global _LAST_REQUEST_TIMESTAMP

    try:
        lat = float(request.args.get('lat', 0))
        lng = float(request.args.get('lng', 0))
    except (ValueError, TypeError):
        return jsonify({'error': 'Invalid latitude or longitude coordinates'}), 400

    # Backend coordinate validation
    if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
        return jsonify({'error': 'Coordinates out of valid geographical bounds'}), 400

    cache_key = f"{round(lat, 4)},{round(lng, 4)}"
    if cache_key in _GEO_CACHE:
        return jsonify(_GEO_CACHE[cache_key]), 200

    # Throttle requests to respect Nominatim policy (min 1 sec between calls)
    elapsed = time.time() - _LAST_REQUEST_TIMESTAMP
    if elapsed < 1.0:
        time.sleep(1.0 - elapsed)

    result_data = None
    attribution = "Data © OpenStreetMap contributors, ODbL 1.0"

    try:
        headers = {
            'User-Agent': 'Nagar360-Civic-Platform/1.0 (contact: support@nagar360.gov.in)'
        }
        url = f"https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat={lat}&lon={lng}&zoom=18&addressdetails=1"
        _LAST_REQUEST_TIMESTAMP = time.time()
        resp = requests.get(url, headers=headers, timeout=3.5)

        if resp.status_code == 200:
            nom_data = resp.json()
            address_obj = nom_data.get('address', {})

            # Format road / street
            road = address_obj.get('road') or address_obj.get('pedestrian') or address_obj.get('suburb') or ''
            neighbourhood = address_obj.get('neighbourhood') or address_obj.get('residential') or address_obj.get('suburb') or ''
            city = address_obj.get('city') or address_obj.get('town') or address_obj.get('county') or 'Chennai'
            state = address_obj.get('state', 'Tamil Nadu')
            postcode = address_obj.get('postcode', '')

            # Build clean display address
            addr_parts = [p for p in [road, neighbourhood, city, postcode] if p]
            display_address = ", ".join(addr_parts) if addr_parts else nom_data.get('display_name', '')

            # Approximate ward or zone
            ward_guess = f"Ward ({neighbourhood or road or city})"

            result_data = {
                'address': display_address or f"Near Coordinates {round(lat, 5)}, {round(lng, 5)}",
                'street': road,
                'neighbourhood': neighbourhood,
                'city': city,
                'state': state,
                'postcode': postcode,
                'ward': ward_guess,
                'latitude': lat,
                'longitude': lng,
                'source': 'osm_nominatim',
                'attribution': attribution
            }
    except Exception as e:
        # Nominatim unreachable or timed out
        pass

    # If external API failed, use local Tamil Nadu geographic fallback
    if not result_data:
        best_landmark = None
        min_dist = float('inf')
        for lm in KNOWN_TAMIL_NADU_LANDMARKS:
            d = haversine_distance_meters(lat, lng, lm['lat'], lm['lng'])
            if d < min_dist:
                min_dist = d
                best_landmark = lm

        if best_landmark and min_dist < 4000:  # within 4km of known civic landmark
            dist_desc = f"{int(min_dist)}m from {best_landmark['name']}"
            result_data = {
                'address': f"Near {best_landmark['name']}, {best_landmark['ward']}, {best_landmark['city']}",
                'street': best_landmark['name'],
                'neighbourhood': best_landmark['ward'],
                'city': best_landmark['city'],
                'state': 'Tamil Nadu',
                'ward': best_landmark['ward'],
                'latitude': lat,
                'longitude': lng,
                'source': 'offline_civic_resolver',
                'attribution': 'Nagar360 Municipal Civic Grid'
            }
        else:
            result_data = {
                'address': f"Location Geopoint ({round(lat, 5)}, {round(lng, 5)}), Tamil Nadu",
                'street': f"Latitude {round(lat, 5)}",
                'neighbourhood': 'Municipal Area',
                'city': 'Chennai',
                'state': 'Tamil Nadu',
                'ward': 'Ward 117 (Central Zone)',
                'latitude': lat,
                'longitude': lng,
                'source': 'coordinate_fallback',
                'attribution': 'Nagar360 Geotagging Engine'
            }

    _GEO_CACHE[cache_key] = result_data
    return jsonify(result_data), 200


@geo_bp.route('/nearby-complaints', methods=['GET'])
def get_nearby_complaints():
    """
    Returns active complaints and master complaints within a specified radius
    (default: 1500 meters) around the given coordinates.
    Used by Leaflet map to show existing nearby defects and duplicate candidates.
    """
    try:
        lat = float(request.args.get('lat', 0))
        lng = float(request.args.get('lng', 0))
        radius = float(request.args.get('radius', 1500.0))  # in meters
    except (ValueError, TypeError):
        return jsonify({'error': 'Invalid parameters'}), 400

    if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
        return jsonify({'error': 'Coordinates out of bounds'}), 400

    # Fetch active master complaints with coordinates
    active_masters = MasterComplaint.query.filter(
        MasterComplaint.latitude.isnot(None),
        MasterComplaint.longitude.isnot(None),
        MasterComplaint.status.notin_(['resolved'])
    ).all()

    nearby_results = []
    for m in active_masters:
        dist = haversine_distance_meters(lat, lng, m.latitude, m.longitude)
        if dist <= radius:
            nearby_results.append({
                'id': m.id,
                'master_code': m.master_code,
                'title': m.title,
                'department': m.department.name if m.department else 'Municipal Defect',
                'category': m.category,
                'priority_level': m.priority_level,
                'priority_score': m.priority_score,
                'status': m.status,
                'latitude': m.latitude,
                'longitude': m.longitude,
                'address': m.address,
                'reports_count': m.total_reports_count,
                'unique_citizens_count': m.unique_citizens_count,
                'distance_meters': round(dist, 1)
            })

    # Sort by distance
    nearby_results.sort(key=lambda x: x['distance_meters'])

    return jsonify({
        'center': {'latitude': lat, 'longitude': lng},
        'radius_meters': radius,
        'count': len(nearby_results),
        'nearby_complaints': nearby_results
    }), 200
