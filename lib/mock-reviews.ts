export type CourseReviewItem = {
  id: string;
  author: string;
  rating: number;
  date: string;
  title: string;
  body: string;
  helpful: number;
};

const pool: CourseReviewItem[] = [
  {
    id: "r1",
    author: "Jamie L.",
    rating: 5,
    date: "May 2, 2026",
    title: "Exactly what our team needed",
    body: "Clear pacing, strong labs, and the AI summaries saved us hours in study groups.",
    helpful: 42,
  },
  {
    id: "r2",
    author: "Priya K.",
    rating: 5,
    date: "Apr 18, 2026",
    title: "Challenging in the right way",
    body: "Projects felt grounded in real workflows. Instructor feedback was timely and specific.",
    helpful: 31,
  },
  {
    id: "r3",
    author: "Marcus T.",
    rating: 4,
    date: "Apr 2, 2026",
    title: "Great content — wish for more advanced optional track",
    body: "Core material is excellent. Would love an add-on module for large-scale deployment.",
    helpful: 18,
  },
  {
    id: "r4",
    author: "Alex R.",
    rating: 5,
    date: "Mar 21, 2026",
    title: "Structured and motivating",
    body: "Progress tracking and quizzes made it easy to stay consistent week to week.",
    helpful: 27,
  },
];

export function getCourseReviews(_courseId: string): CourseReviewItem[] {
  void _courseId;
  return pool;
}

export const REVIEW_STAR_BUCKETS = [
  { stars: 5, pct: 72 },
  { stars: 4, pct: 18 },
  { stars: 3, pct: 6 },
  { stars: 2, pct: 3 },
  { stars: 1, pct: 1 },
];
