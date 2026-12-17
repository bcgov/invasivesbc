import { useFormContext, useWatch } from 'react-hook-form';
import { BugReport, Error } from '@mui/icons-material';
import { Fragment, MouseEvent, TouchEvent, useContext, useMemo, useState } from 'react';
import { FormSchema } from '../interfaces';
import getDefaultFormState from '../builders/getDefaultState';
import CreateLinkedActivityButton from './CreateLinkedActivityButton';
import CustomPopover from 'UI/Reusable/CustomPopover/CustomPopover';
import FormActions from 'state/actions/activity/FormActions';
import { useDispatch, useSelector } from 'utils/use_selector';
import Prompt from 'state/actions/prompts/Prompt';
import { Debug } from 'UI/Reusable/Predicates/Debug';
import Activity from 'state/actions/activity/Activity';
import Button from 'UI/Reusable/Button/Button';
import { useNavigate } from 'react-router';
import { MetadataContext } from './context';
import { ActivityStatus } from 'sharedAPI';

type PropTypes = {
  mode: 'readonly' | 'submission';
};
/**
 * @desc Popover menu for form controls, handle Submit/Draft/Duplication fields.
 */
const FormControl = ({ mode }: PropTypes) => {
  const { actions } = useContext(MetadataContext);

  const handleOpenMenu = (evt: MouseEvent<HTMLElement> | TouchEvent<HTMLElement>) => {
    trigger();
    setAnchorEl(evt.currentTarget);
  };

  const handleRefetchForm = () => {
    const id = getValues('id');
    if (id) dispatch(Activity.getActivity(id));
  };
  const handleDelete = () => {
    dispatch(
      Prompt.confirmation({
        prompt: 'Are you sure you want to delete your record?',
        title: 'Delete Form?',
        confirmText: 'Delete this record',
        callback: (confirmation: boolean) => {
          if (confirmation) {
            dispatch(FormActions.delete()).then((r) => {
              if (r.meta.requestStatus === 'fulfilled') {
                // force rerender, resetting the RHF state to blank
                navigate('/submission/activity/form');
              }
            });
          }
        }
      })
    );
  };

  const handleClear = () => {
    dispatch(
      Prompt.confirmation({
        prompt: 'Do you want to clear your form? You will lose all progress.',
        title: 'Clear Form',
        confirmText: 'Clear form',
        callback: (confirmation: boolean) => {
          if (confirmation) {
            dispatch(FormActions.clearFormState());
            const newState = {
              ...getDefaultFormState(subtype!, { created_by: created_by }),
              id: formState?.id,
              short_id: formState?.short_id
            };
            reset(newState);
          }
        }
      })
    );
  };

  const handleDuplicateForm = () => {
    const v = getValues();
    if (!v) return;
    dispatch(FormActions.startDuplicateForm(v));
  };

  const saveToDraft = async () => {
    const data = getValues();
    if (MOBILE) {
      dispatch(FormActions.saveMobileForm({ data, type: 'draft' }));
      navigate(`/Records/Activity/${data.id}/form`);
    } else {
      const res = await dispatch(FormActions.sendForm({ data, type: 'draft' }));
      if (res.meta.requestStatus === 'fulfilled') {
        navigate(`/Records/Activity/${data.id}/form`);
      }
    }
  };

  const {
    getValues,
    control,
    reset,
    trigger,
    formState: { disabled, errors }
  } = useFormContext<FormSchema>();

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const MOBILE = useSelector((state) => state.Configuration.current.build.MOBILE);
  const ONLINE = useSelector((state) => state.Network.connected);

  const isFormSubmitted = useWatch({ control, name: 'form_status' }) === ActivityStatus.SUBMITTED;
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const formState = useSelector((state) => state.ActivityPage?.formState);

  const [subtype, created_by] = useWatch({ control, name: ['subtype', 'created_by'] });

  const canDelete: boolean = useMemo(() => {
    return !!actions?.includes('DELETE');
  }, [actions]);

  const canSubmit: boolean = useMemo(() => {
    return !!actions?.includes(isFormSubmitted ? 'EDIT' : 'SUBMIT');
  }, [actions, isFormSubmitted]);

  const menuText = (() => {
    if (mode === 'readonly') {
      return 'Actions';
    } else if (mode === 'submission') {
      return 'Save Menu';
    }
  })();

  const doesFormExist = !!subtype;
  return (
    <>
      <Button type="button" size="sm" className="form-popover-anchor" onClick={handleOpenMenu}>
        {menuText}
      </Button>

      <CustomPopover closeAfterPress buttonOverrideOptions={{ anchorEl, setAnchorEl }}>
        <div id="form-popover-menu">
          {Object.keys(errors).length > 0 && (
            <div className="error-warning">
              <Error color="error" />
              <p>Error(s) in form: ({Object.keys(errors).length})</p>
            </div>
          )}
          {mode === 'readonly' && (
            <Fragment>
              <CreateLinkedActivityButton />
              <Debug>
                <Button type="button" className="control-button" onClick={handleRefetchForm}>
                  <BugReport /> Refetch Form
                </Button>
              </Debug>
              <Button className="control-button" onClick={handleDuplicateForm}>
                Duplicate Form
              </Button>
            </Fragment>
          )}
          {mode === 'submission' && (
            <Fragment>
              {/* Type="Submit" is tied to react-hook-form, it will handle the submission logic. // Errors don't need to be
                  accounted for in disabling, since the rhf will pan to the error */}
              <Button type="submit" className="control-button" form="activity-form" disabled={disabled || !canSubmit}>
                {isFormSubmitted ? 'Save changes' : 'Submit'}
              </Button>
              {!isFormSubmitted && (
                <>
                  <Button className="control-button" disabled={disabled || !canSubmit} onClick={saveToDraft}>
                    Save as Draft
                  </Button>
                  <Button
                    className="control-button"
                    disabled={disabled || !canSubmit || !doesFormExist}
                    onClick={handleClear}
                  >
                    Clear Form
                  </Button>
                </>
              )}
              {canDelete && ONLINE && (
                <Button className="control-button" disabled={disabled} onClick={handleDelete}>
                  Delete
                </Button>
              )}
            </Fragment>
          )}
        </div>
      </CustomPopover>
    </>
  );
};

export default FormControl;
