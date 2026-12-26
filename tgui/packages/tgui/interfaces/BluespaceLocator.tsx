import { Icon, ProgressBar, Tabs } from 'tgui-core/components';

import { useBackend, useSharedState } from '../backend';
import { Window } from '../layouts';

type TrackedSignal = {
  name: string;
  direction: string;
  distance: number;
};

type BluespaceLocatorData = {
  trackingrange?: number;
  telebeacons?: TrackedSignal[];
  trackimplants?: TrackedSignal[];
};

const DIRECTION_TO_ROTATION: Record<string, number> = {
  north: 0,
  northeast: 45,
  east: 90,
  southeast: 135,
  south: 180,
  southwest: 225,
  west: 270,
  northwest: 315,
};

export const BluespaceLocator = () => {
  const [tab, setTab] = useSharedState<'implant' | 'beacon'>('tab', 'implant');

  return (
    <Window width={300} height={300}>
      <Window.Content scrollable>
        <Tabs>
          <Tabs.Tab
            selected={tab === 'implant'}
            onClick={() => setTab('implant')}
          >
            Implants
          </Tabs.Tab>
          <Tabs.Tab
            selected={tab === 'beacon'}
            onClick={() => setTab('beacon')}
          >
            Teleporter Beacons
          </Tabs.Tab>
        </Tabs>
        {tab === 'beacon' && <TeleporterBeacons />}
        {tab === 'implant' && <TrackingImplants />}
      </Window.Content>
    </Window>
  );
};

const TeleporterBeacons = () => {
  const { data } = useBackend<BluespaceLocatorData>();
  const { telebeacons = [] } = data;

  return (
    <>
      {telebeacons.map((beacon, index) => (
        <SignalLocator
          key={`${beacon.name}-${index}`}
          name={beacon.name}
          distance={beacon.distance}
          direction={DIRECTION_TO_ROTATION[beacon.direction]}
        />
      ))}
    </>
  );
};

const TrackingImplants = () => {
  const { data } = useBackend<BluespaceLocatorData>();
  const { trackimplants = [] } = data;

  return (
    <>
      {trackimplants.map((implant, index) => (
        <SignalLocator
          key={`${implant.name}-${index}`}
          name={implant.name}
          distance={implant.distance}
          direction={DIRECTION_TO_ROTATION[implant.direction]}
        />
      ))}
    </>
  );
};

type SignalLocatorProps = {
  name: string;
  direction?: number;
  distance: number;
};

const SignalLocator = ({ name, direction, distance }: SignalLocatorProps) => {
  const { data } = useBackend<BluespaceLocatorData>();
  const trackingrange = data.trackingrange || 20;

  return (
    <ProgressBar
      mb={1}
      value={trackingrange - distance}
      minValue={0}
      maxValue={trackingrange}
      ranges={{
        red: [0, trackingrange / 3],
        yellow: [trackingrange / 3, 2 * (trackingrange / 3)],
        green: [2 * (trackingrange / 3), trackingrange],
      }}
    >
      {name}
      {direction !== undefined ? (
        <Icon ml={2} name="arrow-up" rotation={direction} />
      ) : (
        <Icon ml={2} name="crosshairs" />
      )}
    </ProgressBar>
  );
};
