# LearnAI LMS — Handoff

_Last updated: 2026-11-15 · branch `complete-lms` (pushed to GitHub, **not merged into `master`**)_

## Where things stand

| Area | State |
|------|-------|
| Django backend | **Done and tested** — 45 API tests pass (`python manage.py test`) |
| Frontend foundation (auth, middleware, BFF proxy, AI layer) | Done, type-checks |
| Student UI | Done, type-checks, **not yet run in a browser** |
| Instructor UI | **Broken / not started** — still imports deleted modules and deleted routes |
| Admin UI | **Broken / not started** — still on mock data, imports deleted modules |
| `npm run build` | **Fails** on this branch until the instructor/admin files below are rewritten |
| README | Out of date (still describes the old state) |

**The branch does not build yet.** `master` is untouched and still works as before.
Work was stopped part-way through the frontend at the user's request.

`npx tsc --noEmit` currently reports errors only in these files (delete `.next/` first to
clear stale generated types):

- `app/(admin)/admin/users/page.tsx`
- `app/(instructor)/instructor/courses/page.tsx`
- `app/(instructor)/instructor/courses/[slug]/edit/page.tsx`
- `components/admin/AdminDashboardView.tsx`
- `components/admin/ApprovalQueue.tsx`
- `components/instructor/InstructorAnalyticsView.tsx`
- `components/instructor/InstructorDashboardView.tsx`

`components/instructor/CourseForm.tsx` compiles but is broken at runtime: it still posts to
`/api/instructor/courses`, which was removed. It must call `/api/lms/instructor/courses`.
`app/(admin)/admin/courses/page.tsx` compiles but still lists `MOCK_COURSES`.

## What was done

### Backend (commit "Backend: quizzes, certificates, …")

- **New models** (migrations `courses/0004`, `users/0002`): `Quiz`, `Question`, `QuizAttempt`,
  `Certificate`, `Review`, `LessonNote`, `DiscussionPost`, `PostFlag`,
  `InstructorApplication`, `Notification`; `Course.learning_outcomes`, `Lesson.transcript`,
  user `headline` / `bio` / notification preferences.
- **Learner API**: catalog search (`?q=`), server-graded quizzes (answer key never sent
  before submission), certificates issued automatically at 100% with a public verify
  endpoint, reviews (update course rating), private lesson notes, threaded lesson
  discussions with reporting, student dashboard endpoint.
- **Instructor API**: lesson create/edit/delete/reorder, quiz builder, real stats
  (enrollment trend, completion per course, recent activity).
- **Admin API**: stats, user list + role/active changes, instructor application
  approve/reject (promotes the user), flagged-post moderation.
- **Auth**: profile update, password change, password reset by email (console backend
  locally), throttling on auth endpoints.
- **Behaviour changes worth knowing**
  - Lesson video/content/transcript are only returned to enrolled learners, the owning
    instructor, and admins. The first lesson of every course is a free preview.
  - Draft courses are hidden from the public detail endpoint (owner and admins still see them).
  - A course needs at least one lesson before it can be published.
  - Only student accounts can enroll.
  - Instructors cannot delete a course that has enrollments (admins can).
  - `enrollment_count` and `rating` now reflect real rows; the seed no longer writes
    made-up numbers like 12,840.
- **Settings**: `DATABASE_URL` support (via `dj-database-url`, new requirement), SMTP env
  vars, `FRONTEND_URL`, and a hard error if `DJANGO_DEBUG=0` with the built-in secret key.
- **Seeds**: `python manage.py seed_demo` runs everything — 7 users, 6 courses with real
  lesson text, 2 quizzes, enrollments, reviews, a sample discussion. Safe to re-run.
- **Bugs fixed**: seed output crashed on Windows consoles (`→` not encodable in cp1252);
  the sample video URL (`gtv-videos-bucket`) returns 403 and was replaced.

### Frontend (this commit, work in progress)

- **Expired-session crash fixed**: `middleware.ts` refreshes the access token before pages
  render. Previously, an hour after login, server components tried to write cookies
  (not allowed) and the page errored.
- **Wrong-password reload fixed**: the axios interceptor redirected to `/login` on any 401,
  including a failed login, wiping the error message.
- **One BFF proxy** `app/api/lms/[...path]/route.ts` replaces the per-feature routes
  (`/api/enrollments`, `/api/instructor/courses`, `/api/progress/complete` were deleted).
  Browser code calls `/api/lms/<django path>`; server code uses `lib/lms.ts`.
- **Demo mode** (no `NEXT_PUBLIC_API_URL`): `lib/demo-backend.ts` serves read-only sample
  data. Demo session cookies are now HMAC-signed; before, anyone could forge an admin cookie.
  When a backend _is_ configured, mock data is no longer mixed into real results.
- **AI**: moved to the official `@anthropic-ai/sdk`; all `/api/ai/*` routes now require a
  login and are rate-limited (they were open to anyone, spending the API key). New
  `/api/ai/chat` powers the lesson assistant, which was a canned reply before. Without an
  API key the summary falls back to key points from the lesson text.
  The model is unchanged (`claude-haiku-4-5`); set `ANTHROPIC_MODEL` to use another.
- **Student UI rebuilt on real data**: dashboard, catalog, search (server-side), course
  page (reviews, quizzes, outcomes, enroll), lesson workspace (content, transcript, saved
  notes, discussion, AI summary and chat, next-lesson flow), quiz session, certificates
  list, public printable certificate page `/certificates/<code>`.
- **Account**: profile page works for every role (it used to redirect instructors and
  admins away), with save profile, change password, notification preferences, and
  "apply to become an instructor". Forgot/reset password pages are wired.
- **Shell**: real notifications in the navbar; logout added to the sidebar (mobile had no
  way to log out); mobile layout no longer puts the header beside the content.
- Removed dead code: NextAuth placeholder route, unused mock modules.

## What's left

### 1. Finish the frontend (blocks the build)

1. `components/instructor/CourseForm.tsx` — point at `/api/lms/instructor/courses`, add
   cover image URL and learning outcomes, redirect to the edit page after create.
2. Instructor pages: read from `lib/lms.ts` (`fetchInstructorCourses`,
   `fetchInstructorCourseBySlug`, `fetchInstructorStats`, `fetchInstructorLessons`,
   `fetchInstructorQuizzes`); build the **lesson manager** and **quiz builder** UI on the
   edit page; add course delete; feed dashboard/analytics from `InstructorStats`.
3. `app/(instructor)/layout.tsx` — allow `admin` as well, so admins can open the editor.
4. Admin pages: dashboard from `fetchAdminStats`, users table with role/active controls,
   courses table from the instructor endpoint (admins get all courses), approvals queue and
   flagged content from `/api/lms/admin/...`.
5. Delete `.next/`, then get `npx tsc --noEmit`, `npm run lint`, `npm run build` clean.

### 2. Verify in a browser (nothing on this branch has been clicked through)

Run both servers and walk each role: register → enroll → complete lessons → certificate;
quiz submit; review; notes; discussion + report; password reset (link prints in the Django
console); instructor create/publish; admin approve application.
Also confirm `next/image` accepts non-Unsplash cover URLs with `unoptimized`
(`components/shared/CourseThumbnail.tsx`) — that is an assumption, not tested.

### 3. Then

- Update `README.md` and `.env.example` (new env vars: `DATABASE_URL`, `FRONTEND_URL`,
  `DJANGO_EMAIL_*`, `ANTHROPIC_MODEL`, `DEMO_SESSION_SECRET`; `seed_demo`; new API table).
- Merge `complete-lms` into `master`.

### Not started (out of scope so far)

- Payments — paid courses show a price but enrolling is free.
- File uploads (avatars, thumbnails, video) — URL fields only.
- Real email delivery (needs SMTP credentials), Postgres deployment, hosting guides.
- Frontend tests and end-to-end tests (none exist).
- JWT blacklist on logout; AI rate limiting is in-memory (single process only).

## Running it

```bash
# backend
cd backend
.\.venv\Scripts\Activate.ps1          # or: source .venv/bin/activate
pip install -r requirements.txt       # dj-database-url is new
python manage.py migrate
python manage.py seed_demo
python manage.py test                 # 45 tests
python manage.py runserver

# frontend (does not build yet on this branch — see above)
npm install                           # @anthropic-ai/sdk is new
npm run dev
```

Demo logins (password `password123`): `student@learnai.dev`, `instructor@learnai.dev`,
`priya@learnai.dev` (instructor), `admin@learnai.dev`.

## Notes for whoever picks this up

- `backend/db.sqlite3.bak-2026-11-15` is a copy of the local database from before the new
  migrations and seed ran. It is git-ignored; delete it once you are happy.
  Re-seeding rewrote the existing demo course's lessons (8 placeholders → 6 real ones).
- `AGENTS.md` says to read `node_modules/next/dist/docs/` before writing Next.js code. That
  folder does not exist in the installed Next 15.3.3, so code follows Next 15 conventions
  (async `params` / `cookies()`, root `middleware.ts`).
- Work is on a branch rather than `master` because the change set is large and unverified.
