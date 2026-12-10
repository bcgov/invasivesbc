from deepdiff.operator import BaseOperator
import copy

COORD_PRECISION = 6


def _round_geojson(value, precision=COORD_PRECISION):
    """Recursively round floats in a GeoJSON-like structure."""
    clone = copy.deepcopy(value)
    if isinstance(clone, float):
        return round(clone, precision)
    if isinstance(clone, dict):
        return {k: _round_geojson(v, precision) for k, v in value.items()}
    if isinstance(clone, (list, tuple)):
        return [_round_geojson(v, precision) for v in value]
    return value


class AtomicFieldOperator(BaseOperator):
    """
    Custom Operator for DeepDiff to treat a declared Object as one item, instead of comparing nested properties
    e.g.: GeoJSON objects.
    """

    def __init__(self, *args, precision=COORD_PRECISION, **kwargs):
        super().__init__(*args, **kwargs)
        self.precision = precision

    def give_up_diffing(self, level, diff_instance):
        if _round_geojson(level.t1, self.precision) != _round_geojson(
            level.t2, self.precision
        ):
            diff_instance.custom_report_result(
                "values_changed",
                level,
                {
                    "old_value": level.t1,
                    "new_value": level.t2,
                },
            )
        return True
