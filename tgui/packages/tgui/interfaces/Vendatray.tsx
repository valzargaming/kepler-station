import { Box, Button, Image, Section, Stack } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type VendatrayData = {
  product_name?: string;
  product_cost?: number;
  product_icon?: string;
  tray_open?: BooleanLike;
  registered?: BooleanLike;
  owner_name?: string;
};

export const Vendatray = () => {
  const { act, data } = useBackend<VendatrayData>();
  const {
    product_name,
    product_cost = 0,
    product_icon,
    tray_open,
    registered,
    owner_name,
  } = data;

  return (
    <Window width={300} height={270}>
      <Window.Content>
        <Stack mb={1}>
          {!!product_name && !!product_icon && (
            <Stack.Item>
              <VendingImage productIcon={product_icon} />
            </Stack.Item>
          )}
          <Stack.Item grow>
            <Section fontSize="18px" textAlign="center">
              <b>{product_name || 'Empty'}</b>
              <Box fontSize="16px">
                <i>{product_name ? product_cost : 'N/A'} cr </i>
                <Button icon="pen" onClick={() => act('Adjust')} />
              </Box>
            </Section>
            <Button
              fluid
              icon="window-restore"
              selected={tray_open}
              onClick={() => act('Open')}
            >
              {tray_open ? 'Open' : 'Closed'}
            </Button>
            <Button.Confirm
              fluid
              icon="money-bill-wave"
              disabled={!product_name}
              onClick={() => act('Buy')}
            >
              Purchase Item
            </Button.Confirm>
          </Stack.Item>
        </Stack>
        {registered ? (
          <Section italic>
            Pays to the account of {owner_name || 'Unknown'}.
          </Section>
        ) : (
          <>
            <Section>Tray is unregistered.</Section>
            <Button
              fluid
              icon="cash-register"
              disabled={registered}
              onClick={() => act('Register')}
            >
              Register Tray
            </Button>
          </>
        )}
      </Window.Content>
    </Window>
  );
};

const VendingImage = ({ productIcon }: { productIcon: string }) => {
  return (
    <Section height="100%">
      <Image
        m={1}
        src={`data:image/jpeg;base64,${productIcon}`}
        height="96px"
        width="96px"
        verticalAlign="middle"
      />
    </Section>
  );
};
