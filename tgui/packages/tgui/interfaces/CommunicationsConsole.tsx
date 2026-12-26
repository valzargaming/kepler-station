import { useState } from 'react';
import {
  Blink,
  Box,
  Button,
  Dimmer,
  Flex,
  Icon,
  Input,
  Modal,
  Section,
  TextArea,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { capitalize } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { sanitizeText } from '../sanitize';

const STATE_BUYING_SHUTTLE = 'buying_shuttle';
const STATE_CHANGING_STATUS = 'changing_status';
const STATE_MAIN = 'main';
const STATE_MESSAGES = 'messages';

// Used for whether or not you need to swipe to confirm an alert level change
const SWIPE_NEEDED = 'SWIPE_NEEDED';

type CommMessage = {
  answered?: number | null;
  content: string;
  title: string;
  possibleAnswers?: string[];
};

type ShuttleTemplate = {
  name: string;
  description: string;
  creditCost: number;
  prerequisites?: string | null;
  ref: string;
};

type CommunicationsConsoleData = {
  authenticated: BooleanLike;
  authorizeName?: string | null;
  canLogOut?: BooleanLike;
  emagged: BooleanLike;
  hasConnection: BooleanLike;
  page?: string;
  // Static data
  callShuttleReasonMinLength?: number;
  maxStatusLineLength?: number;
  maxMessageLength?: number;
  // Main page
  alertLevel?: string;
  alertLevelTick?: number;
  canBuyShuttles?: BooleanLike | string;
  canMakeAnnouncement?: BooleanLike;
  canMessageAssociates?: BooleanLike;
  canRecallShuttles?: BooleanLike;
  canRequestNuke?: BooleanLike;
  canSendToSectors?: BooleanLike;
  canSetAlertLevel?: BooleanLike | string;
  canToggleEmergencyAccess?: BooleanLike;
  emergencyAccess?: BooleanLike;
  importantActionReady?: BooleanLike;
  sectors?: string[];
  shuttleCalled?: BooleanLike;
  shuttleCalledPreviously?: BooleanLike;
  shuttleCanEvacOrFailReason?: number | string;
  shuttleLastCalled?: BooleanLike | string;
  shuttleRecallable?: BooleanLike;
  // Buying shuttle page
  budget?: number;
  shuttles?: ShuttleTemplate[];
  // Changing status page
  lineOne?: string;
  lineTwo?: string;
  // Messages page
  messages?: CommMessage[];
};

type AlertLevelConfirm = {
  level: string;
  tick: number;
} | null;

const AlertButton = ({
  alertLevel,
  onRequestConfirm,
}: {
  alertLevel: string;
  onRequestConfirm: (next: AlertLevelConfirm) => void;
}) => {
  const { act, data } = useBackend<CommunicationsConsoleData>();
  const { alertLevelTick = 0, canSetAlertLevel } = data;
  const thisIsCurrent = data.alertLevel === alertLevel;

  return (
    <Button
      icon="exclamation-triangle"
      color={thisIsCurrent ? 'good' : undefined}
      onClick={() => {
        if (thisIsCurrent) {
          return;
        }
        if (canSetAlertLevel === SWIPE_NEEDED) {
          onRequestConfirm({ level: alertLevel, tick: alertLevelTick });
        } else {
          act('changeSecurityLevel', {
            newSecurityLevel: alertLevel,
          });
        }
      }}
    >
      {capitalize(alertLevel)}
    </Button>
  );
};

const MessageModal = ({
  label,
  notice,
  icon,
  buttonText,
  minLength,
  onBack,
  onSubmit,
}: {
  label: string;
  notice?: string;
  icon: string;
  buttonText: string;
  minLength?: number;
  onBack: () => void;
  onSubmit: (value: string) => void;
}) => {
  const { data } = useBackend<CommunicationsConsoleData>();
  const { maxMessageLength } = data;
  const [input, setInput] = useState('');
  const longEnough = minLength === undefined || input.length >= minLength;

  return (
    <Modal>
      <Flex direction="column">
        <Flex.Item fontSize="16px" maxWidth="90vw" mb={1}>
          {label}:
        </Flex.Item>

        <Flex.Item mr={2} mb={1}>
          <TextArea
            fluid
            height="20vh"
            width="80vw"
            backgroundColor="black"
            textColor="white"
            maxLength={maxMessageLength}
            onChange={(value) => {
              setInput(
                maxMessageLength ? value.substring(0, maxMessageLength) : value,
              );
            }}
            value={input}
          />
        </Flex.Item>

        <Flex.Item>
          <Button
            icon={icon}
            color="good"
            disabled={!longEnough}
            tooltip={!longEnough ? 'You need a longer reason.' : undefined}
            tooltipPosition="right"
            onClick={() => {
              if (longEnough) {
                setInput('');
                onSubmit(input);
              }
            }}
          >
            {buttonText}
          </Button>

          <Button icon="times" color="bad" onClick={onBack}>
            Cancel
          </Button>
        </Flex.Item>

        {!!notice && <Flex.Item maxWidth="90vw">{notice}</Flex.Item>}
      </Flex>
    </Modal>
  );
};

const NoConnectionModal = () => {
  return (
    <Dimmer>
      <Flex direction="column" textAlign="center" width="300px">
        <Flex.Item>
          <Icon color="red" name="wifi" size={10} />

          <Blink>
            <div
              style={{
                background: '#db2828',
                bottom: '60%',
                left: '25%',
                height: '10px',
                position: 'relative',
                transform: 'rotate(45deg)',
                width: '150px',
              }}
            />
          </Blink>
        </Flex.Item>

        <Flex.Item fontSize="16px">
          A connection to the station cannot be established.
        </Flex.Item>
      </Flex>
    </Dimmer>
  );
};

const PageBuyingShuttle = () => {
  const { act, data } = useBackend<CommunicationsConsoleData>();
  const budget = data.budget ?? 0;
  const shuttles = [...(data.shuttles ?? [])].sort(
    (a, b) => a.creditCost - b.creditCost,
  );

  return (
    <Box>
      <Section>
        <Button
          icon="chevron-left"
          onClick={() => act('setState', { state: STATE_MAIN })}
        >
          Back
        </Button>
      </Section>

      <Section>
        Budget: <b>{budget.toLocaleString()}</b> credits
      </Section>

      {shuttles.map((shuttle) => (
        <Section
          title={
            <span
              style={{
                display: 'inline-block',
                width: '70%',
              }}
            >
              {shuttle.name}
            </span>
          }
          key={shuttle.ref}
          buttons={
            <Button
              disabled={budget < shuttle.creditCost}
              onClick={() =>
                act('purchaseShuttle', {
                  shuttle: shuttle.ref,
                })
              }
              tooltip={
                budget < shuttle.creditCost
                  ? `You need ${shuttle.creditCost - budget} more credits.`
                  : undefined
              }
              tooltipPosition="left"
            >
              {`${shuttle.creditCost.toLocaleString()} credits`}
            </Button>
          }
        >
          <Box>{shuttle.description}</Box>
          {shuttle.prerequisites ? (
            <b>Prerequisites: {shuttle.prerequisites}</b>
          ) : null}
        </Section>
      ))}
    </Box>
  );
};

const PageChangingStatus = () => {
  const { act, data } = useBackend<CommunicationsConsoleData>();
  const { maxStatusLineLength } = data;
  const [lineOne, setLineOne] = useState(data.lineOne ?? '');
  const [lineTwo, setLineTwo] = useState(data.lineTwo ?? '');

  return (
    <Box>
      <Section>
        <Button
          icon="chevron-left"
          onClick={() => act('setState', { state: STATE_MAIN })}
        >
          Back
        </Button>
      </Section>

      <Section>
        <Flex direction="column">
          <Flex.Item>
            <Button
              icon="times"
              color="bad"
              onClick={() => act('setStatusPicture', { picture: 'blank' })}
            >
              Clear Alert
            </Button>
          </Flex.Item>

          <Flex.Item mt={1}>
            <Button
              icon="check-square-o"
              onClick={() => act('setStatusPicture', { picture: 'default' })}
            >
              Default
            </Button>

            <Button
              icon="bell-o"
              onClick={() => act('setStatusPicture', { picture: 'redalert' })}
            >
              Red Alert
            </Button>

            <Button
              icon="exclamation-triangle"
              onClick={() => act('setStatusPicture', { picture: 'lockdown' })}
            >
              Lockdown
            </Button>

            <Button
              icon="exclamation-circle"
              onClick={() => act('setStatusPicture', { picture: 'biohazard' })}
            >
              Biohazard
            </Button>

            <Button
              icon="space-shuttle"
              onClick={() => act('setStatusPicture', { picture: 'shuttle' })}
            >
              Shuttle ETA
            </Button>
          </Flex.Item>
        </Flex>
      </Section>

      <Section title="Message">
        <Flex direction="column">
          <Flex.Item mb={1}>
            <Input
              maxLength={maxStatusLineLength}
              value={lineOne}
              width="200px"
              onChange={(value) => setLineOne(value)}
            />
          </Flex.Item>

          <Flex.Item mb={1}>
            <Input
              maxLength={maxStatusLineLength}
              value={lineTwo}
              width="200px"
              onChange={(value) => setLineTwo(value)}
            />
          </Flex.Item>

          <Flex.Item>
            <Button
              icon="comment-o"
              onClick={() =>
                act('setStatusMessage', {
                  lineOne,
                  lineTwo,
                })
              }
            >
              Message
            </Button>
          </Flex.Item>
        </Flex>
      </Section>
    </Box>
  );
};

const PageMain = () => {
  const { act, data } = useBackend<CommunicationsConsoleData>();
  const {
    alertLevel = '',
    alertLevelTick = 0,
    callShuttleReasonMinLength,
    canBuyShuttles = 0,
    canMakeAnnouncement,
    canMessageAssociates,
    canRecallShuttles,
    canRequestNuke,
    canSendToSectors,
    canSetAlertLevel,
    canToggleEmergencyAccess,
    emagged,
    emergencyAccess,
    importantActionReady,
    sectors = [],
    shuttleCalled,
    shuttleCalledPreviously,
    shuttleCanEvacOrFailReason,
    shuttleLastCalled,
    shuttleRecallable,
  } = data;

  const [callingShuttle, setCallingShuttle] = useState(false);
  const [messagingAssociates, setMessagingAssociates] = useState(false);
  const [messagingSector, setMessagingSector] = useState<string | null>(null);
  const [requestingNukeCodes, setRequestingNukeCodes] = useState(false);
  const [alertLevelConfirm, setAlertLevelConfirm] =
    useState<AlertLevelConfirm>(null);

  return (
    <Box>
      <Section title="Emergency Shuttle">
        {(shuttleCalled && (
          <Button.Confirm
            icon="space-shuttle"
            color="bad"
            disabled={!canRecallShuttles || !shuttleRecallable}
            tooltip={
              canRecallShuttles
                ? !shuttleRecallable
                  ? "It's too late for the emergency shuttle to be recalled."
                  : undefined
                : 'You do not have permission to recall the emergency shuttle.'
            }
            tooltipPosition="bottom-end"
            onClick={() => act('recallShuttle')}
          >
            Recall Emergency Shuttle
          </Button.Confirm>
        )) || (
          <Button
            icon="space-shuttle"
            disabled={shuttleCanEvacOrFailReason !== 1}
            tooltip={
              typeof shuttleCanEvacOrFailReason === 'string'
                ? shuttleCanEvacOrFailReason
                : undefined
            }
            tooltipPosition="bottom-end"
            onClick={() => setCallingShuttle(true)}
          >
            Call Emergency Shuttle
          </Button>
        )}
        {!!shuttleCalledPreviously &&
          ((typeof shuttleLastCalled === 'string' && shuttleLastCalled && (
            <Box>
              Most recent shuttle call/recall traced to:{' '}
              <b>{shuttleLastCalled}</b>
            </Box>
          )) || <Box>Unable to trace most recent shuttle/recall signal.</Box>)}
      </Section>

      {!!canSetAlertLevel && (
        <Section title="Alert Level">
          <Flex justify="space-between">
            <Flex.Item>
              <Box>
                Currently on <b>{capitalize(alertLevel)}</b> Alert
              </Box>
            </Flex.Item>

            <Flex.Item>
              <AlertButton
                alertLevel="green"
                onRequestConfirm={setAlertLevelConfirm}
              />

              <AlertButton
                alertLevel="blue"
                onRequestConfirm={setAlertLevelConfirm}
              />
            </Flex.Item>
          </Flex>
        </Section>
      )}

      <Section title="Functions">
        <Flex direction="column">
          {!!canMakeAnnouncement && (
            <Button
              icon="bullhorn"
              onClick={() => act('makePriorityAnnouncement')}
            >
              Make Priority Announcement
            </Button>
          )}

          {!!canToggleEmergencyAccess && (
            <Button.Confirm
              icon="id-card-o"
              color={emergencyAccess ? 'bad' : undefined}
              onClick={() => act('toggleEmergencyAccess')}
            >
              {`${emergencyAccess ? 'Disable' : 'Enable'} Emergency Maintenance Access`}
            </Button.Confirm>
          )}

          <Button
            icon="desktop"
            onClick={() => act('setState', { state: STATE_CHANGING_STATUS })}
          >
            Set Status Display
          </Button>

          <Button
            icon="envelope-o"
            onClick={() => act('setState', { state: STATE_MESSAGES })}
          >
            Message List
          </Button>

          {Boolean(canBuyShuttles) && (
            <Button
              icon="shopping-cart"
              disabled={canBuyShuttles !== 1}
              tooltip={
                typeof canBuyShuttles === 'string' ? canBuyShuttles : undefined
              }
              tooltipPosition="right"
              onClick={() => act('setState', { state: STATE_BUYING_SHUTTLE })}
            >
              Purchase Shuttle
            </Button>
          )}

          {!!canMessageAssociates && (
            <Button
              icon="comment-o"
              disabled={!importantActionReady}
              onClick={() => setMessagingAssociates(true)}
            >
              {`Send message to ${emagged ? '[UNKNOWN]' : 'CentCom'}`}
            </Button>
          )}

          {!!canRequestNuke && (
            <Button
              icon="radiation"
              disabled={!importantActionReady}
              onClick={() => setRequestingNukeCodes(true)}
            >
              Request Nuclear Authentication Codes
            </Button>
          )}

          {!!emagged && (
            <Button icon="undo" onClick={() => act('restoreBackupRoutingData')}>
              Restore Backup Routing Data
            </Button>
          )}
        </Flex>
      </Section>

      {!!canMessageAssociates && messagingAssociates && (
        <MessageModal
          label={`Message to transmit to ${emagged ? '[ABNORMAL ROUTING COORDINATES]' : 'CentCom'} via quantum entanglement`}
          notice="Please be aware that this process is very expensive, and abuse will lead to...termination. Transmission does not guarantee a response."
          icon="bullhorn"
          buttonText="Send"
          onBack={() => setMessagingAssociates(false)}
          onSubmit={(message) => {
            setMessagingAssociates(false);
            act('messageAssociates', {
              message,
            });
          }}
        />
      )}

      {!!canRequestNuke && requestingNukeCodes && (
        <MessageModal
          label="Reason for requesting nuclear self-destruct codes"
          notice="Misuse of the nuclear request system will not be tolerated under any circumstances. Transmission does not guarantee a response."
          icon="bomb"
          buttonText="Request Codes"
          onBack={() => setRequestingNukeCodes(false)}
          onSubmit={(reason) => {
            setRequestingNukeCodes(false);
            act('requestNukeCodes', {
              reason,
            });
          }}
        />
      )}

      {!!callingShuttle && (
        <MessageModal
          label="Nature of emergency"
          icon="space-shuttle"
          buttonText="Call Shuttle"
          minLength={callShuttleReasonMinLength}
          onBack={() => setCallingShuttle(false)}
          onSubmit={(reason) => {
            setCallingShuttle(false);
            act('callShuttle', {
              reason,
            });
          }}
        />
      )}

      {!!canSetAlertLevel &&
        alertLevelConfirm !== null &&
        alertLevelConfirm.tick === alertLevelTick && (
          <Modal>
            <Flex direction="column" textAlign="center" width="300px">
              <Flex.Item fontSize="16px" mb={2}>
                Swipe ID to confirm change
              </Flex.Item>

              <Flex.Item mr={2} mb={1}>
                <Button
                  icon="id-card-o"
                  color="good"
                  fontSize="16px"
                  onClick={() =>
                    act('changeSecurityLevel', {
                      newSecurityLevel: alertLevelConfirm.level,
                    })
                  }
                >
                  Swipe ID
                </Button>

                <Button
                  icon="times"
                  color="bad"
                  fontSize="16px"
                  onClick={() => setAlertLevelConfirm(null)}
                >
                  Cancel
                </Button>
              </Flex.Item>
            </Flex>
          </Modal>
        )}

      {!!canSendToSectors && sectors.length > 0 && (
        <Section title="Allied Sectors">
          <Flex direction="column">
            {sectors.map((sectorName) => (
              <Flex.Item key={sectorName}>
                <Button
                  disabled={!importantActionReady}
                  onClick={() => setMessagingSector(sectorName)}
                >
                  {`Send a message to station in ${sectorName} sector`}
                </Button>
              </Flex.Item>
            ))}

            {sectors.length > 2 && (
              <Flex.Item>
                <Button
                  disabled={!importantActionReady}
                  onClick={() => setMessagingSector('all')}
                >
                  Send a message to all allied stations
                </Button>
              </Flex.Item>
            )}
          </Flex>
        </Section>
      )}

      {!!canSendToSectors && sectors.length > 0 && !!messagingSector && (
        <MessageModal
          label="Message to send to allied station"
          notice="Please be aware that this process is very expensive, and abuse will lead to...termination."
          icon="bullhorn"
          buttonText="Send"
          onBack={() => setMessagingSector(null)}
          onSubmit={(message) => {
            act('sendToOtherSector', {
              destination: messagingSector,
              message,
            });
            setMessagingSector(null);
          }}
        />
      )}
    </Box>
  );
};

const PageMessages = () => {
  const { act, data } = useBackend<CommunicationsConsoleData>();
  const messages = data.messages || [];

  const messageElements = messages.map((message, messageIndex) => {
    const possibleAnswers = message.possibleAnswers || [];
    const textHtml = {
      __html: sanitizeText(message.content || ''),
    };

    return (
      <Section
        title={message.title}
        key={`${messageIndex}-${message.title}`}
        buttons={
          <Button.Confirm
            icon="trash"
            color="red"
            onClick={() =>
              act('deleteMessage', {
                message: messageIndex + 1,
              })
            }
          >
            Delete
          </Button.Confirm>
        }
      >
        {/* eslint-disable-next-line react/no-danger */}
        <Box dangerouslySetInnerHTML={textHtml} />

        {possibleAnswers.length > 0 && (
          <Box mt={1}>
            {possibleAnswers.map((answer, answerIndex) => (
              <Button
                color={
                  message.answered === answerIndex + 1 ? 'good' : undefined
                }
                key={answerIndex}
                onClick={
                  message.answered
                    ? undefined
                    : () =>
                        act('answerMessage', {
                          message: messageIndex + 1,
                          answer: answerIndex + 1,
                        })
                }
              >
                {answer}
              </Button>
            ))}
          </Box>
        )}
      </Section>
    );
  });

  return (
    <>
      <Section>
        <Button
          icon="chevron-left"
          onClick={() => act('setState', { state: STATE_MAIN })}
        >
          Back
        </Button>
      </Section>
      {messageElements.reverse()}
    </>
  );
};

export const CommunicationsConsole = () => {
  const { act, data } = useBackend<CommunicationsConsoleData>();
  const {
    authenticated,
    authorizeName,
    canLogOut,
    emagged,
    hasConnection,
    page,
  } = data;

  return (
    <Window width={400} height={650} theme={emagged ? 'syndicate' : undefined}>
      {!hasConnection && <NoConnectionModal />}
      <Window.Content scrollable>
        {(canLogOut || !authenticated) && (
          <Section title="Authentication">
            <Button
              icon={authenticated ? 'sign-out-alt' : 'sign-in-alt'}
              color={authenticated ? 'bad' : 'good'}
              onClick={() => act('toggleAuthentication')}
            >
              {authenticated
                ? `Log Out${authorizeName ? ` (${authorizeName})` : ''}`
                : 'Log In'}
            </Button>
          </Section>
        )}

        {!!authenticated &&
          ((page === STATE_BUYING_SHUTTLE && <PageBuyingShuttle />) ||
            (page === STATE_CHANGING_STATUS && <PageChangingStatus />) ||
            (page === STATE_MAIN && <PageMain />) ||
            (page === STATE_MESSAGES && <PageMessages />) || (
              <Box>Page not implemented: {page}</Box>
            ))}
      </Window.Content>
    </Window>
  );
};
