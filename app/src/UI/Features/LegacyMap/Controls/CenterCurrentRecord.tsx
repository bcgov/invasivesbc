import { IconButton } from '@mui/material';
import MapActions from 'state/actions/map';
import { useDispatch, useSelector } from 'utils/use_selector';
import HoverTooltip from 'UI/Reusable/HoverTooltip/HoverTooltip';
import InvBcLogo from 'UI/Reusable/InvBcLogo/InvBcLogo';
import IappLogo from 'UI/Reusable/IappLogo';
import { EditDocument } from '@mui/icons-material';
import { ReactNode } from 'react';
import pointOnFeature from '@turf/point-on-feature';

type PropTypes = {
  type: 'readonly-activity' | 'iapp' | 'submission';
};
type Config = {
  icon: ReactNode;
  tooltip: string;
};

export const CenterCurrentRecord = ({ type }: PropTypes) => {
  const shape = useSelector((state) => {
    if (type === 'submission') {
      return state.ActivityPage?.formState?.shape;
    } else if (type === 'iapp') {
      return state.IAPPSitePage?.site?.geom;
    } else if (type === 'readonly-activity') {
      return state.Map?.readonlyActivityShape;
    }
  });

  const CONFIG: Record<PropTypes['type'], Config> = {
    ['readonly-activity']: {
      icon: <InvBcLogo />,
      tooltip: 'Move to Current Activity'
    },
    ['iapp']: {
      icon: <IappLogo />,
      tooltip: 'Move to Current IAPP Record'
    },
    ['submission']: {
      icon: <EditDocument />,
      tooltip: 'Move to Submission'
    }
  };
  const { icon, tooltip } = CONFIG[type];
  const dispatch = useDispatch();

  const handleCentreClick = () => {
    if (!shape) return;
    try {
      const coordinates = pointOnFeature(shape)?.geometry?.coordinates;
      if (coordinates) {
        dispatch(
          MapActions.centerMap({
            lat: coordinates[1],
            lng: coordinates[0],
            zoom: 16
          })
        );
      }
    } catch (e) {
      console.error('Failed to get center coordinates', e);
    }
  };
  return (
    <div className={'map-btn'}>
      <HoverTooltip tooltipText={tooltip}>
        <IconButton className={'button'} disabled={!shape} onClick={handleCentreClick}>
          {icon}
        </IconButton>
      </HoverTooltip>
    </div>
  );
};
