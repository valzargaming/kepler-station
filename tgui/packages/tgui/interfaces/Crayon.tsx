import { Button, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type CrayonDrawableItem = {
  item: string;
};

type CrayonDrawableGroup = {
  name: string;
  items?: CrayonDrawableItem[];
};

type CrayonData = {
  drawables?: CrayonDrawableGroup[];
  selected_stencil?: string;
  text_buffer?: string;
  has_cap?: BooleanLike;
  is_capped?: BooleanLike;
  can_change_colour?: BooleanLike;
  current_colour?: string;
};

export const Crayon = () => {
  const { act, data } = useBackend<CrayonData>();
  const {
    has_cap,
    is_capped,
    can_change_colour,
    selected_stencil,
    text_buffer,
  } = data;
  const capOrChanges = has_cap || can_change_colour;
  const drawables = Array.isArray(data.drawables) ? data.drawables : [];

  return (
    <Window width={600} height={600}>
      <Window.Content scrollable>
        {!!capOrChanges && (
          <Section title="Basic">
            {!!has_cap && (
              <LabeledList>
                <LabeledList.Item label="Cap">
                  <Button
                    icon={is_capped ? 'power-off' : 'times'}
                    selected={is_capped}
                    onClick={() => act('toggle_cap')}
                  >
                    {is_capped ? 'On' : 'Off'}
                  </Button>
                </LabeledList.Item>
              </LabeledList>
            )}
            {!!can_change_colour && (
              <Button mt={has_cap ? 1 : 0} onClick={() => act('select_colour')}>
                Select New Color
              </Button>
            )}
          </Section>
        )}
        <Section title="Stencil">
          <LabeledList>
            {drawables.map((drawable) => {
              const items = Array.isArray(drawable.items) ? drawable.items : [];
              return (
                <LabeledList.Item key={drawable.name} label={drawable.name}>
                  {items.map((entry) => (
                    <Button
                      key={entry.item}
                      selected={entry.item === selected_stencil}
                      onClick={() =>
                        act('select_stencil', {
                          item: entry.item,
                        })
                      }
                    >
                      {entry.item}
                    </Button>
                  ))}
                </LabeledList.Item>
              );
            })}
          </LabeledList>
        </Section>
        <Section title="Text">
          <LabeledList>
            <LabeledList.Item label="Current Buffer">
              {text_buffer}
            </LabeledList.Item>
          </LabeledList>
          <Button mt={1} onClick={() => act('enter_text')}>
            New Text
          </Button>
        </Section>
      </Window.Content>
    </Window>
  );
};
