from django.contrib import admin

from .models import Account, Budget, Category, SavingsGoal, Transaction

for model in (Category, Account, Transaction, Budget, SavingsGoal):
    admin.site.register(model)
