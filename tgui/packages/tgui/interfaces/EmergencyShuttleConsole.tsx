import { Box, Button, Section, Stack } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AuthorizationEntry = {
  name: string;
  job: string;
};

type EmergencyShuttleConsoleData = {
  timer_str?: string;
  enabled: BooleanLike;
  emagged: BooleanLike;
  engines_started: BooleanLike;
  authorizations_remaining?: number;
  authorizations?: AuthorizationEntry[];
};

export const EmergencyShuttleConsole = () => {
  const { act, data } = useBackend<EmergencyShuttleConsoleData>();
  const {
    timer_str = '00:00',
    enabled,
    emagged,
    engines_started,
    authorizations_remaining = 0,
    authorizations = [],
  } = data;

  return (
    <Window width={400} height={350}>
      <Window.Content>
        <Section>
          <Box bold fontSize="40px" textAlign="center" fontFamily="monospace">
            {timer_str}
          </Box>
          <Box textAlign="center" fontSize="16px" mb={1}>
            <Box inline bold>
              ENGINES:
            </Box>
            <Box inline color={engines_started ? 'good' : 'average'} ml={1}>
              {engines_started ? 'Online' : 'Idle'}
            </Box>
          </Box>
          <Section
            title="Early Launch Authorization"
            buttons={
              <Button
                icon="times"
                color="bad"
                disabled={!enabled}
                onClick={() => act('abort')}
              >
                Repeal All
              </Button>
            }
          >
            <Stack mb={1}>
              <Stack.Item grow>
                <Button
                  fluid
                  icon="exclamation-triangle"
                  color="good"
                  disabled={!enabled}
                  onClick={() => act('authorize')}
                >
                  AUTHORIZE
                </Button>
              </Stack.Item>
              <Stack.Item grow>
                <Button
                  fluid
                  icon="minus"
                  disabled={!enabled}
                  onClick={() => act('repeal')}
                >
                  REPEAL
                </Button>
              </Stack.Item>
            </Stack>
            <Section
              title="Authorizations"
              minHeight="150px"
              buttons={
                <Box inline bold color={emagged ? 'bad' : 'good'}>
                  {emagged ? 'ERROR' : `Remaining: ${authorizations_remaining}`}
                </Box>
              }
            >
              {authorizations.length > 0 ? (
                authorizations.map((authorization, index) => (
                  <Box
                    key={`${authorization.name}-${authorization.job}-${index}`}
                    bold
                    fontSize="16px"
                    className="candystripe"
                  >
                    {authorization.name} ({authorization.job})
                  </Box>
                ))
              ) : (
                <Box bold textAlign="center" fontSize="16px" color="average">
                  No Active Authorizations
                </Box>
              )}
            </Section>
          </Section>
        </Section>
      </Window.Content>
    </Window>
  );
};
