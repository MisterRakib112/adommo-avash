"""Creative questions (CQ): the rules of the bank, and what students see."""
from academics.models import Subject
from accounts.models import User
from questions.models import Question

from .test_api import ADMIN, KARIM, RAFI, Base, mcq


def cq(parts=4, **change):
    data = mcq(type="cq", text="A car starts from rest.",
               parts=[{"label": x, "text": f"Part {x}", "answer": f"Answer {x}"} for x in "abcd"[:parts]])
    del data["options"]
    data.update(change)
    return data


class CqBankTests(Base):
    def post(self, data, status=201):
        res = self.client.post("/api/questions/", data, format="json")
        self.assertEqual(res.status_code, status, res.content)
        return res.json()

    def test_the_server_sets_the_marks(self):
        self.login(KARIM)
        made = self.post(cq())
        self.assertEqual([(p["label"], p["marks"], p["answer"]) for p in made["parts"]],
                         [("a", 1, "Answer a"), ("b", 2, "Answer b"), ("c", 3, "Answer c"), ("d", 4, "Answer d")])
        self.assertEqual(made["options"], [])
        self.assertEqual([p["marks"] for p in self.post(cq(3))["parts"]], [2, 4, 4])
        cheat = cq()
        cheat["parts"][0]["marks"] = 10
        self.assertEqual(self.post(cheat)["parts"][0]["marks"], 1)

    def test_rules(self):
        self.login(KARIM)
        self.assertIn("parts", self.post(cq(2), 400))
        self.assertIn("parts", self.post({**cq(), "parts": []}, 400))
        self.assertIn("parts", self.post(mcq(type="cq"), 400))  # options do not count as parts
        mixed = cq()
        mixed["parts"].reverse()
        self.assertIn("parts", self.post(mixed, 400))
        blank = cq()
        blank["parts"][1]["text"] = " "
        self.assertIn("parts", self.post(blank, 400))
        no_answer = cq()
        no_answer["parts"][1]["answer"] = ""
        self.post(no_answer)
        self.assertIn("options", self.post({k: v for k, v in mcq().items() if k != "options"}, 400))
        self.assertEqual(self.post(mcq(parts=cq()["parts"]))["parts"], [])

    def test_edit(self):
        self.login(KARIM)
        url = f"/api/questions/{self.post(cq())['id']}/"
        self.assertEqual(self.client.put(url, cq(3), format="json").json()["parts"][2]["marks"], 4)
        self.assertEqual(len(self.client.patch(url, {"chapter": "Force"}, format="json").json()["parts"]), 3)
        self.assertIn("type", self.client.put(url, mcq(), format="json").json())
        self.assertEqual(self.client.delete(url).status_code, 204)

    def test_not_in_an_online_exam(self):
        self.login(ADMIN)
        batches, _, _ = self.ids()
        res = self.client.post("/api/exams/", {
            "title": "With a CQ", "kind": "daily", "version": "en", "level": "ssc", "subject": "Physics",
            "batches": [batches["SSC 26 - English Version"]], "startAt": "2030-01-01T10:00:00Z", "durationMinutes": 20,
            "questionIds": [self.post(cq())["id"]]}, format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("questionIds", res.json())


class StudentCqTests(Base):
    def setUp(self):
        super().setUp()
        self.login(ADMIN)
        for change in ({}, {"chapter": "Force"}, {"version": "bn"}, {"level": "hsc"}):
            self.assertEqual(self.client.post("/api/questions/", cq(**change), format="json").status_code, 201)
        self.physics = Subject.objects.get(name="Physics")
        self.client.force_authenticate(User.objects.get(phone="01700000009"))  # SSC, English version

    def test_only_the_level_and_version_of_the_student(self):
        menu = self.client.get("/api/student/cq/").json()
        self.assertEqual({s["name"]: s["chapters"] for s in menu["subjects"]}["Physics"],
                         [{"name": "Force", "questionCount": 1}, {"name": "Motion", "questionCount": 1}])
        data = self.client.get("/api/student/cq/questions/", {"subject": self.physics.id, "chapter": "Motion"}).json()
        self.assertEqual(data["count"], 1)
        self.assertEqual([p["marks"] for p in data["questions"][0]["parts"]], [1, 2, 3, 4])
        self.assertEqual(Question.objects.filter(type="cq", chapter="Motion").count(), 3)

    def test_bad_requests_and_access(self):
        for query in ({}, {"subject": "x", "chapter": "Motion"}, {"subject": self.physics.id}):
            self.assertEqual(self.client.get("/api/student/cq/questions/", query).status_code, 400)
        self.client.force_authenticate(User.objects.create_user(phone="01811111111", password="secret1", name="New"))
        self.assertFalse(self.client.get("/api/student/cq/").json()["isOpen"])
        self.client.force_authenticate(None)
        self.login(KARIM)
        self.assertEqual(self.client.get("/api/student/cq/").status_code, 403)
        self.login(RAFI)
        self.assertEqual(self.client.get("/api/student/cq/").status_code, 200)
