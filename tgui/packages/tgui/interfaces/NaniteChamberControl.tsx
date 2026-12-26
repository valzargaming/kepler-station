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

type MobNaniteProgram = {
  id: number;
  name: string;
  desc: string;
  activated?: BooleanLike;
  use_rate?: number;
  can_trigger?: BooleanLike;
  trigger_cost?: number;
  trigger_cooldown?: number;
  timer_restart?: number;
  timer_shutdown?: number;
  timer_trigger?: number;
  timer_trigger_delay?: number;
  extra_settings?: NaniteExtraSetting[];
  has_extra_settings?: BooleanLike;
  activation_code?: number;
  deactivation_code?: number;
  kill_code?: number;
  trigger_code?: number;
  rules?: NaniteRule[];
  has_rules?: BooleanLike;
};

type NaniteChamberControlData = {
  status_msg?: string | null;
  scan_level?: number;
  locked?: BooleanLike;
  occupant_name?: string;
  has_nanites?: BooleanLike;
  nanite_volume?: number;
  regen_rate?: number;
  safety_threshold?: number;
  cloud_id?: number;
  cloud_active?: BooleanLike;
  mob_programs?: MobNaniteProgram[];
};

const formatExtraSettingValue = (setting: NaniteExtraSetting) => {
  switch (setting.type) {
    case 'number':
      return `${setting.value}${setting.unit ?? ''}`;
    case 'boolean':
      return setting.value ? setting.true_text : setting.false_text;
    case 'text':
    case 'type':
    default:
      return String(setting.value ?? '');
  }
};

const NaniteProgramTriggers = ({ program }: { program: MobNaniteProgram }) => {
  if (
    !program.can_trigger &&
    !program.timer_restart &&
    !program.timer_shutdown
  ) {
    return null;
  }

  return (
    <Stack mt={1}>
      {!!program.can_trigger && (
        <Stack.Item grow basis={0}>
          <Section title="Triggers">
            <LabeledList>
              <LabeledList.Item label="Trigger Cost">
                {program.trigger_cost}
              </LabeledList.Item>
              <LabeledList.Item label="Trigger Cooldown">
                {program.trigger_cooldown}
              </LabeledList.Item>
              {!!program.timer_trigger_delay && (
                <LabeledList.Item label="Trigger Delay">
                  {program.timer_trigger_delay} s
                </LabeledList.Item>
              )}
              {!!program.timer_trigger && (
                <LabeledList.Item label="Trigger Repeat Timer">
                  {program.timer_trigger} s
                </LabeledList.Item>
              )}
            </LabeledList>
          </Section>
        </Stack.Item>
      )}
      {!!(program.timer_restart || program.timer_shutdown) && (
        <Stack.Item grow basis={0}>
          <Section>
            <LabeledList>
              {!!program.timer_restart && (
                <LabeledList.Item label="Restart Timer">
                  {program.timer_restart} s
                </LabeledList.Item>
              )}
              {!!program.timer_shutdown && (
                <LabeledList.Item label="Shutdown Timer">
                  {program.timer_shutdown} s
                </LabeledList.Item>
              )}
            </LabeledList>
          </Section>
        </Stack.Item>
      )}
    </Stack>
  );
};

const NaniteProgramCodesAndRules = ({
  program,
}: {
  program: MobNaniteProgram;
}) => {
  const rules = program.rules ?? [];

  return (
    <Stack mt={1}>
      <Stack.Item grow basis={0}>
        <Section title="Codes">
          <LabeledList>
            {!!program.activation_code && (
              <LabeledList.Item label="Activation">
                {program.activation_code}
              </LabeledList.Item>
            )}
            {!!program.deactivation_code && (
              <LabeledList.Item label="Deactivation">
                {program.deactivation_code}
              </LabeledList.Item>
            )}
            {!!program.kill_code && (
              <LabeledList.Item label="Kill">
                {program.kill_code}
              </LabeledList.Item>
            )}
            {!!program.can_trigger && !!program.trigger_code && (
              <LabeledList.Item label="Trigger">
                {program.trigger_code}
              </LabeledList.Item>
            )}
          </LabeledList>
        </Section>
      </Stack.Item>
      {!!program.has_rules && (
        <Stack.Item grow basis={0}>
          <Section title="Rules">
            {rules.map((rule) => (
              <Box key={rule.id}>{rule.display}</Box>
            ))}
          </Section>
        </Stack.Item>
      )}
    </Stack>
  );
};

const NaniteProgramEntry = ({
  program,
  scanLevel,
}: {
  program: MobNaniteProgram;
  scanLevel: number;
}) => {
  const extraSettings = program.extra_settings ?? [];

  return (
    <Collapsible title={program.name}>
      <Section>
        <Stack>
          <Stack.Item grow basis={0}>
            {program.desc}
          </Stack.Item>
          {scanLevel >= 2 && (
            <Stack.Item grow={0.6} basis={0}>
              <LabeledList>
                <LabeledList.Item label="Activation Status">
                  <Box color={program.activated ? 'good' : 'bad'}>
                    {program.activated ? 'Active' : 'Inactive'}
                  </Box>
                </LabeledList.Item>
                <LabeledList.Item label="Nanites Consumed">
                  {program.use_rate}/s
                </LabeledList.Item>
              </LabeledList>
            </Stack.Item>
          )}
        </Stack>
        {scanLevel >= 2 && <NaniteProgramTriggers program={program} />}
        {scanLevel >= 3 && !!program.has_extra_settings && (
          <Section mt={1} title="Extra Settings">
            <LabeledList>
              {extraSettings.map((extraSetting) => (
                <LabeledList.Item
                  key={extraSetting.name}
                  label={extraSetting.name}
                >
                  {formatExtraSettingValue(extraSetting)}
                </LabeledList.Item>
              ))}
            </LabeledList>
          </Section>
        )}
        {scanLevel >= 4 && <NaniteProgramCodesAndRules program={program} />}
      </Section>
    </Collapsible>
  );
};

export const NaniteChamberControl = () => {
  return (
    <Window width={380} height={570}>
      <Window.Content scrollable>
        <NaniteChamberControlContent />
      </Window.Content>
    </Window>
  );
};

export const NaniteChamberControlContent = () => {
  const { act, data } = useBackend<NaniteChamberControlData>();
  const {
    status_msg,
    locked,
    occupant_name = '',
    has_nanites,
    nanite_volume = 0,
    regen_rate = 0,
    safety_threshold = 0,
    cloud_id = 0,
    scan_level = 0,
  } = data;

  if (status_msg) {
    return <NoticeBox textAlign="center">{status_msg}</NoticeBox>;
  }

  const mobPrograms = data.mob_programs ?? [];

  return (
    <Section
      title={`Chamber: ${occupant_name}`}
      buttons={
        <Button
          icon={locked ? 'lock' : 'lock-open'}
          color={locked ? 'bad' : 'default'}
          onClick={() => act('toggle_lock')}
        >
          {locked ? 'Locked' : 'Unlocked'}
        </Button>
      }
    >
      {!has_nanites ? (
        <>
          <Box bold color="bad" textAlign="center" fontSize="30px" mb={1}>
            No Nanites Detected
          </Box>
          <Button
            fluid
            bold
            icon="syringe"
            color="green"
            textAlign="center"
            fontSize="30px"
            lineHeight="50px"
            onClick={() => act('nanite_injection')}
          >
            Implant Nanites
          </Button>
        </>
      ) : (
        <>
          <Section
            title="Status"
            buttons={
              <Button
                icon="exclamation-triangle"
                color="bad"
                onClick={() => act('remove_nanites')}
              >
                Destroy Nanites
              </Button>
            }
          >
            <Stack>
              <Stack.Item grow basis={0}>
                <LabeledList>
                  <LabeledList.Item label="Nanite Volume">
                    {nanite_volume}
                  </LabeledList.Item>
                  <LabeledList.Item label="Growth Rate">
                    {regen_rate}
                  </LabeledList.Item>
                </LabeledList>
              </Stack.Item>
              <Stack.Item grow basis={0}>
                <LabeledList>
                  <LabeledList.Item label="Safety Threshold">
                    <NumberInput
                      value={safety_threshold}
                      minValue={0}
                      maxValue={500}
                      step={1}
                      width="39px"
                      onChange={(value) =>
                        act('set_safety', {
                          value,
                        })
                      }
                    />
                  </LabeledList.Item>
                  <LabeledList.Item label="Cloud ID">
                    <NumberInput
                      value={cloud_id}
                      minValue={0}
                      maxValue={100}
                      step={1}
                      stepPixelSize={3}
                      width="39px"
                      onChange={(value) =>
                        act('set_cloud', {
                          value,
                        })
                      }
                    />
                  </LabeledList.Item>
                </LabeledList>
              </Stack.Item>
            </Stack>
          </Section>
          <Section title="Programs">
            {mobPrograms.map((program) => (
              <NaniteProgramEntry
                key={program.id}
                program={program}
                scanLevel={scan_level}
              />
            ))}
          </Section>
        </>
      )}
    </Section>
  );
};
