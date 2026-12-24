import * as Device from 'expo-device';

const LOW_MEMORY_BYTES = 3 * 1024 * 1024 * 1024;

export function isLowMemoryDevice(): boolean {
  const total = Device.totalMemory;
  return typeof total === 'number' && total > 0 && total < LOW_MEMORY_BYTES;
}
