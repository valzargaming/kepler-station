import {
  Button,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ElectrolyzerData = {
  open?: BooleanLike;
  on?: BooleanLike;
  hasPowercell?: BooleanLike;
  powerLevel?: number;
};

export const Electrolyzer = () => {
  const { act, data } = useBackend<ElectrolyzerData>();
  const { open, on, hasPowercell, powerLevel = 0 } = data;

  return (
    <Window width={400} height={305}>
      <Window.Content>
        <Section
          title="Power"
          buttons={
            <>
              <Button
                icon="eject"
                disabled={!hasPowercell || !open}
                onClick={() => act('eject')}
              >
                Eject Cell
              </Button>
              <Button
                icon={on ? 'power-off' : 'times'}
                selected={on}
                disabled={!hasPowercell}
                onClick={() => act('power')}
              >
                {on ? 'On' : 'Off'}
              </Button>
            </>
          }
        >
          <LabeledList>
            <LabeledList.Item
              label="Cell"
              color={!hasPowercell ? 'bad' : undefined}
            >
              {hasPowercell ? (
                <ProgressBar
                  value={powerLevel / 100}
                  ranges={{
                    good: [0.6, Infinity],
                    average: [0.3, 0.6],
                    bad: [-Infinity, 0.3],
                  }}
                >
                  {`${powerLevel}%`}
                </ProgressBar>
              ) : (
                'None'
              )}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
