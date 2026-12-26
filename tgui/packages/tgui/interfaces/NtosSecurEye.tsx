import { Button, ByondUi, Stack } from 'tgui-core/components';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';
import {
  Camera,
  CameraConsoleContent,
  prevNextCamera,
  selectCameras,
} from './CameraConsole';

type NtosSecurEyeData = {
  PC_device_theme?: string;
  mapRef?: string;
  network?: string[];
  activeCamera?: Camera | null;
  cameras?: Camera[];
};

export const NtosSecurEye = () => {
  const { act, data } = useBackend<NtosSecurEyeData>();
  const { PC_device_theme, mapRef, activeCamera } = data;
  const cameras = selectCameras(data.cameras);
  const [prevCameraName, nextCameraName] = prevNextCamera(
    cameras,
    activeCamera,
  );

  return (
    <NtosWindow width={800} height={600} theme={PC_device_theme}>
      <NtosWindow.Content>
        <Stack fill>
          <Stack.Item width="220px">
            <CameraConsoleContent />
          </Stack.Item>
          <Stack.Item grow>
            <Stack vertical fill>
              <Stack.Item>
                <Stack align="center">
                  <Stack.Item grow>
                    <b>Camera: </b>
                    {activeCamera?.name || '—'}
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      icon="chevron-left"
                      disabled={!prevCameraName}
                      onClick={() =>
                        prevCameraName &&
                        act('switch_camera', {
                          name: prevCameraName,
                        })
                      }
                    />
                    <Button
                      icon="chevron-right"
                      disabled={!nextCameraName}
                      onClick={() =>
                        nextCameraName &&
                        act('switch_camera', {
                          name: nextCameraName,
                        })
                      }
                    />
                  </Stack.Item>
                </Stack>
              </Stack.Item>
              <Stack.Item grow>
                <ByondUi
                  height="100%"
                  width="100%"
                  params={{
                    id: mapRef,
                    type: 'map',
                  }}
                />
              </Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
