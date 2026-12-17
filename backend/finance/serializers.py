import math
from datetime import date, timedelta
from decimal import Decimal

from django.db.models import Sum
from rest_framework import serializers

from .models import Account, Budget, Category, SavingsGoal, Transaction

MIN_DATE = date(2000, 1, 1)
MAX_FUTURE_DAYS = 366
CENT = Decimal("0.01")


def current_user(serializer):
    return serializer.context["request"].user


def owned(serializer, obj, label):
    """Reject an id that belongs to somebody else."""
    if obj is not None and obj.user_id != current_user(serializer).id:
        raise serializers.ValidationError(f"Invalid {label}.")
    return obj


def clean_name(value):
    value = " ".join(value.split())
    if not value:
        raise serializers.ValidationError("This field cannot be blank.")
    return value


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "color")

    def validate_name(self, value):
        value = clean_name(value)
        qs = Category.objects.filter(user=current_user(self), name__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("You already have a category with this name.")
        return value


class AccountSerializer(serializers.ModelSerializer):
    balance = serializers.SerializerMethodField()

    class Meta:
        model = Account
        fields = ("id", "name", "kind", "opening_balance", "balance")

    def get_balance(self, obj):
        if hasattr(obj, "income_total"):
            return obj.opening_balance + obj.income_total - obj.expense_total
        rows = dict(obj.transactions.order_by().values_list("type").annotate(t=Sum("amount")))
        return obj.opening_balance + rows.get("income", 0) - rows.get("expense", 0)

    def validate_name(self, value):
        value = clean_name(value)
        qs = Account.objects.filter(user=current_user(self), name__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("You already have an account with this name.")
        return value


class TransactionSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True, default=None)
    category_color = serializers.CharField(source="category.color", read_only=True, default=None)
    account_name = serializers.CharField(source="account.name", read_only=True, default=None)

    class Meta:
        model = Transaction
        fields = ("id", "type", "amount", "category", "category_name", "category_color",
                  "account", "account_name", "description", "date", "frequency")

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value

    def validate_date(self, value):
        if value < MIN_DATE:
            raise serializers.ValidationError("Date is too far in the past.")
        if value > date.today() + timedelta(days=MAX_FUTURE_DAYS):
            raise serializers.ValidationError("Date cannot be more than a year in the future.")
        return value

    def validate_description(self, value):
        return " ".join(value.split())

    def validate_category(self, value):
        return owned(self, value, "category")

    def validate_account(self, value):
        return owned(self, value, "account")


class BudgetSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    spent = serializers.SerializerMethodField()
    percent_used = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()

    class Meta:
        model = Budget
        fields = ("id", "category", "category_name", "month", "limit_amount", "spent", "percent_used", "status")

    def _spent(self, obj):
        if not hasattr(obj, "_spent_cache"):
            end = date(obj.month.year + (obj.month.month == 12), obj.month.month % 12 + 1, 1)
            total = Transaction.objects.filter(
                user=obj.user, category=obj.category, type=Transaction.EXPENSE,
                date__gte=obj.month, date__lt=end,
            ).aggregate(t=Sum("amount"))["t"]
            obj._spent_cache = total or Decimal("0")
        return obj._spent_cache

    def get_spent(self, obj):
        return self._spent(obj)

    def get_percent_used(self, obj):
        return round(float(self._spent(obj) / obj.limit_amount * 100), 1) if obj.limit_amount else 0

    def get_status(self, obj):
        used = self.get_percent_used(obj)
        return "over" if used > 100 else "warning" if used >= 80 else "ok"

    def validate_limit_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Limit must be greater than zero.")
        return value

    def validate_category(self, value):
        return owned(self, value, "category")

    def validate_month(self, value):
        return value.replace(day=1)

    def validate(self, attrs):
        category = attrs.get("category") or (self.instance and self.instance.category)
        month = attrs.get("month") or (self.instance and self.instance.month)
        qs = Budget.objects.filter(user=current_user(self), category=category, month=month)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError({"category": ["A budget for this category and month already exists."]})
        return attrs


class GoalSerializer(serializers.ModelSerializer):
    percent = serializers.SerializerMethodField()
    remaining = serializers.SerializerMethodField()
    is_complete = serializers.SerializerMethodField()
    monthly_needed = serializers.SerializerMethodField()

    class Meta:
        model = SavingsGoal
        fields = ("id", "name", "target_amount", "saved_amount", "deadline",
                  "percent", "remaining", "is_complete", "monthly_needed")
        read_only_fields = ("saved_amount",)

    def get_percent(self, obj):
        return round(float(obj.saved_amount / obj.target_amount * 100), 1) if obj.target_amount else 0

    def get_remaining(self, obj):
        return max(obj.target_amount - obj.saved_amount, Decimal("0"))

    def get_is_complete(self, obj):
        return obj.saved_amount >= obj.target_amount

    def get_monthly_needed(self, obj):
        remaining = self.get_remaining(obj)
        if not obj.deadline or remaining <= 0:
            return None
        days = (obj.deadline - date.today()).days
        months = max(1, math.ceil(days / 30)) if days > 0 else 1
        return (remaining / months).quantize(CENT)

    def validate_name(self, value):
        return clean_name(value)

    def validate_target_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Target must be greater than zero.")
        if self.instance and value < self.instance.saved_amount:
            raise serializers.ValidationError("Target cannot be lower than the amount already saved.")
        return value

    def validate_deadline(self, value):
        unchanged = self.instance and self.instance.deadline == value
        if value and value <= date.today() and not unchanged:
            raise serializers.ValidationError("Deadline must be in the future.")
        return value


class ContributionSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=CENT)


class CalcItemSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=60)
    amount = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=CENT)
    frequency = serializers.ChoiceField(choices=["weekly", "monthly", "yearly"])
    group = serializers.ChoiceField(choices=["needs", "wants", "savings"])

    def validate_name(self, value):
        return clean_name(value)


class CalculatorSerializer(serializers.Serializer):
    monthly_income = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=0)
    items = CalcItemSerializer(many=True, allow_empty=True, max_length=100)
    goal_amount = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=CENT, required=False)
    existing_savings = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=0, default=Decimal("0"))
