import {
  Box,
  Button,
  Collapsible,
  Flex,
  NoticeBox,
  Section,
  Stack,
  TimeDisplay,
} from 'tgui-core/components';
import { BooleanLike, classes } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type MafiaRoleInfo = {
  role: string;
  desc: string;
  action_log?: string[];
  hud_icon?: string;
  revealed_icon?: string;
};

type MafiaLobbyMember = {
  name: string;
  status: string;
  spectating: string;
};

type MafiaPlayer = {
  name: string;
  ref: string;
  actions?: string[];
  alive: BooleanLike;
  votes?: number;
};

type MafiaPanelData = {
  actions?: string[];
  phase?: string;
  roleinfo?: MafiaRoleInfo | null;
  role_theme?: string | null;
  admin_controls?: BooleanLike;
  judgement_phase?: BooleanLike;
  lobbydata?: MafiaLobbyMember[];
  players?: MafiaPlayer[];
  timeleft?: number;
  all_roles?: string[] | null;
};

export const MafiaPanel = () => {
  const { act, data } = useBackend<MafiaPanelData>();
  const { actions, phase, roleinfo, role_theme, admin_controls } = data;
  const actionList = Array.isArray(actions) ? actions : [];
  const actionLog = Array.isArray(roleinfo?.action_log)
    ? roleinfo.action_log
    : [];

  return (
    <Window
      title="Mafia"
      theme={role_theme || undefined}
      width={650}
      height={580}
    >
      <Window.Content>
        <Stack fill vertical>
          {!roleinfo && (
            <Stack.Item grow>
              <MafiaLobby />
            </Stack.Item>
          )}
          {!!roleinfo && (
            <Stack.Item>
              <MafiaRole />
            </Stack.Item>
          )}
          {actionList.map((action) => (
            <Stack.Item key={action}>
              <Button
                onClick={() =>
                  act('mf_action', {
                    atype: action,
                  })
                }
              >
                {action}
              </Button>
            </Stack.Item>
          ))}
          {!!roleinfo && (
            <Stack.Item>
              <MafiaJudgement />
            </Stack.Item>
          )}
          {phase !== 'No Game' && (
            <Stack.Item grow>
              <Stack fill>
                <Stack.Item grow={1.34} basis={0}>
                  <MafiaPlayers />
                </Stack.Item>
                <Stack.Item grow={1} basis={0}>
                  <Stack fill vertical>
                    <Stack.Item grow>
                      <MafiaListOfRoles />
                    </Stack.Item>
                    {!!roleinfo && (
                      <Stack.Item height="80px">
                        <Section fill scrollable>
                          {actionLog.map((line, index) => (
                            <Box key={`${line}-${index}`}>{line}</Box>
                          ))}
                        </Section>
                      </Stack.Item>
                    )}
                  </Stack>
                </Stack.Item>
              </Stack>
            </Stack.Item>
          )}
          {!!admin_controls && (
            <Stack.Item>
              <MafiaAdmin />
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};

const MafiaLobby = () => {
  const { act, data } = useBackend<MafiaPanelData>();
  const { lobbydata, phase, timeleft } = data;
  const lobbyList = Array.isArray(lobbydata) ? lobbydata : [];
  const readyGhosts = lobbyList.filter((player) => player.status === 'Ready');

  return (
    <Section
      fill
      scrollable
      title="Lobby"
      buttons={
        <>
          Phase = {phase ?? 'No Game'}
          {' | '}
          <TimeDisplay auto="down" value={timeleft ?? 0} />{' '}
          <Button
            icon="clipboard-check"
            tooltipPosition="bottom-start"
            tooltip="Signs you up for the next game. If there is an ongoing one, you will be signed up for the next."
            onClick={() => act('mf_signup')}
          >
            Sign Up
          </Button>
          <Button
            icon="eye"
            tooltipPosition="bottom-start"
            tooltip="Spectates games until you turn it off. Automatically enabled when you die in game, because I assumed you would want to see the conclusion. You won't get messages if you rejoin SS13."
            onClick={() => act('mf_spectate')}
          >
            Spectate
          </Button>
        </>
      }
    >
      <NoticeBox info>
        The lobby currently has {`${readyGhosts.length}/12`} valid players
        signed up.
      </NoticeBox>
      {lobbyList.map((lobbyist) => (
        <Stack
          key={lobbyist.name}
          className="candystripe"
          p={1}
          align="baseline"
        >
          <Stack.Item grow>{lobbyist.name}</Stack.Item>
          <Stack.Item>Status:</Stack.Item>
          <Stack.Item color={lobbyist.status === 'Ready' ? 'green' : 'red'}>
            {lobbyist.status} {lobbyist.spectating}
          </Stack.Item>
        </Stack>
      ))}
    </Section>
  );
};

const MafiaRole = () => {
  const { data } = useBackend<MafiaPanelData>();
  const { phase, roleinfo, timeleft } = data;
  if (!roleinfo) {
    return null;
  }

  return (
    <Section
      title={phase}
      minHeight="100px"
      buttons={
        <Box
          style={{
            fontFamily: 'Consolas, monospace',
            fontSize: '14px',
            lineHeight: 1.5,
            fontWeight: 'bold',
          }}
        >
          <TimeDisplay auto="down" value={timeleft ?? 0} />
        </Box>
      }
    >
      <Stack align="center">
        <Stack.Item grow>
          <Box bold>You are the {roleinfo.role}</Box>
          <Box italic>{roleinfo.desc}</Box>
        </Stack.Item>
        <Stack.Item>
          <Box
            className={classes(['mafia32x32', roleinfo.revealed_icon])}
            style={{
              transform: 'scale(2) translate(0px, 10%)',
              verticalAlign: 'middle',
            }}
          />
          <Box
            className={classes(['mafia32x32', roleinfo.hud_icon])}
            style={{
              transform: 'scale(2) translate(-5px, -5px)',
              verticalAlign: 'middle',
            }}
          />
        </Stack.Item>
      </Stack>
    </Section>
  );
};

const MafiaListOfRoles = () => {
  const { act, data } = useBackend<MafiaPanelData>();
  const roles = Array.isArray(data.all_roles) ? data.all_roles : [];

  return (
    <Section
      fill
      scrollable
      title="Roles and Notes"
      minHeight="120px"
      buttons={
        <>
          <Button
            color="transparent"
            icon="address-book"
            tooltipPosition="bottom-start"
            tooltip="The top section is the roles in the game. You can press the question mark to get a quick blurb about the role itself."
          />
          <Button
            color="transparent"
            icon="edit"
            tooltipPosition="bottom-start"
            tooltip="The bottom section are your notes. on some roles this will just be an empty box, but on others it records the actions of your abilities (so for example, your detective work revealing a changeling)."
          />
        </>
      }
    >
      <Flex direction="column">
        {roles.map((r) => (
          <Flex.Item
            key={r}
            height="30px"
            className="Section__title candystripe"
          >
            <Flex height="18px" align="center" justify="space-between">
              <Flex.Item>{r}</Flex.Item>
              <Flex.Item textAlign="right">
                <Button
                  color="transparent"
                  icon="question"
                  onClick={() =>
                    act('mf_lookup', {
                      atype: r.replace(/ x\d+$/, ''),
                    })
                  }
                />
              </Flex.Item>
            </Flex>
          </Flex.Item>
        ))}
      </Flex>
    </Section>
  );
};

const MafiaJudgement = () => {
  const { act, data } = useBackend<MafiaPanelData>();
  const { judgement_phase } = data;

  return (
    <Section
      title="Judgement"
      buttons={
        <Button
          color="transparent"
          icon="info"
          tooltipPosition="left"
          tooltip="When someone is on trial, you are in charge of their fate. Innocent winning means the person on trial can live to see another day... and in losing they do not. You can go back to abstaining with the middle button if you reconsider."
        />
      }
    >
      <Flex justify="space-around">
        <Button
          icon="smile-beam"
          color="good"
          disabled={!judgement_phase}
          onClick={() => act('vote_innocent')}
        >
          INNOCENT!
        </Button>
        {!judgement_phase && <Box>There is nobody on trial at the moment.</Box>}
        {!!judgement_phase && (
          <Box>
            It is now time to vote, vote the accused innocent or guilty!
          </Box>
        )}
        <Button
          icon="angry"
          color="bad"
          disabled={!judgement_phase}
          onClick={() => act('vote_guilty')}
        >
          GUILTY!
        </Button>
      </Flex>
      <Flex justify="center">
        <Button
          icon="meh"
          color="white"
          disabled={!judgement_phase}
          onClick={() => act('vote_abstain')}
        >
          Abstain
        </Button>
      </Flex>
    </Section>
  );
};

const MafiaPlayers = () => {
  const { act, data } = useBackend<MafiaPanelData>();
  const players = Array.isArray(data.players) ? data.players : [];

  return (
    <Section fill scrollable title="Players">
      <Flex direction="column">
        {players.map((player) => {
          const playerActions = Array.isArray(player.actions)
            ? player.actions
            : [];
          return (
            <Flex.Item
              height="30px"
              className="Section__title candystripe"
              key={player.ref}
            >
              <Stack height="18px" align="center">
                <Stack.Item grow color={!player.alive ? 'red' : undefined}>
                  {player.name} {!player.alive && '(DEAD)'}
                </Stack.Item>
                <Stack.Item shrink={0}>
                  {player.votes !== undefined &&
                    !!player.alive &&
                    `Votes: ${player.votes}`}
                </Stack.Item>
                <Stack.Item shrink={0} minWidth="42px" textAlign="center">
                  {playerActions.map((action) => (
                    <Button
                      key={action}
                      fluid
                      onClick={() =>
                        act('mf_targ_action', {
                          atype: action,
                          target: player.ref,
                        })
                      }
                    >
                      {action}
                    </Button>
                  ))}
                </Stack.Item>
              </Stack>
            </Flex.Item>
          );
        })}
      </Flex>
    </Section>
  );
};

const MafiaAdmin = () => {
  const { act } = useBackend<MafiaPanelData>();

  return (
    <Collapsible title="ADMIN CONTROLS" color="red">
      <Section>
        <Collapsible title="A kind, coder warning" color="transparent">
          Almost all of these are all built to help me debug the game (ow,
          debugging a 12 player game!) So they are rudamentary and prone to
          breaking at the drop of a hat. Make sure you know what you&apos;re
          doing when you press one. Also because an admin did it: do not
          gib/delete/dust anyone! It will runtime the game to death
        </Collapsible>
        <Button icon="arrow-right" onClick={() => act('next_phase')}>
          Next Phase
        </Button>
        <Button icon="home" onClick={() => act('players_home')}>
          Send All Players Home
        </Button>
        <Button icon="sync-alt" onClick={() => act('new_game')}>
          New Game
        </Button>
        <Button icon="skull" onClick={() => act('nuke')}>
          Nuke
        </Button>
        <br />
        <Button icon="paint-brush" onClick={() => act('debug_setup')}>
          Create Custom Setup
        </Button>
        <Button icon="paint-roller" onClick={() => act('cancel_setup')}>
          Reset Custom Setup
        </Button>
      </Section>
    </Collapsible>
  );
};
