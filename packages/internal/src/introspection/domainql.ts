import { decodeName, encodeName } from '../../../../src/domainql';
import type { IntrospectionQuery } from 'graphql';

// Leave descriptions and other string data intact.
export function mapNames(data: IntrospectionQuery, encode = false): IntrospectionQuery {
  const convert = encode ? encodeName : decodeName;
  function walk(value: any): any {
    if (Array.isArray(value)) return value.map(walk);
    if (!value || typeof value !== 'object') return value;
    const out: any = {};
    for (const key of Object.keys(value))
      out[key] =
        key === 'name' && typeof value[key] === 'string' ? convert(value[key]) : walk(value[key]);
    return out;
  }
  return walk(data);
}
