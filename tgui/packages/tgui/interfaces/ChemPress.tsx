import {
  Box,
  Button,
  Input,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type PillStyle = {
  id: number;
  class_name: string;
};

type ChemPressData = {
  current_volume: number;
  product_name: string;
  pill_style: number;
  pill_styles?: PillStyle[];
  product: string;
  min_volume: number;
  max_volume: number;
};

export const ChemPress = () => {
  const { act, data } = useBackend<ChemPressData>();
  const {
    current_volume = 10,
    product_name = '',
    pill_style,
    pill_styles = [],
    product = 'pill',
    min_volume = 5,
    max_volume = 50,
  } = data;

  return (
    <Window width={300} height={227}>
      <Window.Content>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Product">
              <Button.Checkbox
                checked={product === 'pill'}
                onClick={() =>
                  act('change_product', {
                    product: 'pill',
                  })
                }
              >
                Pills
              </Button.Checkbox>
              <Button.Checkbox
                checked={product === 'patch'}
                onClick={() =>
                  act('change_product', {
                    product: 'patch',
                  })
                }
              >
                Patches
              </Button.Checkbox>
              <Button.Checkbox
                checked={product === 'bottle'}
                onClick={() =>
                  act('change_product', {
                    product: 'bottle',
                  })
                }
              >
                Bottles
              </Button.Checkbox>
            </LabeledList.Item>
            <LabeledList.Item label="Volume">
              <NumberInput
                value={current_volume}
                unit="u"
                width="43px"
                minValue={min_volume}
                maxValue={max_volume}
                step={1}
                stepPixelSize={2}
                onChange={(value) =>
                  act('change_current_volume', {
                    volume: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Name">
              <Input
                expensive
                value={product_name}
                placeholder={product_name}
                onChange={(value) =>
                  act('change_product_name', {
                    name: value,
                  })
                }
              />
              <Box as="span" ml={0.5}>
                {product}
              </Box>
            </LabeledList.Item>
            {product === 'pill' && (
              <LabeledList.Item label="Style">
                {pill_styles.map((pill) => (
                  <Button
                    key={pill.id}
                    width="30px"
                    selected={pill.id === pill_style}
                    textAlign="center"
                    color="transparent"
                    onClick={() =>
                      act('change_pill_style', {
                        id: pill.id,
                      })
                    }
                  >
                    <Box mx={-1} className={pill.class_name} />
                  </Button>
                ))}
              </LabeledList.Item>
            )}
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
