import { useForm, SubmitHandler, FormProvider, useWatch, useFormState } from 'react-hook-form';
import { useCallback, useEffect } from 'react';
import debounce from 'lodash.debounce';
import { NavLink, useNavigate, useParams } from 'react-router';
import Form from './Form';
import Photos from './Photos';
import FormControl from './FormControl';
import RecordNotFound from './RecordNotFound/RecordNotFound';
import { useDispatch, useSelector } from 'utils/use_selector';
import FormActions from 'state/actions/activity/FormActions';
import RecordMetadata from 'UI/Features/Records/Activity/forms/common/RecordMetadata/RecordMetadata';
import { FormSchema } from 'UI/Features/Records/Activity/forms/plant/interfaces';
import getDefaultFormState from 'UI/Features/Records/Activity/forms/plant/builders/getDefaultState';
import DebugFormData from 'UI/Features/Records/Activity/forms/debug/DebugFormData';
import BackButton from 'UI/Reusable/BackButton/BackButton';
import LoadingPage from 'UI/Features/SystemStatusPages/LoadingPage/LoadingPage';
import NoActiveForm from './NoActiveForm/NoActiveForm';
import { ActivityStatus } from 'sharedAPI';
import { MetadataContext } from './context';
import './activityForm.css';

const FORM_UPDATE_THROTTLE_DELAY = 1000; //ms
const FORM_UPDATE_MAX_DELAY = 5000; //ms

const ActivityForm = () => {
  enum Mode {
    Photo = 'photos',
    Form = 'form'
  }

  const { mode } = useParams<{ mode: Mode }>();

  /**
   * Update Geometry related fields when Redux state of Geom changes
   */
  const updateGeometryState = () => {
    const GEOM_FIELDS: Array<keyof FormSchema> = [
      'area_m',
      'shape',
      'latitude',
      'longitude',
      'utm_zone',
      'utm_easting',
      'utm_northing'
    ] as const;

    GEOM_FIELDS.forEach((f) => {
      if (geometry_details?.[f] == undefined) {
        resetField(f, { defaultValue: '' });
      } else {
        setValue(f, geometry_details[f], {
          shouldDirty: true,
          shouldValidate: true
        });
      }
    });
  };

  // Redux state Handler
  const debouncedFormChange = useCallback(
    debounce(() => dispatch(FormActions.updateState(getValues())), FORM_UPDATE_THROTTLE_DELAY, {
      maxWait: FORM_UPDATE_MAX_DELAY,
      leading: false,
      trailing: true
    }),
    []
  );

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const metadata = useSelector((state) => state.ActivityPage?.formMetadata);
  const actions = useSelector((state) => state.ActivityPage?.recordActions);

  const geometry_details = useSelector((state) => state.ActivityPage?.geometry_details);
  const currentState = useSelector((state) => state.ActivityPage?.formState);
  const baseline = useSelector((state) => state.ActivityPage?.baselineForm);
  const subtype = useSelector((state) => state.ActivityPage?.formType);
  const recordNotFound = useSelector((state) => state.ActivityPage?.recordNotFound);
  const currentUser = useSelector((state) => state.Auth?.username) ?? undefined;
  const MOBILE = useSelector((state) => state.Configuration.current.build.MOBILE);
  const isLoading = useSelector((state) => state.ActivityPage?.loading);
  const displayName = useSelector((state) => state.Auth?.displayName);

  const methods = useForm<FormSchema>({
    mode: 'onChange',
    defaultValues: getDefaultFormState(subtype!, { created_by: currentUser, participant: displayName })
  });

  // Destructure props used at this level
  const {
    handleSubmit,
    getValues,
    reset,
    control,
    resetField,
    setValue,
    formState: { isDirty }
  } = methods;

  const { isSubmitSuccessful } = useFormState({ control });

  const formValues = useWatch({ control });
  const onSubmit: SubmitHandler<FormSchema> = async (data) => {
    if (MOBILE) {
      // Update the status here to reflect edge case where user submits, then re-enters via Submission tab and sees 'Draft' still
      setValue('form_status', ActivityStatus.SUBMITTED);
      dispatch(FormActions.saveMobileForm({ data, type: 'submit' }));
    } else {
      const res = await dispatch(FormActions.sendForm({ data, type: 'submit' }));
      if (res.meta.requestStatus !== 'fulfilled') {
        // Block RHF isSubmitSuccessful resolver
        throw new Error('Redux action failed');
      }
    }
  };

  /** Trigger Geometry Updates when Redux state changes */
  useEffect(() => {
    updateGeometryState();
  }, [geometry_details]);

  useEffect(() => {
    // Only sync with redux when user changes something. Enables users to tab in/out of form section without loss.
    if (isDirty) {
      debouncedFormChange();
    }
  }, [formValues, isDirty]);

  useEffect(() => {
    const newFormLoadedFromExisting = currentState !== undefined && !isDirty;
    if (!newFormLoadedFromExisting) return;
    if (baseline) {
      // set baseline as the initial form, then immediately replace. Keeps all changes accurately reflected between renders (isDirty state)
      reset(structuredClone(baseline));
      reset(structuredClone(currentState), { keepDefaultValues: true });
    } else {
      reset(structuredClone(currentState));
    }
  }, [currentState]);

  useEffect(() => {
    if (isSubmitSuccessful) {
      setTimeout(() => navigate(`/Records/Activity/${formValues?.id}/form`), 75);
    }
  }, [isSubmitSuccessful]);

  if (recordNotFound) return <RecordNotFound />;
  if (isLoading) return <LoadingPage />;
  if (!formValues?.subtype) return <NoActiveForm />;
  return (
    <MetadataContext.Provider value={{ metadata, actions }}>
      <div className="activity-page">
        <nav>
          {Object.values(Mode ?? {}).map((m) => (
            <NavLink className={'form-nav'} replace to={`/submission/activity/${m}`} key={m} end={true}>
              {m}
            </NavLink>
          ))}
        </nav>
        <div className="back-button">
          <BackButton />
        </div>
        <FormProvider {...methods}>
          <form autoComplete={'off'} id="activity-form" onSubmit={handleSubmit(onSubmit)}>
            <RecordMetadata />
            {/* Use conditional Rendering so RHF Doesn't unmount fields in its validation step on submit */}
            <div className={`form-section ${mode === Mode.Form ? 'active' : ''}`}>
              <Form />
            </div>
            <div className={`form-section ${mode === Mode.Photo ? 'active' : ''}`}>
              <Photos />
            </div>

            <FormControl mode="submission" />
            <DebugFormData />
          </form>
        </FormProvider>
      </div>
    </MetadataContext.Provider>
  );
};

export default ActivityForm;
