import re

from django.core import mail
from django.test import override_settings
from rest_framework.test import APITestCase

from .models import InstructorApplication, Notification, User

PASSWORD = "S3cure-pass-123"


def make_user(email="student@example.com", role=User.Roles.STUDENT, name="Test User"):
    return User.objects.create_user(
        email=email,
        display_name=name,
        password=PASSWORD,
        role=role,
    )


class AuthTests(APITestCase):
    def test_register_creates_student_and_returns_tokens(self):
        res = self.client.post(
            "/api/auth/register/",
            {"name": "New Person", "email": "New@Example.com", "password": PASSWORD},
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["user"]["role"], "student")
        self.assertEqual(res.data["user"]["email"], "new@example.com")
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

    def test_register_cannot_choose_role(self):
        res = self.client.post(
            "/api/auth/register/",
            {"name": "Sneaky", "email": "s@example.com", "password": PASSWORD, "role": "admin"},
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(User.objects.get(email="s@example.com").role, "student")

    def test_register_rejects_duplicate_email_and_weak_password(self):
        make_user()
        dup = self.client.post(
            "/api/auth/register/",
            {"name": "Dup", "email": "STUDENT@example.com", "password": PASSWORD},
            format="json",
        )
        self.assertEqual(dup.status_code, 400)
        weak = self.client.post(
            "/api/auth/register/",
            {"name": "Weak", "email": "weak@example.com", "password": "password"},
            format="json",
        )
        self.assertEqual(weak.status_code, 400)

    def test_login_and_me(self):
        user = make_user()
        self.assertIsNone(user.last_login)
        bad = self.client.post(
            "/api/auth/login/",
            {"email": "student@example.com", "password": "wrong"},
            format="json",
        )
        self.assertEqual(bad.status_code, 400)
        res = self.client.post(
            "/api/auth/login/",
            {"email": "student@example.com", "password": PASSWORD},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        me = self.client.get("/api/auth/me/")
        self.assertEqual(me.data["user"]["email"], "student@example.com")
        user.refresh_from_db()
        self.assertIsNotNone(user.last_login)

    def test_inactive_user_cannot_log_in(self):
        user = make_user()
        user.is_active = False
        user.save()
        res = self.client.post(
            "/api/auth/login/",
            {"email": user.email, "password": PASSWORD},
            format="json",
        )
        self.assertEqual(res.status_code, 400)

    def test_me_requires_auth(self):
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)

    def test_refresh_token(self):
        make_user()
        login = self.client.post(
            "/api/auth/login/",
            {"email": "student@example.com", "password": PASSWORD},
            format="json",
        )
        res = self.client.post(
            "/api/auth/token/refresh/",
            {"refresh": login.data["refresh"]},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertIn("access", res.data)


class ProfileTests(APITestCase):
    def setUp(self):
        self.user = make_user()
        self.client.force_authenticate(self.user)

    def test_update_profile_but_not_role_or_email(self):
        res = self.client.patch(
            "/api/auth/me/",
            {
                "name": "Renamed",
                "headline": "Learner",
                "bio": "Hello",
                "notifyMarketing": True,
                "role": "admin",
                "email": "hacker@example.com",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 200, res.data)
        self.user.refresh_from_db()
        self.assertEqual(self.user.display_name, "Renamed")
        self.assertEqual(self.user.headline, "Learner")
        self.assertTrue(self.user.notify_marketing)
        self.assertEqual(self.user.role, "student")
        self.assertEqual(self.user.email, "student@example.com")

    def test_change_password(self):
        wrong = self.client.post(
            "/api/auth/password/change/",
            {"currentPassword": "nope", "newPassword": "An0ther-pass-456"},
            format="json",
        )
        self.assertEqual(wrong.status_code, 400)
        ok = self.client.post(
            "/api/auth/password/change/",
            {"currentPassword": PASSWORD, "newPassword": "An0ther-pass-456"},
            format="json",
        )
        self.assertEqual(ok.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("An0ther-pass-456"))


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class PasswordResetTests(APITestCase):
    def test_full_reset_flow(self):
        user = make_user()
        res = self.client.post(
            "/api/auth/password/reset/",
            {"email": user.email},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        match = re.search(r"uid=([^&\s]+)&token=([^\s]+)", mail.outbox[0].body)
        self.assertIsNotNone(match)
        uid, token = match.groups()

        bad = self.client.post(
            "/api/auth/password/reset/confirm/",
            {"uid": uid, "token": "bad-token", "password": "Fresh-pass-789"},
            format="json",
        )
        self.assertEqual(bad.status_code, 400)

        good = self.client.post(
            "/api/auth/password/reset/confirm/",
            {"uid": uid, "token": token, "password": "Fresh-pass-789"},
            format="json",
        )
        self.assertEqual(good.status_code, 200, good.data)
        user.refresh_from_db()
        self.assertTrue(user.check_password("Fresh-pass-789"))

        # A token is single-use: it stops working once the password changed.
        again = self.client.post(
            "/api/auth/password/reset/confirm/",
            {"uid": uid, "token": token, "password": "Other-pass-000"},
            format="json",
        )
        self.assertEqual(again.status_code, 400)

    def test_unknown_email_still_returns_200_without_sending(self):
        res = self.client.post(
            "/api/auth/password/reset/",
            {"email": "nobody@example.com"},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)


class NotificationTests(APITestCase):
    def test_list_and_mark_read_is_scoped_to_user(self):
        user = make_user()
        other = make_user("other@example.com")
        Notification.objects.create(user=user, message="one")
        Notification.objects.create(user=user, message="two")
        theirs = Notification.objects.create(user=other, message="not yours")

        self.client.force_authenticate(user)
        res = self.client.get("/api/notifications/")
        self.assertEqual(res.data["unreadCount"], 2)
        self.assertEqual(len(res.data["notifications"]), 2)

        self.client.post("/api/notifications/read/", {"ids": [str(theirs.pk)]}, format="json")
        theirs.refresh_from_db()
        self.assertFalse(theirs.is_read)

        self.client.post("/api/notifications/read/", {}, format="json")
        self.assertEqual(self.client.get("/api/notifications/").data["unreadCount"], 0)


class InstructorApplicationTests(APITestCase):
    def setUp(self):
        self.student = make_user()
        self.admin = make_user("admin@example.com", User.Roles.ADMIN, "Admin")

    def test_apply_approve_promotes_user(self):
        self.client.force_authenticate(self.student)
        res = self.client.post(
            "/api/instructor-applications/me/",
            {"expertise": "NLP", "motivation": "I love teaching."},
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.data)
        dup = self.client.post(
            "/api/instructor-applications/me/",
            {"expertise": "NLP"},
            format="json",
        )
        self.assertEqual(dup.status_code, 409)
        self.assertTrue(Notification.objects.filter(user=self.admin).exists())

        application_id = res.data["application"]["id"]
        # Students cannot review applications.
        forbidden = self.client.patch(
            f"/api/admin/instructor-applications/{application_id}/",
            {"status": "approved"},
            format="json",
        )
        self.assertEqual(forbidden.status_code, 403)

        self.client.force_authenticate(self.admin)
        listing = self.client.get("/api/admin/instructor-applications/")
        self.assertEqual(len(listing.data["applications"]), 1)
        ok = self.client.patch(
            f"/api/admin/instructor-applications/{application_id}/",
            {"status": "approved"},
            format="json",
        )
        self.assertEqual(ok.status_code, 200, ok.data)
        self.student.refresh_from_db()
        self.assertEqual(self.student.role, "instructor")
        again = self.client.patch(
            f"/api/admin/instructor-applications/{application_id}/",
            {"status": "rejected"},
            format="json",
        )
        self.assertEqual(again.status_code, 409)

    def test_reject_keeps_student_role(self):
        application = InstructorApplication.objects.create(user=self.student, expertise="CV")
        self.client.force_authenticate(self.admin)
        res = self.client.patch(
            f"/api/admin/instructor-applications/{application.pk}/",
            {"status": "rejected"},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.student.refresh_from_db()
        self.assertEqual(self.student.role, "student")


class AdminUserTests(APITestCase):
    def setUp(self):
        self.student = make_user()
        self.admin = make_user("admin@example.com", User.Roles.ADMIN, "Admin")

    def test_non_admin_is_forbidden(self):
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.get("/api/admin/users/").status_code, 403)
        self.assertEqual(self.client.get("/api/admin/stats/").status_code, 403)

    def test_admin_lists_filters_and_updates_users(self):
        self.client.force_authenticate(self.admin)
        res = self.client.get("/api/admin/users/?q=student")
        self.assertEqual(res.data["total"], 1)

        res = self.client.patch(
            f"/api/admin/users/{self.student.pk}/",
            {"role": "instructor", "isActive": False},
            format="json",
        )
        self.assertEqual(res.status_code, 200, res.data)
        self.student.refresh_from_db()
        self.assertEqual(self.student.role, "instructor")
        self.assertFalse(self.student.is_active)

    def test_admin_cannot_demote_self(self):
        self.client.force_authenticate(self.admin)
        res = self.client.patch(
            f"/api/admin/users/{self.admin.pk}/",
            {"role": "student"},
            format="json",
        )
        self.assertEqual(res.status_code, 400)

    def test_stats_shape(self):
        self.client.force_authenticate(self.admin)
        res = self.client.get("/api/admin/stats/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["totalUsers"], 2)
        self.assertEqual(len(res.data["userGrowth"]), 8)
        self.assertEqual(res.data["userGrowth"][-1]["users"], 2)
