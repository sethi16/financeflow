from django.conf import settings
from django.db import models

CURRENCY_CHOICES = [
    ("EUR", "Euro (EUR)"),
    ("USD", "US dollar (USD)"),
    ("GBP", "British pound (GBP)"),
    ("INR", "Indian rupee (INR)"),
]


class Profile(models.Model):
    """Per-user settings. One row per user."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    currency = models.CharField(max_length=3, choices=CURRENCY_CHOICES, default="EUR")

    def __str__(self):
        return f"Profile of {self.user}"
