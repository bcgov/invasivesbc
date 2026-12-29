from deepdiff.operator import BaseOperator
from shapely.geometry import shape
from shapely import normalize

COORD_PRECISION = 1e-6


class AtomicFieldOperator(BaseOperator):
    """
    Custom Operator for DeepDiff to treat a declared Object as one item, instead of comparing nested properties
    e.g.: GeoJSON objects.
    """

    def give_up_diffing(self, level, diff_instance):
        a = normalize(shape(level.t1))
        b = normalize(shape(level.t2))
        equals = a.equals_exact(b, tolerance=1e-4)

        if not equals:
            diff_instance.custom_report_result(
                "values_changed",
                level,
                {
                    "old_value": level.t1,
                    "new_value": level.t2,
                },
            )
        return True
