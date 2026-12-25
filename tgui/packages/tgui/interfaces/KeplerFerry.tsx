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
  immersion: string;
  trip_count: number;
  stability: number;
  stability_band: string;
  outpost_spawns_allowed: boolean;
};

export const KeplerFerry = () => {
  const { act, data } = useBackend<FerryData>();
  const {
    current_zone = 'battlecruiser',
    immersion = 'relaxed',
    trip_count = 0,
    stability = 0,
    stability_band = 'UNKNOWN',
    outpost_spawns_allowed = true,
  } = data;
  const destination =
    current_zone === 'battlecruiser' ? 'Airstrip 13 Surface' : 'Orbital Battlecruiser';

  return (
    <Window title="Battlecruiser Shuttle Ferry Console" width={440} height={300}>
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
          <Stack.Item grow>
            <Section title="Ferry Telemetry" fill>
              <LabeledList>
                <LabeledList.Item label="Current Zone">
                  {current_zone.toUpperCase()}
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
              onClick={() => act('launch')}
            >
              Launch Ferry to {destination}
            </Button>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
