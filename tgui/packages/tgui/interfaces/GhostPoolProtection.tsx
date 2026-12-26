import { Button, NoticeBox, Section, Stack } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type GhostPoolProtectionData = {
  events_or_midrounds?: BooleanLike;
  spawners?: BooleanLike;
  station_sentience?: BooleanLike;
  silicons?: BooleanLike;
  minigames?: BooleanLike;
};

export const GhostPoolProtection = () => {
  const { act, data } = useBackend<GhostPoolProtectionData>();
  const {
    events_or_midrounds,
    spawners,
    station_sentience,
    silicons,
    minigames,
  } = data;

  return (
    <Window title="Ghost Pool Protection" width={400} height={270}>
      <Window.Content>
        <Section
          fill
          title="Options"
          buttons={
            <>
              <Button
                color="good"
                icon="plus-circle"
                onClick={() => act('all_roles')}
              >
                Enable Everything
              </Button>
              <Button
                color="bad"
                icon="minus-circle"
                onClick={() => act('no_roles')}
              >
                Disable Everything
              </Button>
            </>
          }
        >
          <NoticeBox danger>
            For people creating a sneaky event: If you toggle Station Created
            Sentience, people may catch on that admins have disabled roles for
            your event...
          </NoticeBox>
          <Stack vertical>
            <Stack.Item>
              <Button
                fluid
                textAlign="center"
                color={events_or_midrounds ? 'good' : 'bad'}
                icon="meteor"
                onClick={() => act('toggle_events_or_midrounds')}
              >
                Events and Midround Rulesets
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                fluid
                textAlign="center"
                color={spawners ? 'good' : 'bad'}
                icon="pastafarianism"
                onClick={() => act('toggle_spawners')}
              >
                Ghost Role Spawners
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                fluid
                textAlign="center"
                color={station_sentience ? 'good' : 'bad'}
                icon="user-astronaut"
                onClick={() => act('toggle_station_sentience')}
              >
                Station Created Sentience
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                fluid
                textAlign="center"
                color={silicons ? 'good' : 'bad'}
                icon="robot"
                onClick={() => act('toggle_silicons')}
              >
                Silicons
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                fluid
                textAlign="center"
                color={minigames ? 'good' : 'bad'}
                icon="gamepad"
                onClick={() => act('toggle_minigames')}
              >
                Minigames
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                fluid
                textAlign="center"
                color="orange"
                icon="check"
                onClick={() => act('apply_settings')}
              >
                Apply Changes
              </Button>
            </Stack.Item>
          </Stack>
        </Section>
      </Window.Content>
    </Window>
  );
};
