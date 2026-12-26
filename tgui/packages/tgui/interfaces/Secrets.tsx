import { useState } from 'react';
import {
  Button,
  Flex,
  LabeledControls,
  NoticeBox,
  RoundGauge,
  Section,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SecretsData = {
  is_debugger?: BooleanLike;
  is_funmin?: BooleanLike;
};

const lineHeightNormal = 2.79;
const lineHeightDebug = 6;

const DebuggingTab = () => {
  const { act } = useBackend<SecretsData>();
  return (
    <Flex
      grow={1}
      mb={-0.25}
      mx={-0.5}
      direction="column"
      height="100%"
      textAlign="center"
      align="stretch"
      justify="center"
    >
      <Flex.Item my={0.5}>
        <Button
          lineHeight={lineHeightDebug}
          icon="question"
          fluid
          onClick={() => act('maint_access_engiebrig')}
        >
          Change all maintenance doors to engie/brig access only
        </Button>
      </Flex.Item>
      <Flex.Item my={0.5}>
        <Button
          lineHeight={lineHeightDebug}
          icon="question"
          fluid
          onClick={() => act('maint_access_brig')}
        >
          Change all maintenance doors to brig access only
        </Button>
      </Flex.Item>
      <Flex.Item mt={0.5} mb={-0.5}>
        <Button
          lineHeight={lineHeightDebug}
          icon="question"
          fluid
          onClick={() => act('infinite_sec')}
        >
          Remove cap on security officers
        </Button>
      </Flex.Item>
    </Flex>
  );
};

const HelpfulTab = () => {
  const { act } = useBackend<SecretsData>();
  return (
    <Flex direction="column" mb={-0.75} mx={-0.5}>
      <Flex
        mb={1}
        grow={1}
        direction="row"
        height="100%"
        align="stretch"
        justify="space-between"
      >
        <Flex.Item grow={1}>
          <Button
            icon="plus"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('clear_virus')}
          >
            Cure all diseases currently in existence
          </Button>
        </Flex.Item>
        <Flex.Item grow={1} ml={0.5}>
          <Button
            icon="eye"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('showgm')}
          >
            Show Gamemode
          </Button>
        </Flex.Item>
      </Flex>
      <Flex
        mb={1}
        grow={1}
        direction="row"
        height="100%"
        align="stretch"
        justify="space-between"
      >
        <Flex.Item grow={1}>
          <Button
            icon="bomb"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('list_bombers')}
          >
            List Bombers
          </Button>
        </Flex.Item>
        <Flex.Item grow={1} mx={0.5}>
          <Button
            icon="signal"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('list_signalers')}
          >
            List Signalers
          </Button>
        </Flex.Item>
        <Flex.Item grow={1}>
          <Button
            icon="robot"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('list_lawchanges')}
          >
            List laws
          </Button>
        </Flex.Item>
      </Flex>
      <Flex
        mb={1}
        grow={1}
        direction="row"
        height="100%"
        align="stretch"
        justify="space-between"
      >
        <Flex.Item grow={1}>
          <Button
            icon="address-book"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('manifest')}
          >
            Show Manifest
          </Button>
        </Flex.Item>
        <Flex.Item grow={1} mx={0.5}>
          <Button
            icon="dna"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('dna')}
          >
            Show DNA
          </Button>
        </Flex.Item>
        <Flex.Item grow={1}>
          <Button
            icon="fingerprint"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('fingerprints')}
          >
            Show Fingerprints
          </Button>
        </Flex.Item>
      </Flex>
      <Flex
        mb={1}
        grow={1}
        direction="row"
        height="100%"
        align="stretch"
        justify="space-between"
      >
        <Flex.Item grow={1}>
          <Button
            icon="flag"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('ctfbutton')}
          >
            Toggle CTF
          </Button>
        </Flex.Item>
        <Flex.Item grow={1} mx={0.5}>
          <Button
            icon="sync-alt"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('tdomereset')}
          >
            Reset Thunderdome
          </Button>
        </Flex.Item>
        <Flex.Item grow={1}>
          <Button
            icon="moon"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('night_shift_set')}
          >
            Set Nightshift
          </Button>
        </Flex.Item>
      </Flex>
      <Flex
        mb={1}
        grow={1}
        direction="row"
        height="100%"
        align="stretch"
        justify="space-between"
      >
        <Flex.Item grow={1}>
          <Button
            icon="pencil-alt"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('set_name')}
          >
            Rename Station
          </Button>
        </Flex.Item>
        <Flex.Item grow={1} ml={0.5}>
          <Button
            icon="eraser"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('reset_name')}
          >
            Reset Station
          </Button>
        </Flex.Item>
      </Flex>
      <Flex
        grow={1}
        direction="row"
        height="100%"
        align="stretch"
        justify="space-between"
      >
        <Flex.Item grow={1}>
          <Button
            icon="plane-departure"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('moveferry')}
          >
            Move Ferry
          </Button>
        </Flex.Item>
        <Flex.Item grow={1} mx={0.5}>
          <Button
            icon="plane"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('togglearrivals')}
          >
            Toggle Arrivals
          </Button>
        </Flex.Item>
        <Flex.Item grow={1}>
          <Button
            icon="plane-arrival"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('movelaborshuttle')}
          >
            Move Labor
          </Button>
        </Flex.Item>
      </Flex>
    </Flex>
  );
};

const FunTab = () => {
  const { act } = useBackend<SecretsData>();
  return (
    <Flex direction="column" mb={-0.75} mx={-0.5} textAlign="center">
      <Flex
        mb={1}
        grow={1}
        direction="row"
        height="100%"
        align="stretch"
        justify="space-between"
      >
        <Flex.Item grow={1}>
          <Button
            icon="grin-beam-sweat"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('blackout')}
          >
            Break all lights
          </Button>
        </Flex.Item>
        <Flex.Item grow={1} mx={0.5}>
          <Button
            icon="magic"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('whiteout')}
          >
            Fix all lights
          </Button>
        </Flex.Item>
        <Flex.Item grow={1}>
          <Button
            icon="biohazard"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('virus')}
          >
            Trigger Outbreak
          </Button>
        </Flex.Item>
      </Flex>
      <Flex
        mb={1}
        grow={1}
        direction="row"
        height="100%"
        align="stretch"
        justify="space-between"
      >
        <Flex.Item>
          <Button
            icon="bolt"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('power')}
          >
            All areas powered
          </Button>
        </Flex.Item>
        <Flex.Item grow={1} mx={0.5}>
          <Button
            icon="moon"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('unpower')}
          >
            All areas unpowered
          </Button>
        </Flex.Item>
        <Flex.Item>
          <Button
            icon="plug"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('quickpower')}
          >
            IC power (SMES charged)
          </Button>
        </Flex.Item>
      </Flex>
      <Flex
        mb={1}
        grow={1}
        direction="row"
        height="100%"
        align="stretch"
        justify="space-between"
      >
        <Flex.Item grow={1}>
          <Button
            icon="user-ninja"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('anon_name')}
          >
            Anonymous Names
          </Button>
        </Flex.Item>
        <Flex.Item grow={1} mx={0.5}>
          <Button
            icon="users"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('tripleAI')}
          >
            Triple AI mode
          </Button>
        </Flex.Item>
        <Flex.Item grow={1}>
          <Button
            icon="bullhorn"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('onlyone')}
          >
            THERE CAN ONLY BE ONE!
          </Button>
        </Flex.Item>
      </Flex>
      <Flex
        mb={1}
        grow={1}
        direction="row"
        height="100%"
        align="stretch"
        justify="space-between"
      >
        <Flex.Item grow={1}>
          <Button
            icon="grin-beam-sweat"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('guns')}
          >
            Summon Guns
          </Button>
        </Flex.Item>
        <Flex.Item grow={1} mx={0.5}>
          <Button
            icon="magic"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('magic')}
          >
            Summon Magic
          </Button>
        </Flex.Item>
        <Flex.Item grow={1}>
          <Button
            icon="meteor"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('events')}
          >
            Summon Events
          </Button>
        </Flex.Item>
      </Flex>
      <Flex
        mb={1}
        grow={1}
        direction="row"
        height="100%"
        align="stretch"
        justify="space-between"
      >
        <Flex.Item grow={1}>
          <Button
            icon="hammer"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('eagles')}
          >
            Egalitarian Station
          </Button>
        </Flex.Item>
        <Flex.Item grow={1} ml={0.5}>
          <Button
            icon="dollar-sign"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('ancap')}
          >
            Anarcho-Capitalist Station
          </Button>
        </Flex.Item>
      </Flex>
      <Flex
        grow={1}
        direction="row"
        height="100%"
        align="stretch"
        justify="space-between"
      >
        <Flex.Item grow={1}>
          <Button
            icon="bullseye"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('customportal')}
          >
            Custom Portal Storm
          </Button>
        </Flex.Item>
        <Flex.Item grow={1} ml={0.5}>
          <Button
            icon="bomb"
            lineHeight={lineHeightNormal}
            fluid
            onClick={() => act('changebombcap')}
          >
            Change Bomb Cap
          </Button>
        </Flex.Item>
      </Flex>
    </Flex>
  );
};

const FunForYouTab = () => {
  const { act } = useBackend<SecretsData>();
  return (
    <Flex
      grow={1}
      mx={-0.5}
      mb={-1.75}
      direction="column"
      height="100%"
      align="stretch"
      justify="center"
    >
      <Flex.Item>
        <NoticeBox danger>
          <Button color="red" icon="paw" fluid onClick={() => act('monkey')}>
            Turn all humans into monkeys
          </Button>
        </NoticeBox>
      </Flex.Item>
      <Flex.Item>
        <NoticeBox danger>
          <Button
            color="red"
            icon="user-secret"
            fluid
            onClick={() => act('traitor_all')}
          >
            Everyone is the traitor
          </Button>
        </NoticeBox>
      </Flex.Item>
      <Flex.Item>
        <NoticeBox danger>
          <Button color="red" icon="fire" fluid onClick={() => act('anarchy')}>
            Anarcho-Communist Mode
          </Button>
        </NoticeBox>
      </Flex.Item>
      <Flex.Item>
        <NoticeBox danger>
          <Button
            color="red"
            icon="brain"
            fluid
            onClick={() => act('massbraindamage')}
          >
            Make all players brain damaged
          </Button>
        </NoticeBox>
      </Flex.Item>
      <Flex.Item>
        <NoticeBox danger>
          <Button
            color="black"
            icon="fire"
            fluid
            onClick={() => act('floorlava')}
          >
            The floor is lava! (DANGEROUS: extremely lame)
          </Button>
        </NoticeBox>
      </Flex.Item>
      <Flex.Item>
        <NoticeBox danger>
          <Button color="black" icon="tired" fluid onClick={() => act('anime')}>
            Chinese Cartoons! (DANGEROUS: no going back, also fuck you)
          </Button>
        </NoticeBox>
      </Flex.Item>
      <Flex.Item>
        <Flex>
          <Flex.Item width="240px" mr={0.25}>
            <NoticeBox danger>
              <Button
                color="red"
                icon="cat"
                fluid
                onClick={() => act('masspurrbation')}
              >
                Mass Purrbation
              </Button>
            </NoticeBox>
          </Flex.Item>
          <Flex.Item grow={1} ml={0.25}>
            <NoticeBox info>
              <Button
                color="blue"
                icon="user"
                fluid
                onClick={() => act('massremovepurrbation')}
              >
                Mass Remove Purrbation
              </Button>
            </NoticeBox>
          </Flex.Item>
        </Flex>
      </Flex.Item>
      <Flex.Item>
        <Flex justify="space-between">
          <Flex.Item width="240px" mr={0.25}>
            <NoticeBox danger>
              <Button
                color="red"
                icon="flushed"
                fluid
                onClick={() => act('massimmerse')}
              >
                Fully Immerse Everyone
              </Button>
            </NoticeBox>
          </Flex.Item>
          <Flex.Item grow={1} ml={0.25}>
            <NoticeBox info>
              <Button
                color="blue"
                icon="sync-alt"
                fluid
                onClick={() => act('unmassimmerse')}
              >
                Shatter the Immersion
              </Button>
            </NoticeBox>
          </Flex.Item>
        </Flex>
      </Flex.Item>
    </Flex>
  );
};

const TAB2NAME = [
  {
    title: 'Debugging',
    blurb: 'Where useless shit goes to die',
    gauge: 5,
    component: DebuggingTab,
  },
  {
    title: 'Helpful',
    blurb: 'Where fuckwits put logging',
    gauge: 25,
    component: HelpfulTab,
  },
  {
    title: 'Fun',
    blurb: 'How I ran an """event"""',
    gauge: 75,
    component: FunTab,
  },
  {
    title: 'Only Fun For You',
    blurb: 'How I spent my last day adminning',
    gauge: 95,
    component: FunForYouTab,
  },
];

export const Secrets = () => {
  const { act, data } = useBackend<SecretsData>();
  const { is_debugger, is_funmin } = data;
  const [tabIndex, setTabIndex] = useState(2);
  const currentTab = TAB2NAME[tabIndex - 1] ?? TAB2NAME[1];
  const TabComponent = currentTab.component;

  return (
    <Window title="Secrets Panel" width={500} height={485}>
      <Window.Content>
        <Flex direction="column" height="100%">
          <Flex.Item mb={1}>
            <Section
              title="Secrets"
              buttons={
                <>
                  <Button
                    color="blue"
                    icon="address-card"
                    onClick={() => act('admin_log')}
                  >
                    Admin Log
                  </Button>
                  <Button
                    color="blue"
                    icon="eye"
                    onClick={() => act('show_admins')}
                  >
                    Show Admins
                  </Button>
                </>
              }
            >
              <Flex mx={-0.5} align="stretch" justify="center">
                <Flex.Item bold>
                  <NoticeBox color="black">
                    &quot;The first rule of adminbuse is: you don&apos;t talk
                    about the adminbuse.&quot;
                  </NoticeBox>
                </Flex.Item>
              </Flex>
              <Flex
                textAlign="center"
                mx={-0.5}
                align="stretch"
                justify="center"
              >
                <Flex.Item ml={-10} mr={1}>
                  <Button
                    selected={tabIndex === 2}
                    icon="check-circle"
                    onClick={() => setTabIndex(2)}
                  >
                    Helpful
                  </Button>
                </Flex.Item>
                <Flex.Item ml={1}>
                  <Button
                    disabled={!is_funmin}
                    selected={tabIndex === 3}
                    icon="smile"
                    onClick={() => setTabIndex(3)}
                  >
                    Fun
                  </Button>
                </Flex.Item>
              </Flex>
              <Flex mx={-0.5} align="stretch" justify="center">
                <Flex.Item mt={1}>
                  <Button
                    disabled={!is_debugger}
                    selected={tabIndex === 1}
                    icon="glasses"
                    onClick={() => setTabIndex(1)}
                  >
                    Debugging
                  </Button>
                </Flex.Item>
                <Flex.Item>
                  <LabeledControls>
                    <LabeledControls.Item
                      minWidth="66px"
                      label="Chances of admin complaint"
                    >
                      <RoundGauge
                        size={2}
                        value={currentTab.gauge}
                        minValue={0}
                        maxValue={100}
                        alertAfter={100 * 0.7}
                        ranges={{
                          good: [-2, 100 * 0.25],
                          average: [100 * 0.25, 100 * 0.75],
                          bad: [100 * 0.75, 100],
                        }}
                        format={(value) => `${toFixed(value)}%`}
                      />
                    </LabeledControls.Item>
                  </LabeledControls>
                </Flex.Item>
                <Flex.Item mt={1}>
                  <Button
                    disabled={!is_funmin}
                    selected={tabIndex === 4}
                    icon="smile-wink"
                    onClick={() => setTabIndex(4)}
                  >
                    Only Fun For You
                  </Button>
                </Flex.Item>
              </Flex>
            </Section>
          </Flex.Item>
          <Flex.Item grow={1}>
            <Section
              fill={false}
              title={`${currentTab.title} Or: ${currentTab.blurb}`}
            >
              <TabComponent />
            </Section>
          </Flex.Item>
        </Flex>
      </Window.Content>
    </Window>
  );
};
