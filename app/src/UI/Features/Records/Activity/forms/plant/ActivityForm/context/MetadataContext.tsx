import { PlantRecordWithMetadataOut } from 'api/api-schema';
import { createContext } from 'react';

type ContextType = {
  metadata?: PlantRecordWithMetadataOut['metadata'];
  actions?: PlantRecordWithMetadataOut['available_actions'];
};
const MetadataContext = createContext<ContextType>({});

export default MetadataContext;
