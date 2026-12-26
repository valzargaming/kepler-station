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

type CyborgEntry = {
  name: string;
  locked_down: BooleanLike;
  status: number;
  shell_discon: BooleanLike;
  charge: number | null;
  module: string;
  upgrades?: string | null;
  ref: string;
};

type NtosCyborgRemoteMonitorData = {
  card: BooleanLike;
  cyborgs?: CyborgEntry[];
};

export const NtosCyborgRemoteMonitor = () => {
  return (
    <NtosWindow width={600} height={800}>
      <NtosWindow.Content scrollable>
        <NtosCyborgRemoteMonitorContent />
      </NtosWindow.Content>
    </NtosWindow>
  );
};

export const NtosCyborgRemoteMonitorContent = () => {
  const { act, data } = useBackend<NtosCyborgRemoteMonitorData>();
  const { card, cyborgs = [] } = data;

  if (!cyborgs.length) {
    return <NoticeBox>No cyborg units detected.</NoticeBox>;
  }

  return (
    <>
      {!card && (
        <NoticeBox>Certain features require an ID card login.</NoticeBox>
      )}
      {cyborgs.map((cyborg) => (
        <Section
          key={cyborg.ref}
          title={cyborg.name}
          buttons={
            <Button
              icon="terminal"
              color="blue"
              disabled={!card}
              onClick={() =>
                act('messagebot', {
                  ref: cyborg.ref,
                })
              }
            >
              Send Message
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Status">
              <Box
                color={
                  cyborg.status
                    ? 'bad'
                    : cyborg.locked_down
                      ? 'average'
                      : 'good'
                }
              >
                {cyborg.status
                  ? 'Not Responding'
                  : cyborg.locked_down
                    ? 'Locked Down'
                    : cyborg.shell_discon
                      ? 'Nominal/Disconnected'
                      : 'Nominal'}
              </Box>
            </LabeledList.Item>
            <LabeledList.Item label="Charge">
              <Box
                color={
                  typeof cyborg.charge !== 'number' || cyborg.charge <= 30
                    ? 'bad'
                    : cyborg.charge <= 70
                      ? 'average'
                      : 'good'
                }
              >
                {typeof cyborg.charge === 'number'
                  ? `${cyborg.charge}%`
                  : 'Not Found'}
              </Box>
            </LabeledList.Item>
            <LabeledList.Item label="Model">{cyborg.module}</LabeledList.Item>
            <LabeledList.Item label="Upgrades">
              {cyborg.upgrades}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      ))}
    </>
  );
};
