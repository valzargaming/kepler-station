import {
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type BorgInfo = {
  ref?: string;
  name?: string;
  emagged?: BooleanLike;
  active_module?: string;
  lawupdate?: BooleanLike;
  lockdown?: BooleanLike;
  scrambledcodes?: BooleanLike;
};

type BorgCell = {
  missing?: BooleanLike;
  maxcharge?: number;
  charge?: number;
};

type BorgChannel = {
  name: string;
  installed: BooleanLike;
};

type BorgModule = {
  name: string;
  type: string;
};

type BorgUpgrade = {
  name: string;
  installed: BooleanLike;
  type: string;
};

type BorgAi = {
  name: string;
  ref: string;
  connected: BooleanLike;
};

type BorgPanelData = {
  borg?: BorgInfo;
  cell?: BorgCell;
  channels?: BorgChannel[];
  modules?: BorgModule[];
  upgrades?: BorgUpgrade[];
  ais?: BorgAi[];
  laws?: string[];
};

export const BorgPanel = () => {
  const { act, data } = useBackend<BorgPanelData>();
  const borg = data.borg || {};
  const cell = data.cell || {};
  const cellCharge = cell.charge ?? 0;
  const cellMaxCharge = cell.maxcharge ?? 1;
  const cellPercent = cellMaxCharge > 0 ? cellCharge / cellMaxCharge : 0;
  const channels = data.channels || [];
  const modules = data.modules || [];
  const upgrades = data.upgrades || [];
  const ais = data.ais || [];
  const laws = data.laws || [];

  return (
    <Window title="Borg Panel" width={700} height={700}>
      <Window.Content scrollable>
        <Section
          title={borg.name}
          buttons={
            <Button icon="pencil-alt" onClick={() => act('rename')}>
              Rename
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Status">
              <Button
                icon={borg.emagged ? 'check-square-o' : 'square-o'}
                selected={borg.emagged}
                onClick={() => act('toggle_emagged')}
              >
                Emagged
              </Button>
              <Button
                icon={borg.lockdown ? 'check-square-o' : 'square-o'}
                selected={borg.lockdown}
                onClick={() => act('toggle_lockdown')}
              >
                Locked Down
              </Button>
              <Button
                icon={borg.scrambledcodes ? 'check-square-o' : 'square-o'}
                selected={borg.scrambledcodes}
                onClick={() => act('toggle_scrambledcodes')}
              >
                Scrambled Codes
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Charge">
              {!cell.missing ? (
                <ProgressBar value={cellPercent}>
                  {`${cellCharge} / ${cellMaxCharge}`}
                </ProgressBar>
              ) : (
                <Box as="span" color="bad">
                  No cell installed
                </Box>
              )}
              <br />
              <Button
                icon="pencil-alt"
                disabled={cell.missing}
                onClick={() => act('set_charge')}
              >
                Set
              </Button>
              <Button icon="eject" onClick={() => act('change_cell')}>
                Change
              </Button>
              <Button
                icon="trash"
                color="bad"
                disabled={cell.missing}
                onClick={() => act('remove_cell')}
              >
                Remove
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Radio Channels">
              {channels.map((channel) => (
                <Button
                  key={channel.name}
                  icon={channel.installed ? 'check-square-o' : 'square-o'}
                  selected={channel.installed}
                  onClick={() =>
                    act('toggle_radio', {
                      channel: channel.name,
                    })
                  }
                >
                  {channel.name}
                </Button>
              ))}
            </LabeledList.Item>
            <LabeledList.Item label="Model">
              {modules.map((module) => (
                <Button
                  key={module.type}
                  icon={
                    borg.active_module === module.type
                      ? 'check-square-o'
                      : 'square-o'
                  }
                  selected={borg.active_module === module.type}
                  onClick={() =>
                    act('setmodule', {
                      module: module.type,
                    })
                  }
                >
                  {module.name}
                </Button>
              ))}
            </LabeledList.Item>
            <LabeledList.Item label="Upgrades">
              {upgrades.map((upgrade) => (
                <Button
                  key={upgrade.type}
                  icon={upgrade.installed ? 'check-square-o' : 'square-o'}
                  selected={upgrade.installed}
                  onClick={() =>
                    act('toggle_upgrade', {
                      upgrade: upgrade.type,
                    })
                  }
                >
                  {upgrade.name}
                </Button>
              ))}
            </LabeledList.Item>
            <LabeledList.Item label="Master AI">
              {ais.map((ai) => (
                <Button
                  key={ai.ref}
                  icon={ai.connected ? 'check-square-o' : 'square-o'}
                  selected={ai.connected}
                  onClick={() =>
                    act('slavetoai', {
                      slavetoai: ai.ref,
                    })
                  }
                >
                  {ai.name}
                </Button>
              ))}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section
          title="Laws"
          buttons={
            <Button
              icon={borg.lawupdate ? 'check-square-o' : 'square-o'}
              selected={borg.lawupdate}
              onClick={() => act('toggle_lawupdate')}
            >
              Lawsync
            </Button>
          }
        >
          {laws.map((law, index) => (
            <Box key={`${index}-${law}`}>{law}</Box>
          ))}
        </Section>
      </Window.Content>
    </Window>
  );
};
