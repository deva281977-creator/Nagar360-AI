import os
from datetime import timedelta
from dotenv import load_dotenv

base_dir = os.path.abspath(os.path.dirname(os.path.dirname(__file__)))
load_dotenv(os.path.join(base_dir, '.env'))

class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'nagar360-flask-secret-key-2026-secure')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'nagar360-jwt-auth-key-2026-production')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES_HOURS', 24)))
    
    # Database configuration: PostgreSQL with seamless SQLite fallback
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    DATABASE_URL = os.getenv('DATABASE_URL', '')
    if DATABASE_URL and (DATABASE_URL.startswith('postgresql') or DATABASE_URL.startswith('postgres')):
        SQLALCHEMY_DATABASE_URI = DATABASE_URL
    else:
        # Default robust SQLite for zero-hassle out-of-the-box local operation
        db_path = os.path.join(base_dir, 'nagar360.db')
        SQLALCHEMY_DATABASE_URI = f"sqlite:///{db_path}"
        
    SQLALCHEMY_ENGINE_OPTIONS = {
        'pool_pre_ping': True
    } if 'postgresql' in SQLALCHEMY_DATABASE_URI else {}
    
    # Upload folder for complaint and resolution evidence photos
    UPLOAD_FOLDER = os.path.join(base_dir, 'uploads')
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16 MB max upload
    
    # AI and Duplicate Detection parameters
    AI_SIMILARITY_THRESHOLD = float(os.getenv('AI_SIMILARITY_THRESHOLD', 0.60))
    AI_PROXIMITY_RADIUS_METERS = float(os.getenv('AI_PROXIMITY_RADIUS_METERS', 350.0))
    GEMINI_API_KEY = os.getenv('GEMINI_API_KEY', '')
    OPENAI_API_KEY = os.getenv('OPENAI_API_KEY', '')

class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    JWT_SECRET_KEY = "test-jwt-secret-key"
    SECRET_KEY = "test-secret-key"
