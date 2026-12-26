import { memo, useState } from 'react';
import {
  Box,
  Button,
  Chart,
  ColorBox,
  Flex,
  Icon,
  LabeledList,
  ProgressBar,
  Section,
  Table,
  Tooltip,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

const PEAK_DRAW = 500000;

type SortField = 'name' | 'charge' | 'draw' | null;

type PowerArea = {
  name: string;
  charge: number;
  load: string;
  charging: number;
  eqp: number;
  lgt: number;
  env: number;
};

type PowerHistory = {
  supply?: number[];
  demand?: number[];
};

type PowerMonitorData = {
  stored?: number;
  interval?: number;
  attached?: BooleanLike;
  supply?: string;
  demand?: string;
  history?: PowerHistory;
  areas?: PowerArea[];
};

export const powerRank = (str: string) => {
  const unit = String(str ?? '')
    .split(' ')[1]
    ?.toLowerCase();
  return ['w', 'kw', 'mw', 'gw'].indexOf(unit || '');
};

export const PowerMonitor = () => {
  return (
    <Window width={550} height={700}>
      <Window.Content scrollable>
        <PowerMonitorContent />
      </Window.Content>
    </Window>
  );
};

export const PowerMonitorContent = () => {
  const { data } = useBackend<PowerMonitorData>();
  const [sortByField, setSortByField] = useState<SortField>(null);
  const historySupply = data.history?.supply ?? [];
  const historyDemand = data.history?.demand ?? [];
  const supply = historySupply[historySupply.length - 1] || 0;
  const demand = historyDemand[historyDemand.length - 1] || 0;
  const supplyData = historySupply.map((value, i) => [i, value]);
  const demandData = historyDemand.map((value, i) => [i, value]);
  const maxValue = Math.max(PEAK_DRAW, ...historySupply, ...historyDemand);

  const areas = (data.areas ?? []).map((area, i) => ({
    ...area,
    id: `${area.name}-${i}`,
  }));
  if (sortByField === 'name') {
    areas.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortByField === 'charge') {
    areas.sort((a, b) => b.charge - a.charge);
  } else if (sortByField === 'draw') {
    areas.sort(
      (a, b) =>
        powerRank(b.load) - powerRank(a.load) ||
        (parseFloat(b.load) || 0) - (parseFloat(a.load) || 0),
    );
  }

  return (
    <>
      <Flex mx={-0.5} mb={1}>
        <Flex.Item mx={0.5} width="200px">
          <Section>
            <LabeledList>
              <LabeledList.Item label="Supply">
                <ProgressBar
                  value={supply}
                  minValue={0}
                  maxValue={maxValue}
                  color="teal"
                >
                  {toFixed(supply / 1000) + ' kW'}
                </ProgressBar>
              </LabeledList.Item>
              <LabeledList.Item label="Draw">
                <ProgressBar
                  value={demand}
                  minValue={0}
                  maxValue={maxValue}
                  color="pink"
                >
                  {toFixed(demand / 1000) + ' kW'}
                </ProgressBar>
              </LabeledList.Item>
            </LabeledList>
          </Section>
        </Flex.Item>
        <Flex.Item mx={0.5} grow={1}>
          <Section position="relative" height="100%">
            <Chart.Line
              fillPositionedParent
              data={supplyData}
              rangeX={[0, Math.max(supplyData.length - 1, 1)]}
              rangeY={[0, maxValue]}
              strokeColor="rgba(0, 181, 173, 1)"
              fillColor="rgba(0, 181, 173, 0.25)"
            />
            <Chart.Line
              fillPositionedParent
              data={demandData}
              rangeX={[0, Math.max(demandData.length - 1, 1)]}
              rangeY={[0, maxValue]}
              strokeColor="rgba(224, 57, 151, 1)"
              fillColor="rgba(224, 57, 151, 0.25)"
            />
          </Section>
        </Flex.Item>
      </Flex>
      <Section>
        <Box mb={1}>
          <Box inline mr={2} color="label">
            Sort by:
          </Box>
          <Button.Checkbox
            checked={sortByField === 'name'}
            onClick={() =>
              setSortByField(sortByField !== 'name' ? 'name' : null)
            }
          >
            Name
          </Button.Checkbox>
          <Button.Checkbox
            checked={sortByField === 'charge'}
            onClick={() =>
              setSortByField(sortByField !== 'charge' ? 'charge' : null)
            }
          >
            Charge
          </Button.Checkbox>
          <Button.Checkbox
            checked={sortByField === 'draw'}
            onClick={() =>
              setSortByField(sortByField !== 'draw' ? 'draw' : null)
            }
          >
            Draw
          </Button.Checkbox>
        </Box>
        <Table>
          <Table.Row header>
            <Table.Cell>Area</Table.Cell>
            <Table.Cell collapsing>Charge</Table.Cell>
            <Table.Cell textAlign="right">Draw</Table.Cell>
            <Table.Cell collapsing>
              <Tooltip content="Equipment">
                <Box inline>Eqp</Box>
              </Tooltip>
            </Table.Cell>
            <Table.Cell collapsing>
              <Tooltip content="Lighting">
                <Box inline>Lgt</Box>
              </Tooltip>
            </Table.Cell>
            <Table.Cell collapsing>
              <Tooltip content="Environment">
                <Box inline>Env</Box>
              </Tooltip>
            </Table.Cell>
          </Table.Row>
          {areas.map((area) => (
            <Table.Row key={area.id} className="candystripe">
              <Table.Cell>{area.name}</Table.Cell>
              <Table.Cell collapsing textAlign="right">
                <AreaCharge charging={area.charging} charge={area.charge} />
              </Table.Cell>
              <Table.Cell collapsing textAlign="right">
                {area.load}
              </Table.Cell>
              <Table.Cell collapsing textAlign="center">
                <AreaStatusColorBox status={area.eqp} />
              </Table.Cell>
              <Table.Cell collapsing textAlign="center">
                <AreaStatusColorBox status={area.lgt} />
              </Table.Cell>
              <Table.Cell collapsing textAlign="center">
                <AreaStatusColorBox status={area.env} />
              </Table.Cell>
            </Table.Row>
          ))}
        </Table>
      </Section>
    </>
  );
};

export const AreaCharge = memo(
  ({ charging, charge }: { charging: number; charge: number }) => {
    const iconName =
      charging === 0
        ? charge > 50
          ? 'battery-half'
          : 'battery-quarter'
        : charging === 1
          ? 'bolt'
          : charging === 2
            ? 'battery-full'
            : 'battery-empty';
    const iconColor =
      charging === 0
        ? charge > 50
          ? 'yellow'
          : 'red'
        : charging === 1
          ? 'yellow'
          : charging === 2
            ? 'green'
            : 'bad';

    return (
      <>
        <Icon
          width="18px"
          textAlign="center"
          name={iconName}
          color={iconColor}
        />
        <Box inline width="36px" textAlign="right">
          {toFixed(charge) + '%'}
        </Box>
      </>
    );
  },
);

const AreaStatusColorBox = memo(({ status }: { status: number }) => {
  const power = Boolean(status & 2);
  const mode = Boolean(status & 1);
  const tooltipText = `${power ? 'On' : 'Off'} [${mode ? 'auto' : 'manual'}]`;
  return (
    <Tooltip content={tooltipText}>
      <ColorBox
        color={power ? 'good' : 'bad'}
        content={mode ? undefined : 'M'}
      />
    </Tooltip>
  );
});
