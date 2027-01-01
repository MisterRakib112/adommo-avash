"""Limits on wrong passwords and sign-ups, and logging out after a password change."""
import time
from unittest.mock import patch

from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APIClient

from accounts.login_limit import WINDOW
from accounts.models import User

from .test_api import ADMIN, KARIM, PLAIN_STATIC, RAFI, Base


class LoginBase(Base):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)

    def try_login(self, who, password=None, ip="1.1.1.1"):
        return self.client.post("/api/auth/login/", {"phone": who[0], "password": password or who[1]}, format="json",
                                headers={"CF-Connecting-IP": ip})

    def fail(self, who, times, ip="1.1.1.1"):
        # The real password check is slow on purpose, and it does not matter here
        with patch("django.contrib.auth.backends.ModelBackend.authenticate", return_value=None):
            return [self.try_login(who, "wrong", ip).status_code for _ in range(times)]


class LoginLimitTests(LoginBase):
    def test_ten_wrong_passwords_then_wait(self):
        self.assertEqual(self.fail(ADMIN, 11), [401] * 10 + [429])
        res = self.try_login(ADMIN)  # the right password does not help now
        self.assertEqual(res.status_code, 429)
        self.assertIn("Wait 15 minutes", res.json()["detail"])

    def test_others_can_still_log_in(self):
        self.fail(ADMIN, 11)
        self.assertEqual(self.try_login(KARIM).status_code, 200)  # same wifi
        self.assertEqual(self.try_login(ADMIN, ip="2.2.2.2").status_code, 200)  # same phone number, another place

    def test_open_again_after_the_wait(self):
        self.fail(ADMIN, 10)
        now = time.time()
        for seconds, status in ((WINDOW - 60, 429), (WINDOW + 60, 200)):
            with patch("time.time", return_value=now + seconds):
                self.assertEqual(self.try_login(ADMIN).status_code, status)

    def test_right_passwords_are_not_counted(self):
        self.assertEqual({self.try_login(RAFI).status_code for _ in range(12)}, {200})

    def test_guessing_from_many_places(self):
        codes = [self.fail(ADMIN, 1, ip=f"3.3.3.{i}")[0] for i in range(51)]
        self.assertEqual(codes, [401] * 50 + [429])

    def test_guessing_many_phone_numbers(self):
        codes = [self.fail((f"018{i:08d}",), 1)[0] for i in range(101)]
        self.assertEqual(codes, [401] * 100 + [429])

    @override_settings(STORAGES=PLAIN_STATIC)
    def test_django_admin_site_too(self):
        def enter(password):
            return self.client.post("/django-admin/login/", {"username": ADMIN[0], "password": password}).status_code

        with patch("django.contrib.auth.backends.ModelBackend.authenticate", return_value=None):
            for _ in range(10):
                enter("wrong")
        self.assertEqual(enter(ADMIN[1]), 200)  # the form again
        cache.clear()
        self.assertEqual(enter(ADMIN[1]), 302)

    @override_settings(STORAGES=PLAIN_STATIC)
    def test_nobody_can_lock_out_someone_else(self):
        with patch("django.contrib.auth.backends.ModelBackend.authenticate", return_value=None):
            for _ in range(60):
                self.client.post("/django-admin/login/", {"username": ADMIN[0], "password": "wrong"}, headers={"CF-Connecting-IP": "1.1.1.1"})
        self.assertEqual(self.try_login(ADMIN).status_code, 429)
        self.assertEqual(self.try_login(ADMIN, ip="2.2.2.2").status_code, 200)

    def test_sign_ups(self):
        for _ in range(100):  # wrong ones count too: they can be used to find out who has an account
            self.assertEqual(self.client.post("/api/auth/register/", {}, format="json").status_code, 400)
        res = self.client.post("/api/auth/register/", {}, format="json")
        self.assertEqual(res.status_code, 429)
        self.assertIn("Too many sign-ups", res.json()["detail"])


class NewPasswordTests(LoginBase):
    def test_new_password_logs_out_old_devices(self):
        phone = APIClient()
        tokens = self.try_login(RAFI).json()
        phone.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
        self.assertEqual(phone.get("/api/auth/me/").status_code, 200)

        self.login(ADMIN)
        rafi = f"/api/students/{User.objects.get(phone=RAFI[0]).id}/"
        self.client.patch(rafi, {"name": "Rafi"}, format="json")
        self.assertEqual(phone.get("/api/auth/me/").status_code, 200)  # any other change keeps the login
        self.client.patch(rafi, {"password": "river-boat-9"}, format="json")

        self.assertEqual(phone.get("/api/auth/me/").status_code, 401)
        phone.credentials()
        access = phone.post("/api/auth/refresh/", {"refresh": tokens["refresh"]}, format="json").json().get("access")
        phone.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        self.assertEqual(phone.get("/api/auth/me/").status_code, 401)
        self.login((RAFI[0], "river-boat-9"))

    def test_new_student_stays_logged_in(self):
        batch = self.client.get("/api/batches/").json()[0]["id"]
        res = self.client.post("/api/auth/register/", {"name": "New", "phone": "01811111111", "password": "mango-tree-7", "batch": batch}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.json()['access']}")
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 200)
