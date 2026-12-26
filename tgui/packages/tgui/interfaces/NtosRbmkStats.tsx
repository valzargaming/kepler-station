import { Button } from 'tgui-core/components';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';
import { RbmkStatsContent } from './RbmkStats';

export const NtosRbmkStats = () => {
  const { act } = useBackend();

  return (
    <NtosWindow width={500} height={540}>
      <NtosWindow.Content scrollable>
        <RbmkStatsContent
          buttons={
            <Button icon="search" onClick={() => act('swap_reactor')}>
              Change Reactor
            </Button>
          }
        />
      </NtosWindow.Content>
    </NtosWindow>
  );
};
