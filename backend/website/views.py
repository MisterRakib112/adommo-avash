"""Data for the website. The public_* views need no login: never return phone numbers or other private fields there."""
from django.db import transaction
from django.http import Http404, HttpResponse
from django.views.decorators.http import require_safe
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from accounts.models import TeacherProfile, User
from accounts.permissions import IsAdmin

from .models import FeePlan
from .serializers import FeePlanSerializer, FeeReorderSerializer, next_order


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


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def public_fees(request):
    """GET /api/public/fees/  -> the plans the admin shows, in the admin's order"""
    plans = list(FeePlan.objects.filter(is_visible=True).values(
        "id", "title", "kind", "level", "mode", "price", "regular_price", "price_unit", "duration", "description", "features", "is_popular"))
    for plan in plans:
        if plan["regular_price"] and plan["regular_price"] <= plan["price"]:
            plan["regular_price"] = None  # not a discount, so nothing to cross out
    return Response(plans, headers={"Cache-Control": "public, max-age=60"})


class FeePlanViewSet(viewsets.ModelViewSet):
    """/api/fees/  (admin only)"""

    serializer_class = FeePlanSerializer
    permission_classes = [IsAdmin]
    queryset = FeePlan.objects.all()

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        """POST /api/fees/reorder/ {ids: [...]}  -> the website shows plans in this order"""
        serializer = FeeReorderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ids = serializer.validated_data["ids"]
        with transaction.atomic():
            for order, pk in enumerate(ids, start=1):
                FeePlan.objects.filter(pk=pk).update(display_order=order)
        return Response({"ids": ids})

    @action(detail=True, methods=["post"])
    def duplicate(self, request, pk=None):
        """POST /api/fees/{id}/duplicate/  -> a hidden copy at the end of the list, ready to edit"""
        plan = self.get_object()
        plan.pk = None
        plan._state.adding = True
        plan.title = f"{plan.title[:73]} (copy)"
        plan.is_visible = False
        plan.display_order = next_order()
        plan.save()
        return Response(self.get_serializer(plan).data, status=status.HTTP_201_CREATED)
