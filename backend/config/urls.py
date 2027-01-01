"""All API addresses start with /api/. The Django admin site is at /django-admin/."""
from django.contrib import admin
from django.http import HttpResponse
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from academics.views import BatchViewSet, RoomViewSet, SubjectViewSet
from accounts.views import LoginView, MeView, RegisterView, StudentViewSet, TeacherViewSet
from availability.views import AvailabilityRequestViewSet
from doubts.views import DoubtViewSet
from exams import review_views as cq_review
from exams import student_views as student_exams
from exams.views import ExamViewSet
from notifications.views import mark_all_read, my_notifications
from progress.views import (activity, badges, bookmark, bookmarks, focus, focus_log, goals, heartbeat, mistakes, overview,
                            practice, practice_answer, practice_sets)
from questions.views import QuestionViewSet
from routine.views import ClassSessionViewSet, discard_changes, publish_routine, published_routine, routine_status
from videos.views import VideoViewSet, student_videos, student_watch
from website.views import FeePlanViewSet, public_fees, public_teacher_photo, public_teachers

from .dashboard import dashboard

router = DefaultRouter()
router.register("students", StudentViewSet, basename="student")
router.register("teachers", TeacherViewSet, basename="teacher")
router.register("batches", BatchViewSet, basename="batch")
router.register("subjects", SubjectViewSet, basename="subject")
router.register("rooms", RoomViewSet, basename="room")
router.register("routine/sessions", ClassSessionViewSet, basename="class-session")
router.register("availability/requests", AvailabilityRequestViewSet, basename="availability-request")
router.register("questions", QuestionViewSet, basename="question")
router.register("exams", ExamViewSet, basename="exam")
router.register("fees", FeePlanViewSet, basename="fee")
router.register("videos", VideoViewSet, basename="video")
router.register("doubts", DoubtViewSet, basename="doubt")

api = [
    # Render and the uptime pinger ask this all day, so it must not touch the database: Neon only sleeps when nothing does
    path("health/", lambda request: HttpResponse("ok")),
    path("auth/login/", LoginView.as_view()),
    path("auth/refresh/", TokenRefreshView.as_view()),
    path("auth/register/", RegisterView.as_view()),
    path("auth/me/", MeView.as_view()),
    path("routine/status/", routine_status),
    path("routine/publish/", publish_routine),
    path("routine/discard/", discard_changes),
    path("routine/published/", published_routine),
    path("notifications/", my_notifications),
    path("notifications/read-all/", mark_all_read),
    path("dashboard/", dashboard),
    path("student/overview/", overview),
    path("student/activity/", activity),
    path("student/goals/", goals),
    path("student/heartbeat/", heartbeat),
    path("student/focus/", focus),
    path("student/focus/log/", focus_log),
    path("student/badges/", badges),
    path("student/practice/", practice),
    path("student/practice/sets/", practice_sets),
    path("student/practice/sets/<int:pk>/answer/", practice_answer),
    path("student/mistakes/", mistakes),
    path("student/bookmarks/", bookmarks),
    path("student/bookmarks/<int:question_id>/", bookmark),
    path("student/videos/", student_videos),
    path("student/videos/<int:pk>/watch/", student_watch),
    path("student/exams/", student_exams.exams),
    path("student/exams/<int:pk>/", student_exams.exam),
    path("student/exams/<int:pk>/start/", student_exams.exam_start),
    path("student/exams/<int:pk>/answers/", student_exams.exam_answers),
    path("student/exams/<int:pk>/submit/", student_exams.exam_submit),
    path("student/exams/<int:pk>/pages/", student_exams.exam_pages),
    path("student/exams/<int:pk>/pages/<int:page_id>/", student_exams.exam_page),
    path("student/exams/<int:pk>/pdf/", student_exams.exam_pdf),
    path("student/results/", student_exams.results),
    path("student/results/<int:pk>/", student_exams.result),
    path("student/leaderboard/", student_exams.leaderboard),
    path("cq-review/", cq_review.exams),
    path("cq-review/<int:pk>/", cq_review.exam),
    path("cq-review/<int:pk>/photos/", cq_review.photos),
    path("cq-review/papers/<int:pk>/pdf/", cq_review.paper_pdf),
    path("cq-review/papers/<int:pk>/marks/", cq_review.paper_marks),
    path("cq-review/papers/<int:pk>/ai/", cq_review.paper_ai),
    path("public/teachers/", public_teachers),
    path("public/teachers/<int:pk>/photo/", public_teacher_photo),
    path("public/fees/", public_fees),
    path("", include(router.urls)),
]

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/", include(api)),
]
