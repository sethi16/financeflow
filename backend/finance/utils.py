DEFAULT_CATEGORIES = [
    "Food", "Rent", "Transport", "Shopping", "Health",
    "Education", "Entertainment", "Salary", "Other",
]


def create_default_categories(user):
    from .models import Category

    Category.objects.bulk_create(
        [Category(user=user, name=name) for name in DEFAULT_CATEGORIES],
        ignore_conflicts=True,
    )
