import {
  Button,
  Icon,
  Input,
  LabeledList,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ChairOccupant = {
  name?: string;
  stat?: number;
};

type HypnoChairData = {
  occupied?: BooleanLike;
  open?: BooleanLike;
  interrogating?: BooleanLike;
  occupant?: ChairOccupant | [];
  trigger?: string;
};

export const HypnoChair = () => {
  const { act, data } = useBackend<HypnoChairData>();
  const { occupied, open, interrogating, trigger = '' } = data;
  const occupant =
    data.occupant && !Array.isArray(data.occupant) ? data.occupant : null;

  return (
    <Window width={375} height={480}>
      <Window.Content>
        <Section title="Information" backgroundColor="#450F44">
          The Enhanced Interrogation Chamber is designed to induce a deep-rooted
          trance trigger into the subject. Once the procedure is complete, by
          using the implanted trigger phrase, the authorities are able to ensure
          immediate and complete obedience and truthfulness.
        </Section>
        <Section title="Occupant Information" textAlign="center">
          <LabeledList>
            <LabeledList.Item label="Name">
              {occupant?.name ? occupant.name : 'No Occupant'}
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
            <LabeledList.Item label="Trigger Phrase">
              <Input
                value={trigger}
                onChange={(value) =>
                  act('set_phrase', {
                    phrase: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Interrogate Occupant">
              <Button icon="code-branch" onClick={() => act('interrogate')}>
                {interrogating
                  ? 'Interrupt Interrogation'
                  : 'Begin Enhanced Interrogation'}
              </Button>
              {!!interrogating && <Icon name="cog" color="orange" spin />}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
