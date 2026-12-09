from rest_framework import serializers

from api.models.migrator import MigrationError


class ActivityMigrationErrorSerializer(serializers.ModelSerializer):
    class Meta:
        model = MigrationError
        fields = (
            "reason",
            "extended_status",
        )
