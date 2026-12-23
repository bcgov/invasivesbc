from ninja import Field, ModelSchema, Schema
from typing import List, Optional
from api.models.app_report import BugReport
from datetime import date
from api.utils.s3_media_files import S3MediaFiles


class BugReportResponseOut(Schema):
    entries: List[BugReportRowOut]


class BugReportRowOut(ModelSchema):
    date: date
    has_attachments: str
    issue_type: str
    time: str
    offline_online: str
    reproducible: str
    issue_type: str = Field(..., alias="issue_type.full")

    class Meta:
        model = BugReport
        fields = (
            "id",
            "title",
            "device",
            "status",
        )

    @staticmethod
    def resolve_date(obj):
        return obj.created_timestamp.date()

    @staticmethod
    def resolve_issue_type(obj):
        return obj.issue_type.full

    @staticmethod
    def resolve_time(obj):
        return obj.created_timestamp.strftime("%I:%M %p")

    @staticmethod
    def resolve_reproducible(obj):
        return "Yes" if obj.reproducible else "No"

    @staticmethod
    def resolve_offline_online(obj):
        if obj.online and obj.offline:
            return "Both"
        elif obj.offline:
            return "Offline"

        return "Online"

    @staticmethod
    def resolve_has_attachments(obj):
        return "Yes" if obj.has_attachments else "No"


class SingleBugReportOut(ModelSchema):
    files: List[Optional[str]] = []
    issue_type: str

    class Meta:
        model = BugReport
        fields = (
            "id",
            "title",
            "created_timestamp",
            "description",
            "device",
            "expected_behavior",
            "reproducible",
            "offline",
            "online",
            "status",
        )

    @staticmethod
    def resolve_issue_type(obj):
        return obj.issue_type.full

    @staticmethod
    def resolve_files(obj):
        s3 = S3MediaFiles()

        # only return files that are no longer Quarantined status
        return [
            s3.generate_presigned_url_with_key(file.relative_path)
            for file in obj.linked_files.filter(status="Valid")
        ]
