import { describe, expect, it } from 'vitest';
import { latestCatchRowToEntry, sortLatestCatches } from './latest-catches';
describe('latest catches',()=>{it('maps and sorts newest first',()=>{const a=latestCatchRowToEntry({id:'1',user_id:'u1',display_name:' Alberto ',avatar_path:null,species:'Lubina',weight_kg:2,length_cm:50,photo_path:'u1/1.jpg',caught_at:'2026-12-26',created_at:'2026-12-26T10:00:00Z'});const b={...a,id:'2',createdAt:'2026-12-26T12:00:00Z'};expect(a.displayName).toBe('Alberto');expect(sortLatestCatches([a,b]).map(x=>x.id)).toEqual(['2','1']);});});
