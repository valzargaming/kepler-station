import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type MechEntry = {
  name: string;
  integrity: number;
  charge: number | null;
  airtank: number | null;
  pilot?: string[];
  location?: string | null;
  active_equipment?: string | null;
  emp_recharging?: BooleanLike;
  tracker_ref: string;
  cargo_space?: number;
};

type ExosuitControlConsoleData = {
  mechs?: MechEntry[];
};

export const ExosuitControlConsole = () => {
  const { act, data } = useBackend<ExosuitControlConsoleData>();
  const { mechs = [] } = data;

  return (
    <Window width={500} height={500}>
      <Window.Content scrollable>
        {mechs.length === 0 && <NoticeBox>No exosuits detected</NoticeBox>}
        {mechs.map((mech) => {
          const pilots = Array.isArray(mech.pilot) ? mech.pilot : [];
          return (
            <Section
              key={mech.tracker_ref}
              title={mech.name}
              buttons={
                <>
                  <Button
                    icon="envelope"
                    disabled={pilots.length === 0}
                    onClick={() =>
                      act('send_message', {
                        tracker_ref: mech.tracker_ref,
                      })
                    }
                  >
                    Message
                  </Button>
                  <Button
                    icon="wifi"
                    color="bad"
                    disabled={mech.emp_recharging}
                    onClick={() =>
                      act('shock', {
                        tracker_ref: mech.tracker_ref,
                      })
                    }
                  >
                    {mech.emp_recharging ? 'Recharging...' : 'EMP Burst'}
                  </Button>
                </>
              }
            >
              <LabeledList>
                <LabeledList.Item label="Integrity">
                  <Box
                    color={
                      mech.integrity <= 30
                        ? 'bad'
                        : mech.integrity <= 70
                          ? 'average'
                          : 'good'
                    }
                  >
                    {`${mech.integrity}%`}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Charge">
                  <Box
                    color={
                      typeof mech.charge !== 'number' || mech.charge <= 30
                        ? 'bad'
                        : mech.charge <= 70
                          ? 'average'
                          : 'good'
                    }
                  >
                    {typeof mech.charge === 'number'
                      ? `${mech.charge}%`
                      : 'Not Found'}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Airtank">
                  {typeof mech.airtank === 'number' ? (
                    <AnimatedNumber
                      value={mech.airtank}
                      format={(value) => `${toFixed(value, 2)} kPa`}
                    />
                  ) : (
                    'Not Equipped'
                  )}
                </LabeledList.Item>
                <LabeledList.Item label="Pilot">
                  {pilots.length > 0 ? pilots.join(' | ') : 'None'}
                </LabeledList.Item>
                <LabeledList.Item label="Location">
                  {mech.location || 'Unknown'}
                </LabeledList.Item>
                <LabeledList.Item label="Active Equipment">
                  {mech.active_equipment || 'None'}
                </LabeledList.Item>
                {typeof mech.cargo_space === 'number' &&
                  mech.cargo_space >= 0 && (
                    <LabeledList.Item label="Used Cargo Space">
                      <Box
                        color={
                          mech.cargo_space <= 30
                            ? 'good'
                            : mech.cargo_space <= 70
                              ? 'average'
                              : 'bad'
                        }
                      >
                        {`${mech.cargo_space}%`}
                      </Box>
                    </LabeledList.Item>
                  )}
              </LabeledList>
            </Section>
          );
        })}
      </Window.Content>
    </Window>
  );
};
