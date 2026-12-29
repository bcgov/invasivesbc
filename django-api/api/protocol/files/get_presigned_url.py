from typing import Optional

from ninja import Schema


class GetPresignedUrlSchema(Schema):
    directory: Optional[str] = None
    name: str
    mime_type: str
