import { describe, expect, it } from 'vitest';
import { DEFAULT_CATCH_FILTERS, filterAndSortCatches } from './catch-filters';
import type { CatchLog } from '../types/fishing';
const base:CatchLog={id:'1',spotId:'s1',author:'A',species:'Lubina',weightKg:1,baitOrLure:'Minnow',caughtAt:'2026-01-02',createdAt:'2026-01-02T10:00:00Z',conditions:{tideState:'rising',waveHeight:1,wavePeriod:8,windSpeed:5,windDirection:90,pressure:1015}};
describe('filterAndSortCatches',()=>{
 it('filters and sorts by weight',()=>{
  const items=[base,{...base,id:'2',species:'Sargo',weightKg:2,caughtAt:'2026-02-01'}];
  expect(filterAndSortCatches(items,{...DEFAULT_CATCH_FILTERS,species:'lubina'})).toHaveLength(1);
  expect(filterAndSortCatches(items,{...DEFAULT_CATCH_FILTERS,sort:'weight-desc'})[0].id).toBe('2');
  expect(filterAndSortCatches(items,{...DEFAULT_CATCH_FILTERS,from:'2026-01-15'})[0].id).toBe('2');
  expect(filterAndSortCatches(items,{...DEFAULT_CATCH_FILTERS,query:'sargo'})).toHaveLength(1);
 });
});
