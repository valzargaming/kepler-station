import {
  Button,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type DisposalUnitData = {
  flush: BooleanLike;
  full_pressure: BooleanLike;
  pressure_charging: BooleanLike;
  panel_open: BooleanLike;
  per?: number;
  isai: BooleanLike;
};

export const DisposalUnit = () => {
  const { act, data } = useBackend<DisposalUnitData>();

  let stateColor: string;
  let stateText: string;
  if (data.full_pressure) {
    stateColor = 'good';
    stateText = 'Ready';
  } else if (data.panel_open) {
    stateColor = 'bad';
    stateText = 'Power Disabled';
  } else if (data.pressure_charging) {
    stateColor = 'average';
    stateText = 'Pressurizing';
  } else {
    stateColor = 'bad';
    stateText = 'Off';
  }

  return (
    <Window width={300} height={180}>
      <Window.Content>
        <Section>
          <LabeledList>
            <LabeledList.Item label="State" color={stateColor}>
              {stateText}
            </LabeledList.Item>
            <LabeledList.Item label="Pressure">
              <ProgressBar value={data.per ?? 0} color="good" />
            </LabeledList.Item>
            <LabeledList.Item label="Handle">
              <Button
                icon={data.flush ? 'toggle-on' : 'toggle-off'}
                disabled={data.isai || data.panel_open}
                onClick={() => act(data.flush ? 'handle-0' : 'handle-1')}
              >
                {data.flush ? 'Disengage' : 'Engage'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Eject">
              <Button
                icon="sign-out-alt"
                disabled={data.isai}
                onClick={() => act('eject')}
              >
                Eject Contents
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Power">
              <Button
                icon="power-off"
                disabled={data.panel_open}
                selected={data.pressure_charging}
                onClick={() =>
                  act(data.pressure_charging ? 'pump-0' : 'pump-1')
                }
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
