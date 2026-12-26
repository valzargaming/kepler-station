import { useState } from 'react';
import { Box, Button, LabeledList, Section, Stack } from 'tgui-core/components';
import { classes } from 'tgui-core/react';
import { capitalize } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type FishInfo = {
  name: string;
  desc: string;
  fluid: string;
  temp_min: number;
  temp_max: number;
  icon: string;
  color?: string | null;
  source: string;
  feed: string;
};

type FishCatalogData = {
  fish_info?: FishInfo[];
  sponsored_by?: string;
};

export const FishCatalog = () => {
  const { data } = useBackend<FishCatalogData>();
  const { sponsored_by = '' } = data;
  const fishInfo = Array.isArray(data.fish_info) ? data.fish_info : [];
  const fishByName = [...fishInfo].sort((a, b) => a.name.localeCompare(b.name));
  const [selectedFishName, setSelectedFishName] = useState<string | null>(null);
  const currentFish =
    fishByName.find((fish) => fish.name === selectedFishName) ?? null;

  return (
    <Window width={500} height={300}>
      <Window.Content>
        <Stack fill>
          <Stack.Item width="120px">
            <Section fill scrollable>
              {fishByName.map((fish) => (
                <Button
                  key={fish.name}
                  fluid
                  color="transparent"
                  selected={fish.name === selectedFishName}
                  onClick={() => setSelectedFishName(fish.name)}
                >
                  {fish.name}
                </Button>
              ))}
            </Section>
          </Stack.Item>
          <Stack.Item grow basis={0}>
            <Section
              fill
              scrollable
              title={
                currentFish
                  ? capitalize(currentFish.name)
                  : `${sponsored_by} Fish Index`
              }
            >
              {currentFish && (
                <LabeledList>
                  <LabeledList.Item label="Description">
                    {currentFish.desc}
                  </LabeledList.Item>
                  <LabeledList.Item label="Water type">
                    {currentFish.fluid}
                  </LabeledList.Item>
                  <LabeledList.Item label="Temperature">
                    {currentFish.temp_min} to {currentFish.temp_max}
                  </LabeledList.Item>
                  <LabeledList.Item label="Feeding">
                    {currentFish.feed}
                  </LabeledList.Item>
                  <LabeledList.Item label="Acquisition">
                    {currentFish.source}
                  </LabeledList.Item>
                  <LabeledList.Item label="Illustration">
                    <Box className={classes(['fish32x32', currentFish.icon])} />
                  </LabeledList.Item>
                </LabeledList>
              )}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
