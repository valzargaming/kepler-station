import {
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type FerryData = {
  current_zone: string;
  destination_zone?: string | null;
  in_transit: boolean;
  eta_seconds: number;
  immersion: string;
  trip_count: number;
  stability: number;
  stability_band: string;
  outpost_spawns_allowed: boolean;
};

const formatZoneLabel = (zone: string) =>
  zone === 'battlecruiser' ? 'Orbital Battlecruiser' : 'Airstrip 13 Surface';

export const KeplerFerry = () => {
  const { act, data } = useBackend<FerryData>();
  const {
    current_zone = 'battlecruiser',
    destination_zone = null,
    in_transit = false,
    eta_seconds = 0,
    immersion = 'relaxed',
    trip_count = 0,
    stability = 0,
    stability_band = 'UNKNOWN',
    outpost_spawns_allowed = true,
  } = data;
  const targetZone =
    destination_zone ||
    (current_zone === 'battlecruiser' ? 'surface' : 'battlecruiser');
  const destination = formatZoneLabel(targetZone);

  return (
    <Window title="Battlecruiser Shuttle Ferry Console" width={440} height={330}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            {outpost_spawns_allowed ? (
              <NoticeBox info>
                Outpost Late-Join: <b>OPEN</b>
              </NoticeBox>
            ) : (
              <NoticeBox danger>
                Outpost Late-Join: <b>LOCKED (LOW STABILITY)</b>
              </NoticeBox>
            )}
          </Stack.Item>
          {in_transit && (
            <Stack.Item>
              <NoticeBox info>
                Transit in progress to <b>{destination}</b> (ETA: {eta_seconds}s)
              </NoticeBox>
            </Stack.Item>
          )}
          <Stack.Item grow>
            <Section title="Ferry Telemetry" fill>
              <LabeledList>
                <LabeledList.Item label="Current Zone">
                  {current_zone.toUpperCase()}
                </LabeledList.Item>
                <LabeledList.Item label="Transit Status">
                  {in_transit
                    ? `In Transit to ${destination} (${eta_seconds}s)`
                    : 'Docked'}
                </LabeledList.Item>
                <LabeledList.Item label="Immersion Mode">
                  {immersion}
                </LabeledList.Item>
                <LabeledList.Item label="Completed Trips">
                  {trip_count}
                </LabeledList.Item>
                <LabeledList.Item label="Sociostatic Stability">
                  {stability} ({stability_band})
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
          <Stack.Item>
            <Button
              fluid
              textAlign="center"
              icon="rocket"
              color="good"
              disabled={in_transit}
              onClick={() => act('launch')}
            >
              {in_transit
                ? `In Transit to ${destination} (${eta_seconds}s)`
                : `Launch Ferry to ${destination}`}
            </Button>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
