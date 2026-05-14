import type { Notification } from "@/lib/types";

export const MOCK_NAV_NOTIFICATIONS: Notification[] = [
  {
    id: "n1",
    userId: "u-student-1",
    message: "New reply in Generative AI Bootcamp discussion",
    type: "info",
    isRead: false,
    createdAt: "2026-05-14T09:00:00.000Z",
  },
  {
    id: "n2",
    userId: "u-student-1",
    message: "Quiz due tomorrow: Foundations checkpoint",
    type: "deadline",
    isRead: false,
    createdAt: "2026-05-13T14:30:00.000Z",
  },
  {
    id: "n3",
    userId: "u-student-1",
    message: "You earned a new streak milestone — 7 days!",
    type: "success",
    isRead: true,
    createdAt: "2026-05-12T11:00:00.000Z",
  },
];
