from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models

HEX_COLOR = RegexValidator(r"^#[0-9A-Fa-f]{6}$", "Use a hex colour like #14313B.")


class Category(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="categories")
    name = models.CharField(max_length=60)
    color = models.CharField(max_length=7, default="#14313B", validators=[HEX_COLOR])

    class Meta:
        unique_together = ("user", "name")
        ordering = ["name"]
        verbose_name_plural = "categories"

    def __str__(self):
        return self.name


class Account(models.Model):
    """A wallet: cash, bank account, card or savings pot."""

    CASH, BANK, CARD, SAVINGS = "cash", "bank", "card", "savings"
    KIND_CHOICES = [
        (CASH, "Cash"),
        (BANK, "Bank account"),
        (CARD, "Credit card"),
        (SAVINGS, "Savings"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="accounts")
    name = models.CharField(max_length=60)
    kind = models.CharField(max_length=10, choices=KIND_CHOICES, default=BANK)
    opening_balance = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "name")
        ordering = ["name"]

    def __str__(self):
        return self.name


class Transaction(models.Model):
    INCOME, EXPENSE = "income", "expense"
    TYPE_CHOICES = [(INCOME, "Income"), (EXPENSE, "Expense")]

    ONE_TIME, WEEKLY, MONTHLY = "one_time", "weekly", "monthly"
    FREQUENCY_CHOICES = [(ONE_TIME, "One time"), (WEEKLY, "Weekly"), (MONTHLY, "Monthly")]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="transactions")
    category = models.ForeignKey(Category, null=True, blank=True, on_delete=models.SET_NULL, related_name="transactions")
    account = models.ForeignKey(Account, null=True, blank=True, on_delete=models.SET_NULL, related_name="transactions")
    type = models.CharField(max_length=7, choices=TYPE_CHOICES)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    description = models.CharField(max_length=255, blank=True)
    date = models.DateField()
    frequency = models.CharField(max_length=10, choices=FREQUENCY_CHOICES, default=ONE_TIME)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date", "-id"]
        indexes = [models.Index(fields=["user", "date"], name="tx_user_date_idx")]

    def __str__(self):
        return f"{self.type} {self.amount} on {self.date}"


class Budget(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="budgets")
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name="budgets")
    month = models.DateField(help_text="First day of the budget month")
    limit_amount = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        unique_together = ("user", "category", "month")
        ordering = ["-month", "category__name"]

    def __str__(self):
        return f"{self.category} {self.month:%Y-%m}: {self.limit_amount}"


class SavingsGoal(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="goals")
    name = models.CharField(max_length=80)
    target_amount = models.DecimalField(max_digits=12, decimal_places=2)
    saved_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    deadline = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.name
