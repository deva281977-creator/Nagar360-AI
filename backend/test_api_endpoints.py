"""
Comprehensive Integration Test Script for TaxiTrack API Endpoints
Verifies that all required REST endpoints respond with correct status codes and data structures.
"""
import sys
from app import create_app, db
from app.config import TestConfig
from app.models.user import User
from app.models.driver import Driver
from app.models.fare_setting import FareSetting
from app.models.trip import Trip
from app.models.attendance import Attendance
from datetime import date, time

def run_integration_tests():
    app = create_app(TestConfig)
    client = app.test_client()

    with app.app_context():
        db.create_all()

        # 1. Setup Admin & Driver
        admin = User(username="admin_integ", email="admin@integ.com", role="admin")
        admin.set_password("Admin@123")
        db.session.add(admin)

        drv_user = User(username="drv_integ", email="drv@integ.com", role="driver")
        drv_user.set_password("Driver@123")
        db.session.add(drv_user)
        db.session.flush()

        drv = Driver(
            user_id=drv_user.id, driver_code="DRV-TEST", full_name="Integration Driver",
            phone="9876543210", email="drv@integ.com", license_number="LIC-TEST",
            taxi_reg_number="DL-01-AB-0001", status="Available"
        )
        db.session.add(drv)

        # Fare setting
        fare_rule = FareSetting(
            name="Default Integ Fare", rule_type="base_plus_km", base_fare=50.0,
            rate_per_km=15.0, min_fare=80.0, waiting_charge_per_min=2.0, is_active=True
        )
        db.session.add(fare_rule)

        # Trip
        trip = Trip(
            trip_code="TRIP-TEST-001", customer_name="Test Rider",
            taxi_reg_number="DL-01-AB-0001", trip_date=date.today(),
            start_time=time(10, 0), end_time=time(11, 0),
            pickup_address="A", drop_address="B", distance_km=15.0,
            fare_rate=15.0, base_fare=50.0, final_fare=275.0,
            trip_status="Pending Assignment"
        )
        db.session.add(trip)
        db.session.commit()

        # 2. Test /api/health
        res = client.get('/api/health')
        assert res.status_code == 200, f"Health check failed: {res.status_code}"
        print("[PASS] GET /api/health (200 OK)")

        # 3. Test /api/auth/login
        login_res = client.post('/api/auth/login', json={'email': 'admin@integ.com', 'password': 'Admin@123'})
        assert login_res.status_code == 200, "Login failed"
        token = login_res.get_json()['token']
        headers = {'Authorization': f'Bearer {token}'}
        print("[PASS] POST /api/auth/login (200 OK)")

        # 4. Test /api/auth/me
        me_res = client.get('/api/auth/me', headers=headers)
        assert me_res.status_code == 200, "Get me failed"
        print("[PASS] GET /api/auth/me (200 OK)")

        # 5. Test /api/dashboard/summary
        dash_res = client.get('/api/dashboard/summary', headers=headers)
        assert dash_res.status_code == 200, "Dashboard failed"
        assert 'metrics' in dash_res.get_json()
        print("[PASS] GET /api/dashboard/summary (200 OK)")

        # 6. Test /api/drivers
        drivers_res = client.get('/api/drivers', headers=headers)
        assert drivers_res.status_code == 200, "Drivers failed"
        print("[PASS] GET /api/drivers (200 OK)")

        # 7. Test /api/trips
        trips_res = client.get('/api/trips', headers=headers)
        assert trips_res.status_code == 200, "Trips failed"
        print("[PASS] GET /api/trips (200 OK)")

        # 8. Test /api/allocation/preview
        alloc_res = client.post('/api/allocation/preview', headers=headers, json={'target_date': str(date.today())})
        assert alloc_res.status_code == 200, "Allocation preview failed"
        print("[PASS] POST /api/allocation/preview (200 OK)")

        # 9. Test /api/attendance
        att_res = client.get('/api/attendance', headers=headers)
        assert att_res.status_code == 200, "Attendance list failed"
        print("[PASS] GET /api/attendance (200 OK)")

        # 10. Test /api/fare-settings
        fare_res = client.get('/api/fare-settings', headers=headers)
        assert fare_res.status_code == 200, "Fare settings failed"
        print("[PASS] GET /api/fare-settings (200 OK)")

        # 11. Test /api/fare-settings/calculate
        calc_res = client.post('/api/fare-settings/calculate', headers=headers, json={'distance_km': 20.0})
        assert calc_res.status_code == 200, "Fare calculation failed"
        assert calc_res.get_json()['final_fare'] == 350.0
        print("[PASS] POST /api/fare-settings/calculate (200 OK)")

        # 12. Test /api/reports/daily
        daily_res = client.get('/api/reports/daily', headers=headers)
        assert daily_res.status_code == 200, "Daily report failed"
        print("[PASS] GET /api/reports/daily (200 OK)")

        # 13. Test /api/reports/drivers
        rep_drv_res = client.get('/api/reports/drivers', headers=headers)
        assert rep_drv_res.status_code == 200, "Driver report failed"
        print("[PASS] GET /api/reports/drivers (200 OK)")

        # 14. Test /api/reports/export CSV
        csv_res = client.get('/api/reports/export?type=drivers', headers=headers)
        assert csv_res.status_code == 200, "CSV export failed"
        assert 'Driver Code' in csv_res.get_data(as_text=True)
        print("[PASS] GET /api/reports/export (200 OK - text/csv)")

        print("\n==========================================")
        print("ALL 14 REST API ENDPOINTS FULLY VERIFIED!")
        print("==========================================")

if __name__ == '__main__':
    run_integration_tests()
