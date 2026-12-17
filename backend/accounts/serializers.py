from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from finance.utils import create_default_account, create_default_categories

from .models import CURRENCY_CHOICES, Profile

User = get_user_model()
CURRENCY_CODES = [code for code, _ in CURRENCY_CHOICES]


def get_profile(user):
    """Older accounts may not have a profile yet, so create it on demand."""
    profile, _ = Profile.objects.get_or_create(user=user)
    return profile


class RegisterSerializer(serializers.ModelSerializer):
    username = serializers.CharField(min_length=3, max_length=30)
    password = serializers.CharField(write_only=True, min_length=8, max_length=128)
    email = serializers.EmailField(required=True, max_length=254)

    class Meta:
        model = User
        fields = ("id", "username", "email", "password")

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("Username is already taken.")
        return value

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Email already exists.")
        return value.lower()

    def validate(self, attrs):
        candidate = User(username=attrs.get("username"), email=attrs.get("email"))
        validate_password(attrs["password"], user=candidate)
        return attrs

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)  # hashes the password
        Profile.objects.create(user=user)
        create_default_categories(user)
        create_default_account(user)
        return user


class UserSerializer(serializers.ModelSerializer):
    currency = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "username", "email", "currency")

    def get_currency(self, obj):
        return get_profile(obj).currency


class ProfileUpdateSerializer(serializers.Serializer):
    email = serializers.EmailField(required=False, max_length=254)
    currency = serializers.ChoiceField(choices=CURRENCY_CODES, required=False)

    def validate_email(self, value):
        user = self.context["request"].user
        if User.objects.filter(email__iexact=value).exclude(pk=user.pk).exists():
            raise serializers.ValidationError("Email already exists.")
        return value.lower()


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8, max_length=128)

    def validate_old_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate(self, attrs):
        validate_password(attrs["new_password"], user=self.context["request"].user)
        return attrs
