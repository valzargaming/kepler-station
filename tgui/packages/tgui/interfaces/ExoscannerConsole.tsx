import {
  BlockQuote,
  Box,
  Button,
  Icon,
  LabeledList,
  Modal,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import { formatTime } from 'tgui-core/format';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SiteData = {
  name: string;
  ref: string;
  description: string;
  coordinates?: string;
  distance: number;
  band_info?: Record<string, number | string> | never[] | null;
  revealed: BooleanLike;
  point_scan_complete?: BooleanLike;
  deep_scan_complete?: BooleanLike;
};

type ExoscannerConsoleData = {
  scan_in_progress: BooleanLike;
  scan_power: number;
  current_scan_power?: number;
  scan_time?: number;
  scan_description?: string;
  possible_sites?: SiteData[] | null;
  wide_scan_eta?: number;
  selected_site?: BooleanLike | string | null;
  failed: BooleanLike;
  scan_conditions?: string[] | null;
  site_data?: SiteData | null;
  point_scan_eta?: number;
  deep_scan_eta?: number;
  point_scan_complete?: BooleanLike;
  deep_scan_complete?: BooleanLike;
  // ui_static_data
  all_bands?: Record<string, number | string> | never[] | null;
};

const ScanFailedModal = () => {
  const { act } = useBackend<ExoscannerConsoleData>();

  return (
    <Modal>
      <Stack vertical>
        <Stack.Item>
          <Box color="bad">SCAN FAILURE!</Box>
        </Stack.Item>
        <Stack.Item>
          <Button onClick={() => act('confirm_fail')}>Confirm</Button>
        </Stack.Item>
      </Stack>
    </Modal>
  );
};

const ScanSelectionSection = () => {
  const { act, data } = useBackend<ExoscannerConsoleData>();
  const { scan_power, point_scan_eta = 0, deep_scan_eta = 0, site_data } = data;

  if (!site_data) {
    return null;
  }

  const pointScanComplete = Boolean(
    site_data.point_scan_complete ?? data.point_scan_complete,
  );
  const deepScanComplete = Boolean(
    site_data.deep_scan_complete ?? data.deep_scan_complete,
  );
  const bandInfo =
    site_data.band_info && !Array.isArray(site_data.band_info)
      ? site_data.band_info
      : {};

  const pointCost = scan_power > 0 ? formatTime(point_scan_eta, 'short') : '∞';
  const deepCost = scan_power > 0 ? formatTime(deep_scan_eta, 'short') : '∞';
  const scanAvailable = !pointScanComplete || !deepScanComplete;

  return (
    <Stack vertical fill>
      <Stack.Item grow>
        <Section
          fill
          title="Site Data"
          buttons={
            <Button onClick={() => act('select_site', { site_ref: null })}>
              Back
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Name">{site_data.name}</LabeledList.Item>
            <LabeledList.Item label="Description">
              {site_data.revealed ? site_data.description : 'No Data'}
            </LabeledList.Item>
            <LabeledList.Item label="Distance">
              {site_data.distance}
            </LabeledList.Item>
            <LabeledList.Divider />
            <LabeledList.Item label="Spectrography Data" />
            <LabeledList.Divider />
            {Object.keys(bandInfo).map((band) => (
              <LabeledList.Item key={band} label={band}>
                {bandInfo[band]}
              </LabeledList.Item>
            ))}
          </LabeledList>
        </Section>
      </Stack.Item>
      {scanAvailable && (
        <Stack.Item>
          <Section fill title="Scans">
            {!pointScanComplete && (
              <Section title="Point Scan">
                <BlockQuote>
                  Point scan performs rudimentary scan of the site, revealing
                  its general characteristics.
                </BlockQuote>
                <Box>
                  <Button
                    disabled={scan_power <= 0}
                    onClick={() => act('start_point_scan')}
                  >
                    Scan
                  </Button>
                  <Box inline pl={3}>
                    Estimated Time: {pointCost}.
                  </Box>
                </Box>
              </Section>
            )}
            {!deepScanComplete && (
              <Section title="Deep Scan">
                <BlockQuote>
                  Deep scan performs full scan of the site, revealing all
                  details.
                </BlockQuote>
                <Box>
                  <Button
                    disabled={scan_power <= 0}
                    onClick={() => act('start_deep_scan')}
                  >
                    Scan
                  </Button>
                  <Box inline pl={3}>
                    Estimated Time: {deepCost}.
                  </Box>
                </Box>
              </Section>
            )}
          </Section>
        </Stack.Item>
      )}
    </Stack>
  );
};

const ScanInProgressModal = () => {
  const { act, data } = useBackend<ExoscannerConsoleData>();
  const {
    scan_time = 0,
    current_scan_power,
    scan_power,
    scan_description = '',
  } = data;

  return (
    <Modal ml={1}>
      <NoticeBox>Scan in Progress!</NoticeBox>
      <Box color="danger" />
      <LabeledList>
        <LabeledList.Item label="Scan summary">
          {scan_description}
        </LabeledList.Item>
        <LabeledList.Item label="Time left">
          {formatTime(scan_time)}
        </LabeledList.Item>
        <LabeledList.Item label="Scanning array power">
          {current_scan_power ?? scan_power}
        </LabeledList.Item>
        <LabeledList.Item label="Emergency Stop">
          <Button.Confirm
            color="red"
            icon="times"
            onClick={() => act('stop_scan')}
          >
            STOP SCAN
          </Button.Confirm>
        </LabeledList.Item>
      </LabeledList>
    </Modal>
  );
};

export const ExoscannerConsole = () => {
  const { act, data } = useBackend<ExoscannerConsoleData>();
  const {
    scan_in_progress,
    scan_power = 0,
    wide_scan_eta = 0,
    selected_site,
    failed,
  } = data;
  const possibleSites = data.possible_sites ?? [];
  const scanConditions = data.scan_conditions ?? [];
  const canStartWideScan = scan_power > 0;

  return (
    <Window>
      {!!scan_in_progress && <ScanInProgressModal />}
      {!!failed && <ScanFailedModal />}
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <Section fill title="Available array power">
              <Stack>
                <Stack.Item grow>
                  {scan_power > 0 ? (
                    <>
                      <Box pr={1} inline fontSize={2}>
                        {scan_power}
                      </Box>
                      <Icon name="satellite-dish" size={3} />
                    </>
                  ) : (
                    'No properly configured scanner arrays detected.'
                  )}
                </Stack.Item>
              </Stack>
              <Section title="Special Scan Conditions">
                {scanConditions.map((condition) => (
                  <NoticeBox key={condition}>{condition}</NoticeBox>
                ))}
              </Section>
            </Section>
          </Stack.Item>
          {selected_site ? (
            <Stack.Item grow>
              <ScanSelectionSection />
            </Stack.Item>
          ) : (
            <>
              <Stack.Item>
                <Section fill title="Configure Wide Scan">
                  <Stack>
                    <Stack.Item>
                      <BlockQuote>
                        Broad spectrum scan looking for anything not matching
                        known star charts.
                      </BlockQuote>
                    </Stack.Item>
                    <Stack.Item>
                      Cost estimate:{' '}
                      {scan_power > 0
                        ? formatTime(wide_scan_eta, 'short')
                        : '∞ minutes'}
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        mt={2}
                        disabled={!canStartWideScan}
                        onClick={() => act('start_wide_scan')}
                      >
                        Scan
                      </Button>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>
              <Stack.Item grow>
                <Section
                  fill
                  title="Configure Targeted Scans"
                  scrollable
                  buttons={
                    <Button
                      onClick={() => act('open_experiments')}
                      icon="tasks"
                    >
                      View Experiments
                    </Button>
                  }
                >
                  <Stack vertical>
                    {possibleSites.map((site) => (
                      <Stack.Item key={site.ref}>
                        <Button
                          onClick={() =>
                            act('select_site', { site_ref: site.ref })
                          }
                        >
                          {site.name}
                        </Button>
                      </Stack.Item>
                    ))}
                  </Stack>
                </Section>
              </Stack.Item>
            </>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
