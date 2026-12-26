import {
  Box,
  Button,
  Flex,
  LabeledList,
  NoticeBox,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type CivCargoHoldTerminalData = {
  points?: number;
  pad: BooleanLike;
  sending: BooleanLike;
  status_report?: string;
  id_inserted?: BooleanLike | string | null;
  id_bounty_info?: string | null;
  id_bounty_num?: string | BooleanLike | null;
  id_bounty_value?: number | null;
  picking?: BooleanLike;
  id_bounty_names?: string[];
  id_bounty_values?: number[];
};

export const CivCargoHoldTerminal = () => {
  const { act, data } = useBackend<CivCargoHoldTerminalData>();
  const { pad, sending, status_report, id_inserted, id_bounty_info, picking } =
    data;
  const inText = 'Welcome valued employee.';
  const outText = 'To begin, insert your ID into the console.';

  return (
    <Window width={500} height={375}>
      <Window.Content scrollable>
        <Flex>
          <Flex.Item grow={1}>
            <NoticeBox color={id_inserted ? 'blue' : undefined}>
              {id_inserted ? inText : outText}
            </NoticeBox>
            <Section
              title="Cargo Pad"
              buttons={
                <>
                  <Button
                    icon="sync"
                    tooltip="Check Contents"
                    disabled={!pad || !id_inserted}
                    onClick={() => act('recalc')}
                  />
                  <Button
                    icon={sending ? 'times' : 'arrow-up'}
                    tooltip={sending ? 'Stop Sending' : 'Send Goods'}
                    selected={sending}
                    disabled={!pad || !id_inserted}
                    onClick={() => act(sending ? 'stop' : 'send')}
                  />
                  <Button
                    icon={id_bounty_info ? 'recycle' : 'pen'}
                    color={id_bounty_info ? 'green' : undefined}
                    tooltip={id_bounty_info ? 'Replace Bounty' : 'New Bounty'}
                    disabled={!id_inserted}
                    onClick={() => act('bounty')}
                  />
                  <Button
                    icon="download"
                    disabled={!id_inserted}
                    onClick={() => act('eject')}
                  >
                    Eject ID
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
            {picking ? <BountyPickBox /> : <BountyTextBox />}
          </Flex.Item>
        </Flex>
      </Window.Content>
    </Window>
  );
};

const BountyTextBox = () => {
  const { data } = useBackend<CivCargoHoldTerminalData>();
  const { id_bounty_info, id_bounty_value, id_bounty_num } = data;
  const naText = 'N/A, please add a new bounty.';

  return (
    <Section title="Bounty Info">
      <LabeledList>
        <LabeledList.Item label="Description">
          {id_bounty_info || naText}
        </LabeledList.Item>
        <LabeledList.Item label="Quantity">
          {id_bounty_info ? id_bounty_num : 'N/A'}
        </LabeledList.Item>
        <LabeledList.Item label="Value">
          {id_bounty_info ? id_bounty_value : 'N/A'}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const BountyPickBox = () => {
  const { act, data } = useBackend<CivCargoHoldTerminalData>();
  const { id_bounty_names = [], id_bounty_values = [] } = data;

  return (
    <Section title="Please Select a Bounty:" textAlign="center">
      <Flex width="100%" wrap>
        {id_bounty_names.map((bountyName, index) => (
          <Flex.Item
            key={`${bountyName}-${index}`}
            shrink={0}
            grow={0.5}
            px={index === 1 ? 1 : 0}
          >
            <Button
              fluid
              icon="check"
              color="green"
              onClick={() => act('pick', { value: index + 1 })}
            >
              {bountyName}
              <Box fontSize="14px">Payout: {id_bounty_values[index]}</Box>
            </Button>
          </Flex.Item>
        ))}
      </Flex>
    </Section>
  );
};
