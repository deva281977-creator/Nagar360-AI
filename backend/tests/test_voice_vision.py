import pytest
import os
import json
from app import create_app, db
from app.models.user import User
from app.models.complaint import Complaint
from app.models.department import Department
from app.ai.nlp_classifier import classify_complaint
from app.ai.vision_service import analyze_civic_image, synthesize_multimodal_complaint

@pytest.fixture
def client():
    app = create_app()
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

@pytest.fixture
def citizen_token(client):
    res = client.post('/api/auth/login', json={
        'email': 'priya.citizen@nagar360.gov.in',
        'password': 'password123'
    })
    return res.json['token']

@pytest.fixture
def officer_token(client):
    res = client.post('/api/auth/login', json={
        'email': 'karthik.officer@nagar360.gov.in',
        'password': 'password123'
    })
    return res.json['token']

# Scenario 1: Voice complaint in English
def test_voice_complaint_english():
    text = "Streetlight is not working on 4th Main Road. The entire block is pitch dark and wires are hanging down."
    res = classify_complaint("", text)
    assert res['dept_code'] == 'ELEC'
    assert res['severity'] in ['high', 'critical']
    assert 'Streetlight' in res['category']

# Scenario 2: Voice complaint in Tamil
def test_voice_complaint_tamil():
    tamil_speech = "எங்கள் பகுதியில் தெருவிளக்கு வேலை செய்யவில்லை. இரவு நேரத்தில் மிகவும் இருட்டாக இருக்கிறது."
    res = classify_complaint("", tamil_speech)
    assert res['dept_code'] == 'ELEC'
    assert res['severity'] == 'high'
    assert 'Streetlight' in res['category']

# Scenario 3: Image of garbage accumulation
def test_image_garbage_accumulation():
    res = analyze_civic_image(file_path_or_url="", filename="garbage_pile_roadside.jpg", user_hint="")
    assert res['is_civic_issue'] is True
    assert res['department_code'] == 'SANI'
    assert res['category'] == 'Overflowing Garbage Bin'
    assert 'Garbage' in res['title'] or 'Sanitation' in res['department_name']
    assert res['severity'] == 'high'
    assert res['is_fallback'] is True
    assert 'Offline Vision Classifier' in res['provider_label']

# Scenario 4: Image of a damaged road / potholes
def test_image_damaged_road():
    res = analyze_civic_image(file_path_or_url="", filename="pothole_asphalt_damage.png", user_hint="")
    assert res['is_civic_issue'] is True
    assert res['department_code'] == 'ROAD'
    assert res['category'] == 'Deep Road Pothole'
    assert res['severity'] == 'high'

# Scenario 5: Image of water leakage
def test_image_water_leakage():
    res = analyze_civic_image(file_path_or_url="", filename="water_pipeline_leak.jpg", user_hint="")
    assert res['is_civic_issue'] is True
    assert res['department_code'] == 'WATR'
    assert res['category'] == 'Drinking Water Pipe Leakage'
    assert res['severity'] in ['medium', 'high']

# Scenario 6: Combined voice and image reporting
def test_combined_voice_and_image_synthesis():
    voice = "Bikes are skidding because of this deep hole near the bus stop."
    image_result = {
        'is_civic_issue': True,
        'title': 'Damaged Road Surface with Deep Potholes',
        'category': 'Deep Road Pothole',
        'department_code': 'ROAD',
        'severity': 'high',
        'priority_score': 78.0,
        'description': 'The asphalt road surface is severely damaged with prominent potholes.'
    }
    synthesis = synthesize_multimodal_complaint(voice_text=voice, image_analysis=image_result, language="en")
    assert 'ROAD' == synthesis['department_code']
    assert 'Visual Evidence:' in synthesis['description']
    assert 'Citizen Voice Statement:' in synthesis['description']
    assert synthesis['priority_score'] > 78.0  # Combined priority boost

# Scenario 7: Unclear or unrelated image
def test_unclear_or_unrelated_image():
    res = analyze_civic_image(file_path_or_url="", filename="cat_selfie_food.jpg", user_hint="")
    assert res['is_civic_issue'] is False
    assert 'error' in res
    assert 'does not appear to show a recognizable municipal civic problem' in res['error']

# Scenario 8 & 9: Endpoint for image analysis rejects non-civic input
def test_api_image_analysis_unrelated(client):
    res = client.post('/api/ai/analyze-image', json={
        'image_url': '/uploads/cat_selfie.jpg',
        'filename': 'cat_pet.jpg',
        'hint': 'cute kitten playing indoor'
    })
    assert res.status_code == 200
    assert res.json['is_civic_issue'] is False
    assert 'error' in res.json

# Scenario 10: AI service fallback transparency
def test_fallback_transparency():
    res = analyze_civic_image(file_path_or_url="", filename="street_light_pole.jpg")
    assert res['is_fallback'] is True
    assert res['provider'] == 'rule_based_fallback'
    assert 'Rule-based Fallback' in res['provider_label']

# Scenario 11: Successful complaint submission saving new fields
def test_submit_complaint_with_voice_and_vision_data(client, citizen_token):
    payload = {
        'title': 'Dangerous Road Pothole Reported via Voice',
        'description': 'Deep road pothole causing vehicular traffic disturbance.',
        'original_description': 'Deep road pothole causing vehicular traffic disturbance.',
        'ai_generated_description': 'Visual Evidence: Damaged asphalt road with craters. Citizen Statement: Bikes are skidding.',
        'voice_transcript': 'Near the bus stop, bikes are slipping because of this big pothole.',
        'reporting_mode': 'multimodal',
        'ai_vision_provider': 'Nagar360 Offline Vision Classifier (Rule-based Fallback)',
        'department_id': 5, # Road Maintenance
        'category': 'Deep Road Pothole',
        'severity': 'high',
        'latitude': 13.0418,
        'longitude': 80.2341,
        'ward': 'Ward 117 (T. Nagar)',
        'city': 'Chennai',
        'address': 'Panagal Park North Road, T. Nagar',
        'image_url': '/uploads/vision_pothole.jpg'
    }

    res = client.post(
        '/api/complaints',
        headers={'Authorization': f"Bearer {citizen_token}"},
        json=payload
    )
    assert res.status_code == 201
    comp = res.json['complaint']
    assert comp['complaint_code'].startswith('NG-2026-')
    assert comp['voice_transcript'] == payload['voice_transcript']
    assert comp['reporting_mode'] == 'multimodal'
    assert comp['ai_vision_provider'] == payload['ai_vision_provider']
    assert comp['image_url'] == payload['image_url']

# Scenario 12: Verify complaint appears in citizen and officer dashboard queues
def test_complaint_appears_in_citizen_and_officer_queues(client, citizen_token, officer_token):
    # Citizen queue
    cit_res = client.get('/api/complaints/my', headers={'Authorization': f"Bearer {citizen_token}"})
    assert cit_res.status_code == 200
    my_comps = cit_res.json['complaints']
    assert len(my_comps) > 0
    # Check that reporting_mode is returned in payload
    modes = [c.get('reporting_mode') for c in my_comps if 'reporting_mode' in c]
    assert len(modes) > 0

    # Officer queue
    off_res = client.get('/api/complaints', headers={'Authorization': f"Bearer {officer_token}"})
    assert off_res.status_code == 200
    assert len(off_res.json['complaints']) > 0
