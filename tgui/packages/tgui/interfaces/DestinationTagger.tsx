import { Button, LabeledList, Section } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type DestinationTaggerData = {
  currentTag?: number;
  destinations?: string[];
};

export const DestinationTagger = () => {
  const { act, data } = useBackend<DestinationTaggerData>();
  const { currentTag = 0, destinations = [] } = data;
  const selectedDestination =
    currentTag > 0 ? destinations[currentTag - 1] : undefined;

  return (
    <Window title="TagMaster 3.0" width={450} height={350}>
      <Window.Content scrollable>
        <Section title="TagMaster 3.0 - The future, 20 years ago!">
          <LabeledList>
            <LabeledList.Item label="Current Destination">
              {selectedDestination || 'NONE'}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        {destinations.map((destination) => (
          <Button
            key={destination}
            width="144px"
            lineHeight={1.85}
            selected={selectedDestination === destination}
            onClick={() =>
              act('ChangeSelectedTag', {
                tag: destination,
              })
            }
          >
            {destination}
          </Button>
        ))}
      </Window.Content>
    </Window>
  );
};
