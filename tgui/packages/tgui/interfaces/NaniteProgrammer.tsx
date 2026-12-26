import {
  Button,
  Dropdown,
  Input,
  LabeledList,
  NoticeBox,
  NumberInput,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type NaniteExtraSettingNumber = {
  name: string;
  type: 'number';
  value: number;
  min: number;
  max: number;
  unit?: string;
};

type NaniteExtraSettingText = {
  name: string;
  type: 'text';
  value: string;
};

type NaniteExtraSettingType = {
  name: string;
  type: 'type';
  value: string;
  types: string[];
};

type NaniteExtraSettingBoolean = {
  name: string;
  type: 'boolean';
  value: BooleanLike;
  true_text: string;
  false_text: string;
};

type NaniteExtraSetting =
  | NaniteExtraSettingNumber
  | NaniteExtraSettingText
  | NaniteExtraSettingType
  | NaniteExtraSettingBoolean;

type NaniteProgrammerData = {
  has_disk: BooleanLike;
  has_program: BooleanLike;
  name?: string;
  desc?: string;
  use_rate?: number;
  can_trigger?: BooleanLike;
  trigger_cost?: number;
  trigger_cooldown?: number;
  activated?: BooleanLike;
  activation_code?: number;
  deactivation_code?: number;
  kill_code?: number;
  trigger_code?: number;
  timer_restart?: number;
  timer_shutdown?: number;
  timer_trigger?: number;
  timer_trigger_delay?: number;
  extra_settings?: NaniteExtraSetting[];
  has_extra_settings?: BooleanLike;
};

export const NaniteCodes = () => {
  const { act, data } = useBackend<NaniteProgrammerData>();

  return (
    <Section title="Codes" mr={1}>
      <LabeledList>
        <LabeledList.Item label="Activation">
          <NumberInput
            value={data.activation_code ?? 0}
            width="47px"
            step={1}
            minValue={0}
            maxValue={9999}
            onChange={(value) =>
              act('set_code', {
                target_code: 'activation',
                code: value,
              })
            }
          />
        </LabeledList.Item>
        <LabeledList.Item label="Deactivation">
          <NumberInput
            value={data.deactivation_code ?? 0}
            width="47px"
            step={1}
            minValue={0}
            maxValue={9999}
            onChange={(value) =>
              act('set_code', {
                target_code: 'deactivation',
                code: value,
              })
            }
          />
        </LabeledList.Item>
        <LabeledList.Item label="Kill">
          <NumberInput
            value={data.kill_code ?? 0}
            width="47px"
            step={1}
            minValue={0}
            maxValue={9999}
            onChange={(value) =>
              act('set_code', {
                target_code: 'kill',
                code: value,
              })
            }
          />
        </LabeledList.Item>
        {!!data.can_trigger && (
          <LabeledList.Item label="Trigger">
            <NumberInput
              value={data.trigger_code ?? 0}
              width="47px"
              step={1}
              minValue={0}
              maxValue={9999}
              onChange={(value) =>
                act('set_code', {
                  target_code: 'trigger',
                  code: value,
                })
              }
            />
          </LabeledList.Item>
        )}
      </LabeledList>
    </Section>
  );
};

export const NaniteDelays = () => {
  const { act, data } = useBackend<NaniteProgrammerData>();

  return (
    <Section title="Delays" ml={1}>
      <LabeledList>
        <LabeledList.Item label="Restart Timer">
          <NumberInput
            value={data.timer_restart ?? 0}
            unit="s"
            width="57px"
            step={1}
            minValue={0}
            maxValue={3600}
            onChange={(value) =>
              act('set_restart_timer', {
                delay: value,
              })
            }
          />
        </LabeledList.Item>
        <LabeledList.Item label="Shutdown Timer">
          <NumberInput
            value={data.timer_shutdown ?? 0}
            unit="s"
            width="57px"
            step={1}
            minValue={0}
            maxValue={3600}
            onChange={(value) =>
              act('set_shutdown_timer', {
                delay: value,
              })
            }
          />
        </LabeledList.Item>
        {!!data.can_trigger && (
          <>
            <LabeledList.Item label="Trigger Repeat Timer">
              <NumberInput
                value={data.timer_trigger ?? 0}
                unit="s"
                width="57px"
                step={1}
                minValue={0}
                maxValue={3600}
                onChange={(value) =>
                  act('set_trigger_timer', {
                    delay: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Trigger Delay">
              <NumberInput
                value={data.timer_trigger_delay ?? 0}
                unit="s"
                width="57px"
                step={1}
                minValue={0}
                maxValue={3600}
                onChange={(value) =>
                  act('set_timer_trigger_delay', {
                    delay: value,
                  })
                }
              />
            </LabeledList.Item>
          </>
        )}
      </LabeledList>
    </Section>
  );
};

export const NaniteExtraEntry = ({
  extraSetting,
}: {
  extraSetting: NaniteExtraSetting;
}) => {
  const renderControl = () => {
    switch (extraSetting.type) {
      case 'number':
        return <NaniteExtraNumber extraSetting={extraSetting} />;
      case 'text':
        return <NaniteExtraText extraSetting={extraSetting} />;
      case 'type':
        return <NaniteExtraType extraSetting={extraSetting} />;
      case 'boolean':
        return <NaniteExtraBoolean extraSetting={extraSetting} />;
      default:
        return null;
    }
  };

  return (
    <LabeledList.Item label={extraSetting.name}>
      {renderControl()}
    </LabeledList.Item>
  );
};

export const NaniteExtraNumber = ({
  extraSetting,
}: {
  extraSetting: NaniteExtraSettingNumber;
}) => {
  const { act } = useBackend<NaniteProgrammerData>();
  const { name, value, min, max, unit } = extraSetting;

  return (
    <NumberInput
      value={value}
      width="64px"
      step={1}
      minValue={min}
      maxValue={max}
      unit={unit}
      onChange={(val) =>
        act('set_extra_setting', {
          target_setting: name,
          value: val,
        })
      }
    />
  );
};

export const NaniteExtraText = ({
  extraSetting,
}: {
  extraSetting: NaniteExtraSettingText;
}) => {
  const { act } = useBackend<NaniteProgrammerData>();
  const { name, value } = extraSetting;

  return (
    <Input
      value={value ?? ''}
      width="200px"
      onChange={(val) =>
        act('set_extra_setting', {
          target_setting: name,
          value: val,
        })
      }
    />
  );
};

export const NaniteExtraType = ({
  extraSetting,
}: {
  extraSetting: NaniteExtraSettingType;
}) => {
  const { act } = useBackend<NaniteProgrammerData>();
  const { name, value, types } = extraSetting;

  return (
    <Dropdown
      over
      selected={value}
      width="150px"
      options={types ?? []}
      onSelected={(val) =>
        act('set_extra_setting', {
          target_setting: name,
          value: val,
        })
      }
    />
  );
};

export const NaniteExtraBoolean = ({
  extraSetting,
}: {
  extraSetting: NaniteExtraSettingBoolean;
}) => {
  const { act } = useBackend<NaniteProgrammerData>();
  const { name, value, true_text, false_text } = extraSetting;

  return (
    <Button.Checkbox
      checked={value}
      onClick={() =>
        act('set_extra_setting', {
          target_setting: name,
        })
      }
    >
      {value ? true_text : false_text}
    </Button.Checkbox>
  );
};

export const NaniteProgrammer = () => {
  return (
    <Window width={420} height={550}>
      <Window.Content scrollable>
        <NaniteProgrammerContent />
      </Window.Content>
    </Window>
  );
};

export const NaniteProgrammerContent = () => {
  const { act, data } = useBackend<NaniteProgrammerData>();
  const {
    has_disk,
    has_program,
    name = '',
    desc = '',
    use_rate = 0,
    can_trigger,
    trigger_cost = 0,
    trigger_cooldown = 0,
    activated,
    has_extra_settings,
  } = data;
  const extraSettings = Array.isArray(data.extra_settings)
    ? data.extra_settings
    : [];

  if (!has_disk) {
    return (
      <NoticeBox textAlign="center">Insert a nanite program disk</NoticeBox>
    );
  }
  if (!has_program) {
    return (
      <Section
        title="Blank Disk"
        buttons={
          <Button icon="eject" onClick={() => act('eject')}>
            Eject
          </Button>
        }
      />
    );
  }

  return (
    <Section
      title={name}
      buttons={
        <Button icon="eject" onClick={() => act('eject')}>
          Eject
        </Button>
      }
    >
      <Section title="Info">
        <Stack>
          <Stack.Item grow basis={0}>
            {desc}
          </Stack.Item>
          <Stack.Item grow={0.7} basis={0}>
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
      </Section>
      <Section
        title="Settings"
        buttons={
          <Button
            icon={activated ? 'power-off' : 'times'}
            selected={activated}
            color="bad"
            bold
            onClick={() => act('toggle_active')}
          >
            {activated ? 'Active' : 'Inactive'}
          </Button>
        }
      >
        <Stack>
          <Stack.Item grow basis={0}>
            <NaniteCodes />
          </Stack.Item>
          <Stack.Item grow basis={0}>
            <NaniteDelays />
          </Stack.Item>
        </Stack>
        {!!has_extra_settings && extraSettings.length > 0 && (
          <Section title="Special">
            <LabeledList>
              {extraSettings.map((setting) => (
                <NaniteExtraEntry key={setting.name} extraSetting={setting} />
              ))}
            </LabeledList>
          </Section>
        )}
      </Section>
    </Section>
  );
};
