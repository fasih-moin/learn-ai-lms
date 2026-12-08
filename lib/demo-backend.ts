/**
 * In-memory stand-in for the Django API, used only when no backend URL is
 * configured (e.g. a static preview deploy). It is read-only apart from quiz
 * grading: enough to click through every screen with sample data.
 */
import type { DjangoResult } from "@/lib/django-auth";
import { MOCK_COURSES } from "@/lib/mock-courses";
import { MOCK_QUIZZES } from "@/lib/mock-quizzes";
import { MOCK_USERS } from "@/lib/mock-users";
import type {
  AdminStats,
  AdminUser,
  Certificate,
  Course,
  DiscussionPost,
  Enrollment,
  InstructorStats,
  Notification,
  Quiz,
  QuizResult,
  QuizSummary,
  ReviewsPayload,
  StudentDashboardData,
  User,
} from "@/lib/types";

const READ_ONLY = "Demo mode is read-only. Start the Django API to save changes.";

function ok<T>(data: T, status = 200): DjangoResult<unknown> {
  return { data, status };
}

function fail(status: number, error: string): DjangoResult<unknown> {
  return { data: null, status, error };
}

function stripContent(course: Course): Course {
  return {
    ...course,
    lessons: course.lessons.map((l) => ({ ...l, videoUrl: null, content: null, transcript: null })),
  };
}

function summary(quiz: Quiz): QuizSummary {
  const { questions: _questions, ...rest } = quiz;
  void _questions;
  return rest;
}

function enrollmentsFor(user: User): Enrollment[] {
  return MOCK_COURSES.slice(0, 2).map((course, i) => ({
    id: `enr-demo-${i + 1}`,
    student: user,
    course: { ...stripContent(course), isEnrolled: true, progress: i === 0 ? 42 : 78 },
    progress: i === 0 ? 42 : 78,
    enrolledAt: "2026-04-02T09:00:00.000Z",
    completedAt: null,
  }));
}

function courseDetail(course: Course, user: User | null): Course {
  const enrolled =
    user?.role === "student" && MOCK_COURSES.slice(0, 2).some((c) => c.id === course.id);
  const manages = user?.role === "instructor" || user?.role === "admin";
  const full = enrolled || manages;
  return {
    ...course,
    isEnrolled: enrolled,
    progress: enrolled ? (course.id === MOCK_COURSES[0].id ? 42 : 78) : null,
    reviewCount: 3,
    learningOutcomes: [
      "Design reliable prompts and evaluation harnesses.",
      "Compare model families and know when to prefer each.",
      "Ship safely with logging, review, and rollback strategies.",
    ],
    quizzes: Object.values(MOCK_QUIZZES)
      .filter((q) => q.courseId === course.id)
      .map(summary),
    lessons: course.lessons.map((l, i) => ({
      ...l,
      isCompleted: enrolled ? l.isCompleted : false,
      isLocked: manages ? false : enrolled ? l.isLocked : i > 0,
      videoUrl: full || i === 0 ? l.videoUrl : null,
      content: full || i === 0 ? l.content : null,
      transcript: full || i === 0 ? l.transcript : null,
    })),
  };
}

const DEMO_REVIEWS: ReviewsPayload = {
  reviews: [
    {
      id: "r1",
      author: "Jamie L.",
      rating: 5,
      title: "Exactly what our team needed",
      body: "Clear pacing, strong labs, and the AI summaries saved us hours in study groups.",
      createdAt: "2026-05-02T10:00:00.000Z",
      isMine: false,
    },
    {
      id: "r2",
      author: "Priya K.",
      rating: 5,
      title: "Challenging in the right way",
      body: "Projects felt grounded in real workflows.",
      createdAt: "2026-04-18T10:00:00.000Z",
      isMine: false,
    },
    {
      id: "r3",
      author: "Marcus T.",
      rating: 4,
      title: "Great content",
      body: "Core material is excellent. Would love an advanced optional track.",
      createdAt: "2026-04-02T10:00:00.000Z",
      isMine: false,
    },
  ],
  average: 4.67,
  count: 3,
  buckets: [
    { stars: 5, count: 2, pct: 67 },
    { stars: 4, count: 1, pct: 33 },
    { stars: 3, count: 0, pct: 0 },
    { stars: 2, count: 0, pct: 0 },
    { stars: 1, count: 0, pct: 0 },
  ],
  canReview: false,
};

const DEMO_POSTS: DiscussionPost[] = [
  {
    id: "p1",
    author: { id: "u-x1", name: "Jamie Lopez", role: "student", avatar: null },
    parentId: null,
    body: "Could we get a worked example of attention masks for padding tokens?",
    createdAt: "2026-05-12T09:00:00.000Z",
    isRemoved: false,
    isMine: false,
    isInstructor: false,
    canDelete: false,
  },
  {
    id: "p2",
    author: { id: "ins-1", name: "Dr. Priya Shah", role: "instructor", avatar: null },
    parentId: "p1",
    body: "Yes — I will attach a short notebook after this week's live session.",
    createdAt: "2026-05-12T10:00:00.000Z",
    isRemoved: false,
    isMine: false,
    isInstructor: true,
    canDelete: false,
  },
];

function notificationsFor(user: User): Notification[] {
  return [
    {
      id: "n1",
      userId: user.id,
      message: "You are exploring LearnAI in demo mode with sample data.",
      type: "info",
      link: "/courses",
      isRead: false,
      createdAt: "2026-05-14T09:00:00.000Z",
    },
  ];
}

function certificatesFor(user: User): Certificate[] {
  const course = MOCK_COURSES[4];
  return [
    {
      id: "cert-demo-1",
      code: "demo0000000000000000000000000001",
      issuedAt: "2026-04-20T12:00:00.000Z",
      certificateUrl: "/certificates/demo0000000000000000000000000001",
      studentName: user.name,
      courseTitle: course.title,
      courseSlug: course.slug,
      instructorName: course.instructor.name,
      durationMinutes: course.duration,
    },
  ];
}

function gradeQuiz(quiz: Quiz, body: unknown): QuizResult {
  const raw = (body as { answers?: unknown })?.answers;
  const answers = quiz.questions.map((_, i) =>
    Array.isArray(raw) && typeof raw[i] === "number" ? (raw[i] as number) : -1,
  );
  const correct = quiz.questions.filter((q, i) => answers[i] === q.correctIndex).length;
  const score = Math.round((100 * correct) / quiz.questions.length);
  return {
    attempt: {
      id: `demo-${Date.now()}`,
      score,
      passed: score >= quiz.passPercent,
      correct,
      total: quiz.questions.length,
      passPercent: quiz.passPercent,
      completedAt: new Date().toISOString(),
    },
    review: quiz.questions.map((q, i) => ({
      ...q,
      correctIndex: q.correctIndex ?? 0,
      explanation: q.explanation ?? "",
      picked: answers[i],
    })),
  };
}

const INSTRUCTOR_STATS: InstructorStats = {
  totalStudents: 4210,
  totalEnrollments: 5120,
  completedEnrollments: 1840,
  publishedCourses: 5,
  draftCourses: 0,
  avgRating: 4.85,
  enrollmentTrend: [
    { month: "Jan", students: 820 },
    { month: "Feb", students: 940 },
    { month: "Mar", students: 1100 },
    { month: "Apr", students: 1280 },
    { month: "May", students: 1420 },
    { month: "Jun", students: 1560 },
  ],
  completion: MOCK_COURSES.slice(0, 5).map((c, i) => ({
    label: c.title.length > 22 ? `${c.title.slice(0, 20)}…` : c.title,
    rate: 62 + i * 4,
    students: c.enrollmentCount,
  })),
  recentActivity: [
    { id: "a1", message: "12 new enrollments in Generative AI Bootcamp", time: "2026-05-14T08:00:00.000Z" },
    { id: "a2", message: "Jamie L. left a 5-star review on ML Foundations", time: "2026-05-13T15:00:00.000Z" },
  ],
};

const ADMIN_STATS: AdminStats = {
  totalUsers: 28100,
  students: 27650,
  instructors: 412,
  publishedCourses: MOCK_COURSES.length,
  draftCourses: 0,
  enrollments: 50365,
  pendingApplications: 0,
  openFlags: 0,
  userGrowth: ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"].map((week, i) => ({
    week,
    users: 21000 + i * 1010,
  })),
  topCourses: [...MOCK_COURSES]
    .sort((a, b) => b.enrollmentCount - a.enrollmentCount)
    .slice(0, 5)
    .map((c) => ({ title: c.title, enrollments: c.enrollmentCount })),
};

export function demoRequest(
  method: string,
  path: string,
  body: unknown,
  user: User | null,
): DjangoResult<unknown> {
  const url = new URL(path, "http://demo.local");
  const parts = url.pathname.replace(/^\/api\//, "").replace(/\/$/, "").split("/");
  const [a, b, c] = parts;
  const isGet = method === "GET";

  // Public catalog ---------------------------------------------------------
  if (a === "courses" && !b && isGet) {
    const q = (url.searchParams.get("q") ?? "").toLowerCase();
    const list = MOCK_COURSES.filter(
      (course) =>
        !q ||
        `${course.title} ${course.description} ${course.category} ${course.instructor.name}`
          .toLowerCase()
          .includes(q),
    );
    return ok(list.map(stripContent));
  }
  if (a === "courses" && b && !c && isGet) {
    const course = MOCK_COURSES.find((item) => item.slug === b);
    return course ? ok(courseDetail(course, user)) : fail(404, "Course not found.");
  }
  if (a === "courses" && c === "reviews" && isGet) return ok(DEMO_REVIEWS);
  if (a === "certificates" && b && b !== "me" && isGet) {
    const demoUser = user ?? MOCK_USERS["student@learnai.dev"].user;
    const cert = certificatesFor(demoUser).find((item) => item.code === b);
    return cert ? ok({ certificate: cert }) : fail(404, "Certificate not found.");
  }

  if (!user) return fail(401, "Not authenticated");

  // Signed-in reads --------------------------------------------------------
  if (isGet) {
    const key = parts.join("/");
    if (key === "enrollments/me") return ok(enrollmentsFor(user));
    if (key === "notifications") {
      return ok({ notifications: notificationsFor(user), unreadCount: 1 });
    }
    if (key === "certificates/me") return ok({ certificates: certificatesFor(user) });
    if (key === "instructor-applications/me") return ok({ application: null });
    if (key === "quizzes") {
      return ok({ quizzes: Object.values(MOCK_QUIZZES).map(summary) });
    }
    if (a === "quizzes" && b) {
      const quiz = MOCK_QUIZZES[b];
      if (!quiz) return fail(404, "Quiz not found.");
      return ok({
        quiz: {
          ...quiz,
          questions: quiz.questions.map(({ id, question, options }) => ({ id, question, options })),
        },
      });
    }
    if (key === "student/dashboard") {
      const enrollments = enrollmentsFor(user);
      const data: StudentDashboardData = {
        stats: {
          activeCourses: enrollments.length,
          completedCourses: 0,
          avgQuizScore: 88,
          quizAttempts: 3,
          lessonsThisWeek: 4,
          certificates: 1,
        },
        enrollments,
        nextLessons: enrollments.map((e) => ({
          courseSlug: e.course.slug,
          courseTitle: e.course.title,
          lessonId: e.course.lessons[1].id,
          lessonTitle: e.course.lessons[1].title,
          duration: e.course.lessons[1].duration,
        })),
        recommended: MOCK_COURSES.slice(2, 5).map(stripContent),
        quizzes: Object.values(MOCK_QUIZZES).map(summary),
      };
      return ok(data);
    }
    if (a === "lessons" && c === "note") return ok({ body: "", updatedAt: null });
    if (a === "lessons" && c === "discussion") return ok({ posts: DEMO_POSTS });

    if (user.role !== "student") {
      if (key === "instructor/courses") return ok(MOCK_COURSES.map(stripContent));
      if (key === "instructor/stats") return ok(INSTRUCTOR_STATS);
      if (a === "instructor" && b === "courses" && c && parts.length === 3) {
        const course = MOCK_COURSES.find((item) => item.slug === c);
        return course ? ok(courseDetail(course, user)) : fail(404, "Course not found.");
      }
      if (a === "instructor" && b === "courses" && parts[3] === "lessons") {
        const course = MOCK_COURSES.find((item) => item.slug === c);
        return ok({
          lessons: (course?.lessons ?? []).map((l, order) => ({
            id: l.id,
            title: l.title,
            type: l.type,
            duration: l.duration,
            videoUrl: l.videoUrl,
            content: l.content,
            transcript: l.transcript ?? "",
            order,
          })),
        });
      }
      if (a === "instructor" && b === "courses" && parts[3] === "quizzes") {
        const course = MOCK_COURSES.find((item) => item.slug === c);
        return ok({
          quizzes: Object.values(MOCK_QUIZZES).filter((q) => q.courseId === course?.id),
        });
      }
    }
    if (user.role === "admin") {
      if (key === "admin/stats") return ok(ADMIN_STATS);
      if (key === "admin/users") {
        const users: AdminUser[] = Object.values(MOCK_USERS).map(({ user: u }) => ({
          ...u,
          isActive: true,
          lastLogin: null,
        }));
        return ok({ users, total: users.length });
      }
      if (key === "admin/instructor-applications") return ok({ applications: [] });
      if (key === "admin/flags") return ok({ flags: [] });
    }
    return fail(404, "Not found.");
  }

  // The only writes the demo accepts ---------------------------------------
  if (method === "POST" && a === "quizzes" && c === "submit") {
    const quiz = MOCK_QUIZZES[b];
    return quiz ? ok(gradeQuiz(quiz, body), 201) : fail(404, "Quiz not found.");
  }
  if (method === "POST" && parts.join("/") === "notifications/read") return ok({ ok: true });

  return fail(503, READ_ONLY);
}
