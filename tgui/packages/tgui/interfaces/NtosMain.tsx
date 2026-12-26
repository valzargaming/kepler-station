import { Button, ColorBox, Section, Table } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';

type NtosProgram = {
  name: string;
  desc: string;
  running: BooleanLike;
  icon?: string;
  alert: BooleanLike;
};

type NtosLogin = {
  IDName?: string;
  IDJob?: string;
};

type NtosMainData = {
  device_theme?: string;
  PC_device_theme?: string;
  programs?: NtosProgram[];
  has_light: BooleanLike;
  light_on: BooleanLike;
  comp_light_color?: string;
  removable_media?: string[];
  cardholder: BooleanLike;
  login?: NtosLogin | never[];
};

export const NtosMain = () => {
  const { act, data } = useBackend<NtosMainData>();
  const {
    device_theme,
    PC_device_theme,
    programs = [],
    has_light,
    light_on,
    comp_light_color,
    removable_media = [],
    cardholder,
  } = data;
  const login = Array.isArray(data.login) ? undefined : data.login;
  const activeTheme = device_theme || PC_device_theme;

  return (
    <NtosWindow
      title={
        activeTheme === 'syndicate' ? 'Syndix Main Menu' : 'NtOS Main Menu'
      }
      width={400}
      height={500}
    >
      <NtosWindow.Content scrollable>
        {!!has_light && (
          <Section>
            <Button
              width="144px"
              icon="lightbulb"
              selected={light_on}
              onClick={() => act('PC_toggle_light')}
            >
              Flashlight: {light_on ? 'ON' : 'OFF'}
            </Button>
            <Button ml={1} onClick={() => act('PC_light_color')}>
              Color:
              <ColorBox ml={1} color={comp_light_color} />
            </Button>
          </Section>
        )}
        {!!cardholder && (
          <Section
            title="User Login"
            buttons={
              <Button
                icon="eject"
                disabled={!login?.IDName}
                onClick={() => act('PC_Eject_Disk', { name: 'ID' })}
              >
                Eject ID
              </Button>
            }
          >
            <Table>
              <Table.Row>
                <Table.Cell>ID Name: {login?.IDName}</Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell>Assignment: {login?.IDJob}</Table.Cell>
              </Table.Row>
            </Table>
          </Section>
        )}
        {removable_media.length > 0 && (
          <Section title="Media Eject">
            <Table>
              {removable_media.map((device) => (
                <Table.Row key={device}>
                  <Table.Cell>
                    <Button
                      fluid
                      color="transparent"
                      icon="eject"
                      onClick={() => act('PC_Eject_Disk', { name: device })}
                    >
                      {device}
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          </Section>
        )}
        <Section title="Programs">
          <Table>
            {programs.map((program) => (
              <Table.Row key={program.name}>
                <Table.Cell>
                  <Button
                    fluid
                    color={program.alert ? 'yellow' : 'transparent'}
                    icon={program.icon || undefined}
                    onClick={() =>
                      act('PC_runprogram', {
                        name: program.name,
                      })
                    }
                  >
                    {program.desc}
                  </Button>
                </Table.Cell>
                <Table.Cell collapsing width="18px">
                  {!!program.running && (
                    <Button
                      color="transparent"
                      icon="times"
                      tooltip="Close program"
                      tooltipPosition="left"
                      onClick={() =>
                        act('PC_killprogram', {
                          name: program.name,
                        })
                      }
                    />
                  )}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table>
        </Section>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
