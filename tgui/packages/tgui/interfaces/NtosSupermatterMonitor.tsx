import {
  Button,
  LabeledList,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { getGasColor, getGasLabel } from '../constants';
import { NtosWindow } from '../layouts';

type GasEntry = {
  name: string;
  amount: number;
};

type SupermatterEntry = {
  area_name: string;
  integrity: number;
  uid: number;
};

type NtosSupermatterMonitorData = {
  active: BooleanLike;
  SM_integrity?: number;
  SM_power?: number;
  SM_ambienttemp?: number;
  SM_ambientpressure?: number;
  gases?: GasEntry[];
  supermatters?: SupermatterEntry[];
};

const GAS_NAME_TO_ID: Record<string, string> = {
  oxygen: 'o2',
  nitrogen: 'n2',
  'carbon dioxide': 'co2',
  'water vapor': 'water_vapor',
  'hyper-noblium': 'hypernoblium',
  'nitrous oxide': 'n2o',
  nitryl: 'no2',
  'proto nitrate': 'proto_nitrate',
};

const resolveGasId = (name: string) => {
  const key = name.toLowerCase();
  return GAS_NAME_TO_ID[key] ?? key;
};

const logScale = (value: number) => Math.log2(16 + Math.max(0, value)) - 4;

export const NtosSupermatterMonitor = () => {
  return (
    <NtosWindow width={600} height={350}>
      <NtosWindow.Content scrollable>
        <NtosSupermatterMonitorContent />
      </NtosWindow.Content>
    </NtosWindow>
  );
};

export const NtosSupermatterMonitorContent = () => {
  const { act, data } = useBackend<NtosSupermatterMonitorData>();
  const {
    active,
    SM_integrity = 0,
    SM_power = 0,
    SM_ambienttemp = 0,
    SM_ambientpressure = 0,
  } = data;

  if (!active) {
    return <SupermatterList />;
  }

  const gases = (data.gases || [])
    .filter((gas) => gas.amount >= 0.01)
    .sort((a, b) => b.amount - a.amount);
  const gasMaxAmount = Math.max(1, ...gases.map((gas) => gas.amount));

  return (
    <Stack>
      <Stack.Item width="270px">
        <Section title="Metrics">
          <LabeledList>
            <LabeledList.Item label="Integrity">
              <ProgressBar
                value={SM_integrity / 100}
                ranges={{
                  good: [0.9, Infinity],
                  average: [0.5, 0.9],
                  bad: [-Infinity, 0.5],
                }}
              />
            </LabeledList.Item>
            <LabeledList.Item label="Relative EER">
              <ProgressBar
                value={SM_power}
                minValue={0}
                maxValue={5000}
                ranges={{
                  good: [-Infinity, 5000],
                  average: [5000, 7000],
                  bad: [7000, Infinity],
                }}
              >
                {`${toFixed(SM_power)} MeV/cm3`}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Temperature">
              <ProgressBar
                value={logScale(SM_ambienttemp)}
                minValue={0}
                maxValue={logScale(10000)}
                ranges={{
                  teal: [-Infinity, logScale(80)],
                  good: [logScale(80), logScale(373)],
                  average: [logScale(373), logScale(1000)],
                  bad: [logScale(1000), Infinity],
                }}
              >
                {`${toFixed(SM_ambienttemp)} K`}
              </ProgressBar>
            </LabeledList.Item>
            <LabeledList.Item label="Pressure">
              <ProgressBar
                value={logScale(SM_ambientpressure)}
                minValue={0}
                maxValue={logScale(50000)}
                ranges={{
                  good: [logScale(1), logScale(300)],
                  average: [-Infinity, logScale(1000)],
                  bad: [logScale(1000), Infinity],
                }}
              >
                {`${toFixed(SM_ambientpressure)} kPa`}
              </ProgressBar>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Stack.Item>
      <Stack.Item grow={1} basis={0}>
        <Section
          title="Gases"
          buttons={
            <Button icon="arrow-left" onClick={() => act('PRG_clear')}>
              Back
            </Button>
          }
        >
          <LabeledList>
            {gases.map((gas) => {
              const gasId = resolveGasId(gas.name);
              return (
                <LabeledList.Item
                  key={gas.name}
                  label={getGasLabel(gasId, gas.name)}
                >
                  <ProgressBar
                    color={getGasColor(gasId)}
                    value={gas.amount}
                    minValue={0}
                    maxValue={gasMaxAmount}
                  >
                    {`${toFixed(gas.amount, 2)}%`}
                  </ProgressBar>
                </LabeledList.Item>
              );
            })}
          </LabeledList>
        </Section>
      </Stack.Item>
    </Stack>
  );
};

const SupermatterList = () => {
  const { act, data } = useBackend<NtosSupermatterMonitorData>();
  const { supermatters = [] } = data;

  return (
    <Section
      title="Detected Supermatters"
      buttons={
        <Button icon="sync" onClick={() => act('PRG_refresh')}>
          Refresh
        </Button>
      }
    >
      <Table>
        {supermatters.map((sm) => (
          <Table.Row key={sm.uid}>
            <Table.Cell>{`${sm.uid}. ${sm.area_name}`}</Table.Cell>
            <Table.Cell collapsing color="label">
              Integrity:
            </Table.Cell>
            <Table.Cell collapsing width="120px">
              <ProgressBar
                value={sm.integrity / 100}
                ranges={{
                  good: [0.9, Infinity],
                  average: [0.5, 0.9],
                  bad: [-Infinity, 0.5],
                }}
              />
            </Table.Cell>
            <Table.Cell collapsing>
              <Button
                onClick={() =>
                  act('PRG_set', {
                    target: sm.uid,
                  })
                }
              >
                Details
              </Button>
            </Table.Cell>
          </Table.Row>
        ))}
      </Table>
    </Section>
  );
};
