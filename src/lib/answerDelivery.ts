import type { PublicRoomState } from '../shared/types';

/** An answer this phone has sent, kept until the game says that it has it. */
export interface SentAnswer {
  kind: 'bluff' | 'answer';
  /** The question it answers. The server refuses it for any other question. */
  promptId: string;
  payload: Record<string, unknown>;
}

export type DeliveryStatus = 'sending' | 'received' | 'missed';

/**
 * What became of an answer, going by what the game says and not by the tap: a tap on a phone
 * whose connection has dropped goes nowhere.
 */
export function deliveryStatus(
  sent: Pick<SentAnswer, 'kind' | 'promptId'>,
  room: Pick<PublicRoomState, 'phase' | 'currentPrompt' | 'received'>
): DeliveryStatus {
  if (room.phase === 'LOBBY' || room.currentPrompt?.id !== sent.promptId) return 'missed';
  if (room.received?.[sent.kind]) return 'received';
  return room.phase === (sent.kind === 'bluff' ? 'BLUFF_WRITE' : 'QUESTION_ACTIVE') ? 'sending' : 'missed';
}
