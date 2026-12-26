import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
  Slider,
  Stack,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend, useSharedState } from '../backend';
import { NtosWindow } from '../layouts';

type NtosRobotactData = {
  PC_device_theme?: string;
  name?: string | null;
  designation?: string | null;
  masterAI?: string | null;
  charge?: number;
  maxcharge?: number;
  integrity?: number;
  lampIntensity?: number;
  cover?: string;
  locomotion?: string;
  wireModule?: string;
  wireCamera?: string;
  wireAI?: string;
  wireLaw?: string;
  sensors?: string;
  printerPictures?: number;
  printerToner?: number;
  printerTonerMax?: number;
  thrustersInstalled?: BooleanLike;
  thrustersStatus?: string;
  Laws?: string[];
  borgLog?: string[];
  borgUpgrades?: string[];
};

export const NtosRobotact = () => {
  const { data } = useBackend<NtosRobotactData>();
  const { PC_device_theme } = data;

  return (
    <NtosWindow width={800} height={600} theme={PC_device_theme}>
      <NtosWindow.Content>
        <NtosRobotactContent />
      </NtosWindow.Content>
    </NtosWindow>
  );
};

export const NtosRobotactContent = () => {
  const { act, data } = useBackend<NtosRobotactData>();
  const [tabMain, setTabMain] = useSharedState<number>('tab_main', 1);
  const [tabSub, setTabSub] = useSharedState<number>('tab_sub', 1);
  const {
    charge = 0,
    maxcharge = 1,
    integrity = 0,
    lampIntensity = 1,
    cover = '',
    locomotion = '',
    wireModule = '',
    wireCamera = '',
    wireAI = '',
    wireLaw = '',
    sensors = '',
    printerPictures = 0,
    printerToner = 0,
    printerTonerMax = 1,
    thrustersInstalled,
    thrustersStatus = '',
  } = data;
  const borgName = data.name || '';
  const borgType = data.designation || '';
  const masterAI = data.masterAI || '';
  const laws = data.Laws || [];
  const borgLog = data.borgLog || [];
  const borgUpgrades = data.borgUpgrades || [];

  return (
    <Stack vertical fill>
      <Stack.Item>
        <Tabs>
          <Tabs.Tab
            icon="list"
            lineHeight="23px"
            selected={tabMain === 1}
            onClick={() => setTabMain(1)}
          >
            Status
          </Tabs.Tab>
          <Tabs.Tab
            icon="list"
            lineHeight="23px"
            selected={tabMain === 2}
            onClick={() => setTabMain(2)}
          >
            Logs
          </Tabs.Tab>
        </Tabs>
      </Stack.Item>
      {tabMain === 1 && (
        <>
          <Stack.Item>
            <Stack>
              <Stack.Item width="30%">
                <Section title="Configuration" fill>
                  <LabeledList>
                    <LabeledList.Item label="Unit">
                      {borgName.slice(0, 17)}
                    </LabeledList.Item>
                    <LabeledList.Item label="Type">{borgType}</LabeledList.Item>
                    <LabeledList.Item label="AI">
                      {masterAI.slice(0, 17)}
                    </LabeledList.Item>
                  </LabeledList>
                </Section>
              </Stack.Item>
              <Stack.Item grow>
                <Section title="Status">
                  Charge:{' '}
                  <Button
                    disabled={Boolean(charge)}
                    onClick={() => act('alertPower')}
                  >
                    Power Alert
                  </Button>
                  <ProgressBar
                    value={charge / (maxcharge || 1)}
                    ranges={{
                      good: [0.5, Infinity],
                      average: [0.1, 0.5],
                      bad: [-Infinity, 0.1],
                    }}
                  >
                    <AnimatedNumber value={charge} />
                  </ProgressBar>
                  Chassis Integrity:
                  <ProgressBar
                    value={integrity}
                    minValue={0}
                    maxValue={100}
                    ranges={{
                      bad: [-Infinity, 25],
                      average: [25, 75],
                      good: [75, Infinity],
                    }}
                  />
                </Section>
                <Section title="Lamp Power">
                  <Slider
                    tickWhileDragging
                    value={lampIntensity}
                    step={1}
                    stepPixelSize={25}
                    maxValue={5}
                    minValue={1}
                    onChange={(_e, value) =>
                      act('lampIntensity', {
                        ref: value,
                      })
                    }
                  />
                  Lamp power usage: {lampIntensity / 2} watts
                </Section>
              </Stack.Item>
              <Stack.Item width="50%">
                <Section fitted>
                  <Tabs fluid textAlign="center">
                    <Tabs.Tab
                      lineHeight="23px"
                      selected={tabSub === 1}
                      onClick={() => setTabSub(1)}
                    >
                      Actions
                    </Tabs.Tab>
                    <Tabs.Tab
                      lineHeight="23px"
                      selected={tabSub === 2}
                      onClick={() => setTabSub(2)}
                    >
                      Upgrades
                    </Tabs.Tab>
                    <Tabs.Tab
                      lineHeight="23px"
                      selected={tabSub === 3}
                      onClick={() => setTabSub(3)}
                    >
                      Diagnostics
                    </Tabs.Tab>
                  </Tabs>
                </Section>
                {tabSub === 1 && (
                  <Section>
                    <LabeledList>
                      <LabeledList.Item label="Maintenance Cover">
                        <Button.Confirm
                          disabled={cover === 'UNLOCKED'}
                          onClick={() => act('coverunlock')}
                        >
                          Unlock
                        </Button.Confirm>
                      </LabeledList.Item>
                      <LabeledList.Item label="Sensor Overlay">
                        <Button onClick={() => act('toggleSensors')}>
                          {sensors}
                        </Button>
                      </LabeledList.Item>
                      <LabeledList.Item
                        label={`Stored Photos (${printerPictures})`}
                      >
                        <Button
                          disabled={!printerPictures}
                          onClick={() => act('viewImage')}
                        >
                          View
                        </Button>
                        <Button
                          disabled={!printerPictures}
                          onClick={() => act('printImage')}
                        >
                          Print
                        </Button>
                      </LabeledList.Item>
                      <LabeledList.Item label="Printer Toner">
                        <ProgressBar
                          value={printerToner / (printerTonerMax || 1)}
                        />
                      </LabeledList.Item>
                      {!!thrustersInstalled && (
                        <LabeledList.Item label="Toggle Thrusters">
                          <Button onClick={() => act('toggleThrusters')}>
                            {thrustersStatus}
                          </Button>
                        </LabeledList.Item>
                      )}
                    </LabeledList>
                  </Section>
                )}
                {tabSub === 2 && (
                  <Section>
                    {borgUpgrades.map((upgrade, index) => (
                      <Box mb={1} key={`${upgrade}-${index}`}>
                        {upgrade}
                      </Box>
                    ))}
                  </Section>
                )}
                {tabSub === 3 && (
                  <Section>
                    <LabeledList>
                      <LabeledList.Item
                        label="AI Connection"
                        color={
                          wireAI === 'FAULT'
                            ? 'red'
                            : wireAI === 'READY'
                              ? 'yellow'
                              : 'green'
                        }
                      >
                        {wireAI}
                      </LabeledList.Item>
                      <LabeledList.Item
                        label="LawSync"
                        color={wireLaw === 'FAULT' ? 'red' : 'green'}
                      >
                        {wireLaw}
                      </LabeledList.Item>
                      <LabeledList.Item
                        label="Camera"
                        color={
                          wireCamera === 'FAULT'
                            ? 'red'
                            : wireCamera === 'DISABLED'
                              ? 'yellow'
                              : 'green'
                        }
                      >
                        {wireCamera}
                      </LabeledList.Item>
                      <LabeledList.Item
                        label="Module Controller"
                        color={wireModule === 'FAULT' ? 'red' : 'green'}
                      >
                        {wireModule}
                      </LabeledList.Item>
                      <LabeledList.Item
                        label="Motor Controller"
                        color={
                          locomotion === 'FAULT'
                            ? 'red'
                            : locomotion === 'DISABLED'
                              ? 'yellow'
                              : 'green'
                        }
                      >
                        {locomotion}
                      </LabeledList.Item>
                      <LabeledList.Item
                        label="Maintenance Cover"
                        color={cover === 'UNLOCKED' ? 'red' : 'green'}
                      >
                        {cover}
                      </LabeledList.Item>
                    </LabeledList>
                  </Section>
                )}
              </Stack.Item>
            </Stack>
          </Stack.Item>
          <Stack.Item grow>
            <Section
              title="Laws"
              fill
              scrollable
              buttons={
                <>
                  <Button onClick={() => act('lawstate')}>State Laws</Button>
                  <Button icon="volume-off" onClick={() => act('lawchannel')} />
                </>
              }
            >
              {laws.map((law, index) => (
                <Box mb={1} key={`${law}-${index}`}>
                  {law}
                </Box>
              ))}
            </Section>
          </Stack.Item>
        </>
      )}
      {tabMain === 2 && (
        <Stack.Item grow>
          <Section fill scrollable backgroundColor="black">
            {borgLog.map((log, index) => (
              <Box mb={1} key={`${log}-${index}`} color="green">
                {log}
              </Box>
            ))}
          </Section>
        </Stack.Item>
      )}
    </Stack>
  );
};
