import {
  Box,
  Button,
  Collapsible,
  LabeledList,
  NumberInput,
  Section,
  Stack,
  TextArea,
} from 'tgui-core/components';
import { formatMoney } from 'tgui-core/format';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type RequestEntry = {
  owner: string;
  value: number;
  description: string;
  acc_number: number;
};

type ApplicantEntry = {
  name: string;
  request_id: number;
  requestee_id: number;
};

type RequestKioskData = {
  accountName?: string;
  requests?: RequestEntry[];
  applicants?: ApplicantEntry[];
  bountyValue?: number;
  bountyText?: string;
};

export const RequestKiosk = () => {
  return (
    <Window width={550} height={600}>
      <Window.Content scrollable>
        <RequestKioskContent />
      </Window.Content>
    </Window>
  );
};

export const RequestKioskContent = () => {
  const { act, data } = useBackend<RequestKioskData>();
  const { accountName, bountyValue = 1, bountyText = '' } = data;
  const requests = Array.isArray(data.requests) ? data.requests : [];
  const applicants = Array.isArray(data.applicants) ? data.applicants : [];
  const color = 'rgba(13, 13, 213, 0.7)';
  const backColor = 'rgba(0, 0, 69, 0.5)';

  return (
    <>
      <Section>
        <LabeledList>
          <LabeledList.Item
            label="Current Account"
            buttons={
              <Button icon="power-off" onClick={() => act('clear')}>
                Log out
              </Button>
            }
          >
            {accountName || 'N/A'}
          </LabeledList.Item>
        </LabeledList>
      </Section>
      <Stack mb={1}>
        <Stack.Item grow basis={0}>
          {requests.map((request) => (
            <Collapsible
              key={request.acc_number}
              title={request.owner}
              width="300px"
            >
              <Section width="300px">
                <Stack align="baseline">
                  <Stack.Item grow bold>
                    {request.owner}
                  </Stack.Item>
                  <Stack.Item>{`${formatMoney(request.value)} cr`}</Stack.Item>
                  <Stack.Item>
                    <Button
                      fluid
                      icon="pen-fancy"
                      onClick={() =>
                        act('apply', {
                          request: request.acc_number,
                        })
                      }
                    >
                      Apply
                    </Button>
                    <Button
                      fluid
                      icon="trash-alt"
                      color="red"
                      onClick={() =>
                        act('deleteRequest', {
                          request: request.acc_number,
                        })
                      }
                    >
                      Delete
                    </Button>
                  </Stack.Item>
                </Stack>
                <Section textAlign="center">
                  <i>&quot;{request.description}&quot;</i>
                </Section>
                <Section title="Request Applicants">
                  {applicants
                    .filter(
                      (applicant) =>
                        applicant.request_id === request.acc_number,
                    )
                    .map((applicant, idx) => (
                      <Stack
                        key={`${applicant.request_id}-${applicant.requestee_id}-${idx}`}
                        mb={0.5}
                      >
                        <Stack.Item
                          grow
                          p={0.5}
                          backgroundColor={backColor}
                          style={{
                            border: `2px solid ${color}`,
                          }}
                        >
                          {applicant.name}
                        </Stack.Item>
                        <Stack.Item align="end">
                          <Button
                            fluid
                            icon="cash-register"
                            onClick={() =>
                              act('payApplicant', {
                                applicant: applicant.requestee_id,
                                request: request.acc_number,
                              })
                            }
                          />
                        </Stack.Item>
                      </Stack>
                    ))}
                </Section>
              </Section>
            </Collapsible>
          ))}
        </Stack.Item>
        <Stack.Item>
          <Collapsible title="New Bounty" width="220px" color="green">
            <Section>
              <TextArea
                fluid
                height="250px"
                width="200px"
                backgroundColor="black"
                textColor="white"
                value={bountyText}
                onChange={(value) =>
                  act('bountyText', {
                    bountytext: value,
                  })
                }
              />
              <Box mt={0.5} mb={0.5}>
                <NumberInput
                  animated
                  unit="cr"
                  minValue={1}
                  maxValue={1000}
                  value={bountyValue}
                  width="80px"
                  onChange={(value) =>
                    act('bountyVal', {
                      bountyval: value,
                    })
                  }
                />
              </Box>
              <Button icon="print" onClick={() => act('createBounty')}>
                Submit bounty
              </Button>
            </Section>
          </Collapsible>
        </Stack.Item>
      </Stack>
    </>
  );
};
