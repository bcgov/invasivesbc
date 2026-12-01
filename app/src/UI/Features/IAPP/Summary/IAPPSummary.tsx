import { useSelector } from 'utils/use_selector';
import LoadingPage from 'UI/Features/SystemStatusPages/LoadingPage/LoadingPage';
import OverlayContentWrapper from 'UI/Reusable/OverlayContentWrapper/OverlayContentWrapper';
import { useParams } from 'react-router';
import { useEffect, useState } from 'react';
import { getCurrentJWT } from 'state/sagas/auth/auth';
import ErrorOccurredPage from 'UI/Features/SystemStatusPages/ErrorOccurredPage/ErrorOccurredPage';
import NotFoundPage from '../../SystemStatusPages/NotFoundPage/NotFoundPage';
import IAPPSurveyTable from './IAPPSurveyTable';
import { IappSiteOut } from 'api/api-schema';
import IAPPMechTreatmentTable from './IAPPMechTreatmentTable';
import IAPPChemicalTreatmentTable from './IAPPChemicalTreatmentTable';
import IAPPBiologicalTreatmentTable from './IAPPBiologicalTreatmentTable';
import IAPPBiologicalDispersalTable from './IAPPBiologicalDispersalTable';
import './iappSummary.css';

type InfoProps = {
  term: string;
  definition?: number | string | undefined | null;
};
const Info = ({ term, definition }: InfoProps) => {
  if (!definition) return;
  return (
    <div className="list-item">
      <dt>{term}</dt>
      <dd>{definition}</dd>
    </div>
  );
};
const IAPPSummary = () => {
  const { id, mode } = useParams<{ id: string; mode: string }>();
  const [site, setSite] = useState<IappSiteOut>();
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);
  const API_V2_BASE = useSelector((state) => state.Configuration.current.runtime.API_V2_BASE);

  useEffect(() => {
    (async () => {
      try {
        if (!id || id === 'undefined' || !!site) return;
        const res = await fetch(`${API_V2_BASE}/ninja/iapp/site/${id}`, {
          headers: { Authorization: await getCurrentJWT() }
        });
        if (res?.ok) setSite(await res.json());
      } catch (e) {
        console.error(e);
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);
  if (loading) return <LoadingPage />;
  if (error) return <ErrorOccurredPage />;
  if (!site) return <NotFoundPage />;
  return (
    <OverlayContentWrapper>
      <div id="iapp-summary" style={{ padding: '1rem', margin: '1rem' }}>
        <h1>Legacy IAPP Site: {site.site_id}</h1>
        <div className="iapp-metadata">
          <dl>
            <Info term={'Date Created'} definition={site?.date_created} />
            <Info term={'Paper File ID'} definition={site?.paper_file_id} />
            <Info term={'Mapsheet'} definition={site?.map_sheet} />
            <Info term={'UTM Zone'} definition={site?.utm_zone} />
            <Info term={'UTM Easting'} definition={site?.utm_easting} />
            <Info term={'UTM Northing'} definition={site?.utm_northing} />
            <Info term={'Longitude'} definition={site?.longitude} />
            <Info term={'Latitude'} definition={site?.latitude} />
            <Info term={'Elevation'} definition={site?.elevation} />
            <Info term={'Range Unit ID'} definition={site?.range_unit_id} />
            <Info term={'Site Specific Use'} definition={site?.specific_use_code} />
            <Info term={'Aspect'} definition={site?.aspect_code} />
            <Info term={'Slope (%)'} definition={site?.slope_code} />
            <Info term={'Soil Texture'} definition={site?.soil_texture_code} />
            <Info term={'Entered By'} definition={site?.entered_by} />
            <Info term={'Updated By'} definition={site?.updated_by} />
            <Info term={'Date Entered'} definition={site?.date_entered} />
            <Info term={'Date Updated'} definition={site?.date_updated} />
            {/* These boxes can contain large text entries
          and should be set to their own row to avoid whitespace issues */}
            <div className="forced-row">
              <Info term={'Jurisdictions'} definition={site?.jurisdictions} />
              <Info term={'Site Location Details'} definition={site?.access_description} />
              <Info term={'Site Comments'} definition={site?.general_comment} />
            </div>
          </dl>
        </div>

        <IAPPSurveyTable rows={site.surveys} />
        <IAPPMechTreatmentTable rows={site.mechanical_treatments} />
        <IAPPChemicalTreatmentTable rows={site.chemical_treatments} />
        <IAPPBiologicalTreatmentTable rows={site.biological_treatments} />
        <IAPPBiologicalDispersalTable rows={site.biological_dispersals} />
      </div>
    </OverlayContentWrapper>
  );
};
export default IAPPSummary;
