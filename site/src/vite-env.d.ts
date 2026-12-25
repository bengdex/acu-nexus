/// <reference types="vite/client" />

declare module 'virtual:private-rx' {
  import type { TcmRx } from './ui/tcm-rx';
  export const PRIVATE_RX: TcmRx[];
}
