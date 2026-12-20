"""Videos: the admin list, what a student sees, and how watching is counted. YouTube is never really asked."""
from unittest.mock import patch
from urllib.error import HTTPError, URLError

from academics.models import Subject
from progress.models import DailyActivity
from videos.models import Video, VideoProgress
from videos.services import merge

from .test_api import ADMIN, KARIM, RAFI
from .test_progress import TUE, ProgressBase

ID, OTHER_ID = "M7lc1UVf-VE", "dQw4w9WgXcQ"


class VideoBase(ProgressBase):
    def setUp(self):
        super().setUp()
        self.youtube = patch("videos.serializers.urlopen").start()
        self.addCleanup(patch.stopall)
        self.physics = Subject.objects.get(name="Physics")

    def video(self, name="Lecture 1", **data):  # Rafi is HSC, Bangla version
        return Video.objects.create(**{"name": name, "youtube_id": ID, "level": "hsc", "version": "bn",
                                       "subject": self.physics, "chapter": "Motion", **data})


class AdminTests(VideoBase):
    def save(self, status=201, **data):
        data = {"name": "Lecture 1", "url": f"https://youtu.be/{ID}", "level": "hsc", "version": "both",
                "subject": self.physics.id, "chapter": "Motion", **data}
        res = self.client.post("/api/videos/", data, format="json")
        self.assertEqual(res.status_code, status, res.content)
        return res.json()

    def test_admin_only(self):
        for who in (KARIM, RAFI):
            self.login(who)
            self.assertEqual(self.client.get("/api/videos/").status_code, 403)
            self.save(403)

    def test_links(self):
        self.login(ADMIN)
        for url in (f"https://www.youtube.com/watch?v={ID}&t=10s", f"https://m.youtube.com/watch?app=desktop&v={ID}",
                    f"https://youtu.be/{ID}?si=x", f"https://youtube.com/shorts/{ID}", f"https://www.youtube.com/live/{ID}"):
            self.assertEqual(self.save(url=url)["youtubeId"], ID, url)
            Video.objects.all().delete()
        for url in ("", "https://vimeo.com/123", f"https://youtu.be/{ID}x", "https://www.youtube.com/@channel"):
            self.assertIn("url", self.save(400, url=url))

    def test_video_youtube_will_not_show(self):
        self.login(ADMIN)
        self.youtube.side_effect = HTTPError("", 401, "", {}, None)
        self.assertIn("url", self.save(400))
        self.youtube.side_effect = URLError("no internet")  # no answer must not stop the admin
        self.save()

    def test_same_video_and_wrong_level(self):
        self.login(ADMIN)
        self.save()
        self.assertIn("url", self.save(400, name="Again"))
        ssc_only = Subject.objects.create(name="Only SSC", for_hsc=False)
        self.assertIn("subject", self.save(400, subject=ssc_only.id, url=f"https://youtu.be/{OTHER_ID}"))

    def test_another_link_starts_from_zero(self):
        video = self.video()
        VideoProgress.objects.create(student=self.rafi, video=video)
        self.login(ADMIN)
        self.client.patch(f"/api/videos/{video.id}/", {"name": "New name"}, format="json")
        self.assertEqual(video.progress.count(), 1)
        self.client.patch(f"/api/videos/{video.id}/", {"url": f"https://youtu.be/{OTHER_ID}"}, format="json")
        self.assertEqual(video.progress.count(), 0)


class StudentTests(VideoBase):
    def setUp(self):
        super().setUp()
        self.mine = self.video()
        self.login(RAFI)

    def watch(self, *ranges, seconds=30, video=None, status=200, duration=100):
        res = self.client.post(f"/api/student/videos/{(video or self.mine).id}/watch/", {
            "seconds": seconds, "ranges": ranges, "duration": duration, "position": int(ranges[-1][1]) if ranges else 0}, format="json")
        self.assertEqual(res.status_code, status, res.content)
        return res.json()

    def seconds(self):
        return DailyActivity.objects.get(student=self.rafi, date=TUE).video_seconds

    def test_only_own_level_and_version(self):
        both = self.video("Both", version="both", youtube_id=OTHER_ID)
        hidden = [self.video("SSC", level="ssc"), self.video("English", version="en"), self.video("Off", is_visible=False)]
        self.assertEqual([v["name"] for v in self.get("videos/")], ["Lecture 1", "Both"])
        self.watch([0, 10], video=both)
        for video in hidden:
            self.watch([0, 10], video=video, status=404)

    def test_students_only(self):
        for who in (ADMIN, KARIM):
            self.login(who)
            self.get("videos/", 403)
            self.watch([0, 10], status=403)

    def test_time_is_capped(self):
        self.watch([0, 90], seconds=9999)
        self.assertEqual(self.seconds(), 60)
        self.watch([0, 10], seconds=30)  # no time has passed: a second player or a repeat
        self.assertEqual(self.seconds(), 60)
        self.at(TUE, "12:01")
        self.assertEqual(self.watch([0, 10], seconds=45)["videoMinutes"], 1)
        self.assertEqual(self.seconds(), 105)

    def test_done_at_90_percent_of_different_parts(self):
        self.assertEqual(self.watch([0, 50])["percent"], 50)
        self.assertEqual(self.watch([0, 50])["percent"], 50)  # the same half again
        self.assertFalse(self.watch([60, 99.5])["done"])
        self.assertTrue(self.watch([50, 55.5])["done"])
        row = self.get("videos/")[0]
        self.assertEqual((row["percent"], row["position"], row["done"]), (95, 55, True))

    def test_bad_reports(self):
        self.watch([0, 10], seconds=-1, status=400)
        self.watch([0, 10], duration=0, status=400)
        self.watch([0, 10, 20], status=400)
        self.assertEqual(self.watch([50, 20], [-30, 5], [90, 500])["percent"], 15)

    def test_merge(self):
        self.assertEqual(merge([[20, 30], [0, 10], [5, 12], [12.5, 15]]), [[0, 15], [20, 30]])

    def test_home_page(self):
        home = self.get()
        self.assertIsNone(home["continueVideo"])
        self.assertIn("video", home["enabledMetrics"])
        self.watch([0, 40])
        self.assertEqual(self.get()["continueVideo"], {
            "id": self.mine.id, "name": "Lecture 1", "subject": "Physics", "youtubeId": ID, "percent": 40})
        self.watch([40, 95])
        self.assertIsNone(self.get()["continueVideo"])
        Video.objects.update(is_visible=False)
        self.assertNotIn("video", self.get()["enabledMetrics"])
