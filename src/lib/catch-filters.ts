import type { CatchLog } from '../types/fishing';
export type CatchSort = 'date-desc'|'date-asc'|'weight-desc'|'weight-asc'|'length-desc'|'length-asc'|'species-asc'|'species-desc';
export interface CatchFilters { query: string; species: string; spotId: string; lure: string; from: string; to: string; sort: CatchSort; }
export const DEFAULT_CATCH_FILTERS: CatchFilters = { query:'', species:'', spotId:'', lure:'', from:'', to:'', sort:'date-desc' };
const norm=(s:string)=>s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function filterAndSortCatches(catches:CatchLog[],f:CatchFilters,spotNames?:Map<string,string>):CatchLog[]{
 const q=norm(f.query||''); const filtered=catches.filter(c=>(!q||[c.species,c.baitOrLure||'',spotNames?.get(c.spotId)||''].some(x=>norm(x).includes(q)))&&(!f.species||norm(c.species)===norm(f.species))&&(!f.spotId||c.spotId===f.spotId)&&(!f.lure||norm(c.baitOrLure||'')===norm(f.lure))&&(!f.from||c.caughtAt.slice(0,10)>=f.from)&&(!f.to||c.caughtAt.slice(0,10)<=f.to));
 const dir=f.sort.endsWith('-asc')?1:-1;
 return [...filtered].sort((a,b)=>{
  if(f.sort.startsWith('weight'))return ((a.weightKg??-1)-(b.weightKg??-1))*dir;
  if(f.sort.startsWith('length'))return ((a.lengthCm??-1)-(b.lengthCm??-1))*dir;
  if(f.sort.startsWith('species'))return a.species.localeCompare(b.species,'es')*dir;
  return a.caughtAt.localeCompare(b.caughtAt)*dir;
 });
}
