# AGENTS.md - AI Coding Standards for As-sarnnu Project

> **มาตรฐานกลางของห้อง** - ทุกกลุ่มใช้เพียงเดียวกัน ครูช่วยได้ทุกกลุ่ม และ opencode ใช้กติกาเดียวกันผ่าน AGENTS.md นี้

---

## 🎯 Project Overview

**Arsenic Monitor** - Bangkok River Arsenic Contamination Monitoring System
- **Frontend**: React + Vite (JavaScript) + Tailwind CSS → `localhost:5173`
- **Backend**: Python 3.12 + Django + Django REST Framework → `localhost:8000`
- **Database**: PostgreSQL on Supabase (free) → `DATABASE_URL` in `.env`
- **Version Control**: GitHub, `main` branch, PR requires **1 approval**
- **Hosting**: Vercel (free) for both React & Django | Backup: Render (free) for Django
- **AI Assistant**: opencode + NVIDIA following rules below

---

## 📁 Folder Structure

```
As-sarnnu/
├── AGENTS.md                    # This file - AI coding standards
├── frontend/                    # React + Vite + Tailwind
│   ├── public/
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   ├── pages/               # Page components (routes)
│   │   ├── hooks/               # Custom React hooks
│   │   ├── services/            # API calls & business logic
│   │   ├── utils/               # Helper functions
│   │   └── assets/              # Images, icons, styles
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── .env.example
├── backend/                     # Django + DRF
│   ├── arsenic_monitor/         # Django project settings
│   │   ├── settings/
│   │   │   ├── base.py
│   │   │   ├── development.py
│   │   │   └── production.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   ├── stations/                # App: Monitoring stations
│   ├── measurements/            # App: Arsenic measurements
│   ├── predictions/             # App: ML predictions
│   ├── api/                     # App: API root & common
│   ├── core/                    # App: Shared utilities
│   ├── config/                  # Configuration files
│   ├── requirements/
│   │   ├── base.txt
│   │   ├── development.txt
│   │   └── production.txt
│   ├── manage.py
│   ├── .env.example
│   └── Dockerfile
├── docs/                        # Documentation
│   ├── api.md
│   ├── deployment.md
│   └── database.md
├── .github/
│   └── workflows/
│       ├── ci.yml               # CI pipeline
│       └── deploy.yml           # Deployment pipeline
├── docker-compose.yml           # Local development
├── docker-compose.prod.yml      # Production
├── .gitignore
└── README.md
```

---

## 🤖 AI Coding Rules (opencode + NVIDIA)

### 1. **Code Style & Conventions**

#### Frontend (JavaScript/React)
- **ESLint + Prettier** configured - run before commit
- **Functional components** with hooks only (no class components)
- **Tailwind CSS** for styling - no custom CSS files unless necessary
- **Component naming**: PascalCase (`StationCard.jsx`, `useArsenicData.js`)
- **File naming**: PascalCase for components, camelCase for hooks/utils
- **Import order**: React → Third-party → Internal → Styles

```javascript
// ✅ Good
import React, { useState, useEffect } from 'react';
import { MapContainer } from 'react-leaflet';
import { useArsenicData } from '../hooks/useArsenicData';
import StationCard from '../components/StationCard';
import './StationMap.css'; // Only if Tailwind can't handle it

// ❌ Bad - mixed imports, class component
import React from 'react';
import $ from 'jquery';
class StationMap extends React.Component { ... }
```

#### Backend (Python/Django)
- **Black + isort + flake8** configured - run before commit
- **Type hints** required for all functions
- **Django REST Framework** ViewSets + Serializers
- **Function-based views** only for simple endpoints
- **Model naming**: Singular, PascalCase (`Station`, `Measurement`)
- **Field naming**: snake_case (`arsenic_concentration`, `measured_at`)

```python
# ✅ Good
from django.db import models
from django.conf import settings
from typing import Optional

class Station(models.Model):
    name: str = models.CharField(max_length=100)
    latitude: float = models.FloatField()
    longitude: float = models.FloatField()
    river: str = models.CharField(max_length=50)
    is_active: bool = models.BooleanField(default=True)

    class Meta:
        db_table = 'stations'
        ordering = ['name']

    def __str__(self) -> str:
        return self.name

# ❌ Bad - no type hints, plural model name
class Stations(models.Model):
    name = models.CharField(max_length=100)
    lat = models.FloatField()
```

### 2. **Git Workflow**

```
main ←─── PR (1 approval required) ←─── feature/branch-name
```

- **Branch naming**: `feature/`, `fix/`, `refactor/`, `docs/`, `chore/`
- **Commit messages**: Conventional Commits
  - `feat: add station map component`
  - `fix: correct arsenic threshold calculation`
  - `refactor: extract API service to separate file`
  - `docs: update API documentation`
- **PR template** required with: Description, Testing, Screenshots (if UI)

### 3. **Environment Variables**

#### Frontend (`.env`)
```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_MAP_CENTER_LAT=13.75
VITE_MAP_CENTER_LNG=100.5
```

#### Backend (`.env`)
```env
DEBUG=True
SECRET_KEY=your-secret-key-here
DATABASE_URL=postgresql://user:pass@host:5432/dbname
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:5173
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=your-anon-key
```

**Never commit `.env` files** - use `.env.example` as template.

### 4. **API Design Standards**

- **RESTful** endpoints with plural nouns
- **Versioning**: `/api/v1/`
- **Response format**:
```json
{
  "success": true,
  "data": {},
  "meta": {},
  "errors": null
}
```
- **Error format**:
```json
{
  "success": false,
  "data": null,
  "meta": {},
  "errors": [
    {"field": "arsenic_concentration", "code": "invalid", "message": "Must be positive"}
  ]
}
```
- **Pagination**: `?page=1&page_size=20` (max 100)
- **Filtering**: `?station_id=CHA001&season=dry&date_from=2024-01-01`

### 5. **Database Standards**

- **Migrations** for every schema change
- **Indexes** on frequently queried fields (`station_id`, `measured_at`)
- **Foreign keys** with `on_delete=models.PROTECT` or `CASCADE`
- **Soft deletes** where appropriate (`is_deleted`, `deleted_at`)
- **Timestamps** on all models (`created_at`, `updated_at`)

### 6. **Testing Requirements**

- **Frontend**: Vitest + React Testing Library (unit), Playwright (e2e)
- **Backend**: pytest + Django test client (unit), pytest-django (integration)
- **Coverage**: Minimum 80% for new code
- **Run before PR**: `npm test` (frontend) && `pytest` (backend)

### 7. **Documentation**

- **README.md** at root with setup instructions
- **API docs**: OpenAPI/Swagger at `/api/docs/`
- **Code comments**: Docstrings for all public functions/classes
- **CHANGELOG.md** for version tracking

---

## 🚀 Quick Start Commands

### Development
```bash
# Frontend
cd frontend
npm install
npm run dev          # → localhost:5173

# Backend
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements/development.txt
cp .env.example .env      # Edit with your Supabase credentials
python manage.py migrate
python manage.py runserver  # → localhost:8000
```

### Docker (Recommended)
```bash
# Development
docker-compose up -d

# Production
docker-compose -f docker-compose.prod.yml up -d
```

### Testing
```bash
# Frontend
cd frontend && npm test

# Backend
cd backend && pytest --cov=arsenic_monitor
```

### Linting
```bash
# Frontend
cd frontend && npm run lint

# Backend
cd backend && black . && isort . && flake8
```

---

## 🌐 Deployment Checklist

### Vercel (Frontend)
- [ ] Connect GitHub repo
- [ ] Set `VITE_API_BASE_URL` to production backend URL
- [ ] Build command: `npm run build`
- [ ] Output directory: `dist`

### Vercel/Render (Backend)
- [ ] Set environment variables from `.env.example`
- [ ] Build command: `pip install -r requirements/production.txt`
- [ ] Start command: `gunicorn arsenic_monitor.wsgi:application`
- [ ] Run migrations: `python manage.py migrate` (post-deploy)

### Database (Supabase)
- [ ] Create project on Supabase
- [ ] Run migrations: `python manage.py migrate`
- [ ] Set up Row Level Security (RLS) policies
- [ ] Configure connection pooling

---

## 📝 For Teachers/Reviewers

This AGENTS.md ensures **consistency across all groups**. When reviewing:
1. Check if code follows conventions in Section 1
2. Verify Git workflow in Section 2
3. Confirm environment setup in Section 3
4. Validate API responses match Section 4
5. Ensure tests pass (Section 6)

**All groups use this exact same AGENTS.md** - makes grading and assistance consistent.

---

*Last updated: 2024 | Version 1.0 | Maintained by As-sarnnu Team*