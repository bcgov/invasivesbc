import { createAction, createAsyncThunk } from '@reduxjs/toolkit';
import { Feature, GeoJSON } from 'geojson';
import { ActivityStatus, ActivitySubtypes } from 'sharedAPI';
import Alerts from 'state/actions/alerts/Alerts';
import { PlantRecordWithMetadataOut, RecordAction } from 'api/api-schema';
import { RecordSetType } from 'interfaces/UserRecordSet';
import { RootState } from 'state/reducers/rootReducer';
import getDefaultFormState from 'UI/Features/Records/Activity/forms/plant/builders/getDefaultState';
import { FormSchema } from 'UI/Features/Records/Activity/forms/plant/interfaces';
import { IQueryParams } from 'utils/record-cache';
import { RecordCacheServiceFactory } from 'utils/record-cache/context';
import { AlertSeverity, AlertSubjects } from 'constants/alertEnums';
import EFilterType from 'constants/EFilterType';
import { getCurrentJWT } from 'state/sagas/auth/auth';
import formAlerts from 'constants/alerts/formAlerts';
import transformPydanticErrors from 'utils/transformPydanticErrors';
import createRecordId from 'utils/createRecordId';
import { activityPermissionActions } from 'utils/activityPermissions';

const getCreationActions = async (subtype: ActivitySubtypes, state: RootState): Promise<RecordAction[]> => {
  if (!state.Network.connected) throw new Error('Creating a record requires an online permission check.');
  const response = await fetch(
    `${state.Configuration.current.runtime.API_V2_BASE}/ninja/activities/creation-permissions/${encodeURIComponent(subtype)}`,
    { headers: { Authorization: await getCurrentJWT() } }
  );
  if (!response.ok) throw new Error('Unable to check permission to create this record.');
  const result: { can_create: boolean } = await response.json();
  if (!result.can_create) throw new Error('You do not have permission to create this type of record.');
  return ['EDIT', 'SUBMIT'];
};

interface FormSubmission {
  data: FormSchema;
  type: 'submit' | 'draft';
}

interface DuplicateForm {
  subtype: ActivitySubtypes;
  extraFields?: Partial<FormSchema>;
  fullState: FormSchema;
}
interface VerifyLinkedActivity {
  id: string;
}
class FormActions {
  private static readonly PREFIX = 'FormActions';
  static readonly createNewForm = createAsyncThunk(
    `${this.PREFIX}/createNewForm`,
    async (subtype: ActivitySubtypes, { getState, dispatch }) => {
      let available_actions: RecordAction[];
      try {
        available_actions = await getCreationActions(subtype, getState() as RootState);
      } catch (error) {
        dispatch(
          Alerts.create({
            severity: AlertSeverity.Error,
            subject: AlertSubjects.Form,
            content: error instanceof Error ? error.message : 'Unable to check creation permissions.',
            autoClose: 8
          })
        );
        throw error;
      }
      const newFormId = crypto.randomUUID();
      return {
        newFormId,
        subtype,
        available_actions
      };
    }
  );
  static readonly startDuplicateForm = createAction<FormSchema>(`${this.PREFIX}/startDuplicateForm`);
  static readonly delete = createAsyncThunk(
    `${this.PREFIX}/delete`,
    async (_, { getState, rejectWithValue, dispatch }) => {
      const { Auth, ActivityPage, Configuration } = getState() as RootState;

      const hasDeletePermission = !!ActivityPage.recordActions?.includes('DELETE');

      if (!hasDeletePermission) {
        return rejectWithValue('You do not have permission to perform this action.');
      } else if (!ActivityPage?.formState) {
        dispatch(Alerts.create(formAlerts.noActiveForm));
        return rejectWithValue('No Active Form');
      } else if (!Auth.username) {
        dispatch(Alerts.create(formAlerts.insufficientDeletePermission));
        return rejectWithValue('Not Authorized');
      }

      const API_V2_BASE = Configuration.current.runtime.API_V2_BASE;
      const res = await fetch(`${API_V2_BASE}/ninja/activities/${ActivityPage.formState?.id}`, {
        method: 'DELETE',
        headers: { Authorization: await getCurrentJWT(), 'Content-Type': 'application/json' }
      });

      if (res.ok) dispatch(Alerts.create(formAlerts.recordDeleted));
      else {
        dispatch(Alerts.create(formAlerts.recordCouldNotBeDeleted));
        return rejectWithValue('Server side issue occured.');
      }
    }
  );

  static readonly duplicateForm = createAsyncThunk(
    `${this.PREFIX}/duplicateForm`,
    async ({ subtype, extraFields, fullState }: DuplicateForm, { getState, dispatch }) => {
      let available_actions: RecordAction[];
      try {
        available_actions = await getCreationActions(subtype, getState() as RootState);
      } catch (error) {
        dispatch(
          Alerts.create({
            severity: AlertSeverity.Error,
            subject: AlertSubjects.Form,
            content: error instanceof Error ? error.message : 'Unable to check creation permissions.',
            autoClose: 8
          })
        );
        throw error;
      }
      const { Auth } = getState() as RootState;
      if (!fullState) throw new Error('Formstate is null');
      if (!Auth.username) throw new Error('No authenticated user');
      const duplicatedForm = fullState;
      // Reset record specific details.
      duplicatedForm.created_by = Auth.username;
      duplicatedForm.form_status = ActivityStatus.DRAFT;
      duplicatedForm.date = new Date().toISOString().substring(0, 10);

      const { id, short_id } = createRecordId(subtype);
      duplicatedForm.id = id;
      duplicatedForm.short_id = short_id;
      if (duplicatedForm.subtype !== subtype) {
        // For mismatched subtype, remove all the subtype_data
        duplicatedForm.subtype = subtype;
        const { subtype_data, type } = getDefaultFormState(subtype);
        Object.assign(duplicatedForm, { subtype_data, type });
      }
      if (extraFields) Object.assign(duplicatedForm, extraFields);
      return {
        data: duplicatedForm as FormSchema,
        available_actions,
        metadata: {} as PlantRecordWithMetadataOut['metadata']
      };
    }
  );
  static readonly clearFormState = createAction(`${this.PREFIX}/clearFormState`);
  static readonly updateGeometry = createAction<Feature | GeoJSON>(`${this.PREFIX}/updateGeometry`);
  static readonly interceptGeometry = createAction<Feature | GeoJSON>(`${this.PREFIX}/interceptGeometry`);

  static readonly validateManualLinkedId = createAsyncThunk(
    `${this.PREFIX}/validateManualLinkedId`,
    async ({ id }: VerifyLinkedActivity, { getState, dispatch }) => {
      const state: RootState = getState() as RootState;
      const BASE_API = state.Configuration.current.runtime.API_V2_BASE;
      const MOBILE = state.Configuration.current.build.MOBILE;
      const ONLINE = state.Network.connected;
      if (ONLINE) {
        // Check online for records existence
        const res = await fetch(`${BASE_API}/activities/resolve/${id}`, {
          headers: { Authorization: await getCurrentJWT(), 'Content-Type': 'application/json' }
        });
        if (res.ok) {
          const record = await res.json();
          return {
            label: `${record.short_id} | ${record.date} | ${record.created_by}`,
            full: record.id as string
          };
        }
      }
      if (MOBILE) {
        // Check Cache for records existence
        const service = await RecordCacheServiceFactory.getPlatformInstance();
        const queryObj: IQueryParams = {
          limit: 1,
          tableFilters: [
            {
              field: 'short_id',
              filter: id,
              filterType: EFilterType.Table,
              id: '1',
              operator: 'CONTAINS',
              operator2: 'AND'
            }
          ],
          recordSetType: RecordSetType.Activity,
          selectColumns: ['id', 'short_id', 'activity_date', 'created_by']
        };
        const data = (await service.query(queryObj))[0];
        // Confirm the match in case of partial string matching returns
        if (data.short_id === id)
          return {
            label: `${data.short_id} | ${data.activity_date} | ${data.created_by}`,
            full: data.id as string
          };
      }
      // No Record Found Matching ID.
      dispatch(
        Alerts.create({
          severity: AlertSeverity.Error,
          subject: AlertSubjects.Form,
          content: `Unable to find a record matching "${id}". This entry will be deleted`,
          autoClose: 8
        })
      );
    }
  );

  /**
   * @desc Iterate payload object and convert {code, full} pairs into code strings, reducing payload size.
   */
  static readonly drillAndSimplify = (data: unknown) => {
    if (Array.isArray(data)) {
      return data.map(this.drillAndSimplify);
    }
    if (data !== null && typeof data === 'object') {
      const isCodeObj = 'code' in data && 'full' in data && Object.keys(data).length === 2;
      if (isCodeObj) {
        return data.code;
      }
      const result: Record<string, unknown> = {};
      for (const key in data) {
        if (Object.hasOwn(data, key)) {
          result[key] = this.drillAndSimplify(data[key]);
        }
      }
      return result;
    }
    return data;
  };
  static readonly saveMobileForm = createAction<FormSubmission>(`${this.PREFIX}/saveMobileForm`);
  static readonly sendForm = createAsyncThunk(
    `${this.PREFIX}/sendForm`,
    async ({ type, data }: FormSubmission, { dispatch, getState, rejectWithValue }) => {
      const state: RootState = getState() as RootState;
      const BASE_API = state.Configuration.current.runtime.API_V2_BASE;
      const ONLINE = state.Network.connected;
      const simplified = this.drillAndSimplify(data);
      if (ONLINE) {
        const res = await fetch(`${BASE_API}/ninja/activities/${type}`, {
          method: 'POST',
          headers: {
            Authorization: await getCurrentJWT(),
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(simplified)
        });
        if (!res?.ok) {
          // Request failed, alert user.
          if (res.status === 422) {
            const rawErrors = await res.json();
            const errors = transformPydanticErrors(rawErrors.detail);
            for (const e of errors) {
              dispatch(Alerts.create(e));
            }
          } else {
            dispatch(Alerts.create(formAlerts.recordSubmittedFailure));
            return rejectWithValue(await res.json());
          }
        } else {
          dispatch(Alerts.create(formAlerts.recordSubmittedSuccess));
        }
        const record = (await res.json()) as PlantRecordWithMetadataOut;
        return { ...record, available_actions: activityPermissionActions(record.permissions) };
      }
    }
  );
  static readonly updateState = createAction<FormSchema>(`${this.PREFIX}/updateState`);
}

export default FormActions;
export type { FormSubmission };
