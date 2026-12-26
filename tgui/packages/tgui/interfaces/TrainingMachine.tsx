import {
  Box,
  Button,
  Divider,
  Flex,
  Knob,
  LabeledControls,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type TrainingMachineData = {
  range?: number;
  movespeed?: number;
  moving?: BooleanLike;
};

export const TrainingMachine = () => {
  const { act, data } = useBackend<TrainingMachineData>();
  const { range = 1, movespeed = 1, moving } = data;

  return (
    <Window width={230} height={150} title="AURUMILL">
      <Window.Content>
        <Section fill title="Training Machine">
          <LabeledControls m={1}>
            <LabeledControls.Item label="Speed">
              <Knob
                inline
                size={1.2}
                step={0.5}
                stepPixelSize={10}
                value={movespeed}
                minValue={1}
                maxValue={10}
                tickWhileDragging
                onChange={(_e, value) => act('movespeed', { movespeed: value })}
              />
            </LabeledControls.Item>
            <LabeledControls.Item label="Range">
              <Knob
                inline
                size={1.2}
                step={1}
                stepPixelSize={50}
                value={range}
                minValue={1}
                maxValue={7}
                tickWhileDragging
                onChange={(_e, value) => act('range', { range: value })}
              />
            </LabeledControls.Item>
            <Flex.Item>
              <Divider vertical />
            </Flex.Item>
            <Flex.Item>
              <Button fluid selected={moving} onClick={() => act('toggle')}>
                <Box bold fontSize="1.4em" lineHeight={3}>
                  {moving ? 'END' : 'BEGIN'}
                </Box>
              </Button>
            </Flex.Item>
          </LabeledControls>
        </Section>
      </Window.Content>
    </Window>
  );
};
