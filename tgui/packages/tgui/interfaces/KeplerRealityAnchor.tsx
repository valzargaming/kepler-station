import {
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Slider,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type RealityAnchorData = {
  power_setting: number;
  active: boolean;
  magic_dampening: number;
  economy_research_rate: number;
  stability: number;
  stability_band: string;
};

export const KeplerRealityAnchor = () => {
  const { act, data } = useBackend<RealityAnchorData>();
  const {
    power_setting = 0,
    active = false,
    magic_dampening = 0,
    economy_research_rate = 100,
    stability = 0,
    stability_band = 'UNKNOWN',
  } = data;

  return (
    <Window title="Reality Stabilization Field Generator" width={460} height={360}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <NoticeBox color={active ? 'good' : 'bad'}>
              Field Generator: <b>{active ? 'ACTIVE' : 'OFFLINE'}</b> —
              Sociostatic Stability: {stability} ({stability_band})
            </NoticeBox>
          </Stack.Item>
          <Stack.Item>
            <Section
              title="Field Power Allocation"
              buttons={
                <Button
                  icon="power-off"
                  color={active ? 'bad' : 'good'}
                  onClick={() => act('toggle')}
                >
                  {active ? 'Shut Down' : 'Engage (50%)'}
                </Button>
              }
            >
              <Slider
                minValue={0}
                maxValue={100}
                step={5}
                value={power_setting}
                format={(value) => `${Math.round(value)}%`}
                onChange={(_e, value) =>
                  act('set_power', { power: Math.round(value) })
                }
              />
            </Section>
          </Stack.Item>
          <Stack.Item grow>
            <Section title="Operational Trade-off" fill>
              <LabeledList>
                <LabeledList.Item label="Occult Dampening">
                  <ProgressBar
                    value={magic_dampening / 100}
                    color={magic_dampening >= 60 ? 'good' : 'average'}
                  >
                    {magic_dampening}%
                  </ProgressBar>
                </LabeledList.Item>
                <LabeledList.Item label="Econ / Research Rate">
                  <ProgressBar
                    value={economy_research_rate / 100}
                    color={economy_research_rate <= 35 ? 'bad' : 'teal'}
                  >
                    {economy_research_rate}%
                  </ProgressBar>
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
