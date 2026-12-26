/**
 * @file
 * @copyright 2020 Aleksej Komarov
 * @license MIT
 */

import { selectSettings } from '../settings/selectors';
import { AudioPlayer } from './player';

export const audioMiddleware = (store) => {
  const player = new AudioPlayer();
  player.onPlay(() => {
    store.dispatch({ type: 'audio/playing' });
  });
  player.onStop(() => {
    store.dispatch({ type: 'audio/stopped' });
  });
  return (next) => (action) => {
    const { type, payload } = action;
    if (type === 'audio/playMusic') {
      const { url, ...options } = payload;
      player.play(url, options);
      return next(action);
    }
    if (type === 'audio/syncMusic') {
      player.sync(payload);
      return next(action);
    }
    if (type === 'audio/stopMusic') {
      player.stop();
      return next(action);
    }
    if (type === 'settings/update' || type === 'settings/load') {
      const result = next(action);
      const payloadVolume = payload?.adminMusicVolume;
      const volume =
        typeof payloadVolume === 'number'
          ? payloadVolume
          : type === 'settings/load'
            ? selectSettings(store.getState())?.adminMusicVolume
            : undefined;
      if (typeof volume === 'number') {
        player.setVolume(volume);
        Byond.sendMessage('audio/setAdminMusicVolume', { volume });
      }
      return result;
    }
    return next(action);
  };
};
