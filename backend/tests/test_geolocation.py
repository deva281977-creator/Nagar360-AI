import pytest
from app import create_app, db
from app.models.complaint import Complaint
from app.models.master_complaint import MasterComplaint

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

def test_reverse_geocode_valid_chennai(client):
    res = client.get('/api/geo/reverse-geocode?lat=13.0418&lng=80.2341')
    assert res.status_code == 200
    data = res.json
    assert 'address' in data
    assert 'city' in data
    assert 'attribution' in data
    assert data['latitude'] == 13.0418
    assert data['longitude'] == 80.2341

def test_reverse_geocode_invalid_bounds(client):
    # Latitude > 90
    res = client.get('/api/geo/reverse-geocode?lat=195.0&lng=80.2341')
    assert res.status_code == 400
    assert 'error' in res.json

    # Non-numeric coordinate
    bad_res = client.get('/api/geo/reverse-geocode?lat=abc&lng=xyz')
    assert bad_res.status_code == 400

def test_nearby_complaints_endpoint(client):
    # Query around T. Nagar coordinates (where multiple seed complaints exist)
    res = client.get('/api/geo/nearby-complaints?lat=13.0418&lng=80.2341&radius=3000')
    assert res.status_code == 200
    data = res.json
    assert 'nearby_complaints' in data
    assert 'count' in data
    nearby = data['nearby_complaints']
    assert len(nearby) > 0
    # Verify distance sorting
    if len(nearby) > 1:
        assert nearby[0]['distance_meters'] <= nearby[1]['distance_meters']

def test_nearby_complaints_invalid_coordinates(client):
    res = client.get('/api/geo/nearby-complaints?lat=999&lng=80.0')
    assert res.status_code == 400

def test_submit_complaint_with_location_accuracy(client, citizen_token):
    payload = {
        'title': 'Leaking Water Pipe with Geolocation Tag',
        'description': 'Municipal pipeline fractured near street corner with active pooling.',
        'department_id': 3, # Water Supply
        'category': 'Drinking Water Pipe Leakage',
        'severity': 'medium',
        'latitude': 13.0425,
        'longitude': 80.2350,
        'location_accuracy': 14.5, # 14.5 meters accuracy from GPS
        'address': 'Panagal Park East Road, Ward 117, Chennai',
        'ward': 'Ward 117 (T. Nagar)',
        'city': 'Chennai'
    }

    res = client.post(
        '/api/complaints',
        headers={'Authorization': f"Bearer {citizen_token}"},
        json=payload
    )
    assert res.status_code == 201
    comp = res.json['complaint']
    assert comp['latitude'] == 13.0425
    assert comp['longitude'] == 80.2350
    assert comp['location_accuracy'] == 14.5

    # Retrieve complaint and verify accuracy is returned
    comp_id = comp['id']
    get_res = client.get(f"/api/complaints/{comp_id}", headers={'Authorization': f"Bearer {citizen_token}"})
    assert get_res.status_code == 200
    assert get_res.json['complaint']['location_accuracy'] == 14.5

def test_submit_complaint_rejects_out_of_bounds_coordinates(client, citizen_token):
    payload = {
        'title': 'Test Out of Bounds',
        'description': 'Coordinates are invalid.',
        'latitude': 145.0, # Invalid lat > 90
        'longitude': 80.2341
    }
    res = client.post(
        '/api/complaints',
        headers={'Authorization': f"Bearer {citizen_token}"},
        json=payload
    )
    assert res.status_code == 400
    assert 'error' in res.json
