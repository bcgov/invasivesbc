import { ActivitySubtypes } from 'sharedAPI';
import { useFormContext, useWatch } from 'react-hook-form';
import TreatmentMechPlantTerrestrial from './treatment-mech-plant-terrestrial/TreatmentMechPlantTerrestrial';
import TreatmentMechPlantAquatic from './treatment-mech-plant-aquatic/TreatmentMechPlantAquatic';
import MonitoringChemMechPlant from './monitoring-chem-mech-plant/MonitoringChemMechPlant';
import BiocontrolRelease from './biocontrol-release/BiocontrolRelease';
import BiocontrolReleaseMonitoring from './biocontrol-release-monitoring/BiocontrolReleaseMonitoring';
import BiocontrolDispersalMonitoring from './biocontrol-dispersal-monitoring/BiocontrolDispersalMonitoring';
import BiocontrolCollection from './biocontrol-collection/BiocontrolCollection';
import TreatmentChemicalPlant from './treatment-chemical-plant/TreatmentChemicalPlant';
import ObservationPlantAquatic from 'UI/Features/Records/Activity/forms/plant/subtype-component/observation-plant-aquatic/ObservationPlantAquatic';
import ObservationPlantTerrestrial from 'UI/Features/Records/Activity/forms/plant/subtype-component/observation-plant-terrestrial/ObservationPlantTerrestrial';
import { FormSchema } from '../interfaces';

/**
 * @desc Handles the Branching Subtypes for Forms, matches Subtype to required Subfields
 */
const SubtypeComposite = () => {
  const { control } = useFormContext<FormSchema>();
  const type = useWatch({ control, name: 'subtype' });

  if (!type) return;
  return {
    [ActivitySubtypes.Observation_Plant_Terrestrial]: <ObservationPlantTerrestrial />,
    [ActivitySubtypes.Observation_Plant_Aquatic]: <ObservationPlantAquatic />,
    [ActivitySubtypes.Monitoring_Chemical_Plant_Terrestrial_Aquatic]: <MonitoringChemMechPlant />,
    [ActivitySubtypes.Monitoring_Mechanical_Plant_Terrestrial_Aquatic]: <MonitoringChemMechPlant />,
    [ActivitySubtypes.Monitoring_Biocontrol_Release_Plant_Terrestrial]: <BiocontrolReleaseMonitoring />,
    [ActivitySubtypes.Treatment_Mechanical_Plant_Terrestrial]: <TreatmentMechPlantTerrestrial />,
    [ActivitySubtypes.Treatment_Mechanical_Plant_Aquatic]: <TreatmentMechPlantAquatic />,
    [ActivitySubtypes.Treatment_Chemical_Plant_Terrestrial]: <TreatmentChemicalPlant />,
    [ActivitySubtypes.Treatment_Chemical_Plant_Aquatic]: <TreatmentChemicalPlant />,
    [ActivitySubtypes.Monitoring_Biocontrol_Dispersal_Plant_Terrestrial]: <BiocontrolDispersalMonitoring />,
    [ActivitySubtypes.Biocontrol_Collection]: <BiocontrolCollection />,
    [ActivitySubtypes.Biocontrol_Release]: <BiocontrolRelease />
  }[type];
};

export default SubtypeComposite;
