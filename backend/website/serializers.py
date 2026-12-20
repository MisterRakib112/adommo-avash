from django.db.models import Max
from rest_framework import serializers

from .models import FeePlan

MAX_TAKA = 1_000_000
MAX_FEATURES = 6
MAX_FEATURE_LENGTH = 80


def next_order():
    """New plans go to the end of the list."""
    return (FeePlan.objects.aggregate(last=Max("display_order"))["last"] or 0) + 1


def taka_field(name, **kwargs):
    whole = f"{name} must be a whole number of taka."
    return serializers.IntegerField(min_value=1, max_value=MAX_TAKA, error_messages={
        "invalid": whole, "max_string_length": whole, "required": f"Enter the {name.lower()}.", "null": f"Enter the {name.lower()}.",
        "min_value": f"{name} must be at least 1 taka.", "max_value": f"{name} cannot be more than 10,00,000 taka.",
    }, **kwargs)


def choice_field(choices):
    choose = "Please choose one."
    return serializers.ChoiceField(choices=choices, error_messages={"invalid_choice": choose, "required": choose, "null": choose})


class FeePlanSerializer(serializers.ModelSerializer):
    """Admin: the courses and model tests on the website."""

    title = serializers.CharField(max_length=80, error_messages={
        "required": "Enter a name.", "blank": "Enter a name.", "null": "Enter a name.", "max_length": "The name can have up to 80 letters.",
    })
    kind = choice_field(FeePlan.Kind.choices)
    level = choice_field(FeePlan.Level.choices)
    mode = choice_field(FeePlan.Mode.choices)
    price_unit = choice_field(FeePlan.PriceUnit.choices)
    price = taka_field("Price")
    regular_price = taka_field("Regular price", required=False, allow_null=True)

    class Meta:
        model = FeePlan
        fields = ["id", "title", "kind", "level", "mode", "price", "regular_price", "price_unit", "duration", "description",
                  "features", "is_popular", "is_visible", "display_order", "updated_at"]
        read_only_fields = ["display_order"]  # set by /api/fees/reorder/

    def validate_features(self, lines):
        if not isinstance(lines, list) or not all(isinstance(line, str) for line in lines):
            raise serializers.ValidationError("What's included must be a list of short lines.")
        lines = [line.strip() for line in lines if line.strip()]
        if len(lines) > MAX_FEATURES:
            raise serializers.ValidationError(f"You can add up to {MAX_FEATURES} lines.")
        if any(len(line) > MAX_FEATURE_LENGTH for line in lines):
            raise serializers.ValidationError(f"Each line can have up to {MAX_FEATURE_LENGTH} letters.")
        return lines

    def create(self, data):
        return super().create({**data, "display_order": next_order()})


class FeeReorderSerializer(serializers.Serializer):
    """{ids: [...]}: plan ids in the order the website should show them"""

    ids = serializers.ListField(child=serializers.IntegerField(), allow_empty=False)

    def validate_ids(self, ids):
        if len(set(ids)) != len(ids) or FeePlan.objects.filter(id__in=ids).count() != len(ids):
            raise serializers.ValidationError("The list has changed. Reload the page and try again.")
        return ids
