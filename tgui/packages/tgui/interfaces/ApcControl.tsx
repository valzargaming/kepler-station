import { memo, useState } from 'react';
import {
  Box,
  Button,
  Dimmer,
  Flex,
  Icon,
  Section,
  Stack,
  Table,
  Tabs,
  Tooltip,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { AreaCharge, powerRank } from './PowerMonitor';

type SortField = 'name' | 'charge' | 'draw' | null;

type ApcEntry = {
  name: string;
  operating: BooleanLike;
  charge: number | 'NOCELL';
  load: string;
  charging: number;
  chargeMode?: BooleanLike;
  eqp: number;
  lgt: number;
  env: number;
  responds?: BooleanLike;
  ref: string;
};

type LogEntry = {
  entry: string;
};

type ApcControlData = {
  auth_id?: string;
  authenticated: BooleanLike;
  emagged: BooleanLike | number;
  logging: BooleanLike;
  restoring: BooleanLike;
  logs?: LogEntry[];
  apcs?: ApcEntry[];
};

export const ApcControl = () => {
  const { data } = useBackend<ApcControlData>();

  return (
    <Window title="APC Controller" width={550} height={500}>
      {data.authenticated ? <ApcLoggedIn /> : <ApcLoggedOut />}
    </Window>
  );
};

const ApcLoggedOut = () => {
  const { act, data } = useBackend<ApcControlData>();
  const { emagged } = data;

  return (
    <Window.Content>
      <Button
        fluid
        color={emagged ? undefined : 'good'}
        onClick={() => act('log-in')}
      >
        {emagged ? 'Open' : 'Log In'}
      </Button>
    </Window.Content>
  );
};

const ApcLoggedIn = () => {
  const { act, data } = useBackend<ApcControlData>();
  const { restoring } = data;
  const [tabIndex, setTabIndex] = useState<1 | 2>(1);
  const [sortByField, setSortByField] = useState<SortField>(null);

  return (
    <>
      {!!restoring && (
        <Dimmer fontSize="32px">
          <Icon name="cog" spin />
          {' Resetting...'}
        </Dimmer>
      )}
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Tabs>
              <Tabs.Tab
                selected={tabIndex === 1}
                onClick={() => {
                  setTabIndex(1);
                  act('check-apcs');
                }}
              >
                APC Control Panel
              </Tabs.Tab>
              <Tabs.Tab
                selected={tabIndex === 2}
                onClick={() => {
                  setTabIndex(2);
                  act('check-logs');
                }}
              >
                Log View Panel
              </Tabs.Tab>
            </Tabs>
          </Stack.Item>
          {tabIndex === 1 && (
            <>
              <Stack.Item>
                <ControlPanel
                  sortByField={sortByField}
                  onSortChange={setSortByField}
                />
              </Stack.Item>
              <Stack.Item grow>
                <Section fill scrollable>
                  <ApcControlScene sortByField={sortByField} />
                </Section>
              </Stack.Item>
            </>
          )}
          {tabIndex === 2 && (
            <Stack.Item grow>
              <Section fill scrollable>
                <LogPanel />
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </>
  );
};

const ControlPanel = ({
  sortByField,
  onSortChange,
}: {
  sortByField: SortField;
  onSortChange: (field: SortField) => void;
}) => {
  const { act, data } = useBackend<ApcControlData>();
  const { emagged, logging } = data;

  return (
    <Flex align="center">
      <Flex.Item>
        <Box inline mr={2} color="label">
          Sort by:
        </Box>
        <Button.Checkbox
          checked={sortByField === 'name'}
          onClick={() => onSortChange(sortByField !== 'name' ? 'name' : null)}
        >
          Name
        </Button.Checkbox>
        <Button.Checkbox
          checked={sortByField === 'charge'}
          onClick={() =>
            onSortChange(sortByField !== 'charge' ? 'charge' : null)
          }
        >
          Charge
        </Button.Checkbox>
        <Button.Checkbox
          checked={sortByField === 'draw'}
          onClick={() => onSortChange(sortByField !== 'draw' ? 'draw' : null)}
        >
          Draw
        </Button.Checkbox>
      </Flex.Item>
      <Flex.Item grow={1} />
      <Flex.Item>
        {!!emagged && (
          <>
            <Button
              color={logging ? 'bad' : 'good'}
              onClick={() => act('toggle-logs')}
            >
              {logging ? 'Stop Logging' : 'Restore Logging'}
            </Button>
            <Button onClick={() => act('restore-console')}>
              Reset Console
            </Button>
          </>
        )}
        <Button color="bad" onClick={() => act('log-out')}>
          Log Out
        </Button>
      </Flex.Item>
    </Flex>
  );
};

const ApcControlScene = ({ sortByField }: { sortByField: SortField }) => {
  const { data, act } = useBackend<ApcControlData>();

  const apcs = (data.apcs || []).map((apc, index) => ({
    ...apc,
    id: `${apc.name}-${index}`,
  }));

  if (sortByField === 'name') {
    apcs.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortByField === 'charge') {
    apcs.sort((a, b) => {
      const aCharge = typeof a.charge === 'number' ? a.charge : -1;
      const bCharge = typeof b.charge === 'number' ? b.charge : -1;
      return bCharge - aCharge;
    });
  } else if (sortByField === 'draw') {
    apcs.sort(
      (a, b) =>
        powerRank(b.load) - powerRank(a.load) ||
        (parseFloat(b.load) || 0) - (parseFloat(a.load) || 0),
    );
  }

  return (
    <Table>
      <Table.Row header>
        <Table.Cell collapsing>On/Off</Table.Cell>
        <Table.Cell>Area</Table.Cell>
        <Table.Cell collapsing>Charge</Table.Cell>
        <Table.Cell collapsing textAlign="right">
          Draw
        </Table.Cell>
        <Table.Cell collapsing textAlign="center">
          <Tooltip content="Equipment">
            <Box inline>Eqp</Box>
          </Tooltip>
        </Table.Cell>
        <Table.Cell collapsing textAlign="center">
          <Tooltip content="Lighting">
            <Box inline>Lgt</Box>
          </Tooltip>
        </Table.Cell>
        <Table.Cell collapsing textAlign="center">
          <Tooltip content="Environment">
            <Box inline>Env</Box>
          </Tooltip>
        </Table.Cell>
      </Table.Row>
      {apcs.map((apc) => (
        <Table.Row key={apc.id} className="candystripe">
          <Table.Cell collapsing>
            <Button
              icon={apc.operating ? 'power-off' : 'times'}
              color={apc.operating ? 'good' : 'bad'}
              onClick={() =>
                act('breaker', {
                  ref: apc.ref,
                })
              }
            />
          </Table.Cell>
          <Table.Cell>
            <Button
              onClick={() =>
                act('access-apc', {
                  ref: apc.ref,
                })
              }
            >
              {apc.name}
            </Button>
          </Table.Cell>
          <Table.Cell collapsing textAlign="right">
            {typeof apc.charge === 'number' ? (
              <AreaCharge charging={apc.charging} charge={apc.charge} />
            ) : (
              <Box inline color="bad">
                No Cell
              </Box>
            )}
          </Table.Cell>
          <Table.Cell collapsing textAlign="right">
            {apc.load}
          </Table.Cell>
          <Table.Cell collapsing textAlign="center">
            <AreaStatusColorButton
              target="equipment"
              status={apc.eqp}
              apcRef={apc.ref}
              onToggle={(type, value, ref) =>
                act('toggle-minor', { type, value, ref })
              }
            />
          </Table.Cell>
          <Table.Cell collapsing textAlign="center">
            <AreaStatusColorButton
              target="lighting"
              status={apc.lgt}
              apcRef={apc.ref}
              onToggle={(type, value, ref) =>
                act('toggle-minor', { type, value, ref })
              }
            />
          </Table.Cell>
          <Table.Cell collapsing textAlign="center">
            <AreaStatusColorButton
              target="environ"
              status={apc.env}
              apcRef={apc.ref}
              onToggle={(type, value, ref) =>
                act('toggle-minor', { type, value, ref })
              }
            />
          </Table.Cell>
        </Table.Row>
      ))}
    </Table>
  );
};

const LogPanel = () => {
  const { data } = useBackend<ApcControlData>();

  const logs = [...(data.logs || [])]
    .map((line, index) => ({
      ...line,
      id: `${line.entry}-${index}`,
    }))
    .reverse();

  return (
    <Box m={-0.5}>
      {logs.map((line) => (
        <Box p={0.5} key={line.id} className="candystripe" bold>
          {line.entry}
        </Box>
      ))}
    </Box>
  );
};

const statusChange = (status: number) => {
  // mode flip power flip both flip: 0, 2, 3
  return status === 0 ? 2 : status === 2 ? 3 : 0;
};

const AreaStatusColorButton = memo(
  ({
    target,
    status,
    apcRef,
    onToggle,
  }: {
    target: 'equipment' | 'lighting' | 'environ';
    status: number;
    apcRef: string;
    onToggle: (
      type: 'equipment' | 'lighting' | 'environ',
      value: number,
      ref: string,
    ) => void;
  }) => {
    const power = Boolean(status & 2);
    const mode = Boolean(status & 1);
    return (
      <Button
        icon={mode ? 'sync' : 'power-off'}
        color={power ? 'good' : 'bad'}
        onClick={() => onToggle(target, statusChange(status), apcRef)}
      />
    );
  },
);
