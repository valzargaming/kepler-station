import {
  Box,
  Button,
  Flex,
  Icon,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type Skillchip = {
  name: string;
  icon: string;
  desc: string;
  complexity: number;
  slot_use: number;
  removable: BooleanLike;
  ref: string;
  active: BooleanLike;
  active_error?: string | null;
  cooldown: number;
  actionable?: BooleanLike;
};

type SkillStationData = {
  working?: BooleanLike;
  timeleft?: number | null;
  skillchip_ready?: BooleanLike;
  implantable?: BooleanLike;
  implantable_reason?: string | null;
  skill_name?: string;
  skill_desc?: string;
  skill_icon?: string;
  complexity?: number;
  slot_use?: number;
  error?: string | null;
  current?: Skillchip[] | null;
  complexity_used?: number | null;
  complexity_max?: number | null;
  slots_used?: number | null;
  slots_max?: number | null;
};

export const InsertedSkillchip = () => {
  const { act, data } = useBackend<SkillStationData>();
  const {
    skillchip_ready,
    slot_use = 0,
    slots_used,
    slots_max,
    implantable_reason,
    implantable,
    complexity = 0,
    skill_name = '',
    skill_desc = '',
    skill_icon = 'microchip',
    working,
  } = data;

  if (!skillchip_ready) {
    if (working) {
      return null;
    }
    return <NoticeBox info>Please insert a skillchip.</NoticeBox>;
  }

  const exceedsSlots =
    slots_used !== null &&
    slots_used !== undefined &&
    slots_max !== null &&
    slots_max !== undefined &&
    slots_used + slot_use > slots_max;

  return (
    <Section
      title="Inserted Skillchip"
      buttons={
        <>
          <Button
            icon="syringe"
            disabled={!implantable || Boolean(working)}
            color={implantable ? 'good' : 'default'}
            onClick={() => act('implant')}
            tooltip={implantable_reason}
          >
            Implant
          </Button>
          <Button
            icon="eject"
            disabled={Boolean(working)}
            onClick={() => act('eject')}
          >
            Eject
          </Button>
        </>
      }
    >
      <Stack fill align="center">
        <Stack.Item>
          <Icon m={1} size={3} name={skill_icon} />
        </Stack.Item>
        <Stack.Item grow basis={0}>
          <LabeledList>
            <LabeledList.Item label="Skillchip">
              <Box bold>{skill_name}</Box>
            </LabeledList.Item>
            <LabeledList.Item label="Description">
              <Box italic>{skill_desc}</Box>
            </LabeledList.Item>
            <LabeledList.Item label="Complexity">
              <Icon name="brain" width="15px" textAlign="center" /> {complexity}
            </LabeledList.Item>
            <LabeledList.Item label="Slot Size">
              <Box color={exceedsSlots ? 'red' : undefined}>
                <Icon name="save" width="15px" textAlign="center" /> {slot_use}
              </Box>
            </LabeledList.Item>
            {!!implantable_reason && (
              <LabeledList.Item
                label="Error"
                color={implantable ? 'good' : 'bad'}
              >
                {implantable_reason}
              </LabeledList.Item>
            )}
          </LabeledList>
        </Stack.Item>
      </Stack>
    </Section>
  );
};

export const ImplantedSkillchips = () => {
  const { act, data } = useBackend<SkillStationData>();
  const { working } = data;
  const slotsUsed = data.slots_used ?? 0;
  const slotsMax = data.slots_max ?? 0;
  const complexityUsed = data.complexity_used ?? 0;
  const complexityMax = data.complexity_max ?? 0;
  const current = Array.isArray(data.current) ? data.current : [];

  return (
    <Section title="Implanted Skillchips">
      {!current.length && 'No skillchips detected.'}
      {!!current.length && (
        <Table>
          <Table.Row header>
            <Table.Cell>Chip</Table.Cell>
            <Table.Cell textAlign="center">
              <Button
                color="transparent"
                icon="brain"
                tooltip="Complexity"
                tooltipPosition="top"
              >
                {`${complexityUsed}/${complexityMax}`}
              </Button>
            </Table.Cell>
            <Table.Cell textAlign="center">
              <Button
                color="transparent"
                icon="save"
                tooltip="Slot Size"
                tooltipPosition="top"
              >
                {`${slotsUsed}/${slotsMax}`}
              </Button>
            </Table.Cell>
            <Table.Cell textAlign="center">
              <Button
                color="transparent"
                icon="check"
                tooltip="Is Active"
                tooltipPosition="top"
              />
            </Table.Cell>
            <Table.Cell textAlign="center">
              <Button
                color="transparent"
                icon="hourglass-half"
                tooltip="Cooldown"
                tooltipPosition="top"
              />
            </Table.Cell>
            <Table.Cell textAlign="center">
              <Button
                color="transparent"
                icon="tasks"
                tooltip="Actions"
                tooltipPosition="top"
              />
            </Table.Cell>
          </Table.Row>
          {current.map((skill) => {
            const exceedsComplexity =
              skill.complexity + complexityUsed > complexityMax;
            const complexityColor = skill.active
              ? 'good'
              : exceedsComplexity
                ? 'bad'
                : 'grey';
            const toggleTooltip =
              skill.active_error && !skill.active
                ? skill.active_error
                : skill.active
                  ? 'Deactivate'
                  : 'Activate';

            return (
              <Table.Row key={skill.ref}>
                <Table.Cell>
                  <Icon
                    textAlign="center"
                    width="18px"
                    mr={1}
                    name={skill.icon}
                  />
                  {skill.name}
                </Table.Cell>
                <Table.Cell bold color={complexityColor} textAlign="center">
                  {skill.complexity}
                </Table.Cell>
                <Table.Cell bold color="good" textAlign="center">
                  {skill.slot_use}
                </Table.Cell>
                <Table.Cell textAlign="center">
                  <Icon
                    name={skill.active ? 'check' : 'times'}
                    color={skill.active ? 'good' : 'bad'}
                  />
                </Table.Cell>
                <Table.Cell textAlign="center">
                  {skill.cooldown > 0
                    ? `${Math.ceil(skill.cooldown / 10)}s`
                    : '0s'}
                </Table.Cell>
                <Table.Cell textAlign="center">
                  <Button
                    onClick={() => act('remove', { ref: skill.ref })}
                    icon={skill.removable ? 'eject' : 'trash'}
                    color={skill.removable ? 'good' : 'bad'}
                    tooltip={skill.removable ? 'Extract' : 'Destroy'}
                    tooltipPosition="left"
                    disabled={Boolean(skill.cooldown || working)}
                  />
                  <Button
                    onClick={() => act('toggle_activate', { ref: skill.ref })}
                    icon={skill.active ? 'check-square-o' : 'square-o'}
                    color={skill.active ? 'good' : 'default'}
                    tooltip={toggleTooltip}
                    tooltipPosition="left"
                    disabled={Boolean(
                      skill.cooldown ||
                        working ||
                        (!skill.active && exceedsComplexity),
                    )}
                  />
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table>
      )}
    </Section>
  );
};

export const TimeFormat = ({ value = 0 }: { value?: number | null }) => {
  const safeValue = Math.max(0, value || 0);
  const seconds = toFixed(Math.floor((safeValue / 10) % 60)).padStart(2, '0');
  const minutes = toFixed(Math.floor((safeValue / (10 * 60)) % 60)).padStart(
    2,
    '0',
  );
  const hours = toFixed(Math.floor((safeValue / (10 * 60 * 60)) % 24)).padStart(
    2,
    '0',
  );
  return `${hours}:${minutes}:${seconds}`;
};

export const SkillStation = () => {
  const { data } = useBackend<SkillStationData>();
  const { working, timeleft, error } = data;

  return (
    <Window title="Skillsoft Station" width={500} height={500}>
      <Window.Content scrollable>
        {!!error && <NoticeBox>{error}</NoticeBox>}
        {!!working && (
          <NoticeBox danger>
            <Flex direction="column">
              <Flex.Item mb={0.5}>
                Operation in progress. Please do not leave the chamber.
              </Flex.Item>
              <Flex.Item>
                Time Left: <TimeFormat value={timeleft} />
              </Flex.Item>
            </Flex>
          </NoticeBox>
        )}
        <InsertedSkillchip />
        <ImplantedSkillchips />
      </Window.Content>
    </Window>
  );
};
