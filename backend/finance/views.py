import csv
from calendar import monthrange
from datetime import date, timedelta
from decimal import Decimal

from django.db import IntegrityError, connection
from django.db import transaction as db_transaction
from django.db.models import DecimalField, Q, Sum, Value
from django.db.models.functions import Coalesce, TruncMonth
from django.http import HttpResponse
from django.utils.dateparse import parse_date
from rest_framework import permissions, viewsets
from rest_framework.decorators import action, api_view, authentication_classes, permission_classes
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .calculator import calculate, fl, q
from .models import Account, Budget, Category, SavingsGoal, Transaction
from .serializers import (
    AccountSerializer,
    BudgetSerializer,
    CalculatorSerializer,
    CategorySerializer,
    ContributionSerializer,
    GoalSerializer,
    TransactionSerializer,
)
from .utils import GROUP_BY_CATEGORY

MONEY = DecimalField(max_digits=14, decimal_places=2)
ZERO = Value(Decimal("0"), output_field=MONEY)


# ----------------------------------------------------------------- helpers
def money_sum(field="amount", **kwargs):
    return Coalesce(Sum(field, **kwargs), ZERO, output_field=MONEY)


def income_expense(qs):
    agg = qs.aggregate(
        income=money_sum(filter=Q(type=Transaction.INCOME)),
        expenses=money_sum(filter=Q(type=Transaction.EXPENSE)),
    )
    return agg["income"], agg["expenses"]


def month_params(request):
    today = date.today()
    try:
        year = int(request.query_params.get("year", today.year))
        month = int(request.query_params.get("month", today.month))
        start = date(year, month, 1)
    except (ValueError, OverflowError):
        raise ValidationError({"detail": "Provide a valid year and month."})
    end = date(year + 1, 1, 1) if month == 12 else date(year, month + 1, 1)
    return year, month, start, end


def query_date(request, name):
    raw = request.query_params.get(name)
    if not raw:
        return None
    try:
        value = parse_date(raw)
    except ValueError:
        value = None
    if value is None:
        raise ValidationError({name: ["Use the format YYYY-MM-DD."]})
    return value


def query_number(request, name, cast):
    raw = request.query_params.get(name)
    if not raw:
        return None
    try:
        return cast(raw)
    except (ValueError, ArithmeticError):
        raise ValidationError({name: ["Enter a valid number."]})


def pct_change(current, previous):
    return round(float((current - previous) / previous * 100), 1) if previous else None


def csv_safe(value):
    """Stop spreadsheet formula injection when the CSV is opened in Excel."""
    text = "" if value is None else str(value)
    return "'" + text if text[:1] in ("=", "+", "-", "@") else text


# ----------------------------------------------------------------- CRUD
class OwnedModelViewSet(viewsets.ModelViewSet):
    """Every query is limited to the logged-in user's own rows."""

    def get_queryset(self):
        return super().get_queryset().filter(user=self.request.user)

    def perform_create(self, serializer):
        try:
            serializer.save(user=self.request.user)
        except IntegrityError:
            raise ValidationError({"detail": "This entry already exists."})


class CategoryViewSet(OwnedModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer


class AccountViewSet(OwnedModelViewSet):
    queryset = Account.objects.all()
    serializer_class = AccountSerializer

    def get_queryset(self):
        return super().get_queryset().annotate(
            income_total=money_sum("transactions__amount", filter=Q(transactions__type=Transaction.INCOME)),
            expense_total=money_sum("transactions__amount", filter=Q(transactions__type=Transaction.EXPENSE)),
        )


class TransactionPagination(PageNumberPagination):
    page_size = 15
    page_size_query_param = "page_size"
    max_page_size = 100


ORDERINGS = {
    "date": ("date", "id"), "-date": ("-date", "-id"),
    "amount": ("amount", "id"), "-amount": ("-amount", "-id"),
}


class TransactionViewSet(OwnedModelViewSet):
    queryset = Transaction.objects.all()
    serializer_class = TransactionSerializer
    pagination_class = TransactionPagination

    def get_queryset(self):
        qs = super().get_queryset().select_related("category", "account")
        p = self.request.query_params

        if p.get("type"):
            if p["type"] not in (Transaction.INCOME, Transaction.EXPENSE):
                raise ValidationError({"type": ["Must be income or expense."]})
            qs = qs.filter(type=p["type"])

        category = query_number(self.request, "category", int)
        if category is not None:
            qs = qs.filter(category_id=category)
        account = query_number(self.request, "account", int)
        if account is not None:
            qs = qs.filter(account_id=account)

        date_from, date_to = query_date(self.request, "date_from"), query_date(self.request, "date_to")
        if date_from and date_to and date_from > date_to:
            raise ValidationError({"date_from": ["Start date must be before the end date."]})
        if date_from:
            qs = qs.filter(date__gte=date_from)
        if date_to:
            qs = qs.filter(date__lte=date_to)

        min_amount = query_number(self.request, "min_amount", Decimal)
        max_amount = query_number(self.request, "max_amount", Decimal)
        if min_amount is not None:
            qs = qs.filter(amount__gte=min_amount)
        if max_amount is not None:
            qs = qs.filter(amount__lte=max_amount)

        search = (p.get("search") or "").strip()[:100]
        if search:
            qs = qs.filter(Q(description__icontains=search) | Q(category__name__icontains=search))

        ordering = p.get("ordering", "-date")
        if ordering not in ORDERINGS:
            raise ValidationError({"ordering": [f"Choose one of: {', '.join(ORDERINGS)}."]})
        return qs.order_by(*ORDERINGS[ordering])

    @action(detail=False, methods=["get"])
    def export(self, request):
        """Download the filtered transactions as CSV."""
        response = HttpResponse(content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = 'attachment; filename="financeflow-transactions.csv"'
        writer = csv.writer(response)
        writer.writerow(["Date", "Type", "Amount", "Category", "Account", "Repeats", "Note"])
        for t in self.get_queryset().iterator():
            writer.writerow([
                t.date.isoformat(), t.type, t.amount,
                csv_safe(t.category.name if t.category else ""),
                csv_safe(t.account.name if t.account else ""),
                t.frequency, csv_safe(t.description),
            ])
        return response


class BudgetViewSet(OwnedModelViewSet):
    queryset = Budget.objects.select_related("category")
    serializer_class = BudgetSerializer


class GoalViewSet(OwnedModelViewSet):
    queryset = SavingsGoal.objects.all()
    serializer_class = GoalSerializer

    @action(detail=True, methods=["post"])
    def contribute(self, request, pk=None):
        serializer = ContributionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        amount = serializer.validated_data["amount"]
        owned_goal = self.get_object()  # 404 if it is not the user's goal
        with db_transaction.atomic():
            goal = SavingsGoal.objects.select_for_update().get(pk=owned_goal.pk)
            remaining = goal.target_amount - goal.saved_amount
            if amount > remaining:
                raise ValidationError({"amount": [f"This is more than the goal needs. Remaining: {remaining}."]})
            goal.saved_amount += amount
            goal.save(update_fields=["saved_amount"])
        return Response(self.get_serializer(goal).data)


# ----------------------------------------------------------------- insights
class DashboardSummaryView(APIView):
    def get(self, request):
        year, month, start, end = month_params(request)
        user_qs = Transaction.objects.filter(user=request.user)
        month_qs = user_qs.filter(date__gte=start, date__lt=end)

        income, expenses = income_expense(month_qs)
        all_income, all_expenses = income_expense(user_qs)
        opening = Account.objects.filter(user=request.user).aggregate(t=money_sum("opening_balance"))["t"]

        by_category = [
            {"category": r["category__name"] or "Uncategorised", "color": r["category__color"] or "#6B7280", "total": fl(r["total"])}
            for r in month_qs.filter(type=Transaction.EXPENSE)
            .values("category__name", "category__color").annotate(total=Sum("amount")).order_by("-total")
        ]

        # six months ending with the selected month, zero-filled
        months = []
        y, m = year, month
        for _ in range(6):
            months.append(f"{y}-{m:02d}")
            m -= 1
            if m < 1:
                m, y = 12, y - 1
        months.reverse()
        trend = {k: {"month": k, "income": 0.0, "expenses": 0.0} for k in months}
        first = date(int(months[0][:4]), int(months[0][5:]), 1)
        rows = (user_qs.filter(date__gte=first, date__lt=end)
                .annotate(m=TruncMonth("date")).values("m", "type").annotate(total=Sum("amount")))
        for row in rows:
            key = row["m"].strftime("%Y-%m")
            if key in trend:
                trend[key]["income" if row["type"] == Transaction.INCOME else "expenses"] = fl(row["total"])

        budgets = Budget.objects.filter(user=request.user, month=start).select_related("category")
        alerts = [b for b in BudgetSerializer(budgets, many=True, context={"request": request}).data if b["status"] != "ok"]
        recent = TransactionSerializer(
            month_qs.select_related("category", "account")[:5], many=True, context={"request": request}
        ).data
        goals = SavingsGoal.objects.filter(user=request.user).aggregate(
            saved=money_sum("saved_amount"), target=money_sum("target_amount"))

        return Response({
            "year": year, "month": month,
            "income": fl(income), "expenses": fl(expenses), "balance": fl(income - expenses),
            "savings_rate": round(float((income - expenses) / income * 100), 1) if income else 0,
            "total_balance": fl(opening + all_income - all_expenses),
            "by_category": by_category,
            "trend": list(trend.values()),
            "budget_alerts": alerts,
            "recent": recent,
            "goals": {"saved": fl(goals["saved"]), "target": fl(goals["target"])},
        })


class MonthlyReportView(APIView):
    def get(self, request):
        year, month, start, end = month_params(request)
        prev_start = (start - timedelta(days=1)).replace(day=1)
        user_qs = Transaction.objects.filter(user=request.user)
        month_qs = user_qs.filter(date__gte=start, date__lt=end)
        prev_qs = user_qs.filter(date__gte=prev_start, date__lt=start)

        income, expenses = income_expense(month_qs)
        prev_income, prev_expenses = income_expense(prev_qs)

        categories = list(
            month_qs.filter(type=Transaction.EXPENSE)
            .values("category__name", "category__color").annotate(total=Sum("amount")).order_by("-total")
        )
        by_category = [
            {"category": c["category__name"] or "Uncategorised", "color": c["category__color"] or "#6B7280",
             "total": fl(c["total"]), "percent": round(float(c["total"] / expenses * 100), 1) if expenses else 0}
            for c in categories
        ]

        per_day = {r["date"]: r["total"] for r in
                   month_qs.filter(type=Transaction.EXPENSE).values("date").annotate(total=Sum("amount"))}
        days = monthrange(year, month)[1]
        daily = [{"day": d, "expenses": fl(per_day.get(date(year, month, d), 0))} for d in range(1, days + 1)]

        top = TransactionSerializer(
            month_qs.filter(type=Transaction.EXPENSE).select_related("category", "account").order_by("-amount")[:5],
            many=True, context={"request": request},
        ).data

        return Response({
            "year": year, "month": month,
            "income": fl(income), "expenses": fl(expenses), "saved": fl(income - expenses),
            "savings_rate": round(float((income - expenses) / income * 100), 1) if income else 0,
            "average_daily_spend": fl(expenses / days),
            "vs_previous": {
                "income_change_pct": pct_change(income, prev_income),
                "expenses_change_pct": pct_change(expenses, prev_expenses),
            },
            "by_category": by_category,
            "daily": daily,
            "top_expenses": top,
        })


# ----------------------------------------------------------------- calculator
class CalculatorView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "calculator"

    def post(self, request):
        serializer = CalculatorSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data
        return Response(calculate(d["monthly_income"], d["items"], d.get("goal_amount"), d["existing_savings"]))


class CalculatorPrefillView(APIView):
    """Average monthly income and spending per category from the last 3 full months."""

    def get(self, request):
        today = date.today()
        end = today.replace(day=1)
        y, m = end.year, end.month - 3
        if m < 1:
            m, y = m + 12, y - 1
        start = date(y, m, 1)

        qs = Transaction.objects.filter(user=request.user, date__gte=start, date__lt=end)
        months_used = qs.order_by().annotate(m=TruncMonth("date")).values("m").distinct().count()
        if not months_used:
            return Response({"months_used": 0, "monthly_income": 0, "items": []})

        income, _ = income_expense(qs)
        items = []
        for row in (qs.filter(type=Transaction.EXPENSE)
                    .values("category__name").annotate(total=Sum("amount")).order_by("-total")):
            name = row["category__name"] or "Other"
            items.append({
                "name": name,
                "amount": fl(row["total"] / months_used),
                "frequency": "monthly",
                "group": GROUP_BY_CATEGORY.get(name.lower(), "wants"),
            })
        return Response({"months_used": months_used, "monthly_income": fl(income / months_used), "items": items})


# ----------------------------------------------------------------- health
@api_view(["GET"])
@authentication_classes([])
@permission_classes([permissions.AllowAny])
def health(request):
    """Open endpoint the frontend uses to check that Django and MySQL are reachable."""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except Exception as exc:  # noqa: BLE001 - report any DB problem to the UI
        return Response({"status": "error", "database": f"MySQL not reachable: {exc}"}, status=503)
    return Response({"status": "ok", "database": "connected"})
