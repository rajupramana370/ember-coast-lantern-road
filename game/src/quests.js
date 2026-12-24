// The lantern quest chain: carry a lit lantern from landmark to landmark
// all the way around the coast road, then bring the last one home.

import { landmarkById } from './world-data.js';

export const QUEST_CHAIN = [
  { to: 'pier',        title: 'First Light',
    text: 'Carry the harbour lantern to Ember Pier',
    done: 'The pier lantern is lit. Boats will find their way home.' },
  { to: 'lighthouse',  title: 'The Long Coast Road',
    text: 'Take the coast road north to Ember Lighthouse',
    done: 'The lighthouse keeper waves from the gallery.' },
  { to: 'temple',      title: 'A Bell Above the River',
    text: 'Cross the hills to the Hill Temple',
    done: 'The temple bell answers with one soft note.' },
  { to: 'observatory', title: 'Stars Over the Pines',
    text: 'Follow the road east to the Observatory',
    done: 'Cosmo charts your lantern as a new, low star.' },
  { to: 'windmill',    title: 'Flour and Golden Hour',
    text: 'Ride south through the fields to the Windmill',
    done: 'Bram hangs your lantern by the mill door.' },
  { to: 'market',      title: 'The Lantern Road Home',
    text: 'Bring the last lantern home to Harbour Market',
    done: 'Every lantern on the coast is burning. The road is yours.' },
];

export function createQuestState() {
  return { index: 0, finished: false, toast: '', toastTime: 0 };
}

export function currentQuest(state) {
  return state.finished ? null : QUEST_CHAIN[state.index];
}

export function questTarget(state) {
  const q = currentQuest(state);
  return q ? landmarkById(q.to) : null;
}

export function questDistanceMeters(state, player) {
  const target = questTarget(state);
  if (!target) return 0;
  return Math.round(Math.hypot(target.x - player.x, target.y - player.y) / 4);
}

// Returns 'advanced', 'finished' or null when the player reaches a target.
export function updateQuest(state, player, dt) {
  if (state.toastTime > 0) state.toastTime -= dt;
  const target = questTarget(state);
  if (!target) return null;
  if (Math.hypot(target.x - player.x, target.y - player.y) > 105) return null;
  const quest = currentQuest(state);
  state.toast = quest.done;
  state.toastTime = 5.2;
  state.index += 1;
  if (state.index >= QUEST_CHAIN.length) {
    state.finished = true;
    return 'finished';
  }
  return 'advanced';
}
