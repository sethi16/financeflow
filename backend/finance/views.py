from datetime import date

from django.db import IntegrityError
from django.db.models import Sum
from django.db.models.functions import TruncMonth
from rest_framework import viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Budget, Category, Transaction
from .serializers import BudgetSerializer, CategorySerializer, TransactionSerializer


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


class TransactionViewSet(OwnedModelViewSet):
    queryset = Transaction.objects.select_related("category")
    serializer_class = TransactionSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        p = self.request.query_params
        if p.get("type") in (Transaction.INCOME, Transaction.EXPENSE):
            qs = qs.filter(type=p["type"])
        if p.get("category"):
            qs = qs.filter(category_id=p["category"])
        if p.get("date_from"):
            qs = qs.filter(date__gte=p["date_from"])
        if p.get("date_to"):
            qs = qs.filter(date__lte=p["date_to"])
        return qs


class BudgetViewSet(OwnedModelViewSet):
    queryset = Budget.objects.select_related("category")
    serializer_class = BudgetSerializer


class DashboardSummaryView(APIView):
    """Totals, spending by category, and a 6-month trend for the dashboard."""

    def get(self, request):
        today = date.today()
        try:
            year = int(request.query_params.get("year", today.year))
            month = int(request.query_params.get("month", today.month))
            date(year, month, 1)
        except ValueError:
            return Response({"detail": "Provide a valid year and month."}, status=400)

        user_qs = Transaction.objects.filter(user=request.user)
        month_qs = user_qs.filter(date__year=year, date__month=month)

        totals = {t["type"]: t["total"] for t in month_qs.values("type").annotate(total=Sum("amount"))}
        income = float(totals.get(Transaction.INCOME, 0) or 0)
        expenses = float(totals.get(Transaction.EXPENSE, 0) or 0)

        by_category = [
            {"category": row["category__name"] or "Uncategorised", "total": float(row["total"])}
            for row in month_qs.filter(type=Transaction.EXPENSE)
            .values("category__name").annotate(total=Sum("amount")).order_by("-total")
        ]

        # first day of the month, 5 months back
        y, m = year, month - 5
        while m < 1:
            m += 12
            y -= 1
        start = date(y, m, 1)
        trend = {}
        rows = (
            user_qs.filter(date__gte=start)
            .annotate(m=TruncMonth("date")).values("m", "type")
            .annotate(total=Sum("amount")).order_by("m")
        )
        for row in rows:
            key = row["m"].strftime("%Y-%m")
            trend.setdefault(key, {"month": key, "income": 0.0, "expenses": 0.0})
            field = "income" if row["type"] == Transaction.INCOME else "expenses"
            trend[key][field] = float(row["total"])

        return Response({
            "year": year,
            "month": month,
            "income": income,
            "expenses": expenses,
            "balance": income - expenses,
            "by_category": by_category,
            "trend": list(trend.values()),
        })
