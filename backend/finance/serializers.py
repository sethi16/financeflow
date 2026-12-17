from django.db.models import Sum
from rest_framework import serializers

from .models import Budget, Category, Transaction


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name")


class TransactionSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True, default=None)

    class Meta:
        model = Transaction
        fields = ("id", "type", "amount", "category", "category_name", "description", "date", "frequency")

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value

    def validate_category(self, value):
        if value and value.user_id != self.context["request"].user.id:
            raise serializers.ValidationError("Invalid category.")
        return value


class BudgetSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    spent = serializers.SerializerMethodField()

    class Meta:
        model = Budget
        fields = ("id", "category", "category_name", "month", "limit_amount", "spent")

    def get_spent(self, obj):
        total = Transaction.objects.filter(
            user=obj.user,
            category=obj.category,
            type=Transaction.EXPENSE,
            date__year=obj.month.year,
            date__month=obj.month.month,
        ).aggregate(t=Sum("amount"))["t"]
        return total or 0

    def validate_limit_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Limit must be greater than zero.")
        return value

    def validate_category(self, value):
        if value.user_id != self.context["request"].user.id:
            raise serializers.ValidationError("Invalid category.")
        return value

    def validate_month(self, value):
        return value.replace(day=1)
