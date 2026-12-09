import { PlantRecordWithMetadataOut } from 'api/api-schema';
import { useCallback, useEffect, useRef, useState } from 'react';
import UserSettings from 'state/actions/userSettings/UserSettings';
import { getCurrentJWT } from 'state/sagas/auth/auth';
import { RecordCacheServiceFactory } from 'utils/record-cache/context';
import { useDispatch, useSelector } from 'utils/use_selector';

const useFetchActivity = (id: string | undefined) => {
  const abortRef = useRef<AbortController | null>(null);
  const API_V2_BASE = useSelector((state) => state.Configuration.current.runtime.API_V2_BASE);
  const connected = useSelector((state) => state.Network.connected);
  const MOBILE = useSelector((state) => state.Configuration.current.build.MOBILE);
  const offlineLocalActivities = useSelector((state) => state.OfflineActivity.serializedActivities);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isNotFound, setIsNotFound] = useState<boolean>(false);
  const [activity, setActivity] = useState<PlantRecordWithMetadataOut>();
  const dispatch = useDispatch();

  const fetchRecord = useCallback(async () => {
    if (!id) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    // Reset boolean states
    setIsLoading(true);
    setIsNotFound(false);
    try {
      // Fetch from API When Connected
      if (connected) {
        const res = await fetch(`${API_V2_BASE}/ninja/activities/${id}`, {
          headers: { Authorization: await getCurrentJWT() }
        });
        if (signal.aborted) return;
        if (res?.ok) {
          const form = await res.json();
          if (signal.aborted) return;
          setActivity(form);
          return;
        }
      }

      if (MOBILE) {
        // Check if record exists on the device only
        const record = offlineLocalActivities?.[id];
        if (record) {
          const data = JSON.parse(record.data);
          setActivity({
            data: data,
            available_actions: ['DELETE', 'EDIT', 'SUBMIT'] as PlantRecordWithMetadataOut['available_actions'],
            metadata: {},
            permissions: {}
          } as PlantRecordWithMetadataOut);
          return;
        }
        const service = await RecordCacheServiceFactory.getPlatformInstance();
        const offlineRecord = await service.loadActivity(id);
        // Try accessing the devices cached records
        if (signal.aborted) return;
        if (offlineRecord) {
          setActivity({
            data: offlineRecord,
            available_actions: [] as PlantRecordWithMetadataOut['available_actions'],
            metadata: {},
            permissions: {}
          } as PlantRecordWithMetadataOut);
          return;
        }
      }
      if (signal.aborted) return;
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
  }, [API_V2_BASE, id, MOBILE, connected, offlineLocalActivities]);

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
