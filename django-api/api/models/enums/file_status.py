from django.db import models


class FileStatus(models.TextChoices):
    Quarantined = "Quarantined", "Quarantined"
    Valid = "Valid", "Valid"
