import { PlantRecordWithMetadataOut } from 'api/api-schema';
import { useCallback, useEffect, useRef, useState } from 'react';
import UserSettings from 'state/actions/userSettings/UserSettings';
import { OfflineActivitySyncState } from 'state/reducers/offlineActivity';
import { getCurrentJWT } from 'state/sagas/auth/auth';
import { RecordCacheServiceFactory } from 'utils/record-cache/context';
import { useDispatch, useSelector } from 'utils/use_selector';

const useFetchActivity = (id: string | undefined) => {
  const abortRef = useRef<AbortController | null>(null);
  const API_V2_BASE = useSelector((state) => state.Configuration.current.runtime.API_V2_BASE);
  const ONLINE = useSelector((state) => state.Network.connected);
  const MOBILE = useSelector((state) => state.Configuration.current.build.MOBILE);
  const offlineLocalActivities = useSelector((state) => state.OfflineActivity.serializedActivities);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isNotFound, setIsNotFound] = useState<boolean>(false);
  const [activity, setActivity] = useState<PlantRecordWithMetadataOut>();
  const dispatch = useDispatch();

  const fetchRecord = useCallback(async () => {
    // As records can come from multiple sources (API, Local Cache, Unsynced Records), there is an influx of abort checks
    if (!id) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    // Reset boolean states
    setIsLoading(true);
    setIsNotFound(false);
    try {
      // Step 1: Check if Record is in our Serialized Activities
      if (MOBILE) {
        const record = offlineLocalActivities?.[id];
        if (record && (record.sync_state !== OfflineActivitySyncState.SYNCHRONIZED || !ONLINE)) {
          const data = JSON.parse(record.data);
          if (signal.aborted) return; // Stale request
          setActivity({
            data: data,
            available_actions: ['DELETE', 'EDIT', 'SUBMIT'] as PlantRecordWithMetadataOut['available_actions'],
            metadata: {},
            permissions: {}
          } as PlantRecordWithMetadataOut);
          return; // Record was found
        }
      }
      // Step 2. Check the API
      if (ONLINE) {
        const res = await fetch(`${API_V2_BASE}/ninja/activities/${id}`, {
          headers: { Authorization: await getCurrentJWT() }
        });
        if (res?.ok) {
          const form = await res.json();
          if (signal.aborted) return; // Stale request
          setActivity(form);
          return; // Record was found
        }
      }

      // Step 3. Check Local cache(s) for record
      if (MOBILE) {
        const service = await RecordCacheServiceFactory.getPlatformInstance();
        const offlineRecord = await service.loadActivity(id);
        if (signal.aborted) return; // Stale request
        if (offlineRecord) {
          setActivity({
            data: offlineRecord,
            available_actions: [] as PlantRecordWithMetadataOut['available_actions'],
            metadata: {},
            permissions: {}
          } as PlantRecordWithMetadataOut);
          return; // Record was found
        }
      }
      if (signal.aborted) return; // Stale request check
      setIsNotFound(true);
    } catch (e) {
      console.error(e);
      setIsNotFound(true);
      setActivity(undefined);
    } finally {
      if (abortRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, [API_V2_BASE, id, MOBILE, ONLINE, offlineLocalActivities]);

  useEffect(() => {
    if (!id) return;
    // Update 'current activity' tab
    dispatch(UserSettings.Activity.updateActiveActivity(id));
    fetchRecord();
    return () => abortRef.current?.abort();
  }, [fetchRecord, dispatch, id]);

  return {
    isLoading,
    isNotFound,
    activity
  };
};

export default useFetchActivity;
