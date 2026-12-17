DEFAULT_CATEGORIES = [
    ("Food", "#C2410C"),
    ("Rent", "#14313B"),
    ("Transport", "#6B8F9C"),
    ("Shopping", "#7A5C8E"),
    ("Health", "#1B8A6B"),
    ("Education", "#B7791F"),
    ("Entertainment", "#BE185D"),
    ("Salary", "#15803D"),
    ("Other", "#6B7280"),
]

# Used by the calculator prefill to sort spending into the 50/30/20 groups.
GROUP_BY_CATEGORY = {
    "food": "needs", "rent": "needs", "transport": "needs",
    "health": "needs", "education": "needs",
    "shopping": "wants", "entertainment": "wants", "other": "wants",
}


def create_default_categories(user):
    from .models import Category

    Category.objects.bulk_create(
        [Category(user=user, name=name, color=color) for name, color in DEFAULT_CATEGORIES],
        ignore_conflicts=True,
    )


def create_default_account(user):
    from .models import Account

    Account.objects.get_or_create(user=user, name="Cash", defaults={"kind": Account.CASH})
