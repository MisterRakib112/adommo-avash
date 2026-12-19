"""Public data for the website. No login, so never return phone numbers or other private fields here."""
from django.http import Http404, HttpResponse
from django.views.decorators.http import require_safe
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from accounts.models import TeacherProfile, User


def visible_teachers():
    return TeacherProfile.objects.filter(show_on_website=True, user__is_active=True, user__role=User.Role.TEACHER)


@api_view(["GET"])
@authentication_classes([])  # an expired token in the browser must not turn this into a 401
@permission_classes([AllowAny])
def public_teachers(request):
    """GET /api/public/teachers/  -> the teachers the admin turned on, in the admin's order"""
    profiles = visible_teachers().select_related("user").defer("photo").prefetch_related("subjects").order_by("display_order", "user__name")
    return Response([
        {
            "id": p.user.id,
            "name": p.user.name,
            "subjects": [s.name for s in p.subjects.all()],
            "designation": p.designation,
            "education": p.education,
            "experience_years": p.experience_years,
            "bio": p.bio,
            "photo_url": f"/api/public/teachers/{p.user.id}/photo/?v={p.photo_version}" if p.photo_version else None,
        }
        for p in profiles
    ], headers={"Cache-Control": "public, max-age=60"})


@require_safe  # plain Django: DRF would refuse browsers that only accept image/*
def public_teacher_photo(request, pk):
    """GET /api/public/teachers/{id}/photo/?v=...  Cached for a year: a new photo gets a new v."""
    profile = visible_teachers().filter(user_id=pk, photo__isnull=False).first()
    if not profile:
        raise Http404
    return HttpResponse(bytes(profile.photo), content_type=profile.photo_type,
                        headers={"Cache-Control": "public, max-age=31536000, immutable"})
