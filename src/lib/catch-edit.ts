import type { CatchLog } from '../types/fishing';

export function mergeCatchEdit(original: CatchLog, changes: Partial<CatchLog>): CatchLog {
  return {
    ...original,
    ...changes,
    id: original.id,
    createdAt: original.createdAt,
  };
}
