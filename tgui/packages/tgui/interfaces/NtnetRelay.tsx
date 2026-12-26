import {
  AnimatedNumber,
  Box,
  Button,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type NtnetRelayData = {
  enabled: BooleanLike;
  dos_capacity?: number;
  dos_overload?: number;
  dos_crashed: BooleanLike;
};

export const NtnetRelay = () => {
  const { act, data } = useBackend<NtnetRelayData>();
  const { enabled, dos_capacity = 0, dos_overload = 0, dos_crashed } = data;

  return (
    <Window title="NtNet Quantum Relay" width={400} height={300}>
      <Window.Content>
        <Section
          title="Network Buffer"
          buttons={
            <Button
              icon="power-off"
              selected={enabled}
              onClick={() => act('toggle')}
            >
              {enabled ? 'ENABLED' : 'DISABLED'}
            </Button>
          }
        >
          {!dos_crashed ? (
            <ProgressBar
              value={dos_overload}
              minValue={0}
              maxValue={dos_capacity || 1}
            >
              <AnimatedNumber value={dos_overload} /> GQ / {dos_capacity} GQ
            </ProgressBar>
          ) : (
            <Box fontFamily="monospace">
              <Box fontSize="20px">NETWORK BUFFER OVERFLOW</Box>
              <Box fontSize="16px">OVERLOAD RECOVERY MODE</Box>
              <Box>
                This system is suffering temporary outage due to overflow of
                traffic buffers. Until buffered traffic is processed, all
                further requests will be dropped. Frequent occurences of this
                error may indicate insufficient hardware capacity of your
                network. Please contact your network planning department for
                instructions on how to resolve this issue.
              </Box>
              <Box fontSize="20px" color="bad">
                ADMINISTRATOR OVERRIDE
              </Box>
              <Box fontSize="16px" color="bad">
                CAUTION - DATA LOSS MAY OCCUR
              </Box>
              <Button
                icon="signal"
                mt={1}
                color="bad"
                onClick={() => act('restart')}
              >
                PURGE BUFFER
              </Button>
            </Box>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
