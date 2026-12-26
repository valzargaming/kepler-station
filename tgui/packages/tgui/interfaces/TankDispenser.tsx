import { Button, LabeledList, Section } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type Data = {
  oxygen: number;
  plasma: number;
};

export const TankDispenser = () => {
  const { act, data } = useBackend<Data>();
  const { oxygen = 0, plasma = 0 } = data;

  return (
    <Window width={275} height={115}>
      <Window.Content>
        <Section>
          <LabeledList>
            <LabeledList.Item
              label="Plasma"
              buttons={
                <Button
                  icon={plasma > 0 ? 'square' : 'square-o'}
                  disabled={plasma <= 0}
                  onClick={() => act('plasma')}
                >
                  Dispense
                </Button>
              }
            >
              {plasma}
            </LabeledList.Item>
            <LabeledList.Item
              label="Oxygen"
              buttons={
                <Button
                  icon={oxygen > 0 ? 'square' : 'square-o'}
                  disabled={oxygen <= 0}
                  onClick={() => act('oxygen')}
                >
                  Dispense
                </Button>
              }
            >
              {oxygen}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
