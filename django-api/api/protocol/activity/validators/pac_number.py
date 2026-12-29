import re
from typing import Annotated, Optional

from django.core.validators import RegexValidator
from pydantic import AfterValidator, BeforeValidator, Field

# PAC (Pesticide Applicator Certificate) numbers are government-issued license
# numbers. They are digit strings which may carry leading zeros, so they are
# never treated as integers. Historical rows may contain "" or the literal
# "None"; both remain valid so that legacy records can still be edited.
PAC_NUMBER_MAX_LENGTH = 16
PAC_NUMBER_REGEX = r"^(None|[0-9]*)$"
PAC_NUMBER_ERROR = (
    'PAC number must be empty, "None", or digits only (leading zeros allowed)'
)

_PAC_NUMBER_PATTERN = re.compile(PAC_NUMBER_REGEX)

pac_number_validator = RegexValidator(regex=PAC_NUMBER_REGEX, message=PAC_NUMBER_ERROR)


def normalize_pac_number(value):
    """Trim whitespace. Non-string input (e.g. legacy ints) is stringified."""
    if value is None:
        return None
    return str(value).strip()


def validate_pac_number(value: Optional[str]) -> Optional[str]:
    if value is not None and not _PAC_NUMBER_PATTERN.match(value):
        raise ValueError(PAC_NUMBER_ERROR)
    return value


PACNumberStr = Annotated[
    str,
    BeforeValidator(normalize_pac_number),
    Field(max_length=PAC_NUMBER_MAX_LENGTH),
    AfterValidator(validate_pac_number),
]
