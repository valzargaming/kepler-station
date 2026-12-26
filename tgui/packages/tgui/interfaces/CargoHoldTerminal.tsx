import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type CargoHoldTerminalData = {
  points?: number;
  pad: BooleanLike;
  sending: BooleanLike;
  status_report?: string;
};

export const CargoHoldTerminal = () => {
  const { act, data } = useBackend<CargoHoldTerminalData>();
  const { points = 0, pad, sending, status_report } = data;

  return (
    <Window width={600} height={230}>
      <Window.Content scrollable>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Current Cargo Value">
              <Box inline bold>
                <AnimatedNumber value={Math.round(points)} /> credits
              </Box>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section
          title="Cargo Pad"
          buttons={
            <>
              <Button icon="sync" disabled={!pad} onClick={() => act('recalc')}>
                Recalculate Value
              </Button>
              <Button
                icon={sending ? 'times' : 'arrow-up'}
                selected={sending}
                disabled={!pad}
                onClick={() => act(sending ? 'stop' : 'send')}
              >
                {sending ? 'Stop Sending' : 'Send Goods'}
              </Button>
            </>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Status" color={pad ? 'good' : 'bad'}>
              {pad ? 'Online' : 'Not Found'}
            </LabeledList.Item>
            <LabeledList.Item label="Cargo Report">
              {status_report}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
