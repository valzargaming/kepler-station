import { Button, Section } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type DecalEntry = {
  name: string;
  decal: string;
};

type ColorEntry = {
  colors: string;
};

type DirEntry = {
  dirs: number;
};

type DecalPainterData = {
  decal_direction?: number;
  decal_color?: string;
  decal_style?: string;
  decal_list?: DecalEntry[];
  color_list?: ColorEntry[];
  dir_list?: DirEntry[];
};

const formatColorName = (color: string): string => {
  if (color === 'red') {
    return 'Red';
  }
  if (color === 'white') {
    return 'White';
  }
  return 'Yellow';
};

const formatDirName = (dir: number): string => {
  if (dir === 1) {
    return 'North';
  }
  if (dir === 2) {
    return 'South';
  }
  if (dir === 4) {
    return 'East';
  }
  return 'West';
};

export const DecalPainter = () => {
  const { act, data } = useBackend<DecalPainterData>();
  const { decal_style, decal_color, decal_direction } = data;
  const decalList = Array.isArray(data.decal_list) ? data.decal_list : [];
  const colorList = Array.isArray(data.color_list) ? data.color_list : [];
  const dirList = Array.isArray(data.dir_list) ? data.dir_list : [];

  return (
    <Window width={500} height={400}>
      <Window.Content>
        <Section title="Decal Type">
          {decalList.map((decal) => (
            <Button
              key={decal.decal}
              selected={decal.decal === decal_style}
              onClick={() =>
                act('select decal', {
                  decals: decal.decal,
                })
              }
            >
              {decal.name}
            </Button>
          ))}
        </Section>
        <Section title="Decal Color">
          {colorList.map((color) => (
            <Button
              key={color.colors}
              selected={color.colors === decal_color}
              onClick={() =>
                act('select color', {
                  colors: color.colors,
                })
              }
            >
              {formatColorName(color.colors)}
            </Button>
          ))}
        </Section>
        <Section title="Decal Direction">
          {dirList.map((dir) => (
            <Button
              key={dir.dirs}
              selected={dir.dirs === decal_direction}
              onClick={() =>
                act('selected direction', {
                  dirs: dir.dirs,
                })
              }
            >
              {formatDirName(dir.dirs)}
            </Button>
          ))}
        </Section>
      </Window.Content>
    </Window>
  );
};
