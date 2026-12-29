from typing import Optional

import boto3, base64, logging
from botocore.exceptions import BotoCoreError, ClientError
from PIL import Image
from io import BytesIO
from invasivesbc.settings import (
    OBJECT_STORE_SECRET_ACCESS_KEY,
    OBJECT_STORE_ACCESS_KEY_ID,
    OBJECT_STORE_ENDPOINT_URL,
    OBJECT_STORE_PHOTO_UPLOAD_BUCKET,
    OBJECT_STORE_REGION,
)

log = logging.getLogger(__name__)


class S3MediaFiles:

    def __init__(self):
        self.s3_client = boto3.client(
            "s3",
            endpoint_url=OBJECT_STORE_ENDPOINT_URL,
            aws_access_key_id=OBJECT_STORE_ACCESS_KEY_ID,
            aws_secret_access_key=OBJECT_STORE_SECRET_ACCESS_KEY,
            region_name=OBJECT_STORE_REGION,
            aws_session_token=None,
            config=boto3.session.Config(
                signature_version="s3v4",
                request_checksum_calculation="when_required",
                response_checksum_validation="when_required",
            ),
        )

    def get_image(self, file_name):
        """
        Fetch Image from S3 bucket
        """
        response = self.s3_client.get_object(
            Key=file_name, Bucket=OBJECT_STORE_PHOTO_UPLOAD_BUCKET
        )
        return response["Body"]

    def get_b64_encoded_image(self, file_name):
        """
        Take Raw image obtained from S3 and convert into Base64 encoded image
        """
        try:

            ext = file_name.split(".")[-1].lower()
            if ext == "jpg":
                ext = "jpeg"

            raw_image = self.get_image(file_name)
            bytes = base64.b64encode(raw_image.read())
            b64_string = bytes.decode("utf-8")

            return f"data:image/{ext};base64,{b64_string}"
        except Exception:
            logging.error(f"error retrieving file from s3", exc_info=True)
            return None

    def _parse_b64_encoded_image_to_binary(self, b64_string: str) -> str:
        if "base64," in b64_string:
            b64_string = b64_string.split("base64,")[-1]
        return base64.b64decode(b64_string, validate=True)  # binary

    def upload_b64_encoded_image(self, b64_image: str, file_name: str) -> bool:
        """Take User submitted URI Image and upload to S3"""
        try:
            binary = self._parse_b64_encoded_image_to_binary(b64_string=b64_image)
            image_buffer = BytesIO(binary)

            # Validate incoming "image"
            image = Image.open(image_buffer)
            image.verify()  # Confirms it's a real image

            # Re-open because verify() closes/invalidates the image
            image_buffer = BytesIO(binary)
            image = Image.open(image_buffer)

            content_type = image.get_format_mimetype()

            # Reset buffer pointer
            image_buffer.seek(0)

            self.s3_client.upload_fileobj(
                Fileobj=image_buffer,
                Bucket=OBJECT_STORE_PHOTO_UPLOAD_BUCKET,
                Key=file_name,
                ExtraArgs={"ContentType": content_type},
            )
            return True
        except ClientError as e:
            log.error(f"Error Uploading Image to S3: {e}")
            return False
        except Exception as e:
            log.error(e)
            return False

    def generate_presigned_url_with_key(self, key) -> Optional[str]:
        """
        Generate presigned url for display from S3 bucket
        Returns None if there is no key or the url could not be generated.
        """
        if not key:
            return None

        try:
            return self.s3_client.generate_presigned_url(
                "get_object",
                Params={"Bucket": OBJECT_STORE_PHOTO_UPLOAD_BUCKET, "Key": key},
                ExpiresIn=3600,
            )
        except (ClientError, BotoCoreError) as e:
            log.error("Failed to get presigned for key %r:", key)
            return None

    def generate_new_presigned_url(self, relative_file_path, mimeType):
        if not relative_file_path or not mimeType:
            raise ValueError("relative_file_path and mimeType are required")

        try:
            return self.s3_client.generate_presigned_url(
                ClientMethod="put_object",
                Params={
                    "Bucket": OBJECT_STORE_PHOTO_UPLOAD_BUCKET,
                    "Key": relative_file_path,
                    "ContentType": mimeType,
                },
                ExpiresIn=1800,
            )
        except (ClientError, BotoCoreError) as e:
            log.error("Failed to generate presigned for path %r", relative_file_path)
            raise

    def check_file_in_s3(self, relative_file_path):
        """
        Checks if file exists in S3 and returns an error if not
        """
        try:
            self.get_image(relative_file_path)
            return True
        except ClientError as e:
            if e.response["Error"]["Code"] in ("404", "NoSuchKey", "NotFound"):
                log.error(f"Could not find file {relative_file_path} in storage: {e}")
                return False
            raise
