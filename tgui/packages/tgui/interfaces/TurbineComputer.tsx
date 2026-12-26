import { Button, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type TurbineComputerData = {
  compressor: BooleanLike;
  compressor_broke: BooleanLike;
  turbine: BooleanLike;
  turbine_broke: BooleanLike;
  online: BooleanLike;
  power?: string;
  rpm?: number | null;
  temp?: number | null;
};

export const TurbineComputer = () => {
  const { act, data } = useBackend<TurbineComputerData>();
  const operational = Boolean(
    data.compressor &&
      !data.compressor_broke &&
      data.turbine &&
      !data.turbine_broke,
  );

  return (
    <Window width={310} height={150}>
      <Window.Content>
        <Section
          title="Status"
          buttons={
            <>
              <Button
                icon={data.online ? 'power-off' : 'times'}
                selected={data.online}
                disabled={!operational}
                onClick={() => act('toggle_power')}
              >
                {data.online ? 'Online' : 'Offline'}
              </Button>
              <Button icon="sync" onClick={() => act('reconnect')}>
                Reconnect
              </Button>
            </>
          }
        >
          {!operational ? (
            <LabeledList>
              <LabeledList.Item
                label="Compressor Status"
                color={
                  !data.compressor || data.compressor_broke ? 'bad' : 'good'
                }
              >
                {!data.compressor
                  ? 'Missing'
                  : data.compressor_broke
                    ? 'Offline'
                    : 'Online'}
              </LabeledList.Item>
              <LabeledList.Item
                label="Turbine Status"
                color={!data.turbine || data.turbine_broke ? 'bad' : 'good'}
              >
                {!data.turbine
                  ? 'Missing'
                  : data.turbine_broke
                    ? 'Offline'
                    : 'Online'}
              </LabeledList.Item>
            </LabeledList>
          ) : (
            <LabeledList>
              <LabeledList.Item label="Turbine Speed">
                {data.rpm ?? 0} RPM
              </LabeledList.Item>
              <LabeledList.Item label="Internal Temp">
                {data.temp ?? 0} K
              </LabeledList.Item>
              <LabeledList.Item label="Generated Power">
                {data.power ?? '0 W'}
              </LabeledList.Item>
            </LabeledList>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
