// 單元測試用的替身：虛擬模組只有 Vite 認得，esbuild 打包時指向這裡。
import type { TcmRx } from '../../site/src/ui/tcm-rx';

export const PRIVATE_RX: TcmRx[] = [];
