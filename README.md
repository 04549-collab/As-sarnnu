# 🌊 Arsenic Monitor - Bangkok River Arsenic Contamination Monitoring System

> **มาตรฐานกลางของห้อง** - ทุกกลุ่มใช้โค้ดเดียวกัน ครูช่วยได้ทุกกลุ่ม และ opencode ใช้กติกาเดียวกันผ่าน [AGENTS.md](AGENTS.md)

ระบบติดตามและทำนายการปนเปื้อนอาร์เซนิก (Arsenic) ในแม่น้ำกรุงเทพมหานคร โดยใช้ข้อมูลจากกรมควบคุมมลพิษ (PCD) และกรุงเทพมหานคร (BMA)

## 🏗️ Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│   Backend       │────▶│   Database      │
│   React + Vite  │     │   Django + DRF  │     │   PostgreSQL    │
│   Tailwind CSS  │     │   Celery + Redis│     │   (Supabase)    │
│   Port: 5173    │     │   Port: 8000    │     │   Port: 5432    │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                              │
                              ▼
                        ┌─────────────────┐
                        │   ML Models     │
                        │   (scikit-learn)│
                        │   Random Forest │
                        │   Gradient Boost│
                        └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (for local frontend development)
- Python 3.12+ (for local backend development)

### Using Docker (Recommended)

```bash
# Clone repository
git clone https://github.com/04549-collab/As-sarnnu.git
cd As-sarnnu

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Run migrations
docker-compose exec backend python manage.py migrate

# Create superuser
docker-compose exec backend python manage.py createsuperuser
```

**Access:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/api/docs/
- Admin: http://localhost:8000/admin/

### Local Development

#### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements/development.txt
cp .env.example .env  # Edit with your Supabase credentials
python manage.py migrate
python manage.py runserver
```

#### Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## 📁 Project Structure

```
As-sarnnu/
├── AGENTS.md                    # AI coding standards (มาตรฐานกลางของห้อง)
├── docker-compose.yml           # Development environment
├── docker-compose.prod.yml      # Production environment
├── nginx/                       # Nginx configuration
├── frontend/                    # React + Vite + Tailwind
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   ├── pages/               # Page components (routes)
│   │   ├── hooks/               # Custom React hooks
│   │   ├── services/            # API calls
│   │   └── utils/               # Helper functions
│   ├── package.json
│   └── vite.config.js
├── backend/                     # Django + DRF
│   ├── arsenic_monitor/         # Django project
│   │   ├── settings/            # Settings (base, dev, prod)
│   │   └── urls.py
│   ├── stations/                # Monitoring stations app
│   ├── measurements/            # Water quality measurements
│   ├── predictions/             # ML predictions
│   ├── api/                     # API root & summary
│   ├── core/                    # Shared utilities
│   ├── requirements/            # Python dependencies
│   └── manage.py
├── docs/                        # Documentation
├── .github/workflows/           # CI/CD pipelines
└── README.md
```

## 🔧 Technology Stack

### Frontend
- **React 18** + **Vite** - Fast development & building
- **Tailwind CSS** - Utility-first styling
- **React Router v6** - Client-side routing
- **Leaflet + React-Leaflet** - Interactive maps
- **Chart.js + React-Chartjs-2** - Data visualization
- **Axios** - HTTP client
- **Vitest + React Testing Library** - Testing

### Backend
- **Django 4.2** + **Django REST Framework** - REST API
- **PostgreSQL** (Supabase) - Primary database
- **Redis** - Caching & Celery broker
- **Celery** - Background tasks
- **SimpleJWT** - JWT authentication
- **drf-spectacular** - OpenAPI/Swagger docs
- **scikit-learn** - Machine learning models
- **Gunicorn** - Production WSGI server

### DevOps
- **Docker & Docker Compose** - Containerization
- **GitHub Actions** - CI/CD
- **Nginx** - Reverse proxy & SSL
- **Certbot** - Let's Encrypt SSL certificates

## 🌊 Features

### 📊 Dashboard
- Real-time arsenic levels across all stations
- Threshold exceedance alerts (WHO 10 μg/L, Thai 50 μg/L)
- Interactive statistics and trends

### 🗺️ Station Map
- Interactive map of all monitoring stations
- Color-coded markers by arsenic level
- Click for detailed station information

### 📈 Measurements
- Historical water quality data
- Advanced filtering (station, date, season, thresholds)
- CSV export functionality
- Statistical summaries

### 🤖 Predictions
- ML-powered arsenic concentration forecasts
- Multiple model support (Random Forest, Gradient Boosting, Ridge)
- Confidence intervals
- Feature importance analysis
- Risk level assessment

### ⚙️ Settings
- API configuration
- Map preferences
- Threshold customization
- Notification settings

## 📡 API Endpoints

### Stations
```
GET    /api/v1/stations/           # List all stations
GET    /api/v1/stations/{id}/      # Get station details
GET    /api/v1/stations/rivers/    # Get rivers with station counts
GET    /api/v1/stations/active/    # Get active stations only
```

### Measurements
```
GET    /api/v1/measurements/       # List measurements (with filters)
POST   /api/v1/measurements/       # Create measurement
POST   /api/v1/measurements/bulk_create/  # Bulk create
POST   /api/v1/measurements/import_csv/   # Import from CSV
GET    /api/v1/measurements/stats/        # Statistics
GET    /api/v1/measurements/exceedances/  # Threshold exceedances
```

### Predictions
```
GET    /api/v1/predictions/                    # List predictions
GET    /api/v1/predictions/latest/             # Latest per station
POST   /api/v1/predictions/jobs/               # Run new prediction
GET    /api/v1/predictions/jobs/{id}/status/   # Job status
GET    /api/v1/predictions/models/             # ML models
POST   /api/v1/predictions/models/{id}/activate/  # Activate model
```

### Summary
```
GET    /api/v1/summary/           # System overview
GET    /api/v1/thresholds/        # Arsenic thresholds
GET    /api/v1/stations.geojson   # Stations as GeoJSON
```

## 🗄️ Database Schema

Key models:
- **Station** - Monitoring stations with location
- **Measurement** - Water quality readings (arsenic, pH, DO, temp, etc.)
- **MLModel** - Trained model registry
- **Prediction** - Forecast results with confidence intervals
- **PredictionJob** - Background job tracking

## 🧪 Testing

```bash
# Frontend tests
cd frontend && npm test

# Backend tests
cd backend && pytest --cov=arsenic_monitor

# Run specific test
pytest arsenic_monitor/measurements/tests/test_views.py::test_create_measurement
```

## 🚀 Deployment

### Vercel (Frontend) + Render (Backend)

1. **Frontend (Vercel):**
   - Connect GitHub repo
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Environment: `VITE_API_BASE_URL=https://your-backend.onrender.com/api`

2. **Backend (Render):**
   - Connect GitHub repo
   - Build Command: `pip install -r requirements/production.txt`
   - Start Command: `gunicorn arsenic_monitor.wsgi:application`
   - Environment Variables from `.env.example`
   - Add PostgreSQL database (Supabase)

### Docker (VPS/Cloud)

```bash
# Production deployment
docker-compose -f docker-compose.prod.yml up -d

# With SSL (Let's Encrypt)
# 1. Update nginx/nginx.conf with your domain
# 2. Run certbot: docker-compose run certbot certonly --webroot -w /var/www/certbot -d your-domain.com
# 3. Restart nginx: docker-compose restart nginx
```

## 🔐 Environment Variables

### Backend (`.env`)
```env
DEBUG=False
SECRET_KEY=your-secret-key
DATABASE_URL=postgresql://user:pass@host:5432/dbname
REDIS_URL=redis://localhost:6379/1
CORS_ALLOWED_ORIGINS=https://your-frontend.vercel.app
ALLOWED_HOSTS=your-backend.onrender.com
SENTRY_DSN=https://xxx@sentry.io/xxx
```

### Frontend (`.env`)
```env
VITE_API_BASE_URL=https://your-backend.onrender.com/api
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Follow [AGENTS.md](AGENTS.md) coding standards
4. Write tests for new features
5. Run linters: `npm run lint` (frontend) / `black . && isort . && flake8` (backend)
6. Commit: `git commit -m 'feat: add amazing feature'`
7. Push: `git push origin feature/amazing-feature`
8. Open Pull Request (requires 1 approval)

## 📝 License

MIT License - see [LICENSE](LICENSE) for details.

## 👥 Team

| Name | Role | GitHub |
|------|------|--------|
| ฐิติวัฒน์ โอวาทวรรณสกุล | เลขา (Secretary) | - |
| อธิภัทร บุญล้อ | Project Leader | - |
| เฌอมันต์ พรหมเจริญสันติ | Data & Tester | - |
| วงศ์วศิษฎ์ ศิริกุลผดุงศักดิ์ | Developer | - |

## 📚 Documentation

- [API Documentation](http://localhost:8000/api/docs/) (when running)
- [Deployment Guide](docs/deployment.md)
- [Database Schema](docs/database.md)
- [AI Coding Standards](AGENTS.md)

## 🙏 Acknowledgments

- ข้อมูลจาก **กรมควบคุมมลพิษ (PCD)** และ **กรุงเทพมหานคร (BMA)**
- **Supabase** สำหรับ PostgreSQL ฟรี
- **Vercel** และ **Render** สำหรับ hosting ฟรี
- **OpenStreetMap** สำหรับข้อมูลแผนที่

---

**Made with ❤️ by As-sarnnu Team** | **Version 0.1.0 (Beta)**