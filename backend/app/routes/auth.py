from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app import db
from app.models.user import User
from app.models.department import Department
from app.models.officer import Officer

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    name = data.get('name')
    email = data.get('email', '').strip().lower()
    password = data.get('password')
    role = data.get('role', 'citizen')
    phone = data.get('phone')
    ward = data.get('ward', 'Ward 117')
    city = data.get('city', 'Chennai')
    language_pref = data.get('language_pref', 'en')
    
    if not name or not email or not password:
        return jsonify({'error': 'Name, email, and password are required'}), 400
        
    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'An account with this email already exists'}), 409
        
    user = User(
        name=name,
        email=email,
        role=role,
        phone=phone,
        ward=ward,
        city=city,
        language_pref=language_pref
    )
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    
    token = create_access_token(identity=str(user.id))
    return jsonify({
        'message': 'Registration successful',
        'token': token,
        'user': user.to_dict()
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    identifier = (data.get('email') or data.get('username') or '').strip().lower()
    password = data.get('password', '')
    portal_type = data.get('portal_type', '').strip().lower()
    
    if not identifier or not password:
        return jsonify({'error': 'Email / Username and password are required'}), 400
        
    # Lookup by email or Officer employee ID
    user = User.query.filter(User.email.ilike(identifier)).first()
    if not user:
        officer = Officer.query.filter(Officer.employee_id.ilike(identifier)).first()
        if officer and officer.user:
            user = officer.user
            
    if not user or not user.check_password(password):
        return jsonify({'error': 'Invalid email, username, or password'}), 401
        
    if not user.is_active:
        return jsonify({'error': 'Account has been deactivated. Please contact municipal administrator.'}), 403

    # Strict role separation validation based on portal tab
    if portal_type == 'citizen' and user.role != 'citizen':
        return jsonify({
            'error': 'This account is registered as a Municipal Officer / Administrator. Please sign in via the designated Department Officer or Administrator tab.'
        }), 403
    elif portal_type == 'officer' and user.role not in ['officer', 'dept_head']:
        return jsonify({
            'error': 'This account does not have Department Officer credentials. Please use the Citizen Portal.'
        }), 403
    elif portal_type == 'admin' and user.role not in ['admin', 'dept_head']:
        return jsonify({
            'error': 'Municipal Administrator privileges required. Access denied.'
        }), 403
        
    token = create_access_token(identity=str(user.id))
    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user': user.to_dict()
    }), 200

@auth_bp.route('/logout', methods=['POST'])
def logout():
    return jsonify({'message': 'Session terminated successfully'}), 200

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify({'user': user.to_dict()}), 200

@auth_bp.route('/demo-users', methods=['GET'])
def get_demo_users():
    """
    Returns pre-configured demo users for 1-click login across all 4 roles.
    """
    demo_accounts = [
        {
            'role': 'citizen',
            'role_label': 'Citizen',
            'name': 'Priya Sundaram',
            'email': 'priya.citizen@nagar360.gov.in',
            'password': 'password123',
            'description': 'Reports street defects, tracks civic issues in T. Nagar',
            'location': 'Ward 117, T. Nagar, Chennai'
        },
        {
            'role': 'officer',
            'role_label': 'Municipal Officer',
            'name': 'Karthik Subramanian',
            'email': 'karthik.officer@nagar360.gov.in',
            'password': 'password123',
            'description': 'Assistant Engineer, Electricity & Streetlights',
            'department': 'Electricity',
            'location': 'Ward 115-120 Central Zone'
        },
        {
            'role': 'dept_head',
            'role_label': 'Department Head',
            'name': 'Dr. Suresh Ramanathan',
            'email': 'suresh.head@nagar360.gov.in',
            'password': 'password123',
            'description': 'Superintending Engineer, Municipal Electricity & Infrastructure',
            'department': 'Electricity',
            'location': 'Greater Chennai Municipal Corporation'
        },
        {
            'role': 'admin',
            'role_label': 'Super Admin',
            'name': 'Commissioner Ananya Reddy',
            'email': 'admin@nagar360.gov.in',
            'password': 'password123',
            'description': 'State Commissioner of Municipal Administration',
            'department': 'All Departments',
            'location': 'State Municipal Headquarters'
        }
    ]
    return jsonify({'demo_accounts': demo_accounts}), 200
