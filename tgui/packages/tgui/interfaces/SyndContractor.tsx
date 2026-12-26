import { Fragment, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Icon,
  LabeledList,
  Modal,
  NoticeBox,
  Section,
  Stack,
  Table,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';

const CONTRACT_STATUS_INACTIVE = 1;
const CONTRACT_STATUS_ACTIVE = 2;
const CONTRACT_STATUS_COMPLETE = 5;

type ContractorHubItem = {
  name: string;
  desc: string;
  cost: number;
  limited: number;
  item_icon: string;
};

type SyndicateContract = {
  target?: string | null;
  target_rank?: string;
  payout: number;
  payout_bonus: number;
  dropoff?: string | null;
  id: number;
  status: number;
  message?: string;
};

type SyndContractorData = {
  first_load?: BooleanLike;
  logged_in?: BooleanLike;
  ongoing_contract?: BooleanLike;
  extraction_enroute?: BooleanLike;
  station_name?: string;
  redeemable_tc?: number;
  earned_tc?: number;
  contracts_completed?: number;
  contract_rep?: number;
  info_screen?: BooleanLike;
  error?: string | null;
  contractor_hub_items?: ContractorHubItem[];
  contracts?: SyndicateContract[];
  current_location?: string;
  dropoff_direction?: string;
};

type FakeTerminalProps = {
  allMessages: string[];
  linesPerSecond?: number;
  finishedTimeout?: number;
  onFinished?: () => void;
};

export const FakeTerminal = ({
  allMessages,
  linesPerSecond = 2.5,
  finishedTimeout = 0,
  onFinished,
}: FakeTerminalProps) => {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    setVisibleCount(0);
  }, [allMessages]);

  useEffect(() => {
    if (visibleCount >= allMessages.length) {
      if (!onFinished) {
        return undefined;
      }
      const finishTimer = setTimeout(onFinished, finishedTimeout);
      return () => clearTimeout(finishTimer);
    }

    const tickTimer = setTimeout(() => {
      setVisibleCount((prev) => prev + 1);
    }, 1000 / linesPerSecond);

    return () => clearTimeout(tickTimer);
  }, [
    visibleCount,
    allMessages.length,
    linesPerSecond,
    finishedTimeout,
    onFinished,
  ]);

  return (
    <Box m={1}>
      {allMessages.slice(0, visibleCount).map((value, index) => (
        <Fragment key={`${index}-${value}`}>
          {value}
          <br />
        </Fragment>
      ))}
    </Box>
  );
};

const INFO_ENTRIES = [
  'SyndTract v2.0',
  '',
  "We've identified potentional high-value targets that are",
  'currently assigned to your mission area. They are believed',
  'to hold valuable information which could be of immediate',
  'importance to our organisation.',
  '',
  'Listed below are all of the contracts available to you. You',
  'are to bring the specified target to the designated',
  'drop-off, and contact us via this uplink. We will send',
  'a specialised extraction unit to put the body into.',
  '',
  'We want targets alive - but we will sometimes pay slight',
  "amounts if they're not, you just won't recieve the shown",
  'bonus. You can redeem your payment through this uplink in',
  'the form of raw telecrystals, which can be put into your',
  'regular Syndicate uplink to purchase whatever you may need.',
  'We provide you with these crystals the moment you send the',
  'target up to us, which can be collected at anytime through',
  'this system.',
  '',
  'Targets extracted will be ransomed back to the station once',
  'their use to us is fulfilled, with us providing you a small',
  'percentage cut. You may want to be mindful of them',
  'identifying you when they come back. We provide you with',
  'a standard contractor loadout, which will help cover your',
  'identity.',
];

export const SyndContractor = () => {
  return (
    <NtosWindow width={500} height={600}>
      <NtosWindow.Content scrollable>
        <SyndContractorContent />
      </NtosWindow.Content>
    </NtosWindow>
  );
};

export const SyndContractorContent = () => {
  const { data, act } = useBackend<SyndContractorData>();
  const [terminalMessages] = useState(() => [
    'Recording biometric data...',
    'Analyzing embedded syndicate info...',
    'STATUS CONFIRMED',
    'Contacting syndicate database...',
    'Awaiting response...',
    'Awaiting response...',
    'Awaiting response...',
    'Awaiting response...',
    'Awaiting response...',
    'Awaiting response...',
    'Response received, ack 4851234...',
    `CONFIRM ACC ${Math.round(Math.random() * 20000)}`,
    'Setting up private accounts...',
    'CONTRACTOR ACCOUNT CREATED',
    'Searching for available contracts...',
    'Searching for available contracts...',
    'Searching for available contracts...',
    'Searching for available contracts...',
    'CONTRACTS FOUND',
    'WELCOME, AGENT',
  ]);

  const errorPane = !!data.error && (
    <Modal backgroundColor="red">
      <Flex align="center">
        <Flex.Item mr={2}>
          <Icon size={4} name="exclamation-triangle" />
        </Flex.Item>
        <Flex.Item mr={2} grow={1} textAlign="center">
          <Box width="260px" textAlign="left" minHeight="80px">
            {data.error}
          </Box>
          <Button onClick={() => act('PRG_clear_error')}>Dismiss</Button>
        </Flex.Item>
      </Flex>
    </Modal>
  );

  if (!data.logged_in) {
    return (
      <Section minHeight="525px">
        <Box width="100%" textAlign="center">
          <Button color="transparent" onClick={() => act('PRG_login')}>
            REGISTER USER
          </Button>
        </Box>
        {!!data.error && <NoticeBox>{data.error}</NoticeBox>}
      </Section>
    );
  }

  if (data.logged_in && data.first_load) {
    return (
      <Box backgroundColor="rgba(0, 0, 0, 0.8)" minHeight="525px">
        <FakeTerminal
          allMessages={terminalMessages}
          finishedTimeout={3000}
          onFinished={() => act('PRG_set_first_load_finished')}
        />
      </Box>
    );
  }

  if (data.info_screen) {
    return (
      <>
        <Box backgroundColor="rgba(0, 0, 0, 0.8)" minHeight="500px">
          <FakeTerminal allMessages={INFO_ENTRIES} linesPerSecond={10} />
        </Box>
        <Button
          fluid
          color="transparent"
          textAlign="center"
          onClick={() => act('PRG_toggle_info')}
        >
          CONTINUE
        </Button>
      </>
    );
  }

  return (
    <>
      {errorPane}
      <SyndPane />
    </>
  );
};

export const StatusPane = () => {
  const { act, data } = useBackend<SyndContractorData>();
  const redeemableTc = data.redeemable_tc ?? 0;

  return (
    <Section
      title={
        <>
          Contractor Status
          <Button
            color="transparent"
            mb={0}
            ml={1}
            onClick={() => act('PRG_toggle_info')}
          >
            View Information Again
          </Button>
        </>
      }
      buttons={
        <Box bold mr={1}>
          {data.contract_rep ?? 0} Rep
        </Box>
      }
    >
      <Stack>
        <Stack.Item grow={0.85} basis={0}>
          <LabeledList>
            <LabeledList.Item
              label="TC Available"
              buttons={
                <Button
                  disabled={redeemableTc <= 0}
                  onClick={() => act('PRG_redeem_TC')}
                >
                  Claim
                </Button>
              }
            >
              {redeemableTc}
            </LabeledList.Item>
            <LabeledList.Item label="TC Earned">
              {data.earned_tc ?? 0}
            </LabeledList.Item>
          </LabeledList>
        </Stack.Item>
        <Stack.Item grow basis={0}>
          <LabeledList>
            <LabeledList.Item label="Contracts Completed">
              {data.contracts_completed ?? 0}
            </LabeledList.Item>
            <LabeledList.Item label="Current Status">ACTIVE</LabeledList.Item>
          </LabeledList>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

export const SyndPane = () => {
  const [tab, setTab] = useState(1);

  return (
    <>
      <StatusPane />
      <Tabs>
        <Tabs.Tab selected={tab === 1} onClick={() => setTab(1)}>
          Contracts
        </Tabs.Tab>
        <Tabs.Tab selected={tab === 2} onClick={() => setTab(2)}>
          Hub
        </Tabs.Tab>
      </Tabs>
      {tab === 1 && <ContractsTab />}
      {tab === 2 && <HubTab />}
    </>
  );
};

const ContractsTab = () => {
  const { act, data } = useBackend<SyndContractorData>();
  const contracts = Array.isArray(data.contracts) ? data.contracts : [];

  return (
    <>
      <Section
        title="Available Contracts"
        buttons={
          <Button
            disabled={
              !data.ongoing_contract || Boolean(data.extraction_enroute)
            }
            onClick={() => act('PRG_call_extraction')}
          >
            Call Extraction
          </Button>
        }
      >
        {contracts.map((contract) => {
          if (contract.status >= CONTRACT_STATUS_COMPLETE) {
            return null;
          }
          if (
            data.ongoing_contract &&
            contract.status < CONTRACT_STATUS_ACTIVE
          ) {
            return null;
          }
          const active = contract.status > CONTRACT_STATUS_INACTIVE;
          return (
            <Section
              key={contract.id}
              title={
                contract.target
                  ? `${contract.target} (${contract.target_rank ?? 'Unknown'})`
                  : 'Invalid Target'
              }
              buttons={
                <>
                  <Box inline bold mr={1}>
                    {contract.payout} (+{contract.payout_bonus}) TC
                  </Box>
                  <Button
                    disabled={Boolean(active && data.extraction_enroute)}
                    color={active ? 'bad' : undefined}
                    onClick={() =>
                      act(
                        active ? 'PRG_contract_abort' : 'PRG_contract-accept',
                        {
                          contract_id: contract.id,
                        },
                      )
                    }
                  >
                    {active ? 'Abort' : 'Accept'}
                  </Button>
                </>
              }
            >
              <Stack>
                <Stack.Item grow basis={0}>
                  {contract.message}
                </Stack.Item>
                <Stack.Item grow={0.5} basis={0}>
                  <Box bold mb={1}>
                    Dropoff Location:
                  </Box>
                  <Box>{contract.dropoff}</Box>
                </Stack.Item>
              </Stack>
            </Section>
          );
        })}
      </Section>
      <Section
        title="Dropoff Locator"
        textAlign="center"
        opacity={data.ongoing_contract ? 1 : 0}
      >
        <Box bold>{data.dropoff_direction}</Box>
      </Section>
    </>
  );
};

const HubTab = () => {
  const { act, data } = useBackend<SyndContractorData>();
  const contractorHubItems = Array.isArray(data.contractor_hub_items)
    ? data.contractor_hub_items
    : [];
  const contractRep = data.contract_rep ?? 0;

  return (
    <Section>
      {contractorHubItems.map((item) => {
        const repInfo = item.cost ? `${item.cost} Rep` : 'FREE';
        const limited = item.limited !== -1;
        return (
          <Section
            key={item.name}
            title={`${item.name} - ${repInfo}`}
            buttons={
              <>
                {limited && (
                  <Box inline bold mr={1}>
                    {item.limited} remaining
                  </Box>
                )}
                <Button
                  disabled={
                    contractRep < item.cost || (limited && item.limited <= 0)
                  }
                  onClick={() =>
                    act('buy_hub', {
                      item: item.name,
                      cost: item.cost,
                    })
                  }
                >
                  Purchase
                </Button>
              </>
            }
          >
            <Table>
              <Table.Row>
                <Table.Cell>
                  <Icon fontSize="60px" name={item.item_icon} />
                </Table.Cell>
                <Table.Cell verticalAlign="top">{item.desc}</Table.Cell>
              </Table.Row>
            </Table>
          </Section>
        );
      })}
    </Section>
  );
};
