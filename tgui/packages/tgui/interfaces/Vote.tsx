import { Fragment } from 'react';
import {
  Box,
  Button,
  Collapsible,
  Icon,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { capitalizeFirst } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type VoteChoice = {
  name: string;
  votes: number;
};

type VoteData = {
  allow_vote_map?: BooleanLike;
  allow_vote_mode?: BooleanLike;
  allow_vote_transfer?: BooleanLike;
  allow_vote_restart?: BooleanLike;
  choices?: VoteChoice[];
  lower_admin?: BooleanLike;
  mode?: string | null;
  question?: string | null;
  selected_choice?: number | null;
  time_remaining?: number | null;
  upper_admin?: BooleanLike;
  voting?: (string | string[])[];
};

export const Vote = () => {
  const { data } = useBackend<VoteData>();
  const {
    mode,
    question,
    lower_admin,
    allow_vote_map,
    allow_vote_mode,
    allow_vote_transfer,
    allow_vote_restart,
  } = data;

  const titleLabel = question || mode;
  const windowTitle =
    mode && titleLabel ? `Vote: ${capitalizeFirst(titleLabel)}` : 'Vote';

  const canStartAnyVote = Boolean(
    lower_admin ||
      allow_vote_map ||
      allow_vote_mode ||
      allow_vote_transfer ||
      allow_vote_restart,
  );

  return (
    <Window title={windowTitle} width={400} height={500}>
      <Window.Content>
        <Stack fill vertical>
          {canStartAnyVote && (
            <Stack.Item>
              <Section title={lower_admin ? 'Admin Options' : 'Vote Options'}>
                <Stack vertical>
                  <VoteOptions />
                  {!!lower_admin && <VotersList />}
                </Stack>
              </Section>
            </Stack.Item>
          )}
          <ChoicesPanel />
          <TimePanel />
        </Stack>
      </Window.Content>
    </Window>
  );
};

// Gives access to starting votes
const VoteOptions = () => {
  const { act, data } = useBackend<VoteData>();
  const {
    allow_vote_mode,
    allow_vote_transfer,
    allow_vote_restart,
    allow_vote_map,
    lower_admin,
    upper_admin,
  } = data;

  return (
    <Stack.Item>
      <Collapsible title="Start a Vote">
        <Stack justify="space-between">
          <Stack.Item>
            <Stack vertical>
              <Stack.Item>
                {!!upper_admin && (
                  <Button.Checkbox
                    mr={!allow_vote_map ? 1 : 1.6}
                    color="red"
                    checked={!!allow_vote_map}
                    onClick={() => act('toggle_map')}
                  >
                    {allow_vote_map ? 'Enabled' : 'Disabled'}
                  </Button.Checkbox>
                )}
                <Button
                  disabled={!lower_admin && !allow_vote_map}
                  onClick={() => act('map')}
                >
                  Map
                </Button>
              </Stack.Item>
              <Stack.Item>
                {!!upper_admin && (
                  <Button.Checkbox
                    mr={!allow_vote_transfer ? 1 : 1.6}
                    color="red"
                    checked={!!allow_vote_transfer}
                    onClick={() => act('toggle_transfer')}
                  >
                    {allow_vote_transfer ? 'Enabled' : 'Disabled'}
                  </Button.Checkbox>
                )}
                <Button
                  disabled={!lower_admin && !allow_vote_transfer}
                  onClick={() => act('transfer')}
                >
                  Transfer
                </Button>
              </Stack.Item>
              <Stack.Item>
                {!!upper_admin && (
                  <Button.Checkbox
                    mr={!allow_vote_restart ? 1 : 1.6}
                    color="red"
                    checked={!!allow_vote_restart}
                    onClick={() => act('toggle_restart')}
                  >
                    {allow_vote_restart ? 'Enabled' : 'Disabled'}
                  </Button.Checkbox>
                )}
                <Button
                  disabled={!lower_admin && !allow_vote_restart}
                  onClick={() => act('restart')}
                >
                  Restart
                </Button>
              </Stack.Item>
              <Stack.Item>
                {!!upper_admin && (
                  <Button.Checkbox
                    mr={!allow_vote_mode ? 1 : 1.6}
                    color="red"
                    checked={!!allow_vote_mode}
                    onClick={() => act('toggle_gamemode')}
                  >
                    {allow_vote_mode ? 'Enabled' : 'Disabled'}
                  </Button.Checkbox>
                )}
                <Button
                  disabled={!lower_admin && !allow_vote_mode}
                  onClick={() => act('gamemode')}
                >
                  Gamemode
                </Button>
              </Stack.Item>
            </Stack>
          </Stack.Item>
          {!!lower_admin && (
            <Stack.Item>
              <Button onClick={() => act('custom')}>Create Custom Vote</Button>
            </Stack.Item>
          )}
        </Stack>
      </Collapsible>
    </Stack.Item>
  );
};

// Table to view voters by ckey
const VotersList = () => {
  const { data } = useBackend<VoteData>();
  // DM vote.dm currently nests `voting` via `data["voting"] += list(voting)`;
  // flatten so both nested and flat lists display individual voter ckeys.
  const voters = (data.voting || [])
    .flat()
    .filter((voter): voter is string => typeof voter === 'string' && !!voter);

  return (
    <Stack.Item>
      <Collapsible title={`View Voters: ${voters.length}`}>
        <Section height={8} fill scrollable>
          {voters.map((voter, index) => (
            <Box key={`${voter}-${index}`}>{voter}</Box>
          ))}
        </Section>
      </Collapsible>
    </Stack.Item>
  );
};

// Display choices
const ChoicesPanel = () => {
  const { act, data } = useBackend<VoteData>();
  const { choices = [], selected_choice } = data;

  return (
    <Stack.Item grow>
      <Section fill scrollable title="Choices">
        {choices.length !== 0 ? (
          <LabeledList>
            {choices.map((choice, i) => {
              const isSelected = selected_choice === i + 1;
              return (
                <Fragment key={`${choice.name}-${i}`}>
                  <LabeledList.Item
                    label={capitalizeFirst(choice.name)}
                    textAlign="right"
                    buttons={
                      <Button
                        disabled={isSelected}
                        onClick={() => act('vote', { index: i + 1 })}
                      >
                        Vote
                      </Button>
                    }
                  >
                    {isSelected && (
                      <Icon mr={2} color="green" name="vote-yea" />
                    )}
                    {choice.votes} Votes
                  </LabeledList.Item>
                  <LabeledList.Divider />
                </Fragment>
              );
            })}
          </LabeledList>
        ) : (
          <NoticeBox>No choices available!</NoticeBox>
        )}
      </Section>
    </Stack.Item>
  );
};

// Countdown timer at the bottom. Includes a cancel vote option for admins
const TimePanel = () => {
  const { act, data } = useBackend<VoteData>();
  const { lower_admin, time_remaining } = data;

  return (
    <Stack.Item mt={1}>
      <Section>
        <Stack justify="space-between">
          <Box fontSize={1.5}>Time Remaining: {time_remaining || 0}s</Box>
          {!!lower_admin && (
            <Button color="red" onClick={() => act('cancel')}>
              Cancel Vote
            </Button>
          )}
        </Stack>
      </Section>
    </Stack.Item>
  );
};
