import {
  Box,
  Button,
  Icon,
  LabeledList,
  Section,
  Table,
} from 'tgui-core/components';
import { clamp } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';
import { vecLength, vecSubtract } from 'tgui-core/vector';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type GpsSignal = {
  entrytag: string;
  coords: string;
  dist?: number;
  degrees?: number;
};

type GpsData = {
  currentArea?: string;
  currentCoords?: string;
  globalmode: BooleanLike;
  power: BooleanLike;
  tag?: string;
  updating: BooleanLike;
  signals?: GpsSignal[];
};

const coordsToVec = (coords?: string): number[] =>
  (coords || '0, 0, 0').split(', ').map((value) => parseFloat(value) || 0);

export const Gps = () => {
  const { act, data } = useBackend<GpsData>();
  const { currentArea, currentCoords, globalmode, power, tag, updating } = data;
  const currentVec = coordsToVec(currentCoords);

  const signals = (data.signals || [])
    .map((signal, index) => {
      // Calculate distance to the target. BYOND distance is capped to 127,
      // so compute Euclidean distance directly from coordinates.
      const dist =
        signal.dist !== undefined
          ? Math.round(
              vecLength(vecSubtract(currentVec, coordsToVec(signal.coords))),
            )
          : undefined;
      return {
        ...signal,
        dist,
        index,
      };
    })
    .sort((a, b) => {
      const aMissing = a.dist === undefined ? 1 : 0;
      const bMissing = b.dist === undefined ? 1 : 0;
      if (aMissing !== bMissing) {
        return aMissing - bMissing;
      }
      return (a.entrytag || '').localeCompare(b.entrytag || '');
    });

  return (
    <Window title="Global Positioning System" width={470} height={700}>
      <Window.Content scrollable>
        <Section
          title="Control"
          buttons={
            <Button
              icon="power-off"
              selected={power}
              onClick={() => act('power')}
            >
              {power ? 'On' : 'Off'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Tag">
              <Button icon="pencil-alt" onClick={() => act('rename')}>
                {tag}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Scan Mode">
              <Button
                icon={updating ? 'unlock' : 'lock'}
                color={!updating ? 'bad' : undefined}
                onClick={() => act('updating')}
              >
                {updating ? 'AUTO' : 'MANUAL'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Range">
              <Button
                icon="sync"
                selected={!globalmode}
                onClick={() => act('globalmode')}
              >
                {globalmode ? 'MAXIMUM' : 'LOCAL'}
              </Button>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        {!!power && (
          <>
            <Section title="Current Location">
              <Box fontSize="18px">
                {currentArea} ({currentCoords})
              </Box>
            </Section>
            <Section title="Detected Signals">
              <Table>
                <Table.Row header>
                  <Table.Cell>Name</Table.Cell>
                  <Table.Cell collapsing>Direction</Table.Cell>
                  <Table.Cell collapsing>Coordinates</Table.Cell>
                </Table.Row>
                {signals.map((signal) => (
                  <Table.Row
                    key={`${signal.entrytag}-${signal.coords}-${signal.index}`}
                    className="candystripe"
                  >
                    <Table.Cell bold color="label">
                      {signal.entrytag}
                    </Table.Cell>
                    <Table.Cell
                      collapsing
                      opacity={
                        signal.dist !== undefined
                          ? clamp(
                              1.2 / Math.log(Math.E + signal.dist / 20),
                              0.4,
                              1,
                            )
                          : undefined
                      }
                    >
                      {signal.degrees !== undefined && (
                        <Icon
                          mr={1}
                          size={1.2}
                          name="arrow-up"
                          rotation={signal.degrees}
                        />
                      )}
                      {signal.dist !== undefined && `${signal.dist}m`}
                    </Table.Cell>
                    <Table.Cell collapsing>{signal.coords}</Table.Cell>
                  </Table.Row>
                ))}
              </Table>
            </Section>
          </>
        )}
      </Window.Content>
    </Window>
  );
};
