import logging
from typing import List
from django.http import JsonResponse
from ninja import Schema
from api.utils.s3_media_files import S3MediaFiles
from rest_framework import status

log = logging.getLogger(__name__)


class FileSchema(Schema):
    mime_type: str
    name: str
    relative_path: str


def create_files(user, files: List[FileSchema], file_model):
    s3 = S3MediaFiles()

    for f in files:
        try:
            exists = s3.check_file_in_s3(f.relative_path)
        except Exception as e:
            log.error(f"Something went wrong when finding file in storage: {e}")
            return JsonResponse(
                {"error": "storage_failed"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        if not exists:
            return JsonResponse(
                {"error": "file_not_found"}, status=status.HTTP_400_BAD_REQUEST
            )

    file_model.objects.bulk_create(
        file_model(uploaded_by=user, **f.model_dump()) for f in files
    )

    return JsonResponse({"created": len(files)}, status=status.HTTP_201_CREATED)
