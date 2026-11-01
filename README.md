# Nagar360 AI – Smart Civic Complaint Management System

> **Tagline:** *Your Voice. Our Responsibility. A Smarter City.*  
> **Core Concept:** *One Platform. One Consolidated Issue. One Responsible Officer. Every Citizen Informed.*  
> **Status:** *Independent, Standalone Product with Local Execution & Zero External Dependencies.*

Nagar360 AI is an independent, production-ready civic technology platform connecting citizens, field municipal officers, department heads, and city administrators through one intelligent civic grievance redressal system.

---

## 🌟 Key Features & Innovations

1. **AI Duplicate Complaint Consolidation:**
   - Detects multiple citizen reports of the same physical civic defect within geographic proximity (<350m) and NLP semantic similarity.
   - Merges matching reports into one **Master Complaint** with a single responsible officer.
   - Preserves every citizen's individual ticket ID (`NG-2026-XXXX`) while providing synchronized milestone updates.

2. **AI Voice & Vision Multimodal Complaint Reporting:**
   - **Voice-to-Text (Tamil & English):** Natural speech-to-text recording with real-time waveform and automated structuring for Tamil (*"எங்கள் பகுதியில் தெருவிளக்கு வேலை செய்யவில்லை"*) and English.
   - **AI Vision Defect Inspection:** Real-time photograph analysis for garbage accumulation, road potholes, water leaks, and streetlights with non-civic defect rejection.
   - **Multimodal Synthesis:** Merges photo visual facts and citizen voice testimony into one coherent complaint without repetition.
   - **AI Complaint Preview:** Provides 3 clear actions (Edit Complaint, Regenerate Analysis, Submit Complaint) before final submission.

3. **Geolocation, Draggable OpenStreetMap & Reverse Geocoding:**
   - **One-Click "Use Current Location":** Single-shot browser Geolocation API with high accuracy and error handling for permission denied, position unavailable, and timeouts.
   - **Interactive Leaflet & OpenStreetMap:** Draggable pinpoint marker (`📍 Defect Location`) with dynamic accuracy radius circle (±m) and click-to-move precision.
   - **Rate-Limited Reverse Geocoding:** OpenStreetMap Nominatim resolver with in-memory caching and offline civic landmark fallback.
   - **Nearby Active Complaints Scan:** Renders existing nearby defect pins on the map within 1.5km to prevent duplicate community reporting.
   - **Defect Site Confirmation:** Explicit confirmation card clarifying that the pinned location represents the civic defect site rather than the citizen's physical location.

4. **Dynamic Priority Management:**
   - Evaluates base hazard severity (40%), community confirmations (25%), number of affected citizens (20%), and unresolved SLA duration (15%).
   - Transparent scoring breakdown displayed for all roles (Low, Medium, High, Critical).

5. **Four Dedicated Role-Based Workspaces:**
   - **Citizen:** Live AI Complaint Assistant, Geotagged Issue Reporting, OpenStreetMap pin selector, Tamil/English bilingual toggle, Community Confirmations ("Confirm Still Exists" / "Report Worsened"), and post-resolution 5-star feedback rating.
   - **Municipal Officer:** Field dashboard, Accept/Reject assignment workflow, Work Progress logger, and Before/After repair photo upload.
   - **Department Head:** Department-wide roster, Officer Caseload capacity tracking, Officer Reassignment, and Resolution Evidence Sign-Off (Approve / Reject).
   - **Super Admin:** City-wide telemetry, 12 Departments SLA configuration, Citizen/Officer registry, and visual analytics powered by Recharts.

6. **Nagar360 AI Civic Assistant:**
   - Floating interactive chatbot in Tamil & English that assists citizens in department routing, live ticket tracking by code, and explains SLA escalation policies.

7. **12 Default Municipal Departments:**
   - Electricity (`ELEC`) • Sanitation (`SANI`) • Water Supply (`WATR`) • Drainage (`DRAN`)
   - Road Maintenance (`ROAD`) • Traffic (`TRFF`) • Public Health (`PUBH`) • Animal Control (`ANIM`)
   - Parks and Horticulture (`PARK`) • Town Planning (`TOWN`) • Revenue and Encroachment (`REV`) • Education (`EDUC`)

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, Lucide React Icons, Leaflet & OpenStreetMap, Recharts, Canvas Confetti |
| **Backend** | Python 3.10+, Flask, SQLAlchemy ORM, Marshmallow, JWT Authentication, CORS, SQLite (default) / PostgreSQL |
| **Mapping & Location** | Leaflet JS, OpenStreetMap tiles, Browser Geolocation API (`navigator.geolocation`), Nominatim Reverse Geocoding |
| **AI Capabilities** | Browser Web Speech API (`ta-IN`, `en-IN`), AI Vision Defect Inspection, NLP Text Classification, Geospatial Deduplication |
| **Testing** | Pytest, Requests (End-to-End integration suite) |

---

## 💻 Running Nagar360 in Visual Studio Code

### Method 1: VS Code Build Task (Recommended)
This workspace is preconfigured with `.vscode/tasks.json`:
1. Open the project folder in **Visual Studio Code**.
2. Press **`Ctrl + Shift + B`** (or go to **Terminal > Run Build Task...**).
3. Select **`Start Nagar360 (Full Stack)`**.
4. VS Code will automatically start both the Flask backend (`http://127.0.0.1:5000`) and the Vite frontend (`http://localhost:5173`) in split terminals.
5. Open your browser and navigate to **`http://localhost:5173`**.

---

### Method 2: One-Click Startup Script (Windows)
Double-click [`start_dev.bat`](file:///c:/antigravity/start_dev.bat) in the root directory, or run in PowerShell / Command Prompt:
```cmd
.\start_dev.bat
```
This script automatically activates the Python virtual environment, starts the Flask API, launches the Vite frontend dev server, and opens `http://localhost:5173` in your browser.

---

### Method 3: Manual Terminal Execution

#### 1. Backend Setup
```bash
# Navigate to the backend folder
cd backend

# Create virtual environment (if not already created)
python -m venv venv

# Activate virtual environment
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Windows (CMD):
.\venv\Scripts\activate.bat
# Linux/macOS:
source venv/bin/activate

# Install backend dependencies
pip install -r requirements.txt

# Copy environment template if .env does not exist
cp .env.example .env

# Initialize and seed database with 33 users, 12 departments, and realistic complaints
python seed_data.py

# Start the Flask API server
python run.py
```
> The backend server will be running on **`http://127.0.0.1:5000`**.

#### 2. Frontend Setup
In a second terminal:
```bash
# Navigate to the frontend folder
cd frontend

# Install npm dependencies
npm install

# Copy environment template if .env does not exist
cp .env.example .env

# Start Vite dev server
npm run dev
```
> The frontend client will be running on **`http://localhost:5173`**.

---

### Method 4: VS Code Debugger
1. Open VS Code's **Run & Debug** panel (`Ctrl + Shift + D`).
2. Select **`Python: Flask Debug`** from the dropdown.
3. Press **F5** to run the Flask API with active breakpoints and debugging.

---

## ⚙️ Environment Variables

### Backend (`backend/.env`)
| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `FLASK_APP` | `run.py` | Flask application entry point |
| `FLASK_ENV` | `development` | Flask runtime environment (`development` / `production`) |
| `FLASK_DEBUG` | `1` | Enable Flask debug mode and hot reload |
| `PORT` | `5000` | Port for the backend API |
| `SECRET_KEY` | `nagar360-dev-secret-key-change-in-production` | Secret key for session encryption |
| `JWT_SECRET_KEY` | `nagar360-jwt-secret-key-change-in-production` | Secret key for JWT signing |
| `DATABASE_URL` | `sqlite:///nagar360.db` | SQLAlchemy database connection URI |
| `CORS_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Allowed CORS origins |

### Frontend (`frontend/.env`)
| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `/api` | Proxy base URL pointing to Flask API (configured in `vite.config.js`) |

---

## 🏛️ The Five Core Municipal Departments & Officer Assignment

Nagar360 AI organizes complaints and automatic routing into five distinct departments:

| Department | Code | Responsibilities | Assigned Field Officers |
| :--- | :--- | :--- | :--- |
| **Electrical Department** | `ELEC` | Streetlights, power-related infrastructure, transformer safety | Karthik Subramanian (AE), Vigneshwaran P (JE) |
| **Water Supply Department** | `WATR` | Water leakage, water shortage, pipeline bursts, valves | Saravanan D (AE), Praveen Kumar (Inspector) |
| **Roads & Infrastructure** | `ROAD` | Potholes, damaged asphalt, cave-ins, footpaths | Muthukumar T (Inspector), Rajesh Kannan (Engineer) |
| **Sanitation & Drainage** | `SANI` / `DRAN` | Garbage, waste accumulation, sewage overflow, blocked drains | Selvi Murugan (SI), Kavitha Rajendran (Drainage Overseer) |
| **Public Health Department** | `PUBH` | Mosquito breeding, dengue prevention, health hazards, fogging | Dr. Deepa Natarajan (Health Officer), Senthil Nathan (Inspector) |

---

## 🔐 Strict Role-Based Authentication & Portals

The authentication system enforces strict Role-Based Access Control (RBAC). Three dedicated portals are accessible on the login interface:
- **Citizen Portal:** Citizen login & account registration. Redirects strictly to `/citizen/dashboard`.
- **Department Officer Portal:** Dedicated to field officers across the 5 departments. Redirects strictly to `/officer/dashboard`.
- **Administrator Portal:** Executive city command & telemetry. Redirects strictly to `/admin/dashboard`.

Unauthorized cross-portal access is strictly blocked on both the frontend route guards and backend API.

---

## 🧪 Testing & Verification

### 1. Production Requirements Test Suite (14 Scenarios)
Verifies all 14 requirements: strict role portals, cross-portal blocking, all 5 department officer dispatches, duplicate priority escalation, notifications, and resolution proof:
```bash
python test_production_requirements.py
```

### 2. Backend Unit & Integration Tests (Pytest)
```bash
cd backend
python -m pytest tests
```

### 3. End-to-End System Verification (13 Stages)
```bash
python test_e2e.py
```
Test Stages:
1. Health check & status
2. Citizen authentication
3. Field Officer authentication
4. Department Head authentication
5. Super Admin authentication
6. Voice-to-text NLP complaint registration
7. AI Vision defect analysis
8. OpenStreetMap geolocation & reverse geocoding verification
9. AI geospatial deduplication & Master Complaint clustering
10. Community confirmation vote
11. Field Officer resolution submission with before/after photos
12. Department Head approval & sign-off
13. Citizen 5-star resolution feedback

### 3. Frontend Production Build
```bash
cd frontend
npm run build
```

---

## 📂 Project Directory Structure

```
c:\antigravity\
├── .vscode/                     # VS Code tasks & launch configurations
│   ├── launch.json              # Python Flask debugger config
│   └── tasks.json               # Full-stack start task (Ctrl+Shift+B)
├── backend/                     # Python Flask API & database layer
│   ├── app/
│   │   ├── __init__.py          # Flask app factory, CORS, DB & JWT init
│   │   ├── config.py            # Environment configuration loader
│   │   ├── models/              # SQLAlchemy ORM models (User, Complaint, etc.)
│   │   ├── routes/              # REST API Blueprints (Auth, Complaints, AI, etc.)
│   │   ├── services/            # AI services (NLP, Vision, Deduplication, Geo)
│   │   └── utils/               # JWT decorators, validators, helpers
│   ├── tests/                   # Pytest test suite (26 tests)
│   ├── .env.example             # Backend environment template
│   ├── requirements.txt         # Python package dependencies
│   ├── run.py                   # Flask server entry point
│   └── seed_data.py             # Realistic Tamil Nadu database seeder
├── frontend/                    # React 19 + Vite + Tailwind CSS v4 frontend
│   ├── public/                  # Static assets (Nagar360 favicon, etc.)
│   ├── src/
│   │   ├── assets/              # Logos and media
│   │   ├── components/          # Reusable UI & Layout components
│   │   │   ├── common/          # Modals, alerts, badges, spinners
│   │   │   ├── layout/          # Nagar360 Navbar, Footer, Sidebar
│   │   │   └── maps/            # Leaflet OpenStreetMap interactive pin selector
│   │   ├── context/             # AuthContext, NotificationContext
│   │   ├── pages/               # Role-based pages & dashboards
│   │   │   ├── auth/            # Login, Register
│   │   │   ├── citizen/         # Issue filing, My Issues, Track Issue
│   │   │   ├── officer/         # Field officer dashboard & resolution workflow
│   │   │   ├── department/      # Department head dashboard & approvals
│   │   │   └── admin/           # Super admin dashboard & city telemetry
│   │   ├── services/            # Axios API service clients
│   │   ├── App.jsx              # Application router & role protection
│   │   └── main.jsx             # React DOM root entry
│   ├── .env.example             # Frontend environment template
│   ├── package.json             # NPM dependencies & scripts
│   └── vite.config.js           # Vite dev server & API proxy config
├── start_dev.bat                # One-click Windows development startup script
├── test_e2e.py                  # 13-stage end-to-end integration test suite
└── README.md                    # Project documentation (this file)
```

---

## 🔒 Security & Privacy

- **Citizen Privacy:** Location is requested solely upon citizen interaction ("Use Current Location") and is never tracked continuously in the background.
- **Defect Site Accuracy:** The pinned location explicitly marks the civic hazard coordinates, allowing citizens to report issues on behalf of another location.
- **Authentication:** Industry-standard JWT tokens with role-based access control (RBAC) enforced on both API routes and React router navigation.
- **Data Validation:** Strict backend schema validation on coordinates, category codes, and image payloads.
