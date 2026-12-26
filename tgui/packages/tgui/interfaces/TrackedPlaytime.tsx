import {
  Box,
  Button,
  Flex,
  ProgressBar,
  Section,
  Table,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

const JOB_REPORT_MENU_FAIL_REASON_TRACKING_DISABLED = 1;
const JOB_REPORT_MENU_FAIL_REASON_NO_RECORDS = 2;

type TrackedPlaytimeData = {
  failReason?: number;
  jobPlaytimes?: Record<string, number | null>;
  specialPlaytimes?: Record<string, number | null>;
  exemptStatus?: BooleanLike;
  isAdmin?: BooleanLike;
  livingTime?: number | null;
  ghostTime?: number | null;
};

type PlaytimeSectionProps = {
  playtimes?: Record<string, number | null>;
};

const PlaytimeSection = ({ playtimes }: PlaytimeSectionProps) => {
  const sortedPlaytimes = Object.entries(playtimes || {})
    .map(([name, time]): [string, number] => [name, Number(time) || 0])
    .sort(([, a], [, b]) => b - a);

  if (sortedPlaytimes.length === 0) {
    return <Box color="label">No records.</Box>;
  }

  const mostPlayed = sortedPlaytimes[0][1];
  const maxValue = mostPlayed > 0 ? mostPlayed : 1;

  return (
    <Table>
      {sortedPlaytimes.map(([jobName, playtime]) => {
        const ratio = mostPlayed > 0 ? playtime / mostPlayed : 0;

        return (
          <Table.Row key={jobName}>
            <Table.Cell
              collapsing
              p={0.5}
              style={{
                verticalAlign: 'middle',
              }}
            >
              <Box textAlign="right">{jobName}</Box>
            </Table.Cell>

            <Table.Cell>
              <ProgressBar maxValue={maxValue} value={playtime}>
                <Flex>
                  <Flex.Item width={`${ratio * 100}%`} />

                  <Flex.Item>
                    {(playtime / 60).toLocaleString(undefined, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })}
                    h
                  </Flex.Item>
                </Flex>
              </ProgressBar>
            </Table.Cell>
          </Table.Row>
        );
      })}
    </Table>
  );
};

export const TrackedPlaytime = () => {
  const { act, data } = useBackend<TrackedPlaytimeData>();
  const {
    failReason,
    jobPlaytimes,
    specialPlaytimes,
    exemptStatus,
    isAdmin,
    livingTime,
    ghostTime,
  } = data;

  return (
    <Window title="Tracked Playtime" width={550} height={650}>
      <Window.Content scrollable>
        {failReason ? (
          failReason === JOB_REPORT_MENU_FAIL_REASON_TRACKING_DISABLED ? (
            <Box>This server has disabled tracking.</Box>
          ) : failReason === JOB_REPORT_MENU_FAIL_REASON_NO_RECORDS ? (
            <Box>You have no records.</Box>
          ) : (
            <Box>Unable to load playtime records.</Box>
          )
        ) : (
          <Box>
            <Section title="Total">
              <PlaytimeSection
                playtimes={{
                  Ghost: ghostTime ?? 0,
                  Living: livingTime ?? 0,
                }}
              />
            </Section>

            <Section
              title="Jobs"
              buttons={
                !!isAdmin && (
                  <Button.Checkbox
                    checked={Boolean(exemptStatus)}
                    onClick={() => act('toggle_exempt')}
                  >
                    Job Playtime Exempt
                  </Button.Checkbox>
                )
              }
            >
              <PlaytimeSection playtimes={jobPlaytimes} />
            </Section>
            <Section title="Special">
              <PlaytimeSection playtimes={specialPlaytimes} />
            </Section>
          </Box>
        )}
      </Window.Content>
    </Window>
  );
};
