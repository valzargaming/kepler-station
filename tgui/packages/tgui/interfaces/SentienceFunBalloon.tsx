import {
  Button,
  Input,
  LabeledList,
  NumberInput,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SentienceFunBalloonData = {
  group_name?: string;
  range?: number;
};

export const SentienceFunBalloon = () => {
  const { act, data } = useBackend<SentienceFunBalloonData>();
  const { group_name = '', range = 1 } = data;

  return (
    <Window title="Sentience Fun Balloon" width={400} height={175}>
      <Window.Content>
        <Stack vertical>
          <Stack.Item>
            <Section title="Configure balloon effect:">
              <LabeledList>
                <LabeledList.Item label="Group name">
                  <Input
                    fluid
                    value={group_name}
                    onChange={(value) =>
                      act('group_name', {
                        updated_name: value,
                      })
                    }
                  />
                </LabeledList.Item>
                <LabeledList.Item label="Effect range">
                  <NumberInput
                    width="84px"
                    value={range}
                    minValue={1}
                    maxValue={100}
                    stepPixelSize={15}
                    tickWhileDragging
                    onChange={(value) =>
                      act('effect_range', {
                        updated_range: value,
                      })
                    }
                  />
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
          <Stack.Item>
            <Section>
              <Button.Confirm
                fluid
                icon="magic"
                color="good"
                textAlign="center"
                onClick={() => act('pop')}
              >
                Pop Balloon
              </Button.Confirm>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
