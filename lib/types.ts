export type UserRole = "student" | "instructor" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string | null;
  createdAt: string;
}

export interface Lesson {
  id: string;
  title: string;
  type: "video" | "reading" | "quiz";
  duration: number;
  videoUrl: string | null;
  content: string | null;
  isCompleted: boolean;
  isLocked: boolean;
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
  duration: number;
  thumbnail: string;
  rating: number;
  enrollmentCount: number;
  price: number;
  isFree: boolean;
  status: CourseStatus;
  lessons: Lesson[];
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
  correctIndex: number;
  explanation: string;
}

export interface Quiz {
  id: string;
  title: string;
  questions: QuizQuestion[];
  timeLimit: number;
  courseId: string;
}

export interface QuizAttempt {
  id: string;
  student: User;
  quiz: Quiz;
  answers: number[];
  score: number;
  completedAt: string;
}

export interface Certificate {
  id: string;
  student: User;
  course: Course;
  issuedAt: string;
  certificateUrl: string;
}

export type NotificationType = "info" | "warning" | "success" | "deadline";

export interface Notification {
  id: string;
  userId: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
}
