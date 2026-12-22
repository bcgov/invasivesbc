import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { MapMouseEvent, MapTouchEvent, Point, PointLike, Popup } from 'maplibre-gl/dist/maplibre-gl-dev';
import ReactDOM from 'react-dom/client';
import { useNavigate } from 'react-router';
import { MapContext } from '../MapContext';
import LayerDataMarkerContent from './LayerDataMarkerContent';
import { useDispatch, useSelector } from 'utils/use_selector';
import recordsetLayerRe from 'constants/recordsetLayerRegex';
import { reActivityPageUrl } from 'sharedAPI/src/regex';

const LayerDataMarker = () => {
  const MINIMUM_ZOOM = 12;
  const BUFFER_IN_PX = 5;

  const map = useContext(MapContext) as maplibregl.Map;
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const isCellPhoneWidth = useSelector((state) => state.AppMode.constraints.tinyScreen);
  const whatsHereEnabled = useSelector((state) => state.Map.whatsHere.toggle);
  const connected = useSelector((state) => state.Network.connected);
  const globalMapFilters = useSelector((state) => state.Map.globalMapFilters);

  // Allow for Copying records geometry
  const url = useSelector((state) => state.AppMode.url);
  const editPermission = useSelector((state) => !!state.ActivityPage.recordActions?.includes('EDIT'));
  const userCanCopyShape = useMemo(() => editPermission && url && reActivityPageUrl.test(url), [url, editPermission]);

  const drawToolsActive = useRef<boolean>(false);
  const editModeActive = useRef<boolean>(false);

  const popupRef = useRef<Popup>(null);
  const timeOfTouchStart = useRef<number>(0);

  const [recordsetLayers, setRecordsetLayers] = useState<string[]>([]);
  const updateLayers = () => {
    if (!map) return [];
    const newLayers = map.getLayersOrder().filter((layer) => recordsetLayerRe.test(layer));
    setRecordsetLayers(newLayers);
  };

  const createPopupDiv = (numFeatures: number): HTMLDivElement => {
    /*
      Maplibre needs a static element for its popup so it can calculate the anchor position. Because we're injecting React in it can't calculate the size.
      To make the anchoring work as expected, provide defaults based on its smallest size, else maplibre will calculate HxW at 0, and will frequently render outside the viewport
    */
    const BASE_CONTAINER_SIZE = 125; //in px
    const SIZE_OF_ROW = 35; //in px
    const BASE_CONTAINER_WIDTH = 210; //in px, Approximate width of smallest container size
    const estPixelHeightOfPopover = BASE_CONTAINER_SIZE + Math.min(numFeatures, 3) * SIZE_OF_ROW;

    const el = document.createElement('div');
    el.style.minHeight = `${estPixelHeightOfPopover}px`;
    el.style.minWidth = `${BASE_CONTAINER_WIDTH}px`;
    el.className = 'map-features-root';
    return el;
  };

  const queryFeaturesAtTarget = useCallback(
    (e: MapMouseEvent | MapTouchEvent) => {
      const isUserUtilizingDraw = drawToolsActive.current || whatsHereEnabled || editModeActive.current;
      if (!map || isUserUtilizingDraw || map.getZoom() < MINIMUM_ZOOM) return;
      // Buffer target to avoid needing pinpoint accuracy
      const bbox: [PointLike, PointLike] = [
        new Point(e.point.x - BUFFER_IN_PX, e.point.y - BUFFER_IN_PX),
        new Point(e.point.x + BUFFER_IN_PX, e.point.y + BUFFER_IN_PX)
      ];
      const uniqueFormattedFeaturesAtClickTarget = Array.from(
        new Map(
          map
            .queryRenderedFeatures(bbox, { layers: recordsetLayers })
            .map((feature) => {
              const isInvasivesRecord = 'short_id' in feature.properties;
              return isInvasivesRecord
                ? {
                    label: feature.properties.type,
                    value: feature.properties.short_id,
                    map_symbol: feature.properties.map_symbol,
                    id: feature.properties.id,
                    url: '/Records/Activity/' + feature.properties.id + '/form'
                  }
                : {
                    label: 'Site ID',
                    value: feature.properties.site_id,
                    map_symbol: feature.properties.map_symbol,
                    url: '/Records/IAPP/' + feature.properties.site_id + '/summary'
                  };
            })
            .map((obj) => [obj.value, obj])
        ).values()
      );

      if (!uniqueFormattedFeaturesAtClickTarget?.length) return;
      const el = createPopupDiv(uniqueFormattedFeaturesAtClickTarget.length);

      popupRef?.current?.remove(); // enforce singleton behaviour
      popupRef.current = new Popup({
        className: 'map-features-at-point',
        maxWidth: 'none',
        closeButton: true,
        closeOnMove: !isCellPhoneWidth // Small viewports may need to pan the screen if necessary
      })
        .setLngLat(e.lngLat)
        .setDOMContent(el)
        .addTo(map);

      // Inject React into the new static container.
      const root = ReactDOM.createRoot(el);
      root.render(
        <LayerDataMarkerContent
          navigate={navigate}
          dispatch={dispatch}
          features={uniqueFormattedFeaturesAtClickTarget}
          canCopyShape={userCanCopyShape}
        />
      );
    },
    [map, recordsetLayers, popupRef, whatsHereEnabled, connected, globalMapFilters, userCanCopyShape]
  );
  /**
   * @desc Sets time touch event started at
   */
  const handleTouchStart = useCallback((e: MapTouchEvent) => {
    timeOfTouchStart.current = e.originalEvent.timeStamp;
  }, []);

  const handleTouchEnd = useCallback(
    (e: MapTouchEvent) => {
      const MAXIMUM_TOUCH_TIME = 125; // ms
      if (e.originalEvent.timeStamp - timeOfTouchStart.current < MAXIMUM_TOUCH_TIME) {
        queryFeaturesAtTarget(e);
      }
    },
    [queryFeaturesAtTarget]
  );

  /**
   * @desc Listen for custom 'draw.editshape' event to prevent displaying popover while user is actively editing
   */
  const handleEditShape = (e) => (editModeActive.current = e?.active);

  /**
   * @desc Updates with state of draw tools to prevent opening popup while user is attempting to draw.
   *       uses Timeout to so event doesn't occur in the same tick as 'queryFeaturesAtEpicenter'
   */
  const handleDrawModeChanged = (e) => {
    setTimeout(() => (drawToolsActive.current = e.mode !== 'simple_select'), 0);
  };

  // Setup/teardown of react hooks.
  useEffect(() => {
    if (!map) return;
    map.on('draw.editshape', handleEditShape);
    map.on('draw.modechange', handleDrawModeChanged);
    map.on('click', queryFeaturesAtTarget);
    map.on('touchstart', handleTouchStart);
    map.on('touchend', handleTouchEnd);
    map.on('styledata', updateLayers);
    return () => {
      map.off('draw.editshape', handleEditShape);
      map.off('draw.modechange', handleDrawModeChanged);
      map.off('click', queryFeaturesAtTarget);
      map.off('touchstart', handleTouchStart);
      map.off('touchend', handleTouchEnd);
      map.off('styledata', updateLayers);
    };
  }, [map, whatsHereEnabled, recordsetLayers, connected, userCanCopyShape]);

  // Close popup when URL Changes.
  useEffect(() => {
    popupRef.current?.remove();
  }, [url]);

  return null;
};

export default LayerDataMarker;
