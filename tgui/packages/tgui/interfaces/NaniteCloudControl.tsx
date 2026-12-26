import {
  Box,
  Button,
  Collapsible,
  LabeledList,
  NoticeBox,
  NumberInput,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type NaniteExtraSetting = {
  name: string;
  type: 'number' | 'text' | 'type' | 'boolean';
  value: number | string | BooleanLike;
  unit?: string;
  true_text?: string;
  false_text?: string;
};

type NaniteRule = {
  display: string;
  program_id: number;
  id: number;
};

type NaniteProgramData = {
  name: string;
  desc: string;
  activated: BooleanLike;
  use_rate: number;
  can_trigger: BooleanLike;
  trigger_cost: number;
  trigger_cooldown: number;
  activation_code: number;
  deactivation_code: number;
  kill_code: number;
  trigger_code: number;
  timer_restart: number;
  timer_shutdown: number;
  timer_trigger: number;
  timer_trigger_delay: number;
  extra_settings?: NaniteExtraSetting[];
  has_extra_settings?: BooleanLike;
  can_rule?: BooleanLike;
};

type CloudProgramData = NaniteProgramData & {
  id: number;
  rules?: NaniteRule[];
  has_rules?: BooleanLike;
  all_rules_required: BooleanLike;
};

type CloudBackupSummary = {
  cloud_id: number;
};

type NaniteCloudControlData = {
  has_disk: BooleanLike;
  has_program?: BooleanLike;
  disk?: NaniteProgramData | never[] | null;
  new_backup_id?: number;
  current_view: number;
  cloud_backup?: BooleanLike;
  cloud_programs?: CloudProgramData[];
  cloud_backups?: CloudBackupSummary[];
};

const renderExtraSettingValue = (setting: NaniteExtraSetting) => {
  switch (setting.type) {
    case 'number':
      return (
        <>
          {setting.value}
          {setting.unit}
        </>
      );
    case 'boolean':
      return setting.value ? setting.true_text : setting.false_text;
    case 'text':
    case 'type':
    default:
      return setting.value;
  }
};

export const NaniteDiskBox = () => {
  const { data } = useBackend<NaniteCloudControlData>();
  const { has_disk, has_program } = data;
  const disk = data.disk && !Array.isArray(data.disk) ? data.disk : null;

  if (!has_disk) {
    return <NoticeBox>No disk inserted</NoticeBox>;
  }
  if (!has_program || !disk) {
    return <NoticeBox>Inserted disk has no program</NoticeBox>;
  }
  return <NaniteInfoBox program={disk} />;
};

export const NaniteInfoBox = ({ program }: { program: NaniteProgramData }) => {
  const {
    name,
    desc,
    activated,
    use_rate,
    can_trigger,
    trigger_cost,
    trigger_cooldown,
    activation_code,
    deactivation_code,
    kill_code,
    trigger_code,
    timer_restart,
    timer_shutdown,
    timer_trigger,
    timer_trigger_delay,
  } = program;
  const extraSettings = program.extra_settings ?? [];

  return (
    <Section
      title={name}
      buttons={
        <Box inline bold color={activated ? 'good' : 'bad'}>
          {activated ? 'Activated' : 'Deactivated'}
        </Box>
      }
    >
      <Stack>
        <Stack.Item grow basis={0} mr={1}>
          {desc}
        </Stack.Item>
        <Stack.Item grow={0.5} basis={0}>
          <LabeledList>
            <LabeledList.Item label="Use Rate">{use_rate}</LabeledList.Item>
            {!!can_trigger && (
              <>
                <LabeledList.Item label="Trigger Cost">
                  {trigger_cost}
                </LabeledList.Item>
                <LabeledList.Item label="Trigger Cooldown">
                  {trigger_cooldown}
                </LabeledList.Item>
              </>
            )}
          </LabeledList>
        </Stack.Item>
      </Stack>
      <Stack mt={1}>
        <Stack.Item grow basis={0}>
          <Section title="Codes" mr={1}>
            <LabeledList>
              <LabeledList.Item label="Activation">
                {activation_code}
              </LabeledList.Item>
              <LabeledList.Item label="Deactivation">
                {deactivation_code}
              </LabeledList.Item>
              <LabeledList.Item label="Kill">{kill_code}</LabeledList.Item>
              {!!can_trigger && (
                <LabeledList.Item label="Trigger">
                  {trigger_code}
                </LabeledList.Item>
              )}
            </LabeledList>
          </Section>
        </Stack.Item>
        <Stack.Item grow basis={0}>
          <Section title="Delays" mr={1}>
            <LabeledList>
              <LabeledList.Item label="Restart">
                {timer_restart} s
              </LabeledList.Item>
              <LabeledList.Item label="Shutdown">
                {timer_shutdown} s
              </LabeledList.Item>
              {!!can_trigger && (
                <>
                  <LabeledList.Item label="Trigger">
                    {timer_trigger} s
                  </LabeledList.Item>
                  <LabeledList.Item label="Trigger Delay">
                    {timer_trigger_delay} s
                  </LabeledList.Item>
                </>
              )}
            </LabeledList>
          </Section>
        </Stack.Item>
      </Stack>
      {extraSettings.length > 0 && (
        <Section title="Extra Settings">
          <LabeledList>
            {extraSettings.map((setting) => (
              <LabeledList.Item key={setting.name} label={setting.name}>
                {renderExtraSettingValue(setting)}
              </LabeledList.Item>
            ))}
          </LabeledList>
        </Section>
      )}
    </Section>
  );
};

export const NaniteCloudBackupList = () => {
  const { act, data } = useBackend<NaniteCloudControlData>();
  const cloudBackups = data.cloud_backups ?? [];

  return (
    <>
      {cloudBackups.map((backup) => (
        <Button
          fluid
          key={backup.cloud_id}
          textAlign="center"
          onClick={() =>
            act('set_view', {
              view: backup.cloud_id,
            })
          }
        >
          {`Backup #${backup.cloud_id}`}
        </Button>
      ))}
    </>
  );
};

const NaniteCloudProgramRules = ({
  program,
  canRule,
}: {
  program: CloudProgramData;
  canRule: boolean;
}) => {
  const { act } = useBackend<NaniteCloudControlData>();
  const rules = program.rules ?? [];

  return (
    <Section
      mt={-2}
      title="Rules"
      buttons={
        <>
          {canRule && (
            <Button
              icon="plus"
              color="good"
              onClick={() =>
                act('add_rule', {
                  program_id: program.id,
                })
              }
            >
              Add Rule from Disk
            </Button>
          )}
          <Button
            icon={program.all_rules_required ? 'check-double' : 'check'}
            onClick={() =>
              act('toggle_rule_logic', {
                program_id: program.id,
              })
            }
          >
            {program.all_rules_required ? 'Meet all' : 'Meet any'}
          </Button>
        </>
      }
    >
      {program.has_rules ? (
        rules.map((rule) => (
          <Box key={rule.id}>
            <Button
              icon="minus-circle"
              color="bad"
              onClick={() =>
                act('remove_rule', {
                  program_id: program.id,
                  rule_id: rule.id,
                })
              }
            />
            {` ${rule.display}`}
          </Box>
        ))
      ) : (
        <Box color="bad">No Active Rules</Box>
      )}
    </Section>
  );
};

export const NaniteCloudBackupDetails = () => {
  const { act, data } = useBackend<NaniteCloudControlData>();
  const { current_view, has_program, cloud_backup } = data;
  const disk = data.disk && !Array.isArray(data.disk) ? data.disk : null;
  const canRule = Boolean(disk?.can_rule);

  if (!cloud_backup) {
    return <NoticeBox>ERROR: Backup not found</NoticeBox>;
  }

  const cloudPrograms = data.cloud_programs ?? [];

  return (
    <Section
      title={`Backup #${current_view}`}
      buttons={
        !!has_program && (
          <Button
            icon="upload"
            color="good"
            onClick={() => act('upload_program')}
          >
            Upload Program from Disk
          </Button>
        )
      }
    >
      {cloudPrograms.map((program) => (
        <Collapsible
          key={program.id}
          title={program.name}
          buttons={
            <Button
              icon="minus-circle"
              color="bad"
              onClick={() =>
                act('remove_program', {
                  program_id: program.id,
                })
              }
            />
          }
        >
          <Section>
            <NaniteInfoBox program={program} />
            {(canRule || !!program.has_rules) && (
              <NaniteCloudProgramRules program={program} canRule={canRule} />
            )}
          </Section>
        </Collapsible>
      ))}
    </Section>
  );
};

export const NaniteCloudControl = () => {
  const { act, data } = useBackend<NaniteCloudControlData>();
  const { has_disk, current_view, new_backup_id = 1 } = data;

  return (
    <Window width={375} height={700}>
      <Window.Content scrollable>
        <Section
          title="Program Disk"
          buttons={
            <Button
              icon="eject"
              disabled={!has_disk}
              onClick={() => act('eject')}
            >
              Eject
            </Button>
          }
        >
          <NaniteDiskBox />
        </Section>
        <Section
          title="Cloud Storage"
          buttons={
            current_view ? (
              <Button
                icon="arrow-left"
                onClick={() =>
                  act('set_view', {
                    view: 0,
                  })
                }
              >
                Return
              </Button>
            ) : (
              <>
                {'New Backup: '}
                <NumberInput
                  value={new_backup_id}
                  minValue={1}
                  maxValue={100}
                  step={1}
                  stepPixelSize={4}
                  width="39px"
                  onChange={(value) =>
                    act('update_new_backup_value', {
                      value,
                    })
                  }
                />
                <Button icon="plus" onClick={() => act('create_backup')} />
              </>
            )
          }
        >
          {!current_view ? (
            <NaniteCloudBackupList />
          ) : (
            <NaniteCloudBackupDetails />
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
