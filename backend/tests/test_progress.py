"""Student progress: overview, goals, activity, streaks. The clock is fixed, never the real one."""
from datetime import date, datetime, timedelta
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.core.management import CommandError, call_command
from django.db import connection
from django.test.utils import CaptureQueriesContext

from academics.models import Batch, Subject
from accounts.models import User
from exams.models import Exam
from progress.models import DailyActivity, StudentGoal
from progress.services import record_activity, streak
from routine.models import RoutinePublication

from .test_api import ADMIN, KARIM, RAFI, Base

SAT, SUN, MON, TUE, WED, THU, FRI = (date(2026, 12, 12) + timedelta(days=i) for i in range(7))


def dhaka(day, clock="12:00"):
    return datetime.combine(day, datetime.strptime(clock, "%H:%M").time(), ZoneInfo("Asia/Dhaka"))


class ProgressBase(Base):
    def setUp(self):
        self.rafi = User.objects.get(phone=RAFI[0])
        self.other = User.objects.filter(role="student").exclude(id=self.rafi.id).first()
        self.at(TUE)

    def at(self, day, clock="12:00"):
        if hasattr(self, "clock"):
            self.clock.stop()
        self.clock = patch("django.utils.timezone.now", return_value=dhaka(day, clock))
        self.clock.start()

    def tearDown(self):
        self.clock.stop()

    def met(self, *days, student=None):
        for day in days:
            DailyActivity.objects.create(student=student or self.rafi, date=day, questions_answered=20, goal_met=True)

    def get(self, path="overview/", status=200):
        res = self.client.get(f"/api/student/{path}")
        self.assertEqual(res.status_code, status, res.content)
        return res.json()


class AccessTests(ProgressBase):
    def test_students_only(self):
        for path in ("overview/", "activity/", "goals/", "heartbeat/", "focus/", "focus/log/", "badges/"):
            self.client.credentials()
            self.get(path, 401)
            for who in (ADMIN, KARIM):
                self.login(who)
                self.get(path, 403)

    def test_no_other_students_data(self):
        self.met(MON, TUE, student=self.other)
        StudentGoal.objects.create(student=self.other, daily_questions=99)
        self.login(RAFI)
        data = self.get()
        self.assertEqual(data["name"], "Rafi Ahmed")
        self.assertEqual(data["today"]["questionsAnswered"], 0)
        self.assertEqual(data["today"]["goals"]["dailyQuestions"], 20)
        self.assertEqual(data["streak"], {"current": 0, "best": 0})
        self.assertFalse(any(d["level"] for d in data["heatmap"]))
        self.assertFalse(any(d["questionsAnswered"] for d in self.get("activity/?days=30")))

    def test_student_without_profile(self):
        self.client.force_authenticate(User.objects.create_user(phone="01811111111", password="secret1", name="New"))
        data = self.get()
        self.assertIsNone(data["batchName"])
        self.assertIsNone(data["nextClass"])
        self.assertEqual(data["upcomingExams"], [])

    def test_same_number_of_queries_with_more_data(self):
        self.client.force_authenticate(self.rafi)
        self.get()  # the test keeps one user object, which remembers its profile after this
        with CaptureQueriesContext(connection) as empty:
            self.get()
        self.met(SAT, SUN, MON, TUE)
        with CaptureQueriesContext(connection) as full:
            self.get()
        self.assertEqual(len(empty), len(full))


class StreakTests(ProgressBase):
    def test_friday_does_not_break_it(self):
        self.met(WED, THU)
        self.at(FRI)
        self.assertEqual(streak(self.rafi)["current"], 2)
        next_sat = FRI + timedelta(days=1)
        self.at(next_sat)
        self.assertEqual(streak(self.rafi)["current"], 2)  # Saturday is not over yet
        self.met(next_sat)
        self.assertEqual(streak(self.rafi), {"current": 3, "best": 3})

    def test_friday_does_not_add_to_it(self):
        self.met(THU, FRI)
        self.at(FRI)
        self.assertEqual(streak(self.rafi)["current"], 1)

    def test_missed_day_breaks_it(self):
        self.met(SAT, SUN, MON, WED)
        self.at(WED)
        self.assertEqual(streak(self.rafi), {"current": 1, "best": 3})
        self.at(FRI)  # Thursday was missed
        self.assertEqual(streak(self.rafi), {"current": 0, "best": 3})


class OverviewTests(ProgressBase):
    def test_week_statuses(self):
        self.met(SAT)
        DailyActivity.objects.create(student=self.rafi, date=SUN, questions_answered=3)
        self.login(RAFI)
        week = self.get()["week"]
        self.assertEqual([d["status"] for d in week], ["met", "partial", "none", "none", "future", "future", "off"])
        self.assertEqual((week[0]["date"], week[6]["date"]), (SAT.isoformat(), FRI.isoformat()))

    def test_heatmap_levels(self):
        for day, minutes in ((SAT, 1), (SUN, 20), (MON, 59), (TUE, 300)):
            DailyActivity.objects.create(student=self.rafi, date=day, active_seconds=minutes * 60)
        self.login(RAFI)
        cells = self.get()["heatmap"]
        self.assertEqual([c["level"] for c in cells[-5:]], [0, 1, 2, 3, 4])
        self.assertEqual(len(cells), 11 * 7 + 4)
        self.assertEqual(cells[-1], {"date": TUE.isoformat(), "minutes": 300, "level": 4})

    def test_next_class(self):
        batch = self.rafi.student_profile.batch_id
        base = {"teacher_name": "Mr. Karim", "room_name": "Room 101", "teacher": 1, "room": 1, "subject": 1}
        RoutinePublication.objects.all().delete()  # the demo routine carries the real date, so it would win
        RoutinePublication.objects.create(sessions=[
            {**base, "id": 2, "day": "tue", "start_time": "11:00", "end_time": "12:00", "batch": batch, "subject_name": "ICT"},
            {**base, "id": 1, "day": "tue", "start_time": "09:00", "end_time": "10:00", "batch": batch, "subject_name": "Physics"},
            {**base, "id": 3, "day": "tue", "start_time": "09:30", "end_time": "23:00", "batch": batch + 1, "subject_name": "Other batch"},
            {**base, "id": 4, "day": "wed", "start_time": "09:00", "end_time": "10:00", "batch": batch, "subject_name": "English"},
        ])
        self.client.force_authenticate(self.rafi)
        expected = [("08:00", "Physics", False), ("09:00", "Physics", True), ("09:59", "Physics", True),
                    ("10:00", "ICT", False), ("11:30", "ICT", True)]
        for clock, subject, live in expected:
            self.at(TUE, clock)
            found = self.get()["nextClass"]
            self.assertEqual((found["subject"], found["isLive"]), (subject, live), clock)
        self.at(TUE, "12:00")
        self.assertIsNone(self.get()["nextClass"])
        self.at(FRI, "09:00")
        self.assertIsNone(self.get()["nextClass"])

    def test_upcoming_exams(self):
        mine, other = self.rafi.student_profile.batch, Batch.objects.get(name="SSC 26 - Section A")

        def exam(title, day, batch=mine, status="published"):
            e = Exam.objects.create(title=title, version="bn", level="hsc", subject=Subject.objects.first(),
                                    start_at=dhaka(day), duration_minutes=30, status=status)
            e.batches.add(batch)

        exam("Third", FRI)
        exam("First", WED)
        exam("Second", THU)
        exam("Fourth", FRI + timedelta(days=1))
        exam("Started", MON)
        exam("Draft", WED, status="draft")
        exam("Other batch", WED, batch=other)
        self.login(RAFI)
        self.assertEqual([e["title"] for e in self.get()["upcomingExams"]], ["First", "Second", "Third"])


class RecordTests(ProgressBase):
    def today(self):
        return DailyActivity.objects.get(student=self.rafi, date=TUE)

    def test_adds_up_and_meets_the_question_goal(self):
        record_activity(self.rafi, questions_answered=12, questions_correct=9, practice_seconds=300)
        self.assertFalse(self.today().goal_met)
        record_activity(self.rafi, questions_answered=8, questions_correct=4)
        day = self.today()
        self.assertEqual((day.questions_answered, day.questions_correct, day.practice_seconds), (20, 13, 300))
        self.assertTrue(day.goal_met)

    def test_study_time_is_not_counted_twice(self):
        record_activity(self.rafi, active_seconds=40 * 60, practice_seconds=30 * 60)
        self.assertEqual(self.today().study_minutes, 40)
        self.assertFalse(self.today().goal_met)
        record_activity(self.rafi, focus_seconds=20 * 60)
        self.assertEqual(self.today().study_minutes, 60)
        self.assertTrue(self.today().goal_met)

    def test_uses_the_dhaka_date(self):
        self.at(TUE, "00:30")  # still Monday in UTC
        record_activity(self.rafi, questions_answered=1)
        self.assertEqual(self.today().questions_answered, 1)


class GoalAndActivityTests(ProgressBase):
    def put(self, **data):
        return self.client.put("/api/student/goals/", data, format="json")

    def test_goal_limits(self):
        self.login(RAFI)
        limits = {"dailyQuestions": (5, 200), "dailyStudyMinutes": (10, 600), "dailyVideoMinutes": (5, 300)}
        for field, (low, high) in limits.items():
            for value, status in ((low, 200), (high, 200), (low - 1, 400), (high + 1, 400), ("abc", 400)):
                self.assertEqual(self.put(**{field: value}).status_code, status, (field, value))
        self.assertEqual(self.get("goals/"), {"dailyQuestions": 200, "dailyStudyMinutes": 600, "dailyVideoMinutes": 300})

    def test_new_goal_counts_for_today_only(self):
        for day in (MON, TUE):
            DailyActivity.objects.create(student=self.rafi, date=day, questions_answered=10)
        self.login(RAFI)
        self.put(dailyQuestions=10)
        self.assertEqual([d["status"] for d in self.get()["week"]][2:4], ["partial", "met"])

    def test_activity_has_every_day(self):
        self.met(MON)
        self.login(RAFI)
        rows = self.get("activity/?days=7")
        self.assertEqual([r["questionsAnswered"] for r in rows], [0, 0, 0, 0, 0, 20, 0])
        self.assertEqual(rows[-1]["date"], TUE.isoformat())
        self.assertEqual(len(self.get("activity/?days=30")), 30)
        self.get("activity/?days=9999", 400)


class StudyTimeTests(ProgressBase):
    def setUp(self):
        super().setUp()
        self.login(RAFI)  # on Tuesday at 12:00

    def beat(self, seconds=30):
        res = self.client.post("/api/student/heartbeat/", {"seconds": seconds}, format="json")
        self.assertEqual(res.status_code, 200, res.content)
        return res.json()

    def focus(self, method="get", path="", status=200, **data):
        res = getattr(self.client, method)(f"/api/student/focus/{path}", data or None, format="json")
        self.assertEqual(res.status_code, status, res.content)
        return res.json()

    def row(self, day=TUE):
        return DailyActivity.objects.get(student=self.rafi, date=day)

    def test_heartbeat_limits(self):
        self.beat(9999)
        self.assertEqual(self.row().active_seconds, 60)  # at most 60 each time
        self.beat(30)
        self.assertEqual(self.row().active_seconds, 60)  # no time has passed: a second tab or a repeat
        self.at(TUE, "12:01")
        self.assertEqual(self.beat(30), {"date": TUE.isoformat(), "studyMinutes": 1, "goalMet": False})
        self.assertEqual(self.row().active_seconds, 90)
        for bad in (0, -5, "abc"):
            self.assertEqual(self.client.post("/api/student/heartbeat/", {"seconds": bad}, format="json").status_code, 400)

    def test_day_limit(self):
        DailyActivity.objects.create(student=self.rafi, date=TUE, active_seconds=11 * 3600, focus_seconds=3600 - 20)
        self.beat(60)
        self.assertEqual(self.row().active_seconds, 11 * 3600 + 20)

    def test_focus_timer_counts_once(self):
        self.assertIsNone(self.focus()["timer"])
        self.focus("post", minutes=25)
        self.at(TUE, "12:05")
        self.assertEqual(self.focus("post", minutes=60)["timer"]["minutes"], 25)  # the running one stays
        self.at(TUE, "13:30")
        done = self.focus("post", "log/")
        self.assertEqual((done["loggedMinutes"], done["focusMinutesToday"], done["timer"]), (25, 25, None))
        self.assertEqual(self.focus("post", "log/")["loggedMinutes"], 0)
        self.assertEqual(self.row().focus_seconds, 25 * 60)

    def test_site_time_during_the_timer_is_not_counted_twice(self):
        self.focus("post", minutes=15)
        self.at(TUE, "12:01")
        self.beat(60)  # inside the timer
        self.at(TUE, "12:20")
        self.beat(60)  # after it ended
        self.focus("post", "log/")
        day = self.row()
        self.assertEqual((day.active_seconds, day.focus_seconds, day.study_minutes), (120, 14 * 60, 16))

    def test_stopping_early_and_throwing_away(self):
        self.focus("post", minutes=45)
        self.at(TUE, "12:10")
        self.assertEqual(self.focus("post", "log/")["loggedMinutes"], 10)
        self.focus("post", minutes=45)
        self.at(TUE, "12:30")
        self.assertIsNone(self.focus("delete")["timer"])
        self.assertEqual(self.row().focus_seconds, 600)

    def test_focus_counts_for_the_day_it_started(self):
        self.at(TUE, "23:50")
        self.focus("post", minutes=60)
        self.at(WED, "01:00")
        self.assertEqual(self.focus("post", "log/")["focusMinutesToday"], 0)
        self.assertTrue(self.row().goal_met)

    def test_forgotten_timer(self):
        self.focus("post", minutes=25)
        self.at(WED, "00:01")
        self.assertIsNone(self.focus()["timer"])
        self.assertEqual(self.focus("post", "log/")["loggedMinutes"], 0)
        self.assertEqual(self.focus("post", minutes=15)["timer"]["minutes"], 15)

    def test_timer_length(self):
        for minutes in (4, 121, "abc"):
            self.focus("post", status=400, minutes=minutes)
        self.focus("post", status=400)

    def test_focus_minutes_in_the_activity(self):
        DailyActivity.objects.create(student=self.rafi, date=TUE, active_seconds=600, focus_seconds=900)
        row = self.get("activity/?days=7")[-1]
        self.assertEqual((row["studyMinutes"], row["focusMinutes"]), (25, 15))


class CatchUpAndBadgeTests(ProgressBase):
    def setUp(self):
        super().setUp()
        self.login(RAFI)

    def studied(self, day, **data):
        DailyActivity.objects.create(student=self.rafi, date=day, **(data or {"questions_answered": 1}))

    def test_catch_up(self):
        self.assertIsNone(self.get()["catchUp"])  # new students have nothing to catch up on
        self.studied(SUN)
        self.assertEqual(self.get()["catchUp"], {"lastStudied": SUN.isoformat()})
        self.studied(MON, active_seconds=120)  # only opened the site
        self.assertEqual(self.get()["catchUp"], {"lastStudied": SUN.isoformat()})
        self.studied(TUE)  # back today
        self.assertIsNone(self.get()["catchUp"])

    def test_no_catch_up_over_a_friday(self):
        self.studied(THU)
        self.at(FRI)
        self.assertIsNone(self.get()["catchUp"])
        self.at(FRI + timedelta(days=1))
        self.assertIsNone(self.get()["catchUp"])
        self.at(FRI + timedelta(days=2))
        self.assertIsNotNone(self.get()["catchUp"])

    def earned(self):
        return [b["name"] for b in self.get("badges/") if b["earned"]]

    def test_badges(self):
        self.met(SAT, SUN, MON, student=self.other)
        self.assertEqual((self.earned(), self.get()["badgeCount"]), ([], 0))
        for day in (SAT, SUN, MON):
            self.studied(day, questions_answered=4, active_seconds=900, practice_seconds=600, focus_seconds=600, goal_met=True)
        self.assertEqual(self.earned(), ["First ten", "First hour", "Warming up"])
        self.assertEqual(self.get()["badgeCount"], 3)
        century = next(b for b in self.get("badges/") if b["name"] == "Century")
        self.assertEqual((century["value"], century["target"]), (12, 100))


class SeedTests(ProgressBase):
    def test_refuses_anything_but_sqlite(self):
        with patch.object(connection, "vendor", "postgresql"), self.assertRaises(CommandError):
            call_command("seed_activity_demo", verbosity=0)
        self.assertFalse(DailyActivity.objects.exists())
