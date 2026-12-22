import { ActivitySubtypes } from 'sharedAPI';
import { FormSchema } from '../interfaces';
import FormActions from 'state/actions/activity/FormActions';
import Button from 'UI/Reusable/Button/Button';
import { useDispatch } from 'utils/use_selector';
import { useFormContext, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { Fragment, useCallback } from 'react';

/**
  @desc Component for adding Form Control buttons to create related records. 
        Results in New form of declared type, with current form as Linked Activity
 */
const CreateLinkedActivityButton = () => {
  const CONFIG = {
    [ActivitySubtypes.Observation_Plant_Aquatic]: [
      {
        label: 'Chemical Treatment',
        links_to: ActivitySubtypes.Treatment_Chemical_Plant_Aquatic
      },
      {
        label: 'Mechanical Treatment',
        links_to: ActivitySubtypes.Treatment_Mechanical_Plant_Aquatic
      },
      {
        label: 'Biocontrol Release',
        links_to: ActivitySubtypes.Biocontrol_Release
      },
      {
        label: 'Biocontrol Dispersal',
        links_to: ActivitySubtypes.Monitoring_Biocontrol_Dispersal_Plant_Terrestrial
      }
    ],
    [ActivitySubtypes.Observation_Plant_Terrestrial]: [
      {
        label: 'Chemical Treatment',
        links_to: ActivitySubtypes.Treatment_Chemical_Plant_Terrestrial
      },
      {
        label: 'Mechanical Treatment',
        links_to: ActivitySubtypes.Treatment_Mechanical_Plant_Terrestrial
      },
      {
        label: 'Biocontrol Release',
        links_to: ActivitySubtypes.Biocontrol_Release
      },
      {
        label: 'Biocontrol Dispersal',
        links_to: ActivitySubtypes.Monitoring_Biocontrol_Dispersal_Plant_Terrestrial
      }
    ],
    [ActivitySubtypes.Treatment_Chemical_Plant_Aquatic]: [
      {
        label: 'Chemical Treatment Monitoring',
        links_to: ActivitySubtypes.Monitoring_Chemical_Plant_Terrestrial_Aquatic
      }
    ],
    [ActivitySubtypes.Treatment_Chemical_Plant_Terrestrial]: [
      {
        label: 'Chemical Treatment Monitoring',
        links_to: ActivitySubtypes.Monitoring_Chemical_Plant_Terrestrial_Aquatic
      }
    ],
    [ActivitySubtypes.Treatment_Mechanical_Plant_Aquatic]: [
      {
        label: 'Mechanical Treatment Monitoring',
        links_to: ActivitySubtypes.Monitoring_Mechanical_Plant_Terrestrial_Aquatic
      }
    ],
    [ActivitySubtypes.Treatment_Mechanical_Plant_Terrestrial]: [
      {
        label: 'Mechanical Treatment Monitoring',
        links_to: ActivitySubtypes.Monitoring_Mechanical_Plant_Terrestrial_Aquatic
      }
    ],
    [ActivitySubtypes.Biocontrol_Release]: [
      {
        label: 'Biocontrol Collection',
        links_to: ActivitySubtypes.Biocontrol_Collection
      },
      {
        label: 'Dispersal Monitoring',
        links_to: ActivitySubtypes.Monitoring_Biocontrol_Dispersal_Plant_Terrestrial
      },
      {
        label: 'Release Monitoring',
        links_to: ActivitySubtypes.Monitoring_Biocontrol_Release_Plant_Terrestrial
      }
    ]
  };

  const dispatch = useDispatch();
  const { control, getValues } = useFormContext<FormSchema>();

  const [subtype, form_status] = useWatch({ control, name: ['subtype', 'form_status'] });
  const navigate = useNavigate();

  const handleClick = useCallback(async (links_to: ActivitySubtypes) => {
    const v = structuredClone(getValues());
    if (!v) return;
    const res = await dispatch(
      FormActions.duplicateForm({
        subtype: links_to,
        fullState: v,
        extraFields: {
          shape: v?.shape,
          linked_activities: [
            {
              label: `${v.short_id} | ${v.date} | ${v.created_by}`,
              full: v.id
            }
          ]
        } as Partial<FormSchema>
      })
    );
    if (res.meta.requestStatus === 'fulfilled') {
      navigate('/submission/activity/form');
    }
  }, []);

  const isSubmitted = form_status === 'Submitted';
  const shouldHideFields = !isSubmitted || !subtype || !CONFIG?.[subtype];

  if (shouldHideFields) return;
  return (
    <Fragment>
      {CONFIG[subtype].map((o) => (
        <Button onClick={() => handleClick(o.links_to)} className="control-button" key={o.links_to}>
          Create {o.label} Entry
        </Button>
      ))}
    </Fragment>
  );
};
export default CreateLinkedActivityButton;
