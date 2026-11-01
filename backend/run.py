import os
import sys

# Ensure backend directory is in sys.path so run.py can be invoked from any directory
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from app import create_app, db

app = create_app()

if __name__ == '__main__':
    with app.app_context():
        try:
            db.create_all()
            print("Nagar360 Database tables initialized successfully.")
        except Exception as e:
            print(f"Warning: Could not initialize database tables automatically: {e}")

    port = int(os.getenv('PORT', 5000))
    debug = os.getenv('FLASK_DEBUG', '1') == '1'
    print(f"Starting Nagar360 Backend on http://127.0.0.1:{port}")
    app.run(host='0.0.0.0', port=port, debug=debug)
