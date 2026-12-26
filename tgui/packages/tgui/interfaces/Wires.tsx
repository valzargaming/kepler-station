import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type WireData = {
  color: string;
  wire: string | null;
  cut: BooleanLike;
  attached: BooleanLike;
};

type WiresData = {
  wires?: WireData[];
  status?: string[];
  proper_name?: string | null;
};

export const Wires = () => {
  const { act, data } = useBackend<WiresData>();
  const { proper_name } = data;
  const wires = data.wires || [];
  const statuses = data.status || [];

  return (
    <Window
      width={350}
      height={150 + wires.length * 30 + (proper_name ? 30 : 0)}
    >
      <Window.Content>
        {!!proper_name && (
          <NoticeBox textAlign="center">
            {proper_name} Wire Configuration
          </NoticeBox>
        )}
        <Section>
          <LabeledList>
            {wires.map((wire) => (
              <LabeledList.Item
                key={wire.color}
                className="candystripe"
                label={wire.color}
                labelColor={wire.color}
                color={wire.color}
                buttons={
                  <>
                    <Button
                      onClick={() =>
                        act('cut', {
                          wire: wire.color,
                        })
                      }
                    >
                      {wire.cut ? 'Mend' : 'Cut'}
                    </Button>
                    <Button
                      onClick={() =>
                        act('pulse', {
                          wire: wire.color,
                        })
                      }
                    >
                      Pulse
                    </Button>
                    <Button
                      onClick={() =>
                        act('attach', {
                          wire: wire.color,
                        })
                      }
                    >
                      {wire.attached ? 'Detach' : 'Attach'}
                    </Button>
                  </>
                }
              >
                {!!wire.wire && <i>({wire.wire})</i>}
              </LabeledList.Item>
            ))}
          </LabeledList>
        </Section>
        {!!statuses.length && (
          <Section>
            {statuses.map((status) => (
              <Box key={status}>{status}</Box>
            ))}
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
