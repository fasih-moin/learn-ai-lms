import type { Course, User } from "@/lib/types";

export const DEMO_LESSON_MARKDOWN = `
# Attention in sequence models

Attention lets a model focus on different positions when producing each token in the output.
Self-attention compares each position in a sequence to every other position.

Key ideas:
- Query, key, and value projections
- Scaled dot-product scores
- Multi-head attention for diverse representation subspaces

Transformers stack self-attention and feed-forward blocks, using residual connections and layer normalization.
`;

export const DEMO_TRANSCRIPT = `[00:00] Welcome back. In this segment we connect the intuition of attention to the tensor operations you will implement in the lab.

[00:42] Each token produces a query vector and a key vector through learned linear projections. The dot product measures compatibility.

[01:18] We scale by the square root of the head dimension to keep softmax gradients stable as dimensionality grows.

[01:55] Multi-head attention repeats this process in parallel subspaces so the model can capture complementary patterns.`;

const instructor: User = {
  id: "ins-1",
  name: "Dr. Priya Shah",
  email: "priya@learnai.dev",
  role: "instructor",
  avatar: null,
  createdAt: "2024-01-10T00:00:00.000Z",
};

const instructor2: User = {
  id: "ins-2",
  name: "Marcus Chen",
  email: "marcus@learnai.dev",
  role: "instructor",
  avatar: null,
  createdAt: "2024-02-02T00:00:00.000Z",
};

export const SAMPLE_VIDEO_URL =
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

function lessons(prefix: string, n: number) {
  return Array.from({ length: n }, (_, i) => ({
    id: `${prefix}-l${i + 1}`,
    title: `Lesson ${i + 1}: Core concepts`,
    type: "video" as const,
    duration: 12 + i * 3,
    videoUrl: SAMPLE_VIDEO_URL,
    content: DEMO_LESSON_MARKDOWN,
    transcript: DEMO_TRANSCRIPT,
    isCompleted: i === 0,
    isLocked: i > 1,
    isPreview: i === 0,
  }));
}

export const MOCK_COURSES: Course[] = [
  {
    id: "c-1",
    slug: "generative-ai-bootcamp",
    title: "Generative AI Bootcamp",
    description:
      "Hands-on labs covering transformers, prompting, evaluation, and safe deployment patterns.",
    instructor,
    category: "AI Engineering",
    level: "Intermediate",
    duration: 420,
    thumbnail:
      "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=450&fit=crop",
    rating: 4.9,
    enrollmentCount: 12840,
    price: 89,
    isFree: false,
    status: "published",
    lessons: lessons("c1", 8),
  },
  {
    id: "c-2",
    slug: "ml-foundations",
    title: "Machine Learning Foundations",
    description:
      "Linear models, trees, clustering, and practical validation workflows with Python.",
    instructor: instructor2,
    category: "Data Science",
    level: "Beginner",
    duration: 310,
    thumbnail:
      "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&h=450&fit=crop",
    rating: 4.7,
    enrollmentCount: 9320,
    price: 0,
    isFree: true,
    status: "published",
    lessons: lessons("c2", 10),
  },
  {
    id: "c-3",
    slug: "nlp-for-products",
    title: "NLP for Product Teams",
    description:
      "Ship search, summarization, and classification features with measurable quality.",
    instructor,
    category: "NLP",
    level: "Advanced",
    duration: 260,
    thumbnail:
      "https://images.unsplash.com/photo-1535378917042-10a22c95931a?w=800&h=450&fit=crop",
    rating: 4.8,
    enrollmentCount: 4102,
    price: 64,
    isFree: false,
    status: "published",
    lessons: lessons("c3", 6),
  },
  {
    id: "c-4",
    slug: "computer-vision-essentials",
    title: "Computer Vision Essentials",
    description:
      "Detection, segmentation, and deployment considerations for edge and cloud.",
    instructor: instructor2,
    category: "Vision",
    level: "Intermediate",
    duration: 200,
    thumbnail:
      "https://images.unsplash.com/photo-1555255707-c07966088b48?w=800&h=450&fit=crop",
    rating: 4.6,
    enrollmentCount: 2801,
    price: 49,
    isFree: false,
    status: "published",
    lessons: lessons("c4", 7),
  },
  {
    id: "c-5",
    slug: "responsible-ai",
    title: "Responsible AI for Leaders",
    description:
      "Governance, bias testing, documentation, and stakeholder communication frameworks.",
    instructor,
    category: "Leadership",
    level: "Beginner",
    duration: 90,
    thumbnail:
      "https://images.unsplash.com/photo-1504384308090-c54be3855838?w=800&h=450&fit=crop",
    rating: 4.9,
    enrollmentCount: 15200,
    price: 0,
    isFree: true,
    status: "published",
    lessons: lessons("c5", 4),
  },
  {
    id: "c-6",
    slug: "deep-learning-fast",
    title: "Deep Learning Fast Track",
    description:
      "CNNs, RNNs, attention, and optimization tricks used in modern research codebases.",
    instructor: instructor2,
    category: "Deep Learning",
    level: "Advanced",
    duration: 540,
    thumbnail:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&h=450&fit=crop",
    rating: 4.85,
    enrollmentCount: 6102,
    price: 99,
    isFree: false,
    status: "published",
    lessons: lessons("c6", 12),
  },
];

