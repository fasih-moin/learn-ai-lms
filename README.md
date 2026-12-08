# LearnAI LMS

An open-source learning platform for AI and technical skills. **Next.js 15** powers the UI; **Django REST Framework** provides the data and business rules, behind a **BFF** (Backend-for-Frontend) layer so the browser never talks to Django directly and never sees a token.

Built for students, instructors and admins, with optional AI study helpers powered by Claude.

---

## Features

| Role | What works |
|------|------------|
| **Student** | Catalog and search, enroll, lesson workspace (video, Markdown lesson text, transcript, private notes, threaded discussion with reporting), sequential progress, server-graded quizzes, certificates issued at 100% with a public verification page, course reviews, notifications |
| **Instructor** | Dashboard and analytics from real enrollments, create/edit/delete courses, **lesson manager** (add, edit, reorder, delete), **quiz builder** (with AI-drafted questions from a lesson), draft → publish |
| **Admin** | Platform stats, user directory with role changes and deactivation, all-courses table (edit or delete any course), instructor application approvals, moderation of reported posts |
| **Everyone** | Profile, password change, password reset by email, notification preferences, "apply to become an instructor" |
| **AI** | Lesson summary, lesson chat assistant, practice/quiz question generation, recommendations. All routes require a login and are rate-limited. |

Rules the backend enforces:

- Lesson video and text are only sent to enrolled learners, the course's instructor and admins. The first lesson of every course is a free preview.
- Quiz answer keys are never sent before submission; grading happens on the server.
- A course needs at least one lesson before it can be published. Draft courses are hidden from everyone but their instructor and admins.
- Instructors cannot delete a course that has enrollments (admins can).

---

## Architecture

```mermaid
flowchart LR
  Browser --> Next["Next.js pages + BFF"]
  Next -->|"JWT from httpOnly cookies"| Django["Django REST API"]
  Next -->|"/api/ai/*"| Claude["Claude API"]
  Django --> DB[(SQLite / Postgres)]
```

- Server components load data through `lib/lms.ts`.
- Browser code calls `/api/lms/<path>`, a single proxy that forwards to Django `/api/<path>/` with the visitor's session (`app/api/lms/[...path]/route.ts`).
- `/api/auth/*` handles login, register, logout and `me`, and sets the cookies.
- `middleware.ts` refreshes an expired access token before a page renders.
- With no `NEXT_PUBLIC_API_URL`, the UI runs on read-only in-memory demo data (`lib/demo-backend.ts`).

---

## Tech stack

**Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, React Hook Form, Zod, Zustand, Recharts, `@anthropic-ai/sdk`

**Backend:** Django 6, Django REST Framework, SimpleJWT, django-cors-headers, dj-database-url; SQLite by default

---

## Prerequisites

- **Node.js** 20+
- **Python** 3.11+ (3.13 tested)

---

## Quick start

### 1. Configure

```bash
git clone https://github.com/YOUR_USERNAME/learn-ai-lms.git
cd learn-ai-lms
cp .env.example .env.local
```

`.env.local` needs at least `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000`. Add `ANTHROPIC_API_KEY` to enable the AI features.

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
python manage.py seed_demo      # users, 6 courses, quizzes, enrollments, reviews; safe to re-run
python manage.py runserver
```

Django admin: <http://127.0.0.1:8000/admin/>

### 3. Frontend (terminal 2)

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

### Demo accounts

Password for all: `password123`

| Email | Role |
|-------|------|
| `student@learnai.dev` | Student |
| `instructor@learnai.dev` | Instructor |
| `priya@learnai.dev` | Instructor |
| `admin@learnai.dev` | Admin |

Password-reset emails print to the Django console unless SMTP is configured.

---

## Project structure

```
learn-ai-lms/
├── app/
│   ├── api/auth/           # Session endpoints (set httpOnly cookies)
│   ├── api/lms/[...path]/  # Proxy to Django for browser code
│   ├── api/ai/             # Claude-backed routes
│   ├── (student)/          # Dashboard, certificates
│   ├── (account)/          # Profile, quiz sessions (any role)
│   ├── (instructor)/       # Instructor console (admins allowed)
│   ├── (admin)/            # Admin console
│   ├── courses/            # Catalog, course page, lesson workspace
│   └── certificates/[code] # Public certificate verification
├── components/             # UI by domain (student, instructor, admin, ai, shared)
├── lib/                    # lms.ts data access, auth, types, demo backend
├── middleware.ts           # Access-token refresh
└── backend/
    ├── config/             # Settings and URLs
    ├── users/              # User model, auth, notifications, applications, admin API
    └── courses/            # Courses, lessons, enrollments, quizzes, certificates,
                            # reviews, notes, discussions, instructor API
```

---

## API overview

All Django routes are under `/api/`. From the browser, call them as `/api/lms/<same path>`.

### Auth and account

| Route | Description |
|-------|-------------|
| `POST auth/register/`, `auth/login/`, `auth/logout/` | Via Next `/api/auth/*` only |
| `GET/PATCH auth/me/` | Profile and notification preferences |
| `POST auth/password/change/` | Change password |
| `POST auth/password/reset/`, `auth/password/reset/confirm/` | Reset by email |
| `GET notifications/`, `POST notifications/read/` | Notifications |
| `GET/POST instructor-applications/me/` | Apply to teach |

### Learning

| Route | Description |
|-------|-------------|
| `GET courses/?q=` | Published catalog and search |
| `GET courses/<slug>/` | Course detail (lesson content only with access) |
| `POST enrollments/`, `GET enrollments/me/` | Enroll (`{ "courseSlug": "…" }`), my enrollments |
| `POST courses/<slug>/lessons/<id>/complete/` | Mark a lesson complete |
| `GET/POST courses/<slug>/reviews/` | Reviews |
| `GET/PUT lessons/<id>/note/` | Private lesson note |
| `GET/POST lessons/<id>/discussion/`, `DELETE discussion/<id>/`, `POST discussion/<id>/flag/` | Discussion |
| `GET quizzes/`, `GET quizzes/<id>/`, `POST quizzes/<id>/submit/` | Quizzes |
| `GET certificates/me/`, `GET certificates/<code>/` | Certificates (verification is public) |
| `GET student/dashboard/` | Student dashboard data |

### Instructor (instructors and admins)

| Route | Description |
|-------|-------------|
| `GET instructor/stats/` | Dashboard and analytics numbers |
| `GET/POST instructor/courses/` | Own courses (admins: all), create |
| `GET/PATCH/DELETE instructor/courses/<slug>/` | Manage a course |
| `GET/POST instructor/courses/<slug>/lessons/` | Lessons |
| `POST instructor/courses/<slug>/lessons/reorder/` | `{ "order": [ids…] }` |
| `PATCH/DELETE instructor/lessons/<id>/` | Edit or delete a lesson |
| `GET/POST instructor/courses/<slug>/quizzes/` | Quizzes with answer keys |
| `GET/PUT/DELETE instructor/quizzes/<id>/` | Edit a quiz (PUT replaces the questions) |

### Admin

| Route | Description |
|-------|-------------|
| `GET admin/stats/` | Platform stats |
| `GET admin/users/?q=&role=`, `PATCH admin/users/<id>/` | Users, change `role` / `isActive` |
| `GET admin/instructor-applications/`, `PATCH …/<id>/` | Approve or reject (`{ "status": "approved" }`) |
| `GET admin/flags/`, `PATCH admin/flags/<id>/` | Reported posts (`{ "action": "remove" \| "dismiss" }`) |

---

## Environment variables

See [`.env.example`](.env.example) for all of them with comments.

| Variable | Where | Purpose |
|----------|-------|---------|
| `NEXT_PUBLIC_API_URL` | `.env.local` | Django base URL. Unset = demo mode |
| `DJANGO_API_URL` | `.env.local` | Optional server-only override |
| `ANTHROPIC_API_KEY` | `.env.local` | Enables AI features |
| `ANTHROPIC_MODEL` | `.env.local` | Model for AI features (default `claude-haiku-4-5`) |
| `DEMO_SESSION_SECRET` | `.env.local` | Signs demo-mode sessions |
| `DJANGO_SECRET_KEY` | backend | Required when `DJANGO_DEBUG=0` |
| `DJANGO_DEBUG` | backend | `0` in production |
| `DJANGO_ALLOWED_HOSTS`, `DJANGO_CORS_ALLOWED_ORIGINS` | backend | Hosts and frontend origins |
| `DATABASE_URL` | backend | e.g. Postgres; SQLite when unset |
| `FRONTEND_URL` | backend | Used in password-reset links |
| `DJANGO_EMAIL_*`, `DJANGO_DEFAULT_FROM_EMAIL` | backend | SMTP; console output when unset |

---

## Scripts

```bash
# Frontend
npm run dev          # Development server
npm run build        # Production build
npm run lint         # ESLint
npx tsc --noEmit     # Type-check

# Backend (in backend/)
python manage.py test        # API test suite
python manage.py seed_demo   # Demo data
```

---

## Roadmap

- [ ] Payments (paid courses show a price, but enrolling is free)
- [ ] File uploads for avatars, covers and video (URL fields today)
- [ ] Deployment guides (Postgres, hosting)
- [ ] Frontend and end-to-end tests (Playwright)
- [ ] Token blacklist on logout; shared store for AI rate limits (in-memory today)

---

## Contributing

Issues and pull requests are welcome. Please run `npm run lint`, `npm run build` and `python manage.py test` before submitting, and include migrations for model changes.

---

## License

[MIT](LICENSE) © LearnAI LMS contributors
