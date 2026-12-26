import { Box, Button, ColorBox, Section, Table } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { COLORS } from '../constants';
import { Window } from '../layouts';

type SensorEntry = {
  ref: string;
  name: string;
  assignment?: string;
  ijob: number;
  life_status?: BooleanLike;
  oxydam?: number;
  toxdam?: number;
  burndam?: number;
  brutedam?: number;
  area?: string;
  can_track: BooleanLike;
};

type CrewConsoleData = {
  sensors?: SensorEntry[];
  link_allowed?: BooleanLike;
};

const HEALTH_COLOR_BY_LEVEL = [
  '#17d568',
  '#2ecc71',
  '#e67e22',
  '#ed5100',
  '#e74c3c',
  '#ed2814',
];

const jobIsHead = (jobId: number) => jobId % 10 === 0;

const jobToColor = (jobId: number) => {
  if (jobId === 0) {
    return COLORS.department.captain;
  }
  if (jobId >= 10 && jobId < 20) {
    return COLORS.department.security;
  }
  if (jobId >= 20 && jobId < 30) {
    return COLORS.department.medbay;
  }
  if (jobId >= 30 && jobId < 40) {
    return COLORS.department.science;
  }
  if (jobId >= 40 && jobId < 50) {
    return COLORS.department.engineering;
  }
  if (jobId >= 50 && jobId < 60) {
    return COLORS.department.cargo;
  }
  if (jobId >= 150 && jobId < 159) {
    return '#2f8f83';
  }
  if (jobId >= 160 && jobId < 200) {
    return '#8f4a4b';
  }
  if (jobId >= 200 && jobId < 230) {
    return COLORS.department.centcom;
  }
  return COLORS.department.other;
};

const healthToColor = (
  oxy?: number,
  tox?: number,
  burn?: number,
  brute?: number,
  lifeStatus?: BooleanLike,
) => {
  if (oxy === undefined) {
    return lifeStatus ? HEALTH_COLOR_BY_LEVEL[0] : HEALTH_COLOR_BY_LEVEL[5];
  }
  const healthSum = oxy + (tox ?? 0) + (burn ?? 0) + (brute ?? 0);
  const level = Math.min(Math.max(Math.ceil(healthSum / 25), 0), 5);
  return HEALTH_COLOR_BY_LEVEL[level];
};

const HealthStat = ({
  type,
  value,
}: {
  type: keyof typeof COLORS.damageType;
  value?: number;
}) => {
  return (
    <Box inline width={2} color={COLORS.damageType[type]} textAlign="center">
      {value ?? 0}
    </Box>
  );
};

export const CrewConsole = () => {
  return (
    <Window title="Crew Monitor" width={600} height={600}>
      <Window.Content scrollable>
        <Section minHeight="540px">
          <CrewTable />
        </Section>
      </Window.Content>
    </Window>
  );
};

const CrewTable = () => {
  const { data } = useBackend<CrewConsoleData>();
  const sensors = [...(data.sensors ?? [])].sort((a, b) => a.ijob - b.ijob);

  return (
    <Table>
      <Table.Row>
        <Table.Cell bold>Name</Table.Cell>
        <Table.Cell bold collapsing />
        <Table.Cell bold collapsing textAlign="center">
          Vitals
        </Table.Cell>
        <Table.Cell bold>Position</Table.Cell>
        {!!data.link_allowed && (
          <Table.Cell bold collapsing>
            Tracking
          </Table.Cell>
        )}
      </Table.Row>
      {sensors.map((sensor) => (
        <CrewTableEntry sensorData={sensor} key={sensor.ref} />
      ))}
    </Table>
  );
};

const CrewTableEntry = ({ sensorData }: { sensorData: SensorEntry }) => {
  const { act, data } = useBackend<CrewConsoleData>();
  const { link_allowed } = data;
  const {
    name,
    assignment,
    ijob,
    life_status,
    oxydam,
    toxdam,
    burndam,
    brutedam,
    area,
    can_track,
  } = sensorData;

  return (
    <Table.Row>
      <Table.Cell bold={jobIsHead(ijob)} color={jobToColor(ijob)}>
        {name}
        {assignment !== undefined ? ` (${assignment})` : ''}
      </Table.Cell>
      <Table.Cell collapsing textAlign="center">
        <ColorBox
          color={healthToColor(oxydam, toxdam, burndam, brutedam, life_status)}
        />
      </Table.Cell>
      <Table.Cell collapsing textAlign="center">
        {oxydam !== undefined ? (
          <Box inline>
            <HealthStat type="oxy" value={oxydam} />
            {'/'}
            <HealthStat type="toxin" value={toxdam} />
            {'/'}
            <HealthStat type="burn" value={burndam} />
            {'/'}
            <HealthStat type="brute" value={brutedam} />
          </Box>
        ) : life_status ? (
          'Alive'
        ) : (
          'Dead'
        )}
      </Table.Cell>
      <Table.Cell>{area !== undefined ? area : 'N/A'}</Table.Cell>
      {!!link_allowed && (
        <Table.Cell collapsing>
          <Button
            disabled={!can_track}
            onClick={() =>
              act('select_person', {
                name,
              })
            }
          >
            Track
          </Button>
        </Table.Cell>
      )}
    </Table.Row>
  );
};
