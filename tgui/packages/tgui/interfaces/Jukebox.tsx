import {
  Box,
  Button,
  Dropdown,
  Knob,
  LabeledControls,
  LabeledList,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SongEntry = {
  name: string;
};

type JukeboxData = {
  active: BooleanLike;
  songs?: SongEntry[];
  track_selected?: string | null;
  track_length?: string | null;
  track_beat?: number | null;
  volume?: number;
};

export const Jukebox = () => {
  const { act, data } = useBackend<JukeboxData>();
  const { active, track_selected, track_length, track_beat } = data;
  const volume = data.volume ?? 0;
  const songs = [...(data.songs || [])].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  return (
    <Window width={370} height={313}>
      <Window.Content>
        <Section
          title="Song Player"
          buttons={
            <Button
              icon={active ? 'pause' : 'play'}
              selected={active}
              onClick={() => act('toggle')}
            >
              {active ? 'Stop' : 'Play'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Track Selected">
              <Dropdown
                width="240px"
                options={songs.map((song) => song.name)}
                disabled={Boolean(active)}
                selected={track_selected || 'Select a Track'}
                onSelected={(value) =>
                  act('select_track', {
                    track: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Track Length">
              {track_selected
                ? (track_length ?? 'Unknown')
                : 'No Track Selected'}
            </LabeledList.Item>
            <LabeledList.Item label="Track Beat">
              {track_selected
                ? `${track_beat ?? 0} ${track_beat === 1 ? 'beat' : 'beats'}`
                : 'No Track Selected'}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Machine Settings">
          <LabeledControls justify="center">
            <LabeledControls.Item label="Volume">
              <Box position="relative">
                <Knob
                  tickWhileDragging
                  size={3.2}
                  color={volume >= 50 ? 'red' : 'green'}
                  value={volume}
                  unit="%"
                  minValue={0}
                  maxValue={100}
                  step={1}
                  stepPixelSize={1}
                  onChange={(_e, value) =>
                    act('set_volume', {
                      volume: value,
                    })
                  }
                />
                <Button
                  fluid
                  position="absolute"
                  top="-2px"
                  right="-22px"
                  color="transparent"
                  icon="fast-backward"
                  onClick={() =>
                    act('set_volume', {
                      volume: 'min',
                    })
                  }
                />
                <Button
                  fluid
                  position="absolute"
                  top="16px"
                  right="-22px"
                  color="transparent"
                  icon="fast-forward"
                  onClick={() =>
                    act('set_volume', {
                      volume: 'max',
                    })
                  }
                />
                <Button
                  fluid
                  position="absolute"
                  top="34px"
                  right="-22px"
                  color="transparent"
                  icon="undo"
                  onClick={() =>
                    act('set_volume', {
                      volume: 'reset',
                    })
                  }
                />
              </Box>
            </LabeledControls.Item>
          </LabeledControls>
        </Section>
      </Window.Content>
    </Window>
  );
};
