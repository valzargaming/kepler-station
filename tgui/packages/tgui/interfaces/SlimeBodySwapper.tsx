import { Box, Button, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SlimeBody = {
  htmlcolor: string;
  area: string;
  status: string;
  exoticblood: number;
  name: string;
  ref: string;
  occupied: string;
  swap_button_state?: string | null;
  swappable?: BooleanLike;
};

type SlimeBodySwapperData = {
  bodies?: SlimeBody[];
};

const statusMap: Record<string, string> = {
  Dead: 'bad',
  Unconscious: 'average',
  Conscious: 'good',
};

const occupiedMap: Record<string, string> = {
  owner: 'You Are Here',
  stranger: 'Occupied',
  available: 'Swap',
};

type BodyEntryProps = {
  body: SlimeBody;
  onSwap: () => void;
};

export const BodyEntry = ({ body, onSwap }: BodyEntryProps) => {
  const isDisabled =
    body.occupied === 'available' &&
    body.swappable !== undefined &&
    !body.swappable;

  return (
    <Section
      title={
        <Box inline color={body.htmlcolor}>
          {body.name}
        </Box>
      }
      buttons={
        <Button
          selected={body.occupied === 'owner'}
          color={body.occupied === 'stranger' ? 'bad' : undefined}
          disabled={isDisabled}
          onClick={onSwap}
        >
          {occupiedMap[body.occupied] ?? body.occupied}
        </Button>
      }
    >
      <LabeledList>
        <LabeledList.Item label="Status">
          <Box bold color={statusMap[body.status]}>
            {body.status}
          </Box>
        </LabeledList.Item>
        <LabeledList.Item label="Jelly">{body.exoticblood}</LabeledList.Item>
        <LabeledList.Item label="Location">{body.area}</LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

export const SlimeBodySwapper = () => {
  const { act, data } = useBackend<SlimeBodySwapperData>();
  const bodies = Array.isArray(data.bodies) ? data.bodies : [];

  return (
    <Window width={400} height={400}>
      <Window.Content scrollable>
        <Section>
          {bodies.map((body) => (
            <BodyEntry
              key={body.ref}
              body={body}
              onSwap={() => act('swap', { ref: body.ref })}
            />
          ))}
        </Section>
      </Window.Content>
    </Window>
  );
};
