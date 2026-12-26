import { Button, LabeledList, NoticeBox, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type PortableTurretData = {
  silicon_user?: BooleanLike;
  locked?: BooleanLike;
  on?: BooleanLike;
  check_weapons?: BooleanLike;
  neutralize_criminals?: BooleanLike;
  neutralize_all?: BooleanLike;
  neutralize_unidentified?: BooleanLike;
  neutralize_nonmindshielded?: BooleanLike;
  neutralize_cyborgs?: BooleanLike;
  neutralize_heads?: BooleanLike;
  manual_control?: BooleanLike;
  allow_manual_control?: BooleanLike;
  lasertag_turret?: BooleanLike;
};

export const PortableTurret = () => {
  const { act, data } = useBackend<PortableTurretData>();
  const {
    silicon_user,
    locked,
    on,
    check_weapons,
    neutralize_criminals,
    neutralize_all,
    neutralize_unidentified,
    neutralize_nonmindshielded,
    neutralize_cyborgs,
    neutralize_heads,
    manual_control,
    allow_manual_control,
    lasertag_turret,
  } = data;

  return (
    <Window width={310} height={lasertag_turret ? 110 : 292}>
      <Window.Content>
        <NoticeBox>
          Swipe an ID card to {locked ? 'unlock' : 'lock'} this interface.
        </NoticeBox>
        <Section>
          <LabeledList>
            <LabeledList.Item
              label="Status"
              buttons={
                !lasertag_turret &&
                (!!allow_manual_control ||
                  (!!manual_control && !!silicon_user)) && (
                  <Button
                    icon={manual_control ? 'wifi' : 'terminal'}
                    disabled={manual_control}
                    color="bad"
                    onClick={() => act('manual')}
                  >
                    {manual_control ? 'Remotely Controlled' : 'Manual Control'}
                  </Button>
                )
              }
            >
              <Button
                icon={on ? 'power-off' : 'times'}
                selected={on}
                disabled={locked}
                onClick={() => act('power')}
              >
                {on ? 'On' : 'Off'}
              </Button>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        {!lasertag_turret && (
          <Section
            title="Target Settings"
            buttons={
              <Button.Checkbox
                checked={!neutralize_heads}
                disabled={locked}
                onClick={() => act('shootheads')}
              >
                Ignore Command
              </Button.Checkbox>
            }
          >
            <Button.Checkbox
              fluid
              checked={neutralize_all}
              disabled={locked}
              onClick={() => act('shootall')}
            >
              Non-Security and Non-Command
            </Button.Checkbox>
            <Button.Checkbox
              fluid
              checked={check_weapons}
              disabled={locked}
              onClick={() => act('authweapon')}
            >
              Unauthorized Weapons
            </Button.Checkbox>
            <Button.Checkbox
              fluid
              checked={neutralize_unidentified}
              disabled={locked}
              onClick={() => act('checkxenos')}
            >
              Unidentified Life Signs
            </Button.Checkbox>
            <Button.Checkbox
              fluid
              checked={neutralize_nonmindshielded}
              disabled={locked}
              onClick={() => act('checkloyal')}
            >
              Non-Mindshielded
            </Button.Checkbox>
            <Button.Checkbox
              fluid
              checked={neutralize_criminals}
              disabled={locked}
              onClick={() => act('shootcriminals')}
            >
              Wanted Criminals
            </Button.Checkbox>
            <Button.Checkbox
              fluid
              checked={neutralize_cyborgs}
              disabled={locked}
              onClick={() => act('shootborgs')}
            >
              Cyborgs
            </Button.Checkbox>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
