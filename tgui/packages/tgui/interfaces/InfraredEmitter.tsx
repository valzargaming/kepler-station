import { Button, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type InfraredEmitterData = {
  on?: BooleanLike;
  visible?: BooleanLike;
};

export const InfraredEmitter = () => {
  const { act, data } = useBackend<InfraredEmitterData>();
  const { on, visible } = data;

  return (
    <Window width={225} height={110}>
      <Window.Content>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Status">
              <Button
                icon={on ? 'power-off' : 'times'}
                selected={on}
                onClick={() => act('power')}
              >
                {on ? 'On' : 'Off'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Visibility">
              <Button
                icon={visible ? 'eye' : 'eye-slash'}
                selected={visible}
                onClick={() => act('visibility')}
              >
                {visible ? 'Visible' : 'Invisible'}
              </Button>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
