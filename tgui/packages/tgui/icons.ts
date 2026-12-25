import { fetchRetry } from 'tgui-core/http';

import { resolveAsset } from './assets';
import { logger } from './logging';

let iconRefMapAttempted = false;

export function loadIconRefMap() {
  if (iconRefMapAttempted || Object.keys(Byond.iconRefMap).length > 0) {
    return;
  }
  const url = resolveAsset('icon_ref_map.json');
  if (!url || url === 'icon_ref_map.json') {
    return;
  }
  iconRefMapAttempted = true;
  fetchRetry(url)
    .then((res) => res.json())
    .then((data) => (Byond.iconRefMap = data))
    .catch((error) => logger.log(error));
}
