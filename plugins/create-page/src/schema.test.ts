import { summary, toTables, toValue, typeName } from './schema';

describe('schema', () => {
  it('names types', () => {
    expect(typeName({ type: 'array', items: { type: 'string' } })).toBe('string[]');
    expect(typeName({ enum: ['a', 'b'] })).toBe('"a" | "b"');
    expect(typeName({ anyOf: [{ type: 'string' }, { type: 'number' }] })).toBe('string | number');
    expect(typeName({ anyOf: [{ not: {} }, { type: 'string' }] })).toBe('string');
    expect(typeName({})).toBe('any');
  });

  it('flattens nested objects', () => {
    const [fields] = toTables({
      required: ['a'],
      properties: { a: { type: 'object', properties: { b: { type: 'string', description: 'B' } } }, c: { type: 'number' } },
    });
    expect(fields.map(f => [f.name, f.depth, f.required])).toEqual([['a', 0, true], ['b', 1, false], ['c', 0, false]]);
  });

  it('makes a table per variant and stops at recursion', () => {
    const variant = (name: string) => ({ properties: { [name]: { type: 'string' } } });
    expect(toTables({ anyOf: [variant('a'), variant('b')] })).toHaveLength(2);
    expect(toTables({ type: 'string' })).toEqual([]);
    expect(toTables(undefined)).toEqual([]);
    const loop: any = { properties: {} };
    loop.properties.self = loop;
    expect(toTables(loop)[0]).toHaveLength(4);
  });

  it('knows optional arguments', () => {
    expect(toValue({ anyOf: [{ not: {} }, { type: 'string' }] }, '1').required).toBe(false);
    expect(toValue({ type: 'string' }, '1').required).toBe(true);
  });

  it('takes the first paragraph as a summary', () => {
    expect(summary('Uses `a` and [docs](https://x.y).\n\nMore')).toBe('Uses a and docs.');
    expect(summary(undefined)).toBeUndefined();
  });
});
