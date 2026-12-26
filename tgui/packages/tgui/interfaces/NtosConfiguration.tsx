import {
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';

type HardwareComponent = {
  name: string;
  desc: string;
  enabled: BooleanLike;
  critical: BooleanLike;
  powerusage: number;
};

type BatteryInfo = {
  charge: number;
  max: number;
};

type NtosConfigurationData = {
  power_usage?: number;
  battery_exists: BooleanLike;
  battery?: BatteryInfo;
  disk_size?: number;
  disk_used?: number;
  hardware?: HardwareComponent[];
};

export const NtosConfiguration = () => {
  const { act, data } = useBackend<NtosConfigurationData>();
  const {
    power_usage = 0,
    battery_exists,
    battery,
    disk_size = 0,
    disk_used = 0,
    hardware = [],
  } = data;
  const hasBattery = Boolean(battery_exists && battery && battery.max > 0);

  return (
    <NtosWindow width={420} height={630}>
      <NtosWindow.Content scrollable>
        <Section
          title="Power Supply"
          buttons={
            <Box inline bold mr={1}>
              Power Draw: {power_usage}W
            </Box>
          }
        >
          <LabeledList>
            <LabeledList.Item
              label="Battery Status"
              color={!hasBattery ? 'average' : undefined}
            >
              {hasBattery && battery ? (
                <ProgressBar
                  value={battery.charge}
                  minValue={0}
                  maxValue={battery.max}
                  ranges={{
                    good: [battery.max / 2, Infinity],
                    average: [battery.max / 4, battery.max / 2],
                    bad: [-Infinity, battery.max / 4],
                  }}
                >
                  {battery.charge} / {battery.max}
                </ProgressBar>
              ) : (
                'Not Available'
              )}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="File System">
          <ProgressBar
            value={disk_used}
            minValue={0}
            maxValue={disk_size || 1}
            color="good"
          >
            {disk_used} GQ / {disk_size} GQ
          </ProgressBar>
        </Section>
        <Section title="Hardware Components">
          {hardware.map((component, index) => (
            <Section
              key={`${component.name}-${index}`}
              title={component.name}
              buttons={
                <>
                  {!component.critical && (
                    <Button.Checkbox
                      checked={component.enabled}
                      mr={1}
                      onClick={() =>
                        act('PC_toggle_component', {
                          name: component.name,
                        })
                      }
                    >
                      Enabled
                    </Button.Checkbox>
                  )}
                  <Box inline bold mr={1}>
                    Power Usage: {component.powerusage}W
                  </Box>
                </>
              }
            >
              {component.desc}
            </Section>
          ))}
        </Section>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
