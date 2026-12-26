import {
  Button,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type VaultControllerData = {
  stored?: number;
  max?: number;
  doorstatus?: BooleanLike;
};

export const VaultController = () => {
  const { act, data } = useBackend<VaultControllerData>();
  const { stored = 0, max = 1, doorstatus } = data;
  const maxPower = max || 1;

  return (
    <Window width={300} height={120}>
      <Window.Content>
        <Section
          title="Lock Status: "
          buttons={
            <Button
              icon={doorstatus ? 'lock' : 'unlock'}
              disabled={stored < max}
              onClick={() => act('togglelock')}
            >
              {doorstatus ? 'Locked' : 'Unlocked'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Charge">
              <ProgressBar
                value={stored / maxPower}
                ranges={{
                  good: [1, Infinity],
                  average: [0.3, 1],
                  bad: [-Infinity, 0.3],
                }}
              >
                {`${toFixed(stored / 1000)} / ${toFixed(max / 1000)} kW`}
              </ProgressBar>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
