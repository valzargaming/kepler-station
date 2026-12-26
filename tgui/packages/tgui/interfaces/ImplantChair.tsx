import { Button, Icon, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ChairOccupant = {
  name?: string;
  stat?: number;
};

type ImplantChairData = {
  occupied?: BooleanLike;
  open?: BooleanLike;
  occupant?: ChairOccupant | [];
  special_name?: string | null;
  ready_implants?: number;
  ready?: BooleanLike;
  replenishing?: BooleanLike;
};

export const ImplantChair = () => {
  const { act, data } = useBackend<ImplantChairData>();
  const {
    occupied,
    open,
    special_name,
    ready_implants = 0,
    ready,
    replenishing,
  } = data;
  const occupant =
    data.occupant && !Array.isArray(data.occupant) ? data.occupant : null;

  return (
    <Window width={375} height={280}>
      <Window.Content>
        <Section title="Occupant Information" textAlign="center">
          <LabeledList>
            <LabeledList.Item label="Name">
              {occupant?.name || 'No Occupant'}
            </LabeledList.Item>
            {!!occupied && occupant && (
              <LabeledList.Item
                label="Status"
                color={
                  occupant.stat === 0
                    ? 'good'
                    : occupant.stat === 1
                      ? 'average'
                      : 'bad'
                }
              >
                {occupant.stat === 0
                  ? 'Conscious'
                  : occupant.stat === 1
                    ? 'Unconscious'
                    : 'Dead'}
              </LabeledList.Item>
            )}
          </LabeledList>
        </Section>
        <Section title="Operations" textAlign="center">
          <LabeledList>
            <LabeledList.Item label="Door">
              <Button
                icon={open ? 'unlock' : 'lock'}
                color={open ? 'default' : 'red'}
                onClick={() => act('door')}
              >
                {open ? 'Open' : 'Closed'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Implant Occupant">
              <Button icon="code-branch" onClick={() => act('implant')}>
                {ready ? special_name || 'Implant' : 'Recharging'}
              </Button>
              {!ready && <Icon name="cog" color="orange" spin />}
            </LabeledList.Item>
            <LabeledList.Item label="Implants Remaining">
              {ready_implants}
              {!!replenishing && <Icon name="sync" color="red" spin />}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
