import { useRef } from 'react';
import {
  Box,
  Button,
  Input,
  LabeledControls,
  LabeledList,
  NoticeBox,
  NumberInput,
  Section,
  Table,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { RADIO_CHANNELS } from '../constants';
import { Window } from '../layouts';

type LinkedEntity = {
  index: number;
  name: string;
  id: string;
};

type TelecommsData = {
  type?: 'bus' | 'relay' | string;
  minfreq?: number;
  maxfreq?: number;
  frequency?: number;
  multitool?: BooleanLike;
  multibuff?: string | null;
  toggled: BooleanLike;
  id?: string;
  network?: string;
  prefab: BooleanLike;
  changefrequency?: number;
  broadcasting?: BooleanLike;
  receiving?: BooleanLike;
  linked?: LinkedEntity[];
  frequencies?: number[];
};

const findChannel = (freq: number) =>
  RADIO_CHANNELS.find((channel) => channel.freq === freq);

type CommitInputProps = {
  value: string;
  width: number;
  maxLength: number;
  placeholder?: string;
  disabled: boolean;
  onCommit: (value: string) => void;
};

const CommitInput = ({
  value,
  width,
  maxLength,
  placeholder,
  disabled,
  onCommit,
}: CommitInputProps) => {
  const skipBlurRef = useRef(false);

  const submit = (nextValue: string) => {
    if (nextValue && nextValue !== value) {
      onCommit(nextValue);
    }
  };

  return (
    <Input
      width={width}
      maxLength={maxLength}
      placeholder={placeholder}
      disabled={disabled}
      value={value}
      onEnter={(nextValue) => {
        skipBlurRef.current = true;
        submit(nextValue);
      }}
      onEscape={() => {
        skipBlurRef.current = true;
      }}
      onBlur={(nextValue) => {
        if (skipBlurRef.current) {
          skipBlurRef.current = false;
          return;
        }
        submit(nextValue);
      }}
    />
  );
};

export const Telecomms = () => {
  const { act, data } = useBackend<TelecommsData>();
  const {
    type,
    multitool,
    multibuff,
    toggled,
    id = '',
    network = '',
    prefab,
    broadcasting,
    receiving,
  } = data;
  const minfreq = data.minfreq ?? 1201;
  const maxfreq = data.maxfreq ?? 1599;
  const frequency = data.frequency ?? 1459;
  const changefrequency = data.changefrequency ?? 0;
  const linked = data.linked || [];
  const frequencies = data.frequencies || [];

  const changeChannel = findChannel(changefrequency);
  const addChannel = findChannel(frequency);

  return (
    <Window title={id || 'Telecomms'} width={400} height={600}>
      <Window.Content scrollable>
        {!multitool && <NoticeBox>Use a multitool to make changes.</NoticeBox>}
        <Section title="Settings">
          <LabeledList>
            <LabeledList.Item
              label="Power"
              buttons={
                <Button
                  icon={toggled ? 'power-off' : 'times'}
                  color={toggled ? 'good' : 'bad'}
                  disabled={!multitool}
                  onClick={() => act('toggle')}
                >
                  {toggled ? 'On' : 'Off'}
                </Button>
              }
            />
            <LabeledList.Item
              label="Identification String"
              buttons={
                <CommitInput
                  width={13}
                  maxLength={32}
                  disabled={!multitool}
                  value={id}
                  onCommit={(value) => act('id', { value })}
                />
              }
            />
            <LabeledList.Item
              label="Network"
              buttons={
                <CommitInput
                  width={10}
                  maxLength={15}
                  placeholder="tcommsat"
                  disabled={!multitool}
                  value={network}
                  onCommit={(value) => act('network', { value })}
                />
              }
            />
            <LabeledList.Item
              label="Prefabrication"
              buttons={
                <Button icon={prefab ? 'check' : 'times'} disabled>
                  {prefab ? 'True' : 'False'}
                </Button>
              }
            />
          </LabeledList>
        </Section>
        {!!(toggled && multitool) && (
          <Box>
            {type === 'bus' && (
              <Section title="Bus">
                <Table>
                  <Table.Row>
                    <Table.Cell>Change Frequency:</Table.Cell>
                    <Table.Cell>
                      {changeChannel && (
                        <Box inline color={changeChannel.color} ml={2}>
                          [{changeChannel.name}]
                        </Box>
                      )}
                    </Table.Cell>
                    <Table.Cell collapsing>
                      <NumberInput
                        animated
                        tickWhileDragging
                        unit="GHz"
                        step={0.2}
                        stepPixelSize={10}
                        minValue={minfreq / 10}
                        maxValue={maxfreq / 10}
                        value={changefrequency / 10}
                        format={(value) => toFixed(value, 1)}
                        onChange={(value) => act('change_freq', { value })}
                      />
                    </Table.Cell>
                    <Table.Cell collapsing>
                      <Button
                        icon="times"
                        disabled={changefrequency === 0}
                        onClick={() => act('change_freq', { value: 10001 })}
                      />
                    </Table.Cell>
                  </Table.Row>
                </Table>
              </Section>
            )}
            {type === 'relay' && (
              <Section title="Relay">
                <Button
                  icon={receiving ? 'volume-up' : 'volume-mute'}
                  color={receiving ? undefined : 'bad'}
                  onClick={() => act('receive')}
                >
                  Receiving
                </Button>
                <Button
                  icon={broadcasting ? 'microphone' : 'microphone-slash'}
                  color={broadcasting ? undefined : 'bad'}
                  onClick={() => act('broadcast')}
                >
                  Broadcasting
                </Button>
              </Section>
            )}
            <Section title="Linked Network Entities">
              <Table>
                {linked.map((entry) => (
                  <Table.Row
                    key={`${entry.index}-${entry.id}`}
                    className="candystripe"
                  >
                    <Table.Cell bold>
                      {entry.index}. {entry.id} ({entry.name})
                    </Table.Cell>
                    {!!multitool && (
                      <Table.Cell collapsing>
                        <Button
                          icon="times"
                          disabled={!multitool}
                          onClick={() => act('unlink', { value: entry.index })}
                        />
                      </Table.Cell>
                    )}
                  </Table.Row>
                ))}
              </Table>
            </Section>
            <Section title="Filtered Frequencies">
              <Table>
                {frequencies.map((entry) => {
                  const channel = findChannel(entry);
                  return (
                    <Table.Row key={entry} className="candystripe">
                      <Table.Cell bold>{toFixed(entry / 10, 1)} GHz</Table.Cell>
                      <Table.Cell>
                        {channel && (
                          <Box inline color={channel.color} ml={2}>
                            [{channel.name}]
                          </Box>
                        )}
                      </Table.Cell>
                      <Table.Cell />
                      {!!multitool && (
                        <Table.Cell collapsing>
                          <Button
                            icon="times"
                            disabled={!multitool}
                            onClick={() => act('delete', { value: entry })}
                          />
                        </Table.Cell>
                      )}
                    </Table.Row>
                  );
                })}
                {!!multitool && (
                  <Table.Row className="candystripe">
                    <Table.Cell collapsing>Add Frequency</Table.Cell>
                    <Table.Cell>
                      {addChannel && (
                        <Box inline color={addChannel.color} ml={2}>
                          [{addChannel.name}]
                        </Box>
                      )}
                    </Table.Cell>
                    <Table.Cell collapsing>
                      <NumberInput
                        animated
                        tickWhileDragging
                        unit="GHz"
                        step={0.2}
                        stepPixelSize={10}
                        minValue={minfreq / 10}
                        maxValue={maxfreq / 10}
                        value={frequency / 10}
                        format={(value) => toFixed(value, 1)}
                        onChange={(value) => act('tempfreq', { value })}
                      />
                    </Table.Cell>
                    <Table.Cell collapsing>
                      <Button
                        icon="plus"
                        disabled={!multitool}
                        onClick={() => act('freq')}
                      />
                    </Table.Cell>
                  </Table.Row>
                )}
              </Table>
            </Section>
            {!!multitool && (
              <Section title="Multitool">
                {!!multibuff && (
                  <Box bold m={1}>
                    Current Buffer: {multibuff}
                  </Box>
                )}
                <LabeledControls m={1}>
                  <Button
                    icon="plus"
                    disabled={!multitool}
                    onClick={() => act('buffer')}
                  >
                    Add Machine
                  </Button>
                  <Button
                    icon="link"
                    disabled={!multibuff}
                    onClick={() => act('link')}
                  >
                    Link
                  </Button>
                  <Button
                    icon="times"
                    disabled={!multibuff}
                    onClick={() => act('flush')}
                  >
                    Flush
                  </Button>
                </LabeledControls>
              </Section>
            )}
          </Box>
        )}
      </Window.Content>
    </Window>
  );
};
