import { describe, expect, it } from 'vitest';
import { scaledDimensions } from './image-compression';
describe('scaledDimensions',()=>{it('limits longest side keeping ratio',()=>{expect(scaledDimensions(4000,3000)).toEqual({width:1600,height:1200});expect(scaledDimensions(800,600)).toEqual({width:800,height:600});});});
