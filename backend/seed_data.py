import os
import json
from datetime import datetime, timedelta
from app import create_app, db
from app.models.user import User
from app.models.department import Department
from app.models.officer import Officer
from app.models.master_complaint import MasterComplaint
from app.models.complaint import Complaint
from app.models.complaint_link import ComplaintLink
from app.models.community_confirmation import CommunityConfirmation
from app.models.complaint_status_history import ComplaintStatusHistory
from app.models.resolution_evidence import ResolutionEvidence
from app.models.officer_assignment import OfficerAssignment
from app.models.notification import Notification
from app.models.feedback import Feedback

app = create_app()

def seed_all():
    with app.app_context():
        print("Clearing existing Nagar360 database tables...")
        db.drop_all()
        db.create_all()

        print("1. Seeding 12 Municipal Departments...")
        departments_data = [
            {
                'id': 1,
                'code': 'ELEC',
                'name': 'Electrical Department',
                'name_ta': 'மின்சாரத் துறை',
                'description': 'Streetlights, power-related public infrastructure issues, transformer safety and public illumination',
                'icon': 'Zap',
                'contact_email': 'electricity@nagar360.gov.in',
                'contact_phone': '044-25619201',
                'sla_hours': 36
            },
            {
                'id': 2,
                'code': 'SANI',
                'name': 'Sanitation & Drainage Department',
                'name_ta': 'துப்புரவு மற்றும் திடக்கழிவு மேலாண்மை',
                'description': 'Garbage, sewage, drainage, community waste management, and public street cleanliness',
                'icon': 'Trash2',
                'contact_email': 'sanitation@nagar360.gov.in',
                'contact_phone': '044-25619202',
                'sla_hours': 24
            },
            {
                'id': 3,
                'code': 'WATR',
                'name': 'Water Supply Department',
                'name_ta': 'குடிநீர் வழங்கல் துறை',
                'description': 'Water leakage, water shortage, pipeline issues, piped drinking water, and valve maintenance',
                'icon': 'Droplets',
                'contact_email': 'watersupply@nagar360.gov.in',
                'contact_phone': '044-25619203',
                'sla_hours': 36
            },
            {
                'id': 4,
                'code': 'DRAN',
                'name': 'Sanitation & Drainage Department (Drainage Wing)',
                'name_ta': 'வடிகால் மற்றும் கழிவுநீர் மேலாண்மை',
                'description': 'Stormwater drains, underground sewerage, manhole desilting, and water stagnation relief',
                'icon': 'Waves',
                'contact_email': 'drainage@nagar360.gov.in',
                'contact_phone': '044-25619204',
                'sla_hours': 48
            },
            {
                'id': 5,
                'code': 'ROAD',
                'name': 'Roads & Infrastructure Department',
                'name_ta': 'சாலை மற்றும் உள்கட்டமைப்புத் துறை',
                'description': 'Potholes, damaged roads, public infrastructure damage, resurfacing, and speed breakers',
                'icon': 'Construction',
                'contact_email': 'roads@nagar360.gov.in',
                'contact_phone': '044-25619205',
                'sla_hours': 72
            },
            {
                'id': 6,
                'code': 'TRFF',
                'name': 'Traffic',
                'name_ta': 'போக்குவரத்து ஒழுங்குமுறை',
                'description': 'Traffic light signals, road signages, pedestrian zebra crossings, and median dividers',
                'icon': 'TrafficCone',
                'contact_email': 'traffic@nagar360.gov.in',
                'contact_phone': '044-25619206',
                'sla_hours': 24
            },
            {
                'id': 7,
                'code': 'PUBH',
                'name': 'Public Health Department',
                'name_ta': 'பொது சுகாதாரத் துறை',
                'description': 'Public health hazards, mosquito breeding, dengue prevention, sanitation-related health risks, and fogging',
                'icon': 'HeartPulse',
                'contact_email': 'publichealth@nagar360.gov.in',
                'contact_phone': '044-25619207',
                'sla_hours': 24
            },
            {
                'id': 8,
                'code': 'ANIM',
                'name': 'Animal Control',
                'name_ta': 'விலங்கு கட்டுப்பாடு மற்றும் கால்நடை',
                'description': 'Stray dog immunization (ABC), stray cattle removal, rabies alerts, and animal welfare',
                'icon': 'Dog',
                'contact_email': 'animalcontrol@nagar360.gov.in',
                'contact_phone': '044-25619208',
                'sla_hours': 36
            },
            {
                'id': 9,
                'code': 'PARK',
                'name': 'Parks and Horticulture',
                'name_ta': 'பூங்காக்கள் மற்றும் தோட்டக்கலை',
                'description': 'Public parks upkeep, fallen tree removal, branch pruning, playground equipment, and greenery',
                'icon': 'Trees',
                'contact_email': 'parks@nagar360.gov.in',
                'contact_phone': '044-25619209',
                'sla_hours': 48
            },
            {
                'id': 10,
                'code': 'TOWN',
                'name': 'Town Planning',
                'name_ta': 'நகர திட்டமிடல் மற்றும் அனுமதி',
                'description': 'Building plan compliance, setback violations, unauthorized constructions, and zoning laws',
                'icon': 'Building',
                'contact_email': 'townplanning@nagar360.gov.in',
                'contact_phone': '044-25619210',
                'sla_hours': 96
            },
            {
                'id': 11,
                'code': 'REV',
                'name': 'Revenue and Encroachment',
                'name_ta': 'வருவாய் மற்றும் ஆக்கிரமிப்பு அகற்றம்',
                'description': 'Public footpath encroachment eviction, commercial obstruction removal, and municipal property survey',
                'icon': 'ShieldAlert',
                'contact_email': 'revenue@nagar360.gov.in',
                'contact_phone': '044-25619211',
                'sla_hours': 48
            },
            {
                'id': 12,
                'code': 'EDUC',
                'name': 'Education',
                'name_ta': 'கல்வி மற்றும் பள்ளி உள்கட்டமைப்பு',
                'description': 'Municipal Corporation school buildings, classrooms, student sanitation facilities, and school drinking water',
                'icon': 'GraduationCap',
                'contact_email': 'education@nagar360.gov.in',
                'contact_phone': '044-25619212',
                'sla_hours': 48
            }
        ]

        dept_objs = {}
        for d in departments_data:
            dept = Department(**d)
            db.session.add(dept)
            dept_objs[d['code']] = dept
        db.session.commit()

        print("2. Seeding Users (Super Admin, 4 Dept Heads, 8 Officers, 20 Citizens)...")
        # 1 Super Admin
        admin = User(
            name='Commissioner Ananya Reddy, IAS',
            email='admin@nagar360.gov.in',
            role='admin',
            phone='9444001001',
            ward='Central Headquarters',
            city='Chennai',
            language_pref='en'
        )
        admin.set_password('password123')
        db.session.add(admin)

        # 5 Department Heads for the 5 Key Departments
        dept_heads_data = [
            {'name': 'Dr. Suresh Ramanathan', 'email': 'suresh.head@nagar360.gov.in', 'dept_id': 1, 'phone': '9444101001'},
            {'name': 'Er. Meenakshi Sundaram', 'email': 'meenakshi.head@nagar360.gov.in', 'dept_id': 2, 'phone': '9444101002'},
            {'name': 'Er. Balakrishnan K', 'email': 'bala.head@nagar360.gov.in', 'dept_id': 3, 'phone': '9444101003'},
            {'name': 'Er. Sangeetha Natarajan', 'email': 'sangeetha.head@nagar360.gov.in', 'dept_id': 5, 'phone': '9444101004'},
            {'name': 'Dr. Malini Radhakrishnan', 'email': 'malini.head@nagar360.gov.in', 'dept_id': 7, 'phone': '9444101005'}
        ]
        dept_head_users = []
        for dh in dept_heads_data:
            u = User(
                name=dh['name'],
                email=dh['email'],
                role='dept_head',
                department_id=dh['dept_id'],
                phone=dh['phone'],
                ward='Zonal Office',
                city='Chennai'
            )
            u.set_password('password123')
            db.session.add(u)
            dept_head_users.append(u)
        db.session.commit()

        # Update department heads in departments table
        dept_objs['ELEC'].head_id = dept_head_users[0].id
        dept_objs['SANI'].head_id = dept_head_users[1].id
        dept_objs['WATR'].head_id = dept_head_users[2].id
        dept_objs['ROAD'].head_id = dept_head_users[3].id
        dept_objs['PUBH'].head_id = dept_head_users[4].id
        db.session.commit()

        # Municipal Officers for All Departments
        officers_data = [
            # 1. Electrical Department
            {'name': 'Karthik Subramanian', 'email': 'karthik.officer@nagar360.gov.in', 'dept_id': 1, 'emp_id': 'EMP-ELEC-101', 'desig': 'Assistant Engineer (AE) - Electrical', 'ward': 'Ward 115-120 (T. Nagar)', 'rating': 4.8},
            {'name': 'Vigneshwaran P', 'email': 'vignesh.officer@nagar360.gov.in', 'dept_id': 1, 'emp_id': 'EMP-ELEC-102', 'desig': 'Junior Engineer (JE) - Electrical', 'ward': 'Ward 100-105 (Anna Nagar)', 'rating': 4.6},
            # 2. Sanitation & Drainage Department (Sanitation Wing)
            {'name': 'Selvi Murugan', 'email': 'selvi.officer@nagar360.gov.in', 'dept_id': 2, 'emp_id': 'EMP-SANI-201', 'desig': 'Sanitary Inspector (SI) - Sanitation', 'ward': 'Ward 115-120 (T. Nagar)', 'rating': 4.7},
            {'name': 'Ramesh Kannan', 'email': 'ramesh.officer@nagar360.gov.in', 'dept_id': 2, 'emp_id': 'EMP-SANI-202', 'desig': 'Sanitary Officer', 'ward': 'Ward 130-135 (Mylapore)', 'rating': 4.5},
            # 3. Water Supply Department
            {'name': 'Saravanan D', 'email': 'saravanan.officer@nagar360.gov.in', 'dept_id': 3, 'emp_id': 'EMP-WATR-301', 'desig': 'Water Works Engineer', 'ward': 'Ward 100-105 (Anna Nagar)', 'rating': 4.9},
            {'name': 'Praveen Kumar', 'email': 'praveen.officer@nagar360.gov.in', 'dept_id': 3, 'emp_id': 'EMP-WATR-302', 'desig': 'Water Supply Inspector', 'ward': 'Ward 115-120 (T. Nagar)', 'rating': 4.6},
            # 4. Sanitation & Drainage Department (Drainage Wing)
            {'name': 'Kavitha Rajendran', 'email': 'kavitha.officer@nagar360.gov.in', 'dept_id': 4, 'emp_id': 'EMP-DRAN-401', 'desig': 'Drainage Overseer', 'ward': 'Ward 170-175 (Velachery)', 'rating': 4.6},
            {'name': 'Muruganandam S', 'email': 'murugan.officer@nagar360.gov.in', 'dept_id': 4, 'emp_id': 'EMP-DRAN-402', 'desig': 'Sewerage Maintenance Engineer', 'ward': 'Ward 115-120 (T. Nagar)', 'rating': 4.7},
            # 5. Roads & Infrastructure Department
            {'name': 'Muthukumar T', 'email': 'muthu.officer@nagar360.gov.in', 'dept_id': 5, 'emp_id': 'EMP-ROAD-501', 'desig': 'Road Works Inspector', 'ward': 'Ward 50-60 (RS Puram, CBE)', 'rating': 4.7},
            {'name': 'Rajesh Kannan', 'email': 'rajesh.officer@nagar360.gov.in', 'dept_id': 5, 'emp_id': 'EMP-ROAD-502', 'desig': 'Infrastructure Engineer', 'ward': 'Ward 115-120 (T. Nagar)', 'rating': 4.6},
            # 7. Public Health Department
            {'name': 'Dr. Deepa Natarajan', 'email': 'deepa.officer@nagar360.gov.in', 'dept_id': 7, 'emp_id': 'EMP-PUBH-701', 'desig': 'Public Health Officer & Epidemiologist', 'ward': 'Ward 115-120 (T. Nagar)', 'rating': 4.8},
            {'name': 'Senthil Nathan', 'email': 'senthil.officer@nagar360.gov.in', 'dept_id': 7, 'emp_id': 'EMP-PUBH-702', 'desig': 'Vector Control Inspector', 'ward': 'Ward 100-105 (Anna Nagar)', 'rating': 4.7},
            # Animal Control
            {'name': 'Lakshmi Narayanan', 'email': 'lakshmi.officer@nagar360.gov.in', 'dept_id': 8, 'emp_id': 'EMP-ANIM-801', 'desig': 'Veterinary Officer', 'ward': 'Ward 10-20 (Goripalayam, MDU)', 'rating': 4.5}
        ]
        officer_objs = []
        for od in officers_data:
            ou = User(
                name=od['name'],
                email=od['email'],
                role='officer',
                department_id=od['dept_id'],
                phone=f"9840{100000 + len(officer_objs)}",
                ward=od['ward'],
                city='Chennai'
            )
            ou.set_password('password123')
            db.session.add(ou)
            db.session.flush()

            off = Officer(
                user_id=ou.id,
                department_id=od['dept_id'],
                employee_id=od['emp_id'],
                designation=od['desig'],
                ward_coverage=od['ward'],
                rating=od['rating'],
                max_active_cases=15,
                active_cases_count=3,
                is_available=True
            )
            db.session.add(off)
            officer_objs.append(off)
        db.session.commit()

        # 20 Citizens across Tamil Nadu
        citizens_info = [
            {'name': 'Priya Sundaram', 'email': 'priya.citizen@nagar360.gov.in', 'ward': 'Ward 117 (T. Nagar)', 'city': 'Chennai', 'phone': '9840123401'},
            {'name': 'Kavitha Venkat', 'email': 'kavitha.v@example.com', 'ward': 'Ward 117 (T. Nagar)', 'city': 'Chennai', 'phone': '9840123402'},
            {'name': 'Venkatesh Raghavan', 'email': 'venkat.r@example.com', 'ward': 'Ward 117 (T. Nagar)', 'city': 'Chennai', 'phone': '9840123403'},
            {'name': 'Divya Krishnan', 'email': 'divya.k@example.com', 'ward': 'Ward 117 (T. Nagar)', 'city': 'Chennai', 'phone': '9840123404'},
            {'name': 'Rajesh Kumar', 'email': 'rajesh.k@example.com', 'ward': 'Ward 172 (Velachery)', 'city': 'Chennai', 'phone': '9840123405'},
            {'name': 'Aishwarya Mohan', 'email': 'aishu.m@example.com', 'ward': 'Ward 172 (Velachery)', 'city': 'Chennai', 'phone': '9840123406'},
            {'name': 'Ganesh Shanmugam', 'email': 'ganesh.s@example.com', 'ward': 'Ward 172 (Velachery)', 'city': 'Chennai', 'phone': '9840123407'},
            {'name': 'Subramaniam C', 'email': 'subbu.c@example.com', 'ward': 'Ward 102 (Anna Nagar)', 'city': 'Chennai', 'phone': '9840123408'},
            {'name': 'Malathi Narayanan', 'email': 'malathi.n@example.com', 'ward': 'Ward 102 (Anna Nagar)', 'city': 'Chennai', 'phone': '9840123409'},
            {'name': 'Harish Anand', 'email': 'harish.a@example.com', 'ward': 'Ward 102 (Anna Nagar)', 'city': 'Chennai', 'phone': '9840123410'},
            {'name': 'Vijay Sethupathi', 'email': 'vijay.s@example.com', 'ward': 'Ward 54 (RS Puram)', 'city': 'Coimbatore', 'phone': '9840123411'},
            {'name': 'Deepa Srinivasan', 'email': 'deepa.s@example.com', 'ward': 'Ward 54 (RS Puram)', 'city': 'Coimbatore', 'phone': '9840123412'},
            {'name': 'Manikandan R', 'email': 'mani.r@example.com', 'ward': 'Ward 12 (Goripalayam)', 'city': 'Madurai', 'phone': '9840123413'},
            {'name': 'Revathi Balaji', 'email': 'revathi.b@example.com', 'ward': 'Ward 12 (Goripalayam)', 'city': 'Madurai', 'phone': '9840123414'},
            {'name': 'Arun Pandian', 'email': 'arun.p@example.com', 'ward': 'Ward 12 (Goripalayam)', 'city': 'Madurai', 'phone': '9840123415'},
            {'name': 'Nandhini Prakash', 'email': 'nandhini.p@example.com', 'ward': 'Ward 132 (Mylapore)', 'city': 'Chennai', 'phone': '9840123416'},
            {'name': 'Siddharth V', 'email': 'sid.v@example.com', 'ward': 'Ward 175 (Adyar)', 'city': 'Chennai', 'phone': '9840123417'},
            {'name': 'Bhavani Shankar', 'email': 'bhavani.s@example.com', 'ward': 'Ward 30 (Thillai Nagar)', 'city': 'Tiruchirappalli', 'phone': '9840123418'},
            {'name': 'Praveen Chandran', 'email': 'praveen.c@example.com', 'ward': 'Ward 15 (Hasthampatti)', 'city': 'Salem', 'phone': '9840123419'},
            {'name': 'Meera Varadarajan', 'email': 'meera.v@example.com', 'ward': 'Ward 118 (Pondy Bazaar)', 'city': 'Chennai', 'phone': '9840123420'}
        ]
        citizen_objs = []
        for ci in citizens_info:
            u = User(
                name=ci['name'],
                email=ci['email'],
                role='citizen',
                phone=ci['phone'],
                ward=ci['ward'],
                city=ci['city'],
                language_pref='ta' if len(citizen_objs) % 2 == 1 else 'en'
            )
            u.set_password('password123')
            db.session.add(u)
            citizen_objs.append(u)
        db.session.commit()

        print("3. Seeding 5 Master Complaints with Linked Duplicates (Consolidated Issues)...")
        now = datetime.utcnow()

        # MASTER 1: Broken Streetlight Cluster on North Usman Road (Electricity)
        # Linked reports from 4 citizens: Priya, Kavitha, Venkatesh, Divya
        m1 = MasterComplaint(
            master_code='MC-2026-101',
            title='Non-functioning & Sparking Streetlights on North Usman Road',
            description='Three high-pressure sodium streetlights are completely non-functional between Panagal Park and Shiva Vishnu Temple. One junction box is sparking at night during light rain, creating danger for pedestrians.',
            department_id=1,
            category='Streetlight Malfunction',
            priority_level='high',
            priority_score=78.5,
            priority_factors=json.dumps([
                "Base Hazard: High (Sparking wire and dark pedestrian strip)",
                "Consolidated Impact: 4 duplicate citizen reports merged into single work order",
                "Community Confirmations: 12 citizens confirmed issue exists",
                "Assigned Officer: Karthik Subramanian, AE Electricity (Ward 117)"
            ]),
            status='in_progress',
            assigned_officer_id=officer_objs[0].id,
            latitude=13.0418,
            longitude=80.2341,
            address='North Usman Road, near Panagal Park, T. Nagar',
            landmark='Opposite Shiva Vishnu Temple',
            ward='Ward 117 (T. Nagar)',
            city='Chennai',
            total_reports_count=4,
            unique_citizens_count=4,
            community_confirmations=12,
            community_worsened_count=3,
            created_at=now - timedelta(days=2, hours=4)
        )
        db.session.add(m1)
        db.session.flush()

        m1_complaints_data = [
            {
                'code': 'NG-2026-1001', 'citizen': citizen_objs[0],
                'title': 'Dark street due to broken streetlight at North Usman Rd',
                'desc': 'Streetlights have been dead for 3 nights near Panagal Park. It is pitch dark and unsafe for women returning from work.',
                'lat': 13.0419, 'lng': 80.2340, 'image': 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=800&q=80',
                'is_dup': False, 'score': 1.0, 'dist': 0.0
            },
            {
                'code': 'NG-2026-1002', 'citizen': citizen_objs[1],
                'title': 'Street lamp pole bulb blown and sparking near Panagal Park',
                'desc': 'Pole lamp is completely off and wires are sparking near the foot of the pole when it drizzles.',
                'lat': 13.0417, 'lng': 80.2342, 'image': 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f7?auto=format&fit=crop&w=800&q=80',
                'is_dup': True, 'score': 0.88, 'dist': 25.0
            },
            {
                'code': 'NG-2026-1003', 'citizen': citizen_objs[2],
                'title': 'No lighting on Usman Road stretch past 7 PM',
                'desc': 'Street illumination is zero on North Usman road stretch. Traffic can hardly see walkers crossing.',
                'lat': 13.0421, 'lng': 80.2339, 'image': None,
                'is_dup': True, 'score': 0.82, 'dist': 42.0
            },
            {
                'code': 'NG-2026-1004', 'citizen': citizen_objs[3],
                'title': 'Sparking junction box on streetlight pole, Usman Rd',
                'desc': 'Electric junction box lid is open and sparking. Request immediate repair before school buses arrive tomorrow.',
                'lat': 13.0416, 'lng': 80.2343, 'image': 'https://images.unsplash.com/photo-1509395176047-4a66953fd231?auto=format&fit=crop&w=800&q=80',
                'is_dup': True, 'score': 0.91, 'dist': 35.0
            }
        ]

        for cd in m1_complaints_data:
            c = Complaint(
                complaint_code=cd['code'],
                citizen_id=cd['citizen'].id,
                master_complaint_id=m1.id,
                department_id=1,
                category='Streetlight Malfunction',
                title=cd['title'],
                description=cd['desc'],
                severity='high',
                priority_level='high',
                priority_score=78.5,
                status='in_progress',
                assigned_officer_id=officer_objs[0].id,
                latitude=cd['lat'],
                longitude=cd['lng'],
                address=m1.address,
                landmark=m1.landmark,
                ward=m1.ward,
                city=m1.city,
                image_url=cd['image'],
                is_duplicate=cd['is_dup'],
                duplicate_match_score=cd['score'],
                ai_confidence=0.92,
                ai_suggested_dept='Electricity',
                ai_suggested_category='Streetlight Malfunction',
                ai_explanation=f"Auto-consolidated into Master #{m1.master_code}. Spatial distance {cd['dist']}m."
            )
            db.session.add(c)
            db.session.flush()

            link = ComplaintLink(
                master_id=m1.id,
                complaint_id=c.id,
                similarity_score=cd['score'],
                distance_meters=cd['dist'],
                link_type='primary' if not cd['is_dup'] else 'auto'
            )
            db.session.add(link)

            hist = ComplaintStatusHistory(
                complaint_id=c.id,
                master_complaint_id=m1.id,
                previous_status='assigned',
                new_status='in_progress',
                changed_by_id=officer_objs[0].user_id,
                notes='Officer inspected site with mobile bucket lift. New LED fixtures and waterproof junction cover ordered for installation.'
            )
            db.session.add(hist)

        # Community confirmations for Master 1
        for i in range(4, 9):
            conf = CommunityConfirmation(
                master_complaint_id=m1.id,
                citizen_id=citizen_objs[i].id,
                confirmation_type='confirm_exists' if i % 2 == 0 else 'report_worsened',
                note='Yes, still completely dark at 8 PM.'
            )
            db.session.add(conf)

        # MASTER 2: Sewage Overflow & Clogged Manhole at Velachery Bypass (Drainage)
        # Status: verification_pending (Resolution submitted with before/after photos!)
        m2 = MasterComplaint(
            master_code='MC-2026-102',
            title='Severe Stormwater Drain & Sewage Overflow on Velachery 100ft Bypass',
            description='Underground sewage line choked causing black foul water to overflow onto the roadway near Phoenix Marketcity junction. Two-wheelers are skidding and severe stench is affecting nearby shops.',
            department_id=4,
            category='Sewage Manhole Overflow',
            priority_level='critical',
            priority_score=89.0,
            priority_factors=json.dumps([
                "Base Hazard: Critical (Biohazard, road flooding, skidding accidents)",
                "Consolidated Reports: 3 resident reports consolidated",
                "Community Confirmations: 18 votes recorded",
                "Verification Stage: Officer submitted desilting photos for Head sign-off"
            ]),
            status='verification_pending',
            assigned_officer_id=officer_objs[5].id,  # Kavitha Rajendran, Drainage
            latitude=12.9815,
            longitude=80.2180,
            address='100ft Bypass Road, Velachery',
            landmark='Near Phoenix Marketcity Junction',
            ward='Ward 172 (Velachery)',
            city='Chennai',
            total_reports_count=3,
            unique_citizens_count=3,
            community_confirmations=18,
            community_worsened_count=6,
            created_at=now - timedelta(days=1, hours=8)
        )
        db.session.add(m2)
        db.session.flush()

        m2_complaints_data = [
            {'code': 'NG-2026-1005', 'citizen': citizen_objs[4], 'title': 'Sewage manhole overflowing on Velachery bypass', 'desc': 'Black drain water is gushing out on the road. High health hazard.', 'lat': 12.9815, 'lng': 80.2180, 'is_dup': False},
            {'code': 'NG-2026-1006', 'citizen': citizen_objs[5], 'title': 'Foul smell and dirty drain water flooded on 100ft bypass', 'desc': 'Cannot walk on footpath. Drain is completely clogged and spilling onto the street.', 'lat': 12.9816, 'lng': 80.2182, 'is_dup': True},
            {'code': 'NG-2026-1007', 'citizen': citizen_objs[6], 'title': 'Manhole blockage causing severe road waterlogging Velachery', 'desc': 'Stagnant wastewater pooling near junction. Risk of dengue and accidents.', 'lat': 12.9814, 'lng': 80.2178, 'is_dup': True}
        ]

        for cd in m2_complaints_data:
            c = Complaint(
                complaint_code=cd['code'],
                citizen_id=cd['citizen'].id,
                master_complaint_id=m2.id,
                department_id=4,
                category='Sewage Manhole Overflow',
                title=cd['title'],
                description=cd['desc'],
                severity='critical',
                priority_level='critical',
                priority_score=89.0,
                status='verification_pending',
                assigned_officer_id=officer_objs[5].id,
                latitude=cd['lat'],
                longitude=cd['lng'],
                address=m2.address,
                landmark=m2.landmark,
                ward=m2.ward,
                city=m2.city,
                image_url='https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80',
                is_duplicate=cd['is_dup'],
                duplicate_match_score=0.94 if cd['is_dup'] else 1.0,
                ai_confidence=0.96,
                ai_suggested_dept='Drainage',
                ai_suggested_category='Sewage Manhole Overflow'
            )
            db.session.add(c)
            db.session.flush()

            link = ComplaintLink(
                master_id=m2.id,
                complaint_id=c.id,
                similarity_score=0.92,
                distance_meters=20.0 if cd['is_dup'] else 0.0,
                link_type='primary' if not cd['is_dup'] else 'auto'
            )
            db.session.add(link)

        # Resolution evidence for Master 2 (Waiting for Dept Head approval!)
        ev2 = ResolutionEvidence(
            master_complaint_id=m2.id,
            officer_id=officer_objs[5].id,
            before_image_url='https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80',
            after_image_url='https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=800&q=80',
            work_notes='Deployed super-sucker jetting machine. Cleared massive silt and solid debris blockage across 80 meters of underground sewer line. Replaced broken manhole ring and disinfected road with bleaching powder.',
            materials_used='Super-sucker suction vehicle, 2 bags lime disinfectant, heavy duty cast iron cover',
            time_spent_hours=4.5,
            is_verified=False
        )
        db.session.add(ev2)

        # MASTER 3: Drinking Water Pipe Main Burst on 2nd Avenue, Anna Nagar (Water Supply)
        # Status: resolved (Completed and approved with feedback!)
        m3 = MasterComplaint(
            master_code='MC-2026-103',
            title='Drinking Water Main Line Burst on 2nd Avenue, Anna Nagar',
            description='300mm CI drinking water supply pipeline ruptured underground, causing heavy water fountain gushing into the road and reducing pressure for 400 households.',
            department_id=3,
            category='Drinking Water Pipe Leakage',
            priority_level='critical',
            priority_score=85.0,
            priority_factors=json.dumps([
                "Base Hazard: Critical (Massive clean water loss and loss of supply)",
                "Consolidated Reports: 3 citizen reports merged",
                "Resolution Verified: Superintending Engineer inspected and signed off"
            ]),
            status='resolved',
            assigned_officer_id=officer_objs[4].id,  # Saravanan, Water Works
            latitude=13.0850,
            longitude=80.2100,
            address='2nd Avenue, near Shanthi Colony Roundtana, Anna Nagar',
            landmark='Opposite Roundtana Park',
            ward='Ward 102 (Anna Nagar)',
            city='Chennai',
            total_reports_count=3,
            unique_citizens_count=3,
            community_confirmations=14,
            created_at=now - timedelta(days=4),
            resolved_at=now - timedelta(hours=14)
        )
        db.session.add(m3)
        db.session.flush()

        m3_complaints_data = [
            {'code': 'NG-2026-1008', 'citizen': citizen_objs[7], 'title': 'Drinking water pipeline ruptured in 2nd Avenue', 'desc': 'Huge fountain of clean water wasting on road since 6 AM.'},
            {'code': 'NG-2026-1009', 'citizen': citizen_objs[8], 'title': 'Metro water leak flooding Anna Nagar 2nd Ave', 'desc': 'Drinking water supply line cracked. Water gushing onto pavement.'},
            {'code': 'NG-2026-1010', 'citizen': citizen_objs[9], 'title': 'No water pressure due to main pipe break Anna Nagar', 'desc': 'Our street has zero water pressure. Main pipe broken near Roundtana.'}
        ]

        for cd in m3_complaints_data:
            c = Complaint(
                complaint_code=cd['code'],
                citizen_id=cd['citizen'].id,
                master_complaint_id=m3.id,
                department_id=3,
                category='Drinking Water Pipe Leakage',
                title=cd['title'],
                description=cd['desc'],
                severity='critical',
                priority_level='critical',
                priority_score=85.0,
                status='resolved',
                assigned_officer_id=officer_objs[4].id,
                latitude=13.0850,
                longitude=80.2100,
                address=m3.address,
                landmark=m3.landmark,
                ward=m3.ward,
                city=m3.city,
                image_url='https://images.unsplash.com/photo-1584467735871-8e85353a8413?auto=format&fit=crop&w=800&q=80',
                is_duplicate=cd != m3_complaints_data[0],
                duplicate_match_score=0.93
            )
            db.session.add(c)
            db.session.flush()

            link = ComplaintLink(
                master_id=m3.id,
                complaint_id=c.id,
                similarity_score=0.93,
                distance_meters=15.0,
                link_type='primary' if cd == m3_complaints_data[0] else 'auto'
            )
            db.session.add(link)

            # Citizen feedback
            fb = Feedback(
                complaint_id=c.id,
                citizen_id=cd['citizen'].id,
                rating=5,
                comments='Repaired within 12 hours. Excellent response from the water supply team!',
                is_satisfied=True
            )
            db.session.add(fb)

        # Resolution evidence for Master 3
        ev3 = ResolutionEvidence(
            master_complaint_id=m3.id,
            officer_id=officer_objs[4].id,
            before_image_url='https://images.unsplash.com/photo-1584467735871-8e85353a8413?auto=format&fit=crop&w=800&q=80',
            after_image_url='https://images.unsplash.com/photo-1541888946425-d0fbb18086f7?auto=format&fit=crop&w=800&q=80',
            work_notes='Excavated road pavement, isolated sector valve, clamped cracked 300mm CI main with stainless steel repair sleeve, tested pressure at 2.4 bar, backfilled trench with wet-mix macadam.',
            materials_used='300mm SS collar sleeve, rubber gasket, cold mix asphalt',
            time_spent_hours=6.0,
            is_verified=True,
            verified_by_id=dept_head_users[2].id,
            verification_notes='Thorough pressure test confirmed zero seepage. Road trench patched smoothly.'
        )
        db.session.add(ev3)

        # MASTER 4: Dangerous Pothole Cluster on DB Road, RS Puram, Coimbatore (Road Maintenance)
        m4 = MasterComplaint(
            master_code='MC-2026-104',
            title='Deep Road Pothole Cluster near Bus Stop, DB Road, RS Puram',
            description='Three consecutive deep craters formed on DB road near the main bus shelter. Multiple two-wheelers losing balance at night.',
            department_id=5,
            category='Deep Road Pothole',
            priority_level='high',
            priority_score=71.0,
            priority_factors=json.dumps([
                "Base Hazard: High (Accident hazard near bus stop)",
                "Consolidated Reports: 2 resident reports merged",
                "Assigned Officer: Muthukumar T, Road Inspector"
            ]),
            status='accepted',
            assigned_officer_id=officer_objs[6].id,
            latitude=11.0080,
            longitude=76.9520,
            address='Diwan Bahadur (DB) Road, RS Puram',
            landmark='Near Flower Market Bus Shelter',
            ward='Ward 54 (RS Puram)',
            city='Coimbatore',
            total_reports_count=2,
            unique_citizens_count=2,
            community_confirmations=8,
            created_at=now - timedelta(days=1, hours=2)
        )
        db.session.add(m4)
        db.session.flush()

        for idx, (code, cit) in enumerate([('NG-2026-1011', citizen_objs[10]), ('NG-2026-1012', citizen_objs[11])]):
            c = Complaint(
                complaint_code=code,
                citizen_id=cit.id,
                master_complaint_id=m4.id,
                department_id=5,
                category='Deep Road Pothole',
                title='Dangerous potholes on DB road bus shelter',
                description='Severe pothole cluster damaging vehicles on DB road Coimbatore.',
                severity='high',
                priority_level='high',
                priority_score=71.0,
                status='accepted',
                assigned_officer_id=officer_objs[6].id,
                latitude=11.0080,
                longitude=76.9520,
                address=m4.address,
                landmark=m4.landmark,
                ward=m4.ward,
                city=m4.city,
                image_url='https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80',
                is_duplicate=idx > 0,
                duplicate_match_score=0.91
            )
            db.session.add(c)

        # MASTER 5: Overflowing Dumpster at Goripalayam, Madurai (Sanitation)
        m5 = MasterComplaint(
            master_code='MC-2026-105',
            title='Overflowing Commercial Waste Dumpster at Goripalayam Junction',
            description='Community garbage compactor bin overflowing with vegetable market and hotel waste for 4 days. Waste spilled 15 meters onto road attracting stray cattle.',
            department_id=2,
            category='Overflowing Garbage Bin',
            priority_level='high',
            priority_score=68.0,
            priority_factors=json.dumps([
                "Base Hazard: High (Public hygiene & animal hazard on arterial junction)",
                "Consolidated Reports: 3 resident reports merged",
                "Community Confirmations: 9 confirmations"
            ]),
            status='in_progress',
            assigned_officer_id=officer_objs[2].id,
            latitude=9.9280,
            longitude=78.1250,
            address='Goripalayam Junction, near AAVIN booth',
            landmark='Near Goripalayam Dargah',
            ward='Ward 12 (Goripalayam)',
            city='Madurai',
            total_reports_count=3,
            unique_citizens_count=3,
            community_confirmations=9,
            created_at=now - timedelta(days=2)
        )
        db.session.add(m5)
        db.session.flush()

        for idx, (code, cit) in enumerate([('NG-2026-1013', citizen_objs[12]), ('NG-2026-1014', citizen_objs[13]), ('NG-2026-1015', citizen_objs[14])]):
            c = Complaint(
                complaint_code=code,
                citizen_id=cit.id,
                master_complaint_id=m5.id,
                department_id=2,
                category='Overflowing Garbage Bin',
                title='Garbage bin overflowing for 4 days at Goripalayam',
                description='Market trash is rotting and stray cows are scattering plastic on road.',
                severity='high',
                priority_level='high',
                priority_score=68.0,
                status='in_progress',
                assigned_officer_id=officer_objs[2].id,
                latitude=9.9280,
                longitude=78.1250,
                address=m5.address,
                landmark=m5.landmark,
                ward=m5.ward,
                city=m5.city,
                image_url='https://images.unsplash.com/photo-1605600659908-0ef719419d41?auto=format&fit=crop&w=800&q=80',
                is_duplicate=idx > 0,
                duplicate_match_score=0.89
            )
            db.session.add(c)

        print("4. Seeding 15 Additional Diverse Civic Complaints Across Remaining Departments...")
        additional_complaints = [
            # Traffic
            {
                'title': 'Defective Traffic Signal Blinking Red at Luz Junction',
                'desc': 'The 4-way traffic signal at Luz Corner junction is completely malfunctioning and causing gridlocks during evening peak hours.',
                'dept_id': 6, 'cat': 'Defective Traffic Signal', 'sev': 'high', 'prio': 'high', 'score': 65.0, 'status': 'assigned',
                'lat': 13.0360, 'lng': 80.2670, 'addr': 'Luz Church Road, Mylapore', 'landmark': 'Near Luz Corner', 'ward': 'Ward 132 (Mylapore)', 'city': 'Chennai',
                'cit': citizen_objs[15], 'off': None, 'img': 'https://images.unsplash.com/photo-1549488344-1f9b8d2bd1f3?auto=format&fit=crop&w=800&q=80'
            },
            # Public Health
            {
                'title': 'Severe Mosquito Breeding & Fogging Request in Adyar Riverbed',
                'desc': 'Heavy mosquito breeding observed due to stagnant puddles near Adyar bridge. Urgent vector fogging requested to prevent dengue.',
                'dept_id': 7, 'cat': 'Mosquito Breeding & Fogging Request', 'sev': 'high', 'prio': 'high', 'score': 62.0, 'status': 'accepted',
                'lat': 13.0060, 'lng': 80.2570, 'addr': 'Lattice Bridge Road, Adyar', 'landmark': 'Near Malar Hospital', 'ward': 'Ward 175 (Adyar)', 'city': 'Chennai',
                'cit': citizen_objs[16], 'off': None, 'img': None
            },
            # Animal Control
            {
                'title': 'Aggressive Pack of 8 Stray Dogs Chasing Two-Wheelers at Night',
                'desc': 'Pack of aggressive stray dogs near Thillai Nagar 5th Cross has bitten a delivery rider yesterday. Urgent ABC catch squad needed.',
                'dept_id': 8, 'cat': 'Aggressive Stray Dog Pack', 'sev': 'critical', 'prio': 'critical', 'score': 84.0, 'status': 'in_progress',
                'lat': 10.8250, 'lng': 78.6850, 'addr': '5th Cross, Thillai Nagar', 'landmark': 'Near Geetha Cafe', 'ward': 'Ward 30 (Thillai Nagar)', 'city': 'Tiruchirappalli',
                'cit': citizen_objs[17], 'off': officer_objs[7], 'img': 'https://images.unsplash.com/photo-1548767797-d8c844163c4c?auto=format&fit=crop&w=800&q=80'
            },
            # Parks and Horticulture
            {
                'title': 'Heavy Gulmohar Tree Branch Cracking over Hasthampatti Road',
                'desc': 'Large overgrown tree branch cracked after high winds, hanging precariously over electrical wires and car parking.',
                'dept_id': 9, 'cat': 'Dangerous Overhanging Tree Branch', 'sev': 'high', 'prio': 'high', 'score': 67.0, 'status': 'assigned',
                'lat': 11.6640, 'lng': 78.1460, 'addr': 'Hasthampatti Main Road', 'landmark': 'Near Roundabout', 'ward': 'Ward 15 (Hasthampatti)', 'city': 'Salem',
                'cit': citizen_objs[18], 'off': None, 'img': 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=800&q=80'
            },
            # Revenue and Encroachment
            {
                'title': 'Illegal Temporary Tarp Shops Blocking Pedestrian Footpath',
                'desc': 'Over 12 unauthorized hawker stalls have set up permanent metal frames blocking the entire footpath on Pondy Bazaar.',
                'dept_id': 11, 'cat': 'Footpath Encroachment by Hawkers', 'sev': 'medium', 'prio': 'medium', 'score': 48.0, 'status': 'submitted',
                'lat': 13.0400, 'lng': 80.2370, 'addr': 'Pondy Bazaar Pedestrian Plaza', 'landmark': 'Near Naidu Hall', 'ward': 'Ward 118 (Pondy Bazaar)', 'city': 'Chennai',
                'cit': citizen_objs[19], 'off': None, 'img': None
            },
            # Education
            {
                'title': 'Broken Restroom Plumbing at Corporation Primary School',
                'desc': 'Primary school girls restroom flush and taps are non-functional for past 3 days. 150 students are affected.',
                'dept_id': 12, 'cat': 'School Sanitation & Restroom Issue', 'sev': 'critical', 'prio': 'critical', 'score': 86.0, 'status': 'in_progress',
                'lat': 13.0425, 'lng': 80.2315, 'addr': 'Habibullah Road, T. Nagar', 'landmark': 'Near Corporation Community Hall', 'ward': 'Ward 117 (T. Nagar)', 'city': 'Chennai',
                'cit': citizen_objs[0], 'off': None, 'img': None
            },
            # Town Planning
            {
                'title': 'Unauthorized 4th Floor Commercial Construction Without Setback',
                'desc': 'Illegal additional commercial floor being constructed without NOC or municipal approved plan, encroaching side setback.',
                'dept_id': 10, 'cat': 'Unauthorized Building Construction', 'sev': 'medium', 'prio': 'medium', 'score': 45.0, 'status': 'under_ai_analysis',
                'lat': 13.0820, 'lng': 80.2150, 'addr': 'Anna Nagar West Extension', 'landmark': 'Near Millenium Park', 'ward': 'Ward 101', 'city': 'Chennai',
                'cit': citizen_objs[7], 'off': None, 'img': None
            },
            # Sanitation - Cleanliness
            {
                'title': 'Construction Debris Dumped on Alwarpet Canal Bank',
                'desc': 'Truck dumped concrete debris and plaster sacks blocking pedestrian walkway along Buckingham canal.',
                'dept_id': 2, 'cat': 'Illegal Debris Dumping', 'sev': 'medium', 'prio': 'medium', 'score': 52.0, 'status': 'submitted',
                'lat': 13.0330, 'lng': 80.2520, 'addr': 'TTK Road, Alwarpet', 'landmark': 'Near Music Academy', 'ward': 'Ward 122', 'city': 'Chennai',
                'cit': citizen_objs[15], 'off': None, 'img': None
            },
            # Water Supply
            {
                'title': 'Muddy & Yellowish Drinking Water from Municipal Tap',
                'desc': 'Contaminated yellowish water supplied through municipal pipeline in Gandhipuram street 3. Stink of sewage mix.',
                'dept_id': 3, 'cat': 'Contaminated Drinking Water', 'sev': 'critical', 'prio': 'critical', 'score': 88.0, 'status': 'accepted',
                'lat': 11.0180, 'lng': 76.9680, 'addr': '3rd Street, Gandhipuram', 'landmark': 'Near Cross Cut Road', 'ward': 'Ward 58', 'city': 'Coimbatore',
                'cit': citizen_objs[10], 'off': None, 'img': None
            },
            # Electricity
            {
                'title': 'Flickering Streetlight Bulb on Luz Church Road',
                'desc': 'High wattage sodium bulb keeps flickering violently every 5 seconds, causing disturbance to ground floor flats.',
                'dept_id': 1, 'cat': 'Streetlight Malfunction', 'sev': 'low', 'prio': 'low', 'score': 28.0, 'status': 'resolved',
                'lat': 13.0375, 'lng': 80.2650, 'addr': 'Luz Church Road', 'landmark': 'Near Nageswara Rao Park', 'ward': 'Ward 132', 'city': 'Chennai',
                'cit': citizen_objs[15], 'off': officer_objs[0], 'img': None
            },
            # Road Maintenance
            {
                'title': 'Unfilled Cable Trench Dug by Private Telecom on Footpath',
                'desc': 'Contractor left a 1-meter deep open trench across the walking pavement without barricading or danger lights.',
                'dept_id': 5, 'cat': 'Unfilled Cable Trench', 'sev': 'high', 'prio': 'high', 'score': 74.0, 'status': 'in_progress',
                'lat': 13.0450, 'lng': 80.2350, 'addr': 'G.N. Chetty Road, T. Nagar', 'landmark': 'Near Vani Mahal', 'ward': 'Ward 117', 'city': 'Chennai',
                'cit': citizen_objs[1], 'off': officer_objs[6], 'img': None
            },
            # Public Health
            {
                'title': 'Unhygienic Food Stall Discharging Oil Grease into Open Gutter',
                'desc': 'Street food vendor pouring boiling oil sludge into open gutter attracting massive flies and rat infestation.',
                'dept_id': 7, 'cat': 'Unhygienic Food Stall', 'sev': 'medium', 'prio': 'medium', 'score': 55.0, 'status': 'submitted',
                'lat': 9.9250, 'lng': 78.1190, 'addr': 'Simmakkal Market Road', 'landmark': 'Near Old Bus Stand', 'ward': 'Ward 14', 'city': 'Madurai',
                'cit': citizen_objs[13], 'off': None, 'img': None
            },
            # Drainage
            {
                'title': 'Broken Concrete Slab on Stormwater Drain Crossing',
                'desc': 'Footbridge slab cracked and partially fallen into canal. Danger of elderly people stepping through.',
                'dept_id': 4, 'cat': 'Broken Manhole Cover', 'sev': 'high', 'prio': 'high', 'score': 69.0, 'status': 'accepted',
                'lat': 10.8280, 'lng': 78.6820, 'addr': 'Cantonment Main Road', 'landmark': 'Near Head Post Office', 'ward': 'Ward 28', 'city': 'Tiruchirappalli',
                'cit': citizen_objs[17], 'off': officer_objs[5], 'img': None
            },
            # Traffic
            {
                'title': 'Damaged Median Barrier Causing Illegal U-Turns on Four Roads',
                'desc': 'Concrete median knocked down by lorry last week. Autos and bikes making blind U-turns causing collisions.',
                'dept_id': 6, 'cat': 'Damaged Median / Barrier', 'sev': 'high', 'prio': 'high', 'score': 72.0, 'status': 'in_progress',
                'lat': 11.6580, 'lng': 78.1520, 'addr': 'Four Roads Junction', 'landmark': 'Near Salem New Bus Stand Road', 'ward': 'Ward 22', 'city': 'Salem',
                'cit': citizen_objs[18], 'off': None, 'img': None
            },
            # Parks and Horticulture
            {
                'title': 'Damaged Children Swing and Slide at Nageswara Rao Park',
                'desc': 'Broken chain on kids swing and rusted sharp metal on slide posing injury danger for toddlers.',
                'dept_id': 9, 'cat': 'Damaged Park Children Play Equipment', 'sev': 'medium', 'prio': 'medium', 'score': 50.0, 'status': 'resolved',
                'lat': 13.0370, 'lng': 80.2640, 'addr': 'Nageswara Rao Park, Mylapore', 'landmark': 'Play Area Zone 2', 'ward': 'Ward 132', 'city': 'Chennai',
                'cit': citizen_objs[15], 'off': None, 'img': None
            }
        ]

        for i, extra in enumerate(additional_complaints):
            m_code = f"MC-2026-{106 + i}"
            c_code = f"NG-2026-{1016 + i}"
            
            # Create master
            m = MasterComplaint(
                master_code=m_code,
                title=extra['title'],
                description=extra['desc'],
                department_id=extra['dept_id'],
                category=extra['cat'],
                priority_level=extra['prio'],
                priority_score=extra['score'],
                priority_factors=json.dumps([f"Severity: {extra['sev'].upper()}", "Initial Citizen Report recorded"]),
                status=extra['status'],
                assigned_officer_id=extra['off'].id if extra['off'] else None,
                latitude=extra['lat'],
                longitude=extra['lng'],
                address=extra['addr'],
                landmark=extra['landmark'],
                ward=extra['ward'],
                city=extra['city'],
                total_reports_count=1,
                unique_citizens_count=1,
                community_confirmations=i % 4,
                created_at=now - timedelta(days=i % 5, hours=i * 2),
                resolved_at=now - timedelta(hours=6) if extra['status'] == 'resolved' else None
            )
            db.session.add(m)
            db.session.flush()

            # Create complaint
            c = Complaint(
                complaint_code=c_code,
                citizen_id=extra['cit'].id,
                master_complaint_id=m.id,
                department_id=extra['dept_id'],
                category=extra['cat'],
                title=extra['title'],
                description=extra['desc'],
                severity=extra['sev'],
                priority_level=extra['prio'],
                priority_score=extra['score'],
                status=extra['status'],
                assigned_officer_id=extra['off'].id if extra['off'] else None,
                latitude=extra['lat'],
                longitude=extra['lng'],
                address=extra['addr'],
                landmark=extra['landmark'],
                ward=extra['ward'],
                city=extra['city'],
                image_url=extra['img'],
                is_duplicate=False,
                created_at=m.created_at
            )
            db.session.add(c)
            db.session.flush()

            # Link
            link = ComplaintLink(
                master_id=m.id,
                complaint_id=c.id,
                similarity_score=1.0,
                distance_meters=0.0,
                link_type='primary'
            )
            db.session.add(link)

            # History
            h = ComplaintStatusHistory(
                complaint_id=c.id,
                master_complaint_id=m.id,
                previous_status='submitted',
                new_status=extra['status'],
                changed_by_id=None,
                notes=f"Complaint assigned to {m.department.name} department."
            )
            db.session.add(h)

        print("5. Seeding Notifications for all roles...")
        # Notifications for citizen Priya
        notif1 = Notification(
            user_id=citizen_objs[0].id,
            title='Consolidated with Master #MC-2026-101',
            message='Your broken streetlight report on Usman Road was consolidated with 3 neighboring reports. Officer Karthik Subramanian is actively working on it.',
            type='duplicate_linked',
            complaint_id=1,
            master_complaint_id=1
        )
        db.session.add(notif1)

        # Notification for Officer Karthik
        notif2 = Notification(
            user_id=officer_objs[0].user_id,
            title='High Priority Assignment: #MC-2026-101',
            message='You have 4 consolidated citizen reports for broken streetlights & sparking cables on North Usman Road.',
            type='assignment',
            master_complaint_id=1
        )
        db.session.add(notif2)

        # Notification for Dept Head Meenakshi
        notif3 = Notification(
            user_id=dept_head_users[1].id,
            title='Resolution Awaiting Approval: #MC-2026-102',
            message='Sanitary Officer submitted before/after desilting photos for Velachery Bypass drainage overflow. Please review.',
            type='resolution',
            master_complaint_id=2
        )
        db.session.add(notif3)

        db.session.commit()
        print("[SUCCESS] Nagar360 Database Successfully Seeded!")
        print(f"* 12 Departments created")
        print(f"* {User.query.count()} Total Users (1 Super Admin, 4 Dept Heads, 8 Officers, 20 Citizens)")
        print(f"* {MasterComplaint.query.count()} Master Complaints (Consolidated issues)")
        print(f"* {Complaint.query.count()} Total Citizen Complaint Tickets")
        print(f"* {ComplaintLink.query.count()} Linked Duplicates")

if __name__ == '__main__':
    seed_all()
