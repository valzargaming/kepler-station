import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { resolveAsset } from '../assets';
import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';

type NtosArcadeData = {
  Hitpoints?: number;
  PlayerHitpoints?: number;
  PlayerMP?: number;
  TicketCount?: number;
  GameActive?: BooleanLike;
  PauseState?: BooleanLike;
  Status?: string;
  BossID?: string;
};

export const NtosArcade = () => {
  const { act, data } = useBackend<NtosArcadeData>();
  const {
    Hitpoints = 0,
    PlayerHitpoints = 0,
    PlayerMP = 0,
    TicketCount = 0,
    GameActive,
    PauseState,
    Status = '',
    BossID,
  } = data;

  return (
    <NtosWindow width={450} height={350}>
      <NtosWindow.Content>
        <Section title="Outbomb Cuban Pete Ultra" textAlign="center">
          <Box>
            <Stack>
              <Stack.Item grow={2}>
                <Box m={1} />
                <LabeledList>
                  <LabeledList.Item label="Player Health">
                    <ProgressBar
                      value={PlayerHitpoints}
                      minValue={0}
                      maxValue={30}
                      ranges={{
                        olive: [31, Infinity],
                        good: [20, 31],
                        average: [10, 20],
                        bad: [-Infinity, 10],
                      }}
                    >
                      {PlayerHitpoints}HP
                    </ProgressBar>
                  </LabeledList.Item>
                  <LabeledList.Item label="Player Magic">
                    <ProgressBar
                      value={PlayerMP}
                      minValue={0}
                      maxValue={10}
                      ranges={{
                        purple: [11, Infinity],
                        violet: [3, 11],
                        bad: [-Infinity, 3],
                      }}
                    >
                      {PlayerMP}MP
                    </ProgressBar>
                  </LabeledList.Item>
                </LabeledList>
                <Box my={1} mx={4} />
                <Section backgroundColor={PauseState ? '#1b3622' : '#471915'}>
                  {Status}
                </Section>
              </Stack.Item>
              <Stack.Item grow={1}>
                <ProgressBar
                  value={Hitpoints}
                  minValue={0}
                  maxValue={45}
                  ranges={{
                    good: [30, Infinity],
                    average: [5, 30],
                    bad: [-Infinity, 5],
                  }}
                >
                  <AnimatedNumber value={Hitpoints} />
                  HP
                </ProgressBar>
                <Box m={1} />
                <Section inline width="156px" textAlign="center">
                  {!!BossID && <img src={resolveAsset(BossID)} />}
                </Section>
              </Stack.Item>
            </Stack>
            <Box my={1} mx={4} />
            <Button
              icon="fist-raised"
              tooltip="Go in for the kill!"
              tooltipPosition="top"
              disabled={!GameActive || Boolean(PauseState)}
              onClick={() => act('Attack')}
            >
              Attack!
            </Button>
            <Button
              icon="band-aid"
              tooltip="Heal yourself!"
              tooltipPosition="top"
              disabled={!GameActive || Boolean(PauseState)}
              onClick={() => act('Heal')}
            >
              Heal!
            </Button>
            <Button
              icon="magic"
              tooltip="Recharge your magic!"
              tooltipPosition="top"
              disabled={!GameActive || Boolean(PauseState)}
              onClick={() => act('Recharge_Power')}
            >
              Recharge!
            </Button>
          </Box>
          <Box>
            <Button
              icon="sync-alt"
              tooltip="One more game couldn't hurt."
              tooltipPosition="top"
              disabled={Boolean(GameActive)}
              onClick={() => act('Start_Game')}
            >
              Begin Game
            </Button>
            <Button
              icon="ticket-alt"
              tooltip="Claim at your local Arcade Computer for Prizes!"
              tooltipPosition="top"
              disabled={Boolean(GameActive)}
              onClick={() => act('Dispense_Tickets')}
            >
              Claim Tickets
            </Button>
          </Box>
          <Box color={TicketCount >= 1 ? 'good' : undefined}>
            Earned Tickets: {TicketCount}
          </Box>
        </Section>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
