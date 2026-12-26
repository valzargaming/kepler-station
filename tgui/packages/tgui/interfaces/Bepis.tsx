import {
  Box,
  Button,
  LabeledList,
  NumberInput,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type BepisData = {
  account_owner?: string | null;
  amount?: number;
  stored_cash?: number;
  mean_value?: number;
  error_name?: string | null;
  power_saver?: number;
  accuracy_percentage?: number;
  positive_cash_offset?: number;
  negative_cash_offset?: number;
  manual_power?: BooleanLike;
  silicon_check?: BooleanLike;
  success_estimate?: number;
};

export const Bepis = () => {
  const { act, data } = useBackend<BepisData>();
  const {
    account_owner,
    amount = 100,
    stored_cash = 0,
    mean_value = 0,
    error_name,
    accuracy_percentage = 0,
    positive_cash_offset = 0,
    negative_cash_offset = 0,
    manual_power,
    silicon_check,
    success_estimate = 0,
  } = data;

  return (
    <Window width={500} height={480}>
      <Window.Content>
        <Section title="Business Exploration Protocol Incubation Sink">
          <Section
            title="Information"
            backgroundColor="#450F44"
            buttons={
              <Button
                icon="power-off"
                selected={!manual_power}
                onClick={() => act('toggle_power')}
              >
                {manual_power ? 'Off' : 'On'}
              </Button>
            }
          >
            All you need to know about the B.E.P.I.S. and you! The B.E.P.I.S.
            performs hundreds of tests a second using electrical and financial
            resources to invent new products, or discover new technologies
            otherwise overlooked for being too risky or too niche to produce!
          </Section>
          <Section
            title="Payer's Account"
            buttons={
              <Button icon="redo-alt" onClick={() => act('account_reset')}>
                Reset Account
              </Button>
            }
          >
            Console is currently being operated by{' '}
            {account_owner ? account_owner : 'no one'}.
          </Section>
          <Stack>
            <Stack.Item grow={1.5} basis={0}>
              <Section title="Stored Data and Statistics">
                <LabeledList>
                  <LabeledList.Item label="Deposited Credits">
                    {stored_cash}
                  </LabeledList.Item>
                  <LabeledList.Item label="Investment Variability">
                    {accuracy_percentage}%
                  </LabeledList.Item>
                  <LabeledList.Item label="Innovation Bonus">
                    {positive_cash_offset}
                  </LabeledList.Item>
                  <LabeledList.Item label="Risk Offset" color="bad">
                    {negative_cash_offset}
                  </LabeledList.Item>
                  <LabeledList.Item label="Deposit Amount">
                    <NumberInput
                      value={amount}
                      unit="Credits"
                      minValue={100}
                      maxValue={30000}
                      step={100}
                      stepPixelSize={2}
                      onChange={(value) =>
                        act('amount', {
                          amount: value,
                        })
                      }
                    />
                  </LabeledList.Item>
                </LabeledList>
              </Section>
              <Box>
                <Button
                  icon="donate"
                  disabled={Boolean(manual_power) || Boolean(silicon_check)}
                  onClick={() => act('deposit_cash')}
                >
                  Deposit Credits
                </Button>
                <Button
                  icon="eject"
                  disabled={Boolean(manual_power)}
                  onClick={() => act('withdraw_cash')}
                >
                  Withdraw Credits
                </Button>
              </Box>
            </Stack.Item>
            <Stack.Item grow basis={0}>
              <Section title="Market Data and Analysis">
                <Box>Average technology cost: {mean_value}</Box>
                <Box>Current chance of Success: Est. {success_estimate}%</Box>
                {!!error_name && (
                  <Box color="bad">
                    Previous Failure Reason: Deposited cash value too low.
                    Please insert more money for future success.
                  </Box>
                )}
                <Box m={1} />
                <Button
                  icon="microscope"
                  disabled={Boolean(manual_power)}
                  onClick={() => act('begin_experiment')}
                >
                  Begin Testing
                </Button>
              </Section>
            </Stack.Item>
          </Stack>
        </Section>
      </Window.Content>
    </Window>
  );
};
