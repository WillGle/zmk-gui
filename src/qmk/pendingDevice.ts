import type { HidDeviceLike, ViaClient } from "./viaClient";

// One-shot handoff of an already-connected VIA/Vial device from the
// landing-page detection probe to the QMK editor page (same SPA session).
interface PendingQmkConnection {
  client: ViaClient;
  device: HidDeviceLike;
}

let pending: PendingQmkConnection | null = null;

export const stashPendingQmkConnection = (connection: PendingQmkConnection) => {
  pending = connection;
};

export const takePendingQmkConnection = (): PendingQmkConnection | null => {
  const connection = pending;
  pending = null;
  return connection;
};
