import { Button, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { InterfaceLockNoticeBox } from './common/InterfaceLockNoticeBox';

type TurretControlData = {
  locked?: BooleanLike;
  siliconUser?: BooleanLike;
  enabled?: BooleanLike;
  lethal?: BooleanLike;
  shootCyborgs?: BooleanLike;
};

export const TurretControl = () => {
  const { act, data } = useBackend<TurretControlData>();
  const { enabled, lethal, shootCyborgs, siliconUser } = data;
  const locked = Boolean(data.locked && !siliconUser);

  return (
    <Window width={305} height={siliconUser ? 168 : 164}>
      <Window.Content>
        <InterfaceLockNoticeBox />
        <Section>
          <LabeledList>
            <LabeledList.Item label="Turret Status">
              <Button
                icon={enabled ? 'power-off' : 'times'}
                selected={enabled}
                disabled={locked}
                onClick={() => act('power')}
              >
                {enabled ? 'Enabled' : 'Disabled'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Turret Mode">
              <Button
                icon={lethal ? 'exclamation-triangle' : 'minus-circle'}
                color={lethal ? 'bad' : 'average'}
                disabled={locked}
                onClick={() => act('mode')}
              >
                {lethal ? 'Lethal' : 'Stun'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Target Cyborgs">
              <Button
                icon={shootCyborgs ? 'check' : 'times'}
                selected={shootCyborgs}
                disabled={locked}
                onClick={() => act('shoot_silicons')}
              >
                {shootCyborgs ? 'Yes' : 'No'}
              </Button>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
