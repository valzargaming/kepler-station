import { Box, Button, Section, Table } from 'tgui-core/components';
import { classes } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type MiningVendorUser = {
  points: number;
  name?: string;
  job?: string;
};

type MiningVendorProduct = {
  path: string;
  name: string;
  price: number;
  ref: string;
};

type MiningVendorData = {
  user?: MiningVendorUser;
  product_records?: MiningVendorProduct[];
};

export const MiningVendor = () => {
  const { act, data } = useBackend<MiningVendorData>();
  const inventory = (data.product_records || []).filter((item) => !!item);
  const userPoints = data.user?.points ?? 0;

  return (
    <Window width={425} height={600}>
      <Window.Content scrollable>
        <Section title="User">
          {data.user ? (
            <Box>
              Welcome, <b>{data.user.name || 'Unknown'}</b>,{' '}
              <b>{data.user.job || 'Unemployed'}</b>!
              <br />
              Your balance is <b>{userPoints} mining points</b>.
            </Box>
          ) : (
            <Box color="light-gray">
              No registered ID card!
              <br />
              Please contact your local HoP!
            </Box>
          )}
        </Section>
        <Section title="Equipment">
          <Table>
            {inventory.map((product) => (
              <Table.Row key={product.ref || product.name}>
                <Table.Cell>
                  <span
                    className={classes(['vending32x32', product.path || ''])}
                    style={{
                      verticalAlign: 'middle',
                    }}
                  />{' '}
                  <b>{product.name}</b>
                </Table.Cell>
                <Table.Cell collapsing>
                  <Button
                    minWidth="95px"
                    textAlign="center"
                    disabled={!data.user || product.price > userPoints}
                    onClick={() =>
                      act('purchase', {
                        ref: product.ref,
                      })
                    }
                  >
                    {`${product.price} points`}
                  </Button>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table>
        </Section>
      </Window.Content>
    </Window>
  );
};
