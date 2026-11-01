import pytest
from app import create_app, db
from app.models.user import User
from app.models.department import Department
from app.models.complaint import Complaint
from app.models.master_complaint import MasterComplaint
from app.ai.nlp_classifier import classify_complaint, recalculate_priority
from app.ai.duplicate_detector import haversine_distance_meters, compute_text_similarity, evaluate_duplicate

@pytest.fixture
def client():
    app = create_app()
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

def test_health_check(client):
    res = client.get('/api/health')
    assert res.status_code == 200
    assert res.json['status'] == 'healthy'
    assert 'Nagar360' in res.json['app']

def test_demo_users_endpoint(client):
    res = client.get('/api/auth/demo-users')
    assert res.status_code == 200
    accounts = res.json['demo_accounts']
    roles = [a['role'] for a in accounts]
    assert 'citizen' in roles
    assert 'officer' in roles
    assert 'dept_head' in roles
    assert 'admin' in roles

def test_login_flow(client):
    # Citizen login
    res = client.post('/api/auth/login', json={
        'email': 'priya.citizen@nagar360.gov.in',
        'password': 'password123'
    })
    assert res.status_code == 200
    assert 'token' in res.json
    assert res.json['user']['role'] == 'citizen'
    
    # Invalid password
    bad_res = client.post('/api/auth/login', json={
        'email': 'priya.citizen@nagar360.gov.in',
        'password': 'wrongpassword'
    })
    assert bad_res.status_code == 401

def test_departments_list(client):
    res = client.get('/api/departments')
    assert res.status_code == 200
    depts = res.json['departments']
    assert len(depts) >= 12
    codes = [d['code'] for d in depts]
    assert 'ELEC' in codes
    assert 'SANI' in codes
    assert 'WATR' in codes
    assert 'DRAN' in codes
    assert 'ROAD' in codes

def test_ai_classification():
    # Electricity complaint
    res1 = classify_complaint(
        "Streetlight not working on Usman Road",
        "The lamp pole is completely dark and wire is sparking at night"
    )
    assert res1['dept_code'] == 'ELEC'
    assert res1['severity'] in ['high', 'critical']
    
    # Drainage complaint
    res2 = classify_complaint(
        "Sewage overflow near bus stand",
        "Gutter is choked and foul smelling wastewater is flooding the street"
    )
    assert res2['dept_code'] == 'DRAN'
    assert res2['severity'] in ['high', 'critical']

def test_haversine_distance():
    # Distance between two nearby Chennai coordinates
    d = haversine_distance_meters(13.0418, 80.2341, 13.0419, 80.2342)
    assert d < 50.0  # Should be around 15-20 meters

def test_dynamic_priority_recalculation():
    recal = recalculate_priority(
        severity='high',
        affected_citizens=4,
        confirmations=12,
        worsened_count=3,
        hours_unresolved=24
    )
    assert recal['priority_level'] in ['high', 'critical']
    assert recal['priority_score'] > 75.0

def test_analytics_dashboard(client):
    res = client.get('/api/analytics/dashboard')
    assert res.status_code == 200
    data = res.json
    assert 'summary' in data
    assert 'department_distribution' in data
    assert 'priority_breakdown' in data
    assert 'monthly_trends' in data
    assert 'geographic_hotspots' in data
    assert data['summary']['total_complaints'] >= 30

def test_civic_chat_tracking(client):
    res = client.post('/api/ai/chat', json={
        'message': 'Can you track NG-2026-1001 for me?',
        'language': 'en'
    })
    assert res.status_code == 200
    assert res.json['intent'] == 'tracking'
    assert 'NG-2026-1001' in res.json['response']
