import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';

type DosRelay = {
  id: number;
};

type NtosNetDosData = {
  relays?: DosRelay[];
  focus?: number | null;
  target?: BooleanLike;
  speed?: number;
  overload?: number;
  capacity?: number;
  error?: string;
};

export const NtosNetDos = () => {
  return (
    <NtosWindow width={400} height={250} theme="syndicate">
      <NtosWindow.Content>
        <NtosNetDosContent />
      </NtosWindow.Content>
    </NtosWindow>
  );
};

export const NtosNetDosContent = () => {
  const { act, data } = useBackend<NtosNetDosData>();
  const {
    relays = [],
    focus,
    target,
    speed = 0,
    overload = 0,
    capacity = 0,
    error,
  } = data;

  if (error) {
    return (
      <>
        <NoticeBox>{error}</NoticeBox>
        <Button fluid textAlign="center" onClick={() => act('PRG_reset')}>
          Reset
        </Button>
      </>
    );
  }

  const generate10String = (length: number) => {
    let outString = '';
    const factor = capacity > 0 ? overload / capacity : 0;
    while (outString.length < length) {
      if (Math.random() > factor) {
        outString += '0';
      } else {
        outString += '1';
      }
    }
    return outString;
  };

  const lineLength = 45;

  if (target) {
    return (
      <Section fontFamily="monospace" textAlign="center">
        <Box>CURRENT SPEED: {speed} GQ/s</Box>
        <Box>{generate10String(lineLength)}</Box>
        <Box>{generate10String(lineLength)}</Box>
        <Box>{generate10String(lineLength)}</Box>
        <Box>{generate10String(lineLength)}</Box>
        <Box>{generate10String(lineLength)}</Box>
      </Section>
    );
  }

  return (
    <Section>
      <LabeledList>
        <LabeledList.Item label="Target">
          {relays.map((relay) => (
            <Button
              key={relay.id}
              selected={focus === relay.id}
              onClick={() =>
                act('PRG_target_relay', {
                  targid: String(relay.id),
                })
              }
            >
              {relay.id}
            </Button>
          ))}
        </LabeledList.Item>
      </LabeledList>
      <Button
        fluid
        bold
        color="bad"
        textAlign="center"
        disabled={!focus}
        mt={1}
        onClick={() => act('PRG_execute')}
      >
        EXECUTE
      </Button>
    </Section>
  );
};
