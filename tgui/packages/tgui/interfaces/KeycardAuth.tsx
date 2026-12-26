import { Box, Button, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type KeycardAuthData = {
  waiting?: BooleanLike;
  auth_required?: string | BooleanLike;
  red_alert?: BooleanLike;
  emergency_maint?: BooleanLike;
  bsa_unlock?: BooleanLike;
};

export const KeycardAuth = () => {
  const { act, data } = useBackend<KeycardAuthData>();
  const { waiting, auth_required } = data;

  return (
    <Window width={375} height={125}>
      <Window.Content>
        <Section>
          {waiting ? (
            <Box>
              <span>Waiting for another device to confirm your request...</span>
            </Box>
          ) : (
            <Box>
              {auth_required ? (
                <Button
                  icon="check-square"
                  color="red"
                  textAlign="center"
                  lineHeight="60px"
                  fluid
                  onClick={() => act('auth_swipe')}
                >
                  Authorize
                </Button>
              ) : (
                <>
                  <Button
                    icon="exclamation-triangle"
                    fluid
                    onClick={() => act('red_alert')}
                  >
                    Red Alert
                  </Button>
                  <Button
                    icon="wrench"
                    fluid
                    onClick={() => act('emergency_maint')}
                  >
                    Emergency Maintenance Access
                  </Button>
                  <Button icon="meteor" fluid onClick={() => act('bsa_unlock')}>
                    Bluespace Artillery Unlock
                  </Button>
                </>
              )}
            </Box>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
