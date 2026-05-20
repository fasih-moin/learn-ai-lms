# LearnAI LMS

An open-source learning platform for AI and technical skills. **Next.js 15** powers the UI; **Django REST Framework** provides auth, courses, enrollments, and progress—with a **BFF** (Backend-for-Frontend) layer so the browser never talks to Django directly.

Built for students, instructors, and admins, with optional AI study helpers (summaries, recommendations, lesson chat).

---

## Features

| Role | Capabilities |
|------|----------------|
| **Student** | Catalog, enroll, lesson workspace (video, notes, transcript, discussion), progress tracking, quizzes UI, certificates UI, profile |
| **Instructor** | Dashboard, analytics, **create/edit courses** (draft or published), course list |
| **Admin** | Platform dashboard, user/course tables, instructor approval queue UI |
| **AI** | Next.js routes for summarize, quiz generation, and recommendations (Claude API when configured) |

### Implemented backend (SQLite)

- JWT auth (register, login, me) via Next BFF + httpOnly cookies
- Published course catalog + course detail
- Enrollments and per-lesson progress (sequential unlock)
- Instructor course CRUD (own courses)

### Still UI-first / planned

- Quizzes, certificates, notifications persisted in DB
- Admin approval workflow backed by API
- Cloudinary uploads, Postgres for production
- Full instructor lesson editor in the app (lessons manageable via Django admin today)

---

## Architecture

```mermaid
flowchart LR
  Browser --> Next["Next.js App + BFF"]
  Next -->|"JWT in httpOnly cookies"| Django["Django API"]
  Django --> SQLite[(SQLite)]
```

The browser calls same-origin routes (`/api/auth/*`, `/api/enrollments`, `/api/instructor/courses`, …). Next forwards to Django with the access token from cookies.

---

## Tech stack

**Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, React Hook Form, Zod, Zustand, Recharts  

**Backend:** Django 6, Django REST Framework, SimpleJWT, django-cors-headers, SQLite  

---

## Prerequisites

- **Node.js** 20+
- **Python** 3.11+ (3.13 tested)
- **npm** (or pnpm/yarn)

---

## Quick start

### 1. Clone and configure

```bash
git clone https://github.com/YOUR_USERNAME/learn-ai-lms.git
cd learn-ai-lms
cp .env.example .env.local
```

Set in `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Optional: add `ANTHROPIC_API_KEY` for live AI routes (otherwise AI endpoints use fallbacks).

### 2. Backend (terminal 1)

```bash
cd backend
python -m venv .venv

# Windows
.\.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo_users
python manage.py seed_sample_course
python manage.py seed_demo_enrollments
python manage.py runserver
```

Django admin: [http://127.0.0.1:8000/admin/](http://127.0.0.1:8000/admin/)  
API root: [http://127.0.0.1:8000/api/courses/](http://127.0.0.1:8000/api/courses/)

### 3. Frontend (terminal 2)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo accounts

| Email | Password | Role |
|-------|----------|------|
| `student@learnai.dev` | `password123` | Student |
| `instructor@learnai.dev` | `password123` | Instructor |
| `admin@learnai.dev` | `password123` | Admin |

---

## Project structure

```
learn-ai-lms/
├── app/                    # Next.js App Router (pages + BFF routes)
│   ├── api/                # Auth, enrollments, progress, instructor, AI
│   ├── (student)/          # Dashboard, profile, certificates, lessons
│   ├── (instructor)/       # Instructor console
│   ├── (admin)/            # Admin console
│   └── courses/            # Public catalog + course detail
├── components/             # UI by domain (student, instructor, admin, ai)
├── lib/                    # API client, auth, data fetchers, types, mocks
├── backend/
│   ├── config/             # Django settings & URLs
│   ├── users/              # Custom user model + auth API
│   └── courses/            # Courses, lessons, enrollments, progress
└── .env.example
```

---

## API overview

### Auth (BFF → Django)

| Next (browser) | Django |
|----------------|--------|
| `POST /api/auth/login` | `POST /api/auth/login/` |
| `POST /api/auth/register` | `POST /api/auth/register/` |
| `GET /api/auth/me` | `GET /api/auth/me/` |
| `POST /api/auth/logout` | `POST /api/auth/logout/` |

### Courses & learning

| Django | Description |
|--------|-------------|
| `GET /api/courses/` | Published catalog |
| `GET /api/courses/<slug>/` | Course detail (progress-aware when enrolled) |
| `GET /api/enrollments/me/` | Current user enrollments |
| `POST /api/enrollments/` | Enroll `{ "courseSlug": "..." }` |
| `POST /api/courses/<slug>/lessons/<id>/complete/` | Mark lesson complete |

### Instructor (auth required)

| Django | Description |
|--------|-------------|
| `GET /api/instructor/courses/` | List own courses (all statuses) |
| `POST /api/instructor/courses/` | Create course |
| `GET/PATCH/DELETE /api/instructor/courses/<slug>/` | Manage own course |

Next BFF mirrors instructor routes under `/api/instructor/courses`.

---

## Environment variables

| Variable | Where | Purpose |
|----------|--------|---------|
| `NEXT_PUBLIC_API_URL` | `.env.local` | Django base URL for BFF |
| `DJANGO_API_URL` | optional | Server-only override |
| `DJANGO_SECRET_KEY` | backend env | Production secret |
| `DJANGO_DEBUG` | backend env | `0` in production |
| `DJANGO_CORS_ALLOWED_ORIGINS` | backend env | Frontend origin(s) |
| `ANTHROPIC_API_KEY` | `.env.local` | AI features (optional) |

Without `NEXT_PUBLIC_API_URL`, the UI falls back to **in-memory demo data** for auth and courses.

---

## Scripts

```bash
# Frontend
npm run dev          # Development server
npm run build        # Production build
npm run lint         # ESLint

# Backend
python manage.py migrate
python manage.py seed_demo_users
python manage.py seed_sample_course
python manage.py seed_demo_enrollments
python manage.py runserver
```

---

## Roadmap

- [ ] Postgres + deployment guides (Vercel + Railway/Fly, etc.)
- [ ] Quiz and certificate models + APIs
- [ ] Admin publish/approval API
- [ ] Instructor lesson builder in the UI
- [ ] Media uploads (Cloudinary/S3)
- [ ] E2E tests (Playwright)

---

## Contributing

Issues and pull requests are welcome. Please run `npm run lint` and `npm run build` before submitting frontend changes, and ensure Django migrations are included for model changes.

---

## License

[MIT](LICENSE) © LearnAI LMS contributors
