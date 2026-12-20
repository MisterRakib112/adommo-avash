"""Teachers and fees on the public website: the public API, and the admin endpoints that fill it."""
import base64

from accounts.models import TeacherProfile, User
from website.models import FeePlan

from .test_api import ADMIN, KARIM, RAFI, Base

JPEG = b"\xff\xd8\xff\xe0" + b"0" * 100
PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 100
WEBP = b"RIFF\x00\x00\x00\x00WEBPVP8 " + b"0" * 100


def b64(data):
    return base64.b64encode(data).decode()


class WebsiteTests(Base):
    def setUp(self):
        self.karim = User.objects.get(phone=KARIM[0])
        self.other = User.objects.filter(role="teacher").exclude(id=self.karim.id).first()

    def show(self, user, **fields):
        TeacherProfile.objects.filter(user=user).update(show_on_website=True, **fields)

    def public(self):
        self.client.credentials()  # logged out
        res = self.client.get("/api/public/teachers/")
        self.assertEqual(res.status_code, 200, res.content)
        return res

    # ---- public list ----
    def test_everyone_is_hidden_until_turned_on(self):
        self.assertEqual(self.public().json(), [])

    def test_list_shows_only_active_teachers_turned_on(self):
        self.show(self.karim)
        self.show(self.other)
        self.other.is_active = False
        self.other.save()
        self.assertEqual([t["id"] for t in self.public().json()], [self.karim.id])

    def test_list_order_is_display_order_then_name(self):
        a, b, c = User.objects.filter(role="teacher").order_by("name")[:3]
        self.show(a, display_order=2)
        self.show(b, display_order=1)
        self.show(c, display_order=1)
        self.assertEqual([t["id"] for t in self.public().json()], [b.id, c.id, a.id])

    def test_list_has_only_public_fields(self):
        for teacher in User.objects.filter(role="teacher"):
            self.show(teacher, bio="Hello")
        res = self.public()
        self.assertEqual(set(res.json()[0]), {"id", "name", "subjects", "designation", "education", "experienceYears", "bio", "photoUrl"})
        self.assertNotIn("phone", res.content.decode().lower())
        for teacher in User.objects.filter(role="teacher"):
            self.assertNotIn(teacher.phone, res.content.decode())
        self.assertEqual(res["Cache-Control"], "public, max-age=60")

    def test_list_works_with_an_expired_login(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer expired")
        self.assertEqual(self.client.get("/api/public/teachers/").status_code, 200)

    # ---- photo ----
    def test_photo_upload_is_served_and_removed(self):
        self.login(ADMIN)
        self.show(self.karim)
        admin_url = f"/api/teachers/{self.karim.id}/photo/"
        for data, kind in [(JPEG, "image/jpeg"), (PNG, "image/png"), (WEBP, "image/webp")]:
            res = self.client.put(admin_url, {"image": b64(data)}, format="json")
            self.assertEqual(res.status_code, 200, res.content)
            photo = self.client.get(self.client.get("/api/public/teachers/").json()[0]["photoUrl"], HTTP_ACCEPT="image/*")
            self.assertEqual((photo.status_code, photo["Content-Type"], photo.content), (200, kind, data))
            self.assertEqual(photo["Cache-Control"], "public, max-age=31536000, immutable")
        self.assertEqual(self.client.get(admin_url).json()["image"], f"data:image/webp;base64,{b64(WEBP)}")

        res = self.client.delete(admin_url)
        self.assertEqual((res.status_code, res.json()["photoVersion"]), (200, None))
        self.assertIsNone(self.client.get("/api/public/teachers/").json()[0]["photoUrl"])
        self.assertEqual(self.client.get(f"/api/public/teachers/{self.karim.id}/photo/").status_code, 404)

    def test_photo_is_404_when_hidden_inactive_or_missing(self):
        url = f"/api/public/teachers/{self.karim.id}/photo/"
        self.show(self.karim)
        self.assertEqual(self.client.get(url).status_code, 404)  # no photo
        self.login(ADMIN)
        self.client.put(f"/api/teachers/{self.karim.id}/photo/", {"image": b64(JPEG)}, format="json")
        self.client.credentials()
        self.assertEqual(self.client.get(url).status_code, 200)
        TeacherProfile.objects.filter(user=self.karim).update(show_on_website=False)
        self.assertEqual(self.client.get(url).status_code, 404)  # hidden
        self.show(self.karim)
        User.objects.filter(id=self.karim.id).update(is_active=False)
        self.assertEqual(self.client.get(url).status_code, 404)  # inactive

    def test_bad_photos_are_rejected(self):
        self.login(ADMIN)
        url = f"/api/teachers/{self.karim.id}/photo/"
        limit = 300 * 1024
        bad = {
            "gif": b64(b"GIF89a" + b"0" * 100),
            "html": b64(b"<script>alert(1)</script>"),
            "not base64": "***",
            "one byte over": b64(JPEG[:4] + b"0" * (limit - 3)),
            "far over": b64(JPEG[:4] + b"0" * limit * 2),
            "empty": "",
        }
        for name, image in bad.items():
            with self.subTest(name):
                res = self.client.put(url, {"image": image}, format="json")
                self.assertEqual(res.status_code, 400)
                self.assertIn("image", res.json())
        self.assertIsNone(TeacherProfile.objects.get(user=self.karim).photo)
        exact = self.client.put(url, {"image": b64(JPEG[:4] + b"0" * (limit - 4))}, format="json")
        self.assertEqual(exact.status_code, 200)  # exactly 300 KB is fine

    def test_lists_do_not_load_photo_bytes(self):
        self.assertIn("photo", User.objects.get(id=self.karim.id).teacher_profile.get_deferred_fields())
        self.assertIn("photo", User.objects.prefetch_related("teacher_profile").get(id=self.karim.id).teacher_profile.get_deferred_fields())

    # ---- admin editing ----
    def test_admin_edits_profile_without_touching_the_rest(self):
        self.login(ADMIN)
        url = f"/api/teachers/{self.karim.id}/"
        before = self.client.get(url).json()
        new = {"designation": "Senior Physics Teacher", "education": "BSc in Physics", "experienceYears": 8, "bio": "Hi", "showOnWebsite": True, "displayOrder": 3}
        res = self.client.patch(url, new, format="json")
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(res.json(), {**before, **new})
        self.assertEqual(self.client.get(url).json(), {**before, **new})
        self.assertEqual(self.client.patch(url, {"bio": "x" * 221}, format="json").status_code, 400)
        # the old Teachers page form still saves, and leaves the website profile alone
        res = self.client.patch(url, {"name": "Karim Sir", "subjects": before["subjects"][:1]}, format="json")
        self.assertEqual(res.json()["subjects"], before["subjects"][:1])
        self.assertEqual(res.json()["bio"], "Hi")

    def test_reorder(self):
        self.login(ADMIN)
        ids = list(User.objects.filter(role="teacher").order_by("-name").values_list("id", flat=True))
        TeacherProfile.objects.update(show_on_website=True)
        self.assertEqual(self.client.post("/api/teachers/reorder/", {"ids": ids}, format="json").status_code, 200)
        self.assertEqual([t["id"] for t in self.public().json()], ids)
        self.login(ADMIN)
        student = User.objects.get(phone=RAFI[0]).id
        for wrong in ([student], [ids[0], ids[0]], [999999], [], "x"):
            self.assertEqual(self.client.post("/api/teachers/reorder/", {"ids": wrong}, format="json").status_code, 400, wrong)

    def test_new_teacher_goes_last(self):
        self.login(ADMIN)
        ids = list(User.objects.filter(role="teacher").values_list("id", flat=True))
        self.client.post("/api/teachers/reorder/", {"ids": ids}, format="json")
        new = {"name": "Aaa First By Name", "phone": "01799999901", "password": "Test12345x", "subjects": []}
        res = self.client.post("/api/teachers/", new, format="json")
        self.assertEqual((res.status_code, res.json()["displayOrder"]), (201, len(ids) + 1))

    def test_only_admin_can_edit(self):
        base = f"/api/teachers/{self.karim.id}/"
        calls = [
            lambda: self.client.patch(base, {"showOnWebsite": True}, format="json"),
            lambda: self.client.get(f"{base}photo/"),
            lambda: self.client.put(f"{base}photo/", {"image": b64(JPEG)}, format="json"),
            lambda: self.client.delete(f"{base}photo/"),
            lambda: self.client.post("/api/teachers/reorder/", {"ids": [self.karim.id]}, format="json"),
        ]
        self.assertEqual([c().status_code for c in calls], [401] * 5)
        for who in (KARIM, RAFI):  # a teacher cannot even edit their own
            self.login(who)
            self.assertEqual([c().status_code for c in calls], [403] * 5)
        self.assertFalse(TeacherProfile.objects.get(user=self.karim).show_on_website)


class FeeTests(Base):
    PLAN = {"title": "Test course", "kind": "course", "level": "hsc", "mode": "offline", "price": 100, "priceUnit": "per_month"}

    def add(self, **fields):
        res = self.client.post("/api/fees/", {**self.PLAN, **fields}, format="json")
        self.assertEqual(res.status_code, 201, res.content)
        return res.json()

    def public(self):
        self.client.credentials()  # logged out
        res = self.client.get("/api/public/fees/")
        self.assertEqual(res.status_code, 200, res.content)
        return res

    def test_demo_data_has_no_prices(self):
        self.assertEqual(self.public().json(), [])

    def test_public_list_hides_plans_turned_off(self):
        self.login(ADMIN)
        shown = self.add(features=["Live classes", "  ", " Notes "])
        self.add(title="Hidden", isVisible=False)
        res = self.public()
        self.assertEqual([p["id"] for p in res.json()], [shown["id"]])
        self.assertEqual(set(res.json()[0]), {"id", "title", "kind", "level", "mode", "price", "regularPrice", "priceUnit",
                                              "duration", "description", "features", "isPopular"})
        self.assertEqual(res.json()[0]["features"], ["Live classes", "Notes"])
        self.assertEqual(res["Cache-Control"], "public, max-age=60")

    def test_regular_price_is_public_only_when_higher(self):
        self.login(ADMIN)
        for regular in (99, 100, 101, None):
            self.assertEqual(self.add(regularPrice=regular)["regularPrice"], regular)  # all allowed for the admin
        self.assertEqual([p["regularPrice"] for p in self.public().json()], [None, None, 101, None])

    def test_validation_in_plain_english(self):
        self.login(ADMIN)
        whole = "Price must be a whole number of taka."
        bad = [
            ("price", -5, "Price must be at least 1 taka."), ("price", 0, "Price must be at least 1 taka."),
            ("price", 1_000_001, "Price cannot be more than 10,00,000 taka."), ("price", "12.5", whole), ("price", "abc", whole),
            ("price", None, "Enter the price."), ("regularPrice", "x", "Regular price must be a whole number of taka."),
            ("title", " ", "Enter a name."), ("level", "", "Please choose one."), ("mode", "zoom", "Please choose one."),
            ("features", ["a"] * 7, "You can add up to 6 lines."), ("features", ["a" * 81], "Each line can have up to 80 letters."),
            ("features", "text", "What's included must be a list of short lines."), ("features", [1], "What's included must be a list of short lines."),
        ]
        for field, value, message in bad:
            with self.subTest(field=field, value=value):
                res = self.client.post("/api/fees/", {**self.PLAN, field: value}, format="json")
                self.assertEqual((res.status_code, res.json()), (400, {field: [message]}))
        self.assertEqual(FeePlan.objects.count(), 0)
        self.add(price=1_000_000, features=["a" * 80] * 6)  # exactly at the limits is fine

    def test_edit_reorder_duplicate_delete(self):
        self.login(ADMIN)
        a, b, c = self.add(title="A"), self.add(title="B" * 80, isPopular=True, features=["x"]), self.add(title="C")
        self.assertEqual([p["displayOrder"] for p in (a, b, c)], [1, 2, 3])
        res = self.client.patch(f"/api/fees/{a['id']}/", {"isPopular": True}, format="json")
        self.assertEqual({**res.json(), "updatedAt": 0}, {**a, "isPopular": True, "updatedAt": 0})

        self.assertEqual(self.client.post("/api/fees/reorder/", {"ids": [c["id"], a["id"], b["id"]]}, format="json").status_code, 200)
        copy = self.client.post(f"/api/fees/{b['id']}/duplicate/")
        self.assertEqual(copy.status_code, 201, copy.content)
        self.assertEqual({**copy.json(), "updatedAt": 0}, {**b, "id": copy.json()["id"], "title": "B" * 73 + " (copy)", "isVisible": False, "displayOrder": 4, "updatedAt": 0})
        self.assertEqual([p["id"] for p in self.client.get("/api/fees/").json()], [c["id"], a["id"], b["id"], copy.json()["id"]])
        for wrong in ([a["id"], a["id"]], [999999], [], "x"):
            self.assertEqual(self.client.post("/api/fees/reorder/", {"ids": wrong}, format="json").status_code, 400, wrong)

        self.assertEqual(self.client.delete(f"/api/fees/{c['id']}/").status_code, 204)
        self.assertEqual([p["id"] for p in self.public().json()], [a["id"], b["id"]])

    def test_only_admin_can_see_or_change(self):
        self.login(ADMIN)
        url = f"/api/fees/{self.add()['id']}/"
        calls = [
            lambda: self.client.get("/api/fees/"),
            lambda: self.client.post("/api/fees/", self.PLAN, format="json"),
            lambda: self.client.patch(url, {"price": 1}, format="json"),
            lambda: self.client.delete(url),
            lambda: self.client.post(f"{url}duplicate/"),
            lambda: self.client.post("/api/fees/reorder/", {"ids": [1]}, format="json"),
        ]
        self.client.credentials()
        self.assertEqual([c().status_code for c in calls], [401] * 6)
        for who in (KARIM, RAFI):
            self.login(who)
            self.assertEqual([c().status_code for c in calls], [403] * 6)
        self.assertEqual(FeePlan.objects.get().price, 100)
