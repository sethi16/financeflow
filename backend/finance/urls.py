from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AccountViewSet,
    BudgetViewSet,
    CalculatorPrefillView,
    CalculatorView,
    CategoryViewSet,
    DashboardSummaryView,
    GoalViewSet,
    MonthlyReportView,
    TransactionViewSet,
    health,
)

router = DefaultRouter()
router.register("categories", CategoryViewSet, basename="category")
router.register("accounts", AccountViewSet, basename="account")
router.register("transactions", TransactionViewSet, basename="transaction")
router.register("budgets", BudgetViewSet, basename="budget")
router.register("goals", GoalViewSet, basename="goal")

urlpatterns = [
    path("health/", health, name="health"),
    path("dashboard/summary/", DashboardSummaryView.as_view(), name="dashboard-summary"),
    path("reports/monthly/", MonthlyReportView.as_view(), name="monthly-report"),
    path("calculator/", CalculatorView.as_view(), name="calculator"),
    path("calculator/prefill/", CalculatorPrefillView.as_view(), name="calculator-prefill"),
    path("", include(router.urls)),
]
