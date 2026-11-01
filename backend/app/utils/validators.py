import re
from datetime import datetime, date, time
from app.models.trip import Trip

EMAIL_REGEX = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'
PHONE_REGEX = r'^\+?[0-9\s\-]{7,15}$'

def is_valid_email(email):
    return bool(re.match(EMAIL_REGEX, email or ''))

def is_valid_phone(phone):
    return bool(re.match(PHONE_REGEX, phone or ''))

def parse_date(date_str):
    if not date_str:
        return None
    try:
        return datetime.strptime(str(date_str), '%Y-%m-%d').date()
    except ValueError:
        return None

def parse_time(time_str):
    if not time_str:
        return None
    for fmt in ('%H:%M:%S', '%H:%M'):
        try:
            return datetime.strptime(str(time_str), fmt).time()
        except ValueError:
            continue
    return None

def check_driver_trip_overlap(driver_id, trip_date, start_time, end_time, exclude_trip_id=None):
    """
    Validates that a driver is not assigned overlapping trips on the same date.
    Returns (has_conflict, conflicting_trip)
    """
    if not driver_id or not trip_date or not start_time or not end_time:
        return False, None

    query = Trip.query.filter(
        Trip.driver_id == driver_id,
        Trip.trip_date == trip_date,
        Trip.trip_status.in_(['Assigned', 'In Progress', 'Completed'])
    )

    if exclude_trip_id:
        query = query.filter(Trip.id != exclude_trip_id)

    existing_trips = query.all()
    for t in existing_trips:
        # Overlap condition: start1 < end2 and start2 < end1
        if t.start_time < end_time and start_time < t.end_time:
            return True, t

    return False, None
