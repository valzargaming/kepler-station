import { useState } from 'react';
import {
  Button,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type NuclearSiloData = {
  sazhin_lock: boolean;
  launched: boolean;
  stability: number;
  total_war: boolean;
};

export const KeplerNuclearSilo = () => {
  const { act, data } = useBackend<NuclearSiloData>();
  const {
    sazhin_lock = true,
    launched = false,
    stability = 0,
    total_war = false,
  } = data;
  const [authCode, setAuthCode] = useState('');

  return (
    <Window title="Second-Strike Nuclear Silo Console" width={460} height={330}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <NoticeBox color={launched ? 'bad' : sazhin_lock ? 'average' : 'bad'}>
              Standing Directive — Series Inductor Rory William Sazhin:{' '}
              <b>DO NOT LAUNCH.</b> Retaliation compromises Airstrip 13.
            </NoticeBox>
          </Stack.Item>
          <Stack.Item grow>
            <Section title="Silo Status" fill>
              <LabeledList>
                <LabeledList.Item label="Sazhin Lock">
                  {sazhin_lock ? 'ENGAGED' : 'OVERRIDDEN'}
                </LabeledList.Item>
                <LabeledList.Item label="Warhead Status">
                  {launched ? 'LAUNCHED' : 'ARMED / STANDBY'}
                </LabeledList.Item>
                <LabeledList.Item label="Sociostatic Stability">
                  {stability} / 1000
                </LabeledList.Item>
                <LabeledList.Item label="Total War Floor">
                  {total_war ? 'ACTIVE' : 'INACTIVE'}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
          {sazhin_lock && !launched && (
            <Stack.Item>
              <Stack>
                <Stack.Item grow>
                  <Input
                    fluid
                    placeholder="Override code (min 6 chars)"
                    value={authCode}
                    onChange={(value) => setAuthCode(value)}
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="key"
                    color="caution"
                    disabled={authCode.trim().length < 6}
                    onClick={() => {
                      act('override_lock', { code: authCode.trim() });
                      setAuthCode('');
                    }}
                  >
                    Override Lock
                  </Button>
                </Stack.Item>
              </Stack>
            </Stack.Item>
          )}
          <Stack.Item>
            <Button
              fluid
              textAlign="center"
              icon="radiation"
              color="bad"
              disabled={sazhin_lock || launched}
              onClick={() => act('launch')}
            >
              {launched
                ? 'Retaliation Launched'
                : sazhin_lock
                  ? 'Launch Locked (Sazhin Directive)'
                  : 'Launch Retaliation Strike'}
            </Button>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
