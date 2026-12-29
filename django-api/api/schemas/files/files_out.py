from ninja import Schema


class GetPresignedUrlOut(Schema):
    relative_path: str
    presigned_url: str
