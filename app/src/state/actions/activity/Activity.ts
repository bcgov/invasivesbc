import { createAction, createAsyncThunk } from '@reduxjs/toolkit';
import { ActivityStatus } from 'sharedAPI';
import { FieldError } from '@rjsf/utils';
import Offline from './Offline';
import Photos from './Photos';
import Suggestions from './Suggestions';
import AutoFill from './AutoFill';
import ChemicalTreatments from './ChemicalTreatments';
import IActivityPermissions from 'interfaces/IActivityPermissions';
import UserRecord from 'interfaces/UserRecord';
import { getCurrentJWT } from 'state/sagas/auth/auth';
import { RootState } from 'state/reducers/rootReducer';
import { RecordCacheServiceFactory } from 'utils/record-cache/context';
import { PlantRecordWithMetadataOut, RecordAction } from 'api/api-schema';
import { activityPermissionActions } from 'utils/activityPermissions';
import FormCode from 'interfaces/FormCode';
import formAlerts from 'constants/alerts/formAlerts';
import Alerts from 'state/actions/alerts/Alerts';
import { OfflineActivitySyncState } from 'state/reducers/offlineActivity';

interface INewActivity {
  type: string;
  subType: string;
}

interface ISaveNetwork {
  activity_id: string;
  updatedFormData?: Record<string, any>;
  form_status?: ActivityStatus;
}

interface ICreateLocal {
  id: string;
  data: Record<string, any>;
}

interface ActivityTableRowRequest {
  recordSetID: string | number;
  tableFiltersHash: string;
  page: number;
  limit: number;
}

/** Errors used in RJSF Validation */
interface IActivityError {
  [key: PropertyKey]: FieldError;
}

interface ActivityTableRowGetRequest extends ActivityTableRowRequest {
  filterObj: Record<PropertyKey, any>;
}

interface ActivityTableRowsGetSuccess extends ActivityTableRowRequest {
  rows: Record<PropertyKey, any>[];
  totalRecords: number;
}

interface IGetSuccess {
  activity: UserRecord;
  permissions: IActivityPermissions;
}

interface IActivityFormChangeRequest {
  eventFormData: UserRecord;
}

interface SwitchRecordSetPayload {
  setId: string;
  type: 'Activity' | 'IAPP';
}

class Activity {
  private static readonly PREFIX = 'Activity';
  static readonly Offline = Offline;
  static readonly Photo = Photos;
  static readonly Suggestions = Suggestions;
  static readonly Autofill = AutoFill;
  static readonly ChemicalTreatments = ChemicalTreatments;
  static readonly createReq = createAction<INewActivity>(`${this.PREFIX}/createReq`);
  static readonly createNetwork = createAction<Record<string, any>>(`${this.PREFIX}/createNetwork`);
  static readonly updateGeoFailure = createAction<Record<string, any>>(`${this.PREFIX}/updateGeoFailure`);
  static readonly saveNetworkRequest = createAction<ISaveNetwork>(`${this.PREFIX}/saveNetworkRequest`);
  static readonly getNetworkRequest = createAction<string>(`${this.PREFIX}/getNetworkRequest`);
  static readonly save = createAction(`${this.PREFIX}/save`);
  static readonly saveSuccess = createAction<Record<string, any>>(`${this.PREFIX}/saveSuccess`);
  static readonly createLocal = createAction<ICreateLocal>(`${this.PREFIX}/createLocal`);
  static readonly createSuccess = createAction<string>(`${this.PREFIX}/createSuccess`);
  static readonly deleteReq = createAction(`${this.PREFIX}/deleteReq`);
  static readonly deleteNetwork = createAction(`${this.PREFIX}/deleteNetwork`);
  static readonly deleteSuccess = createAction(`${this.PREFIX}/deleteSuccess`);
  static readonly deleteFailure = createAction(`${this.PREFIX}/deleteFailure`);
  static readonly submit = createAction(`${this.PREFIX}/submit`);
  static readonly paste = createAction(`${this.PREFIX}/paste`);
  static readonly copy = createAction(`${this.PREFIX}/copy`);
  static readonly copySuccess = createAction<Record<string, any>>(`${this.PREFIX}/copySuccess`);
  static readonly get = createAction<string>(`${this.PREFIX}/get`);

  /** Fetch Record from Django API */
  static readonly getActivity = createAsyncThunk(
    `${this.PREFIX}/getActivity`,
    async (id: string, { getState, rejectWithValue, dispatch }) => {
      const { Configuration, Network, OfflineActivity }: RootState = getState() as RootState;
      const MOBILE = Configuration.current.build.MOBILE;
      const ONLINE = Network.connected;

      // Step 1: Check if Record is in our Serialized Activities
      if (MOBILE) {
        const serializedActivities = OfflineActivity.serializedActivities;
        const record = serializedActivities?.[id];
        if (record && (record.sync_state !== OfflineActivitySyncState.SYNCHRONIZED || !ONLINE)) {
          /* 
            Pull the current record from localState as its either been modified, or we're not online.
            These are locally created records created by the user, grant regular permissions.

            Send an alert about where the record came from.
            May prove helpful in communicating to a user if they modified locally, but later modified on web or something
           */
          dispatch(Alerts.create(formAlerts.recordRetrievedFromLocal));
          return {
            data: JSON.parse(record.data),
            available_actions: ['EDIT', 'DELETE', 'SUBMIT'] as Array<RecordAction>,
            metadata: undefined
          };
        }
      }
      // Step 2. Check the API
      if (ONLINE) {
        /*
          Fetch Record from the API (standard action)
          There's no need to alert a user here as this is the standard route
         */
        if (Network.connected) {
          const req = await fetch(`${Configuration.current.runtime.API_V2_BASE}/ninja/activities/${id}`, {
            headers: { Authorization: await getCurrentJWT() }
          });
          if (req?.ok) {
            const { data, permissions, metadata } = (await req.json()) as PlantRecordWithMetadataOut;
            return { data, available_actions: activityPermissionActions(permissions), metadata };
          }
        }
      }
      // Step 3. Check Local cache(s) for record
      if (MOBILE) {
        // If found, don't grant users any permissions as they're a fixed point in time and may be out of sync.
        const service = await RecordCacheServiceFactory.getPlatformInstance();
        const offlineRecord = await service.loadActivity(id);
        if (offlineRecord) {
          dispatch(Alerts.create(formAlerts.recordRetrievedFromCache));
          return {
            data: offlineRecord,
            available_actions: [] as Array<RecordAction>,
            metadata: undefined
          };
        }
      }
      // Despite our best efforts, there was no record to be found.
      return rejectWithValue(404);
    }
  );

  static readonly getLocal = createAction<string>(`${this.PREFIX}/getLocal`);
  static readonly getSuccess = createAction<IGetSuccess>(`${this.PREFIX}/getSuccess`);
  static readonly getFailure = createAction(`${this.PREFIX}/getFailure`, (arg?: Response) => ({
    payload: arg
  }));
  static readonly refreshFormCodes = createAsyncThunk(`${this.PREFIX}/refreshFormCodes`, async (_, { getState }) => {
    const { Configuration }: RootState = getState() as RootState;
    const response = await fetch(`${Configuration.current.runtime.API_V2_BASE}/codes`, {
      headers: { Authorization: await getCurrentJWT() }
    });
    const formCodes = await response.json();
    const mappedCodes = {};
    for (const arr of formCodes) {
      if (arr.length === 0) continue;
      mappedCodes[arr[0]?.table] = arr.sort((a, b) => a?.sort_order - b?.sort_order);
    }
    return mappedCodes as Record<PropertyKey, Array<FormCode>>;
  });
  static readonly getRows = createAction<ActivityTableRowRequest>(`${this.PREFIX}/getRows`);
  static readonly getRowsRequest = createAction<ActivityTableRowGetRequest>(`${this.PREFIX}/getRowsRequest`);
  static readonly getRowsOnline = createAction<ActivityTableRowGetRequest>(`${this.PREFIX}/getRowsOnline`);
  static readonly getRowsOffline = createAction<ActivityTableRowGetRequest>(`${this.PREFIX}/getRowsOffline`);
  static readonly getRowsSuccess = createAction<ActivityTableRowsGetSuccess>(`${this.PREFIX}/getRowsSuccess`);

  static readonly setErrors = createAction<IActivityError[]>(`${this.PREFIX}/setErrors`);
  static readonly buildFormSchema = createAction(`${this.PREFIX}/buildFormSchema`, (formCreatedByUser: boolean) => ({
    payload: { formCreatedByUser }
  }));
  static readonly buildFormSchemaSuccess = createAction(
    `${this.PREFIX}/buildFormSchemaSuccess`,
    ({ schema, uiSchema }) => ({
      payload: { schema, uiSchema }
    })
  );
  static readonly onFormChangeRequest = createAction<UserRecord>(`${this.PREFIX}/onFormChangeRequest`);
  static readonly OnFormChangeRequestSuccess = createAction<UserRecord>(`${this.PREFIX}/onFormChangeRequestSuccess`);

  static readonly loadActivityIfRequired = createAction<string>(`${this.PREFIX}/loadActivityIfRequired`);
  static readonly switchRecordSet = createAction<SwitchRecordSetPayload>(`${this.PREFIX}/switchRecordSet`);
}

export default Activity;
export type {
  IActivityFormChangeRequest,
  INewActivity,
  ICreateLocal,
  ActivityTableRowsGetSuccess,
  ActivityTableRowGetRequest,
  IActivityError,
  ActivityTableRowRequest,
  SwitchRecordSetPayload
};
