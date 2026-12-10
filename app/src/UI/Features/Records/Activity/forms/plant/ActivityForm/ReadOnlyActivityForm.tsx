import { useForm, FormProvider } from 'react-hook-form';
import { useEffect, useMemo } from 'react';
import { NavLink, useNavigate, useParams } from 'react-router';
import { EditDocument } from '@mui/icons-material';
import Form from './Form';
import Photos from './Photos';
import RecordNotFound from './RecordNotFound/RecordNotFound';
import RecordMetadata from 'UI/Features/Records/Activity/forms/common/RecordMetadata/RecordMetadata';
import { FormSchema } from 'UI/Features/Records/Activity/forms/plant/interfaces';
import DebugFormData from 'UI/Features/Records/Activity/forms/debug/DebugFormData';
import BackButton from 'UI/Reusable/BackButton/BackButton';
import LoadingPage from 'UI/Features/SystemStatusPages/LoadingPage/LoadingPage';
import FormControl from './FormControl';
import useFetchActivity from 'hooks/useFetchActivity';
import './activityForm.css';
import Button from 'UI/Reusable/Button/Button';
import { useDispatch } from 'utils/use_selector';
import Activity from 'state/actions/activity/Activity';
import MapActions from 'state/actions/map';
import { GeoJSON } from 'geojson';
import { MetadataContext } from './context';

const ReadOnlyActivityForm = () => {
  enum Mode {
    Photo = 'photos',
    Form = 'form'
  }

  const { id, mode } = useParams<{ id: string; mode: Mode }>();
  const formMethods = useForm<FormSchema>({ disabled: true });

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { activity, isLoading, isNotFound } = useFetchActivity(id);

  const handleEditRecord = async () => {
    if (!userCanEdit || !id) return;
    const res = await dispatch(Activity.getActivity(id));
    if (res.meta.requestStatus === 'fulfilled') {
      navigate('/submission/activity/form');
    }
  };

  const userCanEdit: boolean = useMemo(() => {
    if (!activity) return false;
    return !!activity.available_actions.includes('EDIT');
  }, [activity]);

  useEffect(() => {
    if (!activity) return;
    formMethods.reset(activity.data as unknown as FormSchema);
    if (activity?.data?.shape) {
      dispatch(MapActions.setCurrentReadonlyActivityShape(activity.data.shape as unknown as GeoJSON));
    }
  }, [activity, formMethods]);

  if (isLoading) return <LoadingPage />;
  if (isNotFound || !activity) return <RecordNotFound />;
  const { metadata, available_actions } = activity; // Destructure for readability
  return (
    <MetadataContext.Provider value={{ metadata: metadata, actions: available_actions }}>
      <div className="activity-page">
        <nav>
          {Object.values(Mode ?? {}).map((m) => (
            <NavLink className={'form-nav'} replace to={`/Records/Activity/${id}/${m}`} key={m} end={true}>
              {m}
            </NavLink>
          ))}
        </nav>
        <div className="back-button">
          <BackButton />
        </div>
        <FormProvider {...formMethods}>
          <form autoComplete={'off'} id="activity-form">
            <RecordMetadata />
            {userCanEdit && (
              <Button className="form-edit-button" onClick={handleEditRecord}>
                <EditDocument /> Edit this record
              </Button>
            )}
            <div className={`form-section ${mode === Mode.Form ? 'active' : ''}`}>
              <Form />
            </div>
            <div className={`form-section ${mode === Mode.Photo ? 'active' : ''}`}>
              <Photos />
            </div>
            <FormControl mode="readonly" />
            <DebugFormData />
          </form>
        </FormProvider>
      </div>
    </MetadataContext.Provider>
  );
};

export default ReadOnlyActivityForm;
