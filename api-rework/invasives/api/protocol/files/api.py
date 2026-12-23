import logging
from ninja import Router
from django.db import transaction
from django.http import JsonResponse
from api.ninja_authentication import NinjaKeycloakAuthentication
from api.protocol.files import GetPresignedUrlSchema
from api.utils.s3_media_files import S3MediaFiles
from api.schemas.files import GetPresignedUrlOut

ROOT_PATH = "/files"
router = Router(auth=NinjaKeycloakAuthentication())
log = logging.getLogger(__name__)


@router.post(
    "/get_presigned",
    response={200: GetPresignedUrlOut},
)
def get_presigned_url(request, data: GetPresignedUrlSchema):
    with transaction.atomic():
        try:
            directory = data.directory
            relative_file_path = f"{directory}/{data.name}" if directory else data.name
            url = S3MediaFiles().generate_new_presigned_url(
                relative_file_path,
                data.mime_type,
            )
            return JsonResponse(
                {"relative_path": relative_file_path, "presigned_url": url}
            )
        except Exception as e:
            log.error(e)
            raise
