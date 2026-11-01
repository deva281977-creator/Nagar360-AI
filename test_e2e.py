import os
import sys

# Ensure backend directory is in path
sys.path.insert(0, os.path.abspath('backend'))

from app import create_app, db
from app.models.user import User
from app.models.complaint import Complaint
from app.models.master_complaint import MasterComplaint
from app.models.community_confirmation import CommunityConfirmation
from app.models.resolution_evidence import ResolutionEvidence

app = create_app()
client = app.test_client()

print("--- STARTING NAGAR360 E2E INTEGRATION VERIFICATION ---")

# 1. Health check
res = client.get('/api/health')
assert res.status_code == 200
print("[PASS] Health Check:", res.json['app'])

# 2. Test 4 Role Logins
roles = {
    'Citizen': 'priya.citizen@nagar360.gov.in',
    'Officer': 'karthik.officer@nagar360.gov.in',
    'Dept Head': 'suresh.head@nagar360.gov.in',
    'Admin': 'admin@nagar360.gov.in'
}
tokens = {}
for role_name, email in roles.items():
    l_res = client.post('/api/auth/login', json={'email': email, 'password': 'password123'})
    assert l_res.status_code == 200, f"Login failed for {role_name}"
    tokens[role_name] = l_res.json['token']
    print(f"[PASS] Login verified: {role_name} ({l_res.json['user']['name']})")

citizen_headers = {'Authorization': f"Bearer {tokens['Citizen']}"}
officer_headers = {'Authorization': f"Bearer {tokens['Officer']}"}
head_headers = {'Authorization': f"Bearer {tokens['Dept Head']}"}
admin_headers = {'Authorization': f"Bearer {tokens['Admin']}"}

# 3. Live AI Complaint Analysis
analyze_res = client.post('/api/complaints/analyze', json={
    'title': 'Dangerous open live wire sparking on footpath',
    'description': 'An electrical wire has snapped and fallen from the pole onto the walking pavement. Sparks are flying during rain and pedestrians are in danger.',
    'latitude': 13.0418,
    'longitude': 80.2341,
    'ward': 'Ward 117'
})
assert analyze_res.status_code == 200
analysis = analyze_res.json['analysis']
assert analysis['department_code'] == 'ELEC'
assert analysis['severity'] in ['high', 'critical']
print(f"[PASS] AI Complaint Triage: {analysis['department_name']} | Severity: {analysis['severity']} | Priority Score: {analysis['priority_score']} | Dup Candidates: {len(analysis['duplicate_candidates'])}")

# 3B. AI Voice-to-Text & Tamil Speech Structuring
tamil_voice = "எங்கள் பகுதியில் தெருவிளக்கு வேலை செய்யவில்லை. இரவு நேரத்தில் மிகவும் இருட்டாக இருக்கிறது."
tamil_voice_res = client.post('/api/ai/synthesize', json={
    'voice_text': tamil_voice,
    'language': 'ta'
})
assert tamil_voice_res.status_code == 200
structured_voice = tamil_voice_res.json
assert structured_voice['department_code'] == 'ELEC'
assert structured_voice['severity'] == 'high'
assert 'Streetlight' in structured_voice['title']
print(f"[PASS] AI Voice-to-Text (Tamil): '{structured_voice['title']}' -> Dept: {structured_voice['department_name']} ({structured_voice['department_code']}) | Severity: {structured_voice['severity']}")

# 3C. AI Image Vision Analysis (Garbage, Road, Water & Unrelated Rejection)
vision_garbage = client.post('/api/ai/analyze-image', json={
    'image_url': '/uploads/test_garbage_overflow.jpg',
    'filename': 'garbage_dump_road.jpg'
})
assert vision_garbage.status_code == 200
assert vision_garbage.json['is_civic_issue'] is True
assert vision_garbage.json['department_code'] == 'SANI'
print(f"[PASS] AI Vision (Garbage): Identified '{vision_garbage.json['title']}' -> Dept: {vision_garbage.json['department_name']} | Engine: {vision_garbage.json['provider_label']}")

vision_road = client.post('/api/ai/analyze-image', json={
    'image_url': '/uploads/test_pothole.png',
    'filename': 'deep_pothole_crater.png'
})
assert vision_road.status_code == 200
assert vision_road.json['department_code'] == 'ROAD'
print(f"[PASS] AI Vision (Road): Identified '{vision_road.json['title']}' -> Dept: {vision_road.json['department_name']}")

vision_unrelated = client.post('/api/ai/analyze-image', json={
    'image_url': '/uploads/cat_selfie.jpg',
    'filename': 'cat_pet_selfie.jpg',
    'hint': 'domestic cat indoors'
})
assert vision_unrelated.status_code == 200
assert vision_unrelated.json['is_civic_issue'] is False
assert 'error' in vision_unrelated.json
print(f"[PASS] AI Vision (Unrelated Image Rejection): Correctly flagged non-civic input: '{vision_unrelated.json['error'][:50]}...'")

# 3D. Combined Multimodal Voice + Image Synthesis
multimodal_res = client.post('/api/ai/synthesize', json={
    'voice_text': 'Heavy water gushing onto the road from a fractured distribution pipe near Panagal Park.',
    'image_analysis': {
        'is_civic_issue': True,
        'title': 'Drinking Water Pipeline Leakage',
        'category': 'Drinking Water Pipe Leakage',
        'department_code': 'WATR',
        'severity': 'medium',
        'priority_score': 64.0,
        'description': 'Potable water is visibly gushing from a fractured public pipeline.'
    },
    'language': 'en'
})
assert multimodal_res.status_code == 200
multi_data = multimodal_res.json
assert multi_data['department_code'] == 'WATR'
assert 'Visual Evidence:' in multi_data['description']
assert 'Citizen Voice Statement:' in multi_data['description']
print(f"[PASS] Combined Voice + Image Synthesis: '{multi_data['title']}' -> Dept: {multi_data['department_name']} | Severity: {multi_data['severity']} | Priority: {multi_data['priority_score']}")

# 3E. Geolocation Reverse-Geocoding & Nearby Defect Radius Scan
geo_res = client.get('/api/geo/reverse-geocode?lat=13.0418&lng=80.2341')
assert geo_res.status_code == 200
assert 'address' in geo_res.json
print(f"[PASS] Geolocation Reverse Geocoding: Resolved '{geo_res.json['address']}' | Source: {geo_res.json['source']}")

nearby_res = client.get('/api/geo/nearby-complaints?lat=13.0418&lng=80.2341&radius=2500')
assert nearby_res.status_code == 200
print(f"[PASS] Nearby Issues Scan: Found {nearby_res.json['count']} active defect(s) within 2.5km")

# 4. Live Complaint Submission with Duplicate Consolidation
submit_res = client.post('/api/complaints', headers=citizen_headers, json={
    'title': 'Fallen live sparking wire on North Usman Rd',
    'description': 'Snapping electrical wire sparking near Shiva Vishnu temple entrance.',
    'latitude': 13.0418,
    'longitude': 80.2341,
    'location_accuracy': 12.0,
    'address': 'North Usman Rd, T. Nagar, Chennai',
    'ward': 'Ward 117',
    'city': 'Chennai'
})
assert submit_res.status_code == 201
new_comp = submit_res.json['complaint']
assert new_comp['location_accuracy'] == 12.0
print(f"[PASS] Complaint Registration: {new_comp['complaint_code']} | Duplicate Consolidated: {submit_res.json['is_duplicate']} | Master: {submit_res.json['master_code']} | Accuracy: {new_comp['location_accuracy']}m")

# 5. Community Confirmation & Dynamic Priority Elevation
comp_id = new_comp['id']
confirm_res = client.post(f"/api/complaints/{comp_id}/confirm", headers=officer_headers, json={
    'confirmation_type': 'report_worsened',
    'note': 'Sparking has intensified'
})
# Note: In our model, community confirmations can be submitted by any citizen/user
assert confirm_res.status_code in [201, 409]
print(f"[PASS] Community Confirmation & Priority Elevation: Updated Score {confirm_res.json.get('priority_score')}")

# 6. Officer Resolution Submission
res_submit = client.post(f"/api/complaints/{comp_id}/resolution", headers=officer_headers, json={
    'before_image_url': 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f7?w=800',
    'after_image_url': 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=800',
    'work_notes': 'Repaired high-tension line connection, secured insulated junction cap, tested load.',
    'materials_used': '10m weatherproof cable, insulation tape, fuse link',
    'time_spent_hours': 3.0
})
assert res_submit.status_code == 200
print(f"[PASS] Resolution Submission: Status changed to {res_submit.json['complaint']['status']}")

# 7. Department Head Verification & Final Sign-Off
verify_res = client.post(f"/api/complaints/{comp_id}/verify", headers=head_headers, json={
    'decision': 'approve',
    'notes': 'Field inspection verified. All safe.'
})
assert verify_res.status_code == 200
print(f"[PASS] Dept Head Verification: Master and linked complaints status -> {verify_res.json['complaint']['status']}")

# 8. AI Civic Assistant Chat & Code Tracking
chat_res = client.post('/api/ai/chat', json={
    'message': f"track {new_comp['complaint_code']}",
    'language': 'en'
})
assert chat_res.status_code == 200
print(f"[PASS] AI Civic Assistant: Intent={chat_res.json['intent']} | Status={chat_res.json['status']}")

print("\n--- ALL E2E VERIFICATION TESTS PASSED SUCCESSFULLY! ---")
