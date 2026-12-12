export type Field = { name: string; type: string; required: boolean; description?: string; depth: number };
type Schema = any;

const isNothing = (s: Schema) => Boolean(s?.not) && Object.keys(s.not).length === 0;
const optionsOf = (s: Schema): Schema[] => (s?.anyOf ?? s?.oneOf ?? []).filter((o: Schema) => !isNothing(o));
/** An optional argument is described as "nothing or this". */
const unwrap = (s: Schema): Schema => {
  const options = optionsOf(s);
  return options.length === 1 ? { ...options[0], description: s.description ?? options[0].description } : s;
};

export const typeName = (schema: Schema): string => {
  const s = unwrap(schema);
  if (!s || s === true) return 'any';
  if (s.const !== undefined) return JSON.stringify(s.const);
  if (Array.isArray(s.enum)) return s.enum.map((v: unknown) => JSON.stringify(v)).join(' | ');
  if (optionsOf(s).length > 0) return [...new Set(optionsOf(s).map(typeName))].join(' | ');
  if (s.type === 'array') return s.items ? `${typeName(s.items)}[]` : 'array';
  if (Array.isArray(s.type)) return s.type.join(' | ');
  return s.type ?? 'any';
};

const MAX_DEPTH = 3;
const propertiesOf = (schema: Schema, depth: number): Field[] => {
  const s = unwrap(schema);
  if (depth > MAX_DEPTH || !s) return [];
  if (s.type === 'array') return propertiesOf(s.items, depth);
  return Object.entries<Schema>(s.properties ?? {}).flatMap(([name, value]) => [
    {
      name,
      type: typeName(value),
      required: Array.isArray(s.required) && s.required.includes(name),
      description: unwrap(value)?.description,
      depth,
    },
    ...propertiesOf(value, depth + 1),
  ]);
};

/** One table per variant: an object with several shapes gets several tables. */
export const toTables = (schema: Schema): Field[][] => {
  const variants = optionsOf(schema);
  const tables = variants.length > 1 ? variants.map(v => propertiesOf(v, 0)) : [propertiesOf(schema, 0)];
  return tables.filter(t => t.length > 0);
};

/** A value described by its type and meaning, without its properties. */
export const toValue = (schema: Schema, name: string): Field => ({
  name,
  type: typeName(schema),
  required: !(schema?.anyOf ?? []).some(isNothing),
  description: unwrap(schema)?.description,
  depth: 0,
});

/** The first paragraph of a Markdown text, without the markup. */
export const summary = (text?: string) =>
  text
    ?.trim()
    .split(/\n\s*\n|\n#/)[0]
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#*`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
