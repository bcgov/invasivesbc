import logging
from django.db.models import Exists, OuterRef
from pydantic import PositiveInt
from rest_framework import status
from ninja import Router, Schema
from django.db import transaction
from django.http import JsonResponse
from api.ninja_authentication import NinjaAnyRoleRequired, NinjaRoleRequired
from api.models.app_report import BugReport
from . import CreateBugReportInSchema
from api.schemas.app_report import SingleBugReportOut
from api.schemas.app_report.bug_report_out import BugReportResponseOut
from api.constants import WellKnownRoles
from django.shortcuts import get_object_or_404
from api.services.file import create_files
from api.models.app_report import File

ROOT_PATH = "/app_report"
router = Router(auth=NinjaAnyRoleRequired())

log = logging.getLogger(__name__)


class ErrorOut(Schema):
    error: str


ERROR_RESPONSES = {
    400: ErrorOut,
    500: ErrorOut,
    503: ErrorOut,
}


@router.post("/bug_report", response={201: SingleBugReportOut, **ERROR_RESPONSES})
def create_bug_report(request, data: CreateBugReportInSchema):
    payload = data.model_dump(mode="python", exclude_unset=True, exclude={"files"})
    try:
        with transaction.atomic():
            bug_report = BugReport.objects.create(
                **payload,
                created_by=request.auth,
            )
            create_files_result = create_files(request.auth, data.files, File)
            if create_files_result.status_code is not 201:
                return create_files_result
    except Exception as e:
        log.error(f"Failed to create bug report with files: {e}")
        return JsonResponse(
            {"error": "save_failed"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    # TODO - call celery task to verify files before linking them to the bug report

    return JsonResponse(data={"id": bug_report.id}, status=status.HTTP_201_CREATED)


@router.get(
    "/bug_report",
    response=BugReportResponseOut,
    auth=NinjaRoleRequired(
        WellKnownRoles.ADMINISTRATOR, WellKnownRoles.MASTER_ADMINISTRATOR
    ),
)
def get_bug_reports(request):
    linked_files = BugReport.linked_files.through
    return {
        "entries": BugReport.objects.annotate(
            has_attachments=Exists(
                linked_files.objects.filter(bugreport_id=OuterRef("pk"))
            )
        )
    }


@router.get(
    "/bug_report/{bug_report_id}",
    response={200: SingleBugReportOut, 403: dict},
    auth=NinjaRoleRequired(
        WellKnownRoles.ADMINISTRATOR, WellKnownRoles.MASTER_ADMINISTRATOR
    ),
)
def get_bug_report(request, bug_report_id: PositiveInt):
    return get_object_or_404(BugReport, id=bug_report_id)
