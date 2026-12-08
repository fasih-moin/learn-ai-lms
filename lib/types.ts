export type UserRole = "student" | "instructor" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string | null;
  createdAt: string;
  /** Present on instructor cards and on the signed-in user's own profile. */
  headline?: string;
  bio?: string;
}

/** The signed-in user's own profile (`/api/auth/me`). */
export interface Profile extends User {
  headline: string;
  bio: string;
  notifyDigest: boolean;
  notifyDeadlines: boolean;
  notifyMarketing: boolean;
}

export interface Lesson {
  id: string;
  title: string;
  type: "video" | "reading" | "quiz";
  duration: number;
  /** Null when the viewer has no access (not enrolled and not the preview lesson). */
  videoUrl: string | null;
  content: string | null;
  transcript?: string | null;
  isCompleted: boolean;
  isLocked: boolean;
  /** First lesson of a course: readable without enrolling. */
  isPreview?: boolean;
}

export type CourseStatus = "draft" | "published";

export interface Course {
  id: string;
  slug: string;
  title: string;
  description: string;
  instructor: User;
  category: string;
  level: string;
  /** Total minutes, derived from lessons. */
  duration: number;
  thumbnail: string;
  rating: number;
  enrollmentCount: number;
  price: number;
  isFree: boolean;
  status: CourseStatus;
  lessons: Lesson[];
  learningOutcomes?: string[];
  isEnrolled?: boolean;
  progress?: number | null;
  createdAt?: string;
  /** Detail endpoint only. */
  quizzes?: QuizSummary[];
  reviewCount?: number;
}

export interface Enrollment {
  id: string;
  student: User;
  course: Course;
  progress: number;
  enrolledAt: string;
  completedAt: string | null;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  /** Absent while a learner is taking the quiz; graded server-side. */
  correctIndex?: number;
  explanation?: string;
}

export interface QuizSummary {
  id: string;
  title: string;
  /** Seconds. */
  timeLimit: number;
  passPercent: number;
  isPublished: boolean;
  questionCount: number;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  bestScore: number | null;
}

export interface Quiz extends QuizSummary {
  questions: QuizQuestion[];
}

export interface QuizReviewItem extends QuizQuestion {
  correctIndex: number;
  explanation: string;
  /** Index the learner picked, or -1 when unanswered. */
  picked: number;
}

export interface QuizResult {
  attempt: {
    id: string;
    score: number;
    passed: boolean;
    correct: number;
    total: number;
    passPercent: number;
    completedAt: string;
  };
  review: QuizReviewItem[];
}

export interface Certificate {
  id: string;
  code: string;
  issuedAt: string;
  certificateUrl: string;
  studentName: string;
  courseTitle: string;
  courseSlug: string;
  instructorName: string;
  durationMinutes: number;
}

export type NotificationType = "info" | "warning" | "success" | "deadline";

export interface Notification {
  id: string;
  userId: string;
  message: string;
  type: NotificationType;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  createdAt: string;
  isMine: boolean;
}

export interface ReviewsPayload {
  reviews: Review[];
  average: number;
  count: number;
  buckets: { stars: number; count: number; pct: number }[];
  canReview: boolean;
}

export interface DiscussionPost {
  id: string;
  author: Pick<User, "id" | "name" | "role" | "avatar">;
  parentId: string | null;
  body: string;
  createdAt: string;
  isRemoved: boolean;
  isMine: boolean;
  isInstructor: boolean;
  canDelete: boolean;
}

export interface StudentDashboardData {
  stats: {
    activeCourses: number;
    completedCourses: number;
    avgQuizScore: number | null;
    quizAttempts: number;
    lessonsThisWeek: number;
    certificates: number;
  };
  enrollments: Enrollment[];
  nextLessons: {
    courseSlug: string;
    courseTitle: string;
    lessonId: string;
    lessonTitle: string;
    duration: number;
  }[];
  recommended: Course[];
  quizzes: QuizSummary[];
}

export interface InstructorStats {
  totalStudents: number;
  totalEnrollments: number;
  completedEnrollments: number;
  publishedCourses: number;
  draftCourses: number;
  avgRating: number | null;
  enrollmentTrend: { month: string; students: number }[];
  completion: { label: string; rate: number; students: number }[];
  recentActivity: { id: string; message: string; time: string }[];
}

export interface AdminStats {
  totalUsers: number;
  students: number;
  instructors: number;
  publishedCourses: number;
  draftCourses: number;
  enrollments: number;
  pendingApplications: number;
  openFlags: number;
  userGrowth: { week: string; users: number }[];
  topCourses: { title: string; enrollments: number }[];
}

export interface AdminUser extends User {
  isActive: boolean;
  lastLogin: string | null;
}

export interface InstructorApplication {
  id: string;
  name: string;
  email: string;
  expertise: string;
  motivation: string;
  status: "pending" | "approved" | "rejected";
  appliedAt: string;
  reviewedAt: string | null;
}

export interface FlaggedItem {
  id: string;
  /** Several reports can point at the same post. */
  postId: string;
  type: "comment";
  courseTitle: string;
  lessonTitle: string;
  excerpt: string;
  author: string;
  reporter: string;
  reason: string;
  createdAt: string;
  severity: "low" | "medium" | "high";
}

/** Lesson as edited by an instructor (always full content). */
export interface InstructorLesson {
  id: string;
  title: string;
  type: Lesson["type"];
  duration: number;
  videoUrl: string | null;
  content: string | null;
  transcript: string;
  order: number;
}
