import { PlantRecordWithMetadataOut } from 'api/api-schema';
import { createContext } from 'react';

type ContextType = {
  data?: PlantRecordWithMetadataOut['data'];
};
const ActivityContext = createContext<ContextType>({});

export default ActivityContext;
