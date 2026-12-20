import { Kind, parse } from '@0no-co/graphql.web';

// Translate only name tokens. graphql.web accepts ASCII identifiers; keep
// string values, comments and numeric exponents intact.
const start =
  'A-Za-z_ᄀ-하-ᅵᆨ-ᇂ가-힣々〇ぁ-ゖゝ-ゟァ-ヺー-ヿㇰ-ㇿ㐀-䶿一-鿿𠀀-𪛟𪜀-𫠝𫠠-𬺭𬺰-𮯠𮯰-𮹝𰀀-𱍊𱍐-𳑹';
export const name = new RegExp(`[${start}][${start}0-9０-９\\u3099\\u309a]*`, 'u');
const literal = /#[^\r\n]*|"""(?:\\"""|(?!""")[\s\S])*"""|"(?:\\.|[^"\\\r\n])*"/;
const number = /-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/;
const tokens = new RegExp([literal.source, number.source, name.source, '.'].join('|'), 'gu');
const extended = /[^\x00-\x7f]/;

// Use the same reversible spelling across independently parsed SDL and operations.
const prefix = 'DQLx_';
export function encodeName(value: string) {
  if (!extended.test(value) && value.indexOf(prefix) !== 0 && value.indexOf('__' + prefix) !== 0)
    return value;
  const units: string[] = [];
  for (let i = 0; i < value.length; i++) units.push(value.charCodeAt(i).toString(16));
  return (value.slice(0, 2) === '__' ? '__' : '') + prefix + units.join('_');
}

export function decodeName(value: string) {
  const encoded = value.slice(0, 2) === '__' ? value.slice(2) : value;
  if (encoded.indexOf(prefix) !== 0) return value;
  const decoded = encoded
    .slice(prefix.length)
    .split('_')
    .map((unit) => String.fromCharCode(parseInt(unit, 16)))
    .join('');
  return encodeName(decoded) === value ? decoded : value;
}

export function encodeSource(
  input: string,
  onChange?: (at: number, before: number, after: number) => void
) {
  if (!extended.test(input) && input.indexOf(prefix) < 0) return input;
  let numericEnd = -1;
  const source = input.replace(tokens, (value: string, index: number) => {
    if (value[0] === '"' || value[0] === '#') return value;
    if (number.test(value[0]) || value[0] === '-') {
      numericEnd = index + value.length;
      return value;
    }
    if (value === '\ufeff') return value;
    if (!name.test(value)) {
      if (extended.test(value)) throw new SyntaxError('Invalid DomainQL identifier at ' + index);
      return value;
    }
    if (index === numericEnd) throw new SyntaxError('Invalid DomainQL identifier at ' + index);
    const encoded = encodeName(value);
    if (encoded !== value && onChange) onChange(index, value.length, encoded.length);
    return encoded;
  });
  return source;
}

export function parseDomainQL(input: string) {
  const source = encodeSource(input);
  const doc = parse(source);
  function restore(node: any) {
    if (!node || typeof node !== 'object') return;
    if (node.kind === Kind.NAME || node.kind === Kind.ENUM) {
      node.value = decodeName(node.value);
    } else {
      for (const key of Object.keys(node)) if (key !== 'loc') restore(node[key]);
    }
  }
  if (source !== input) restore(doc);
  return doc;
}

// Convert offsets from GraphQL's ASCII input back to UTF-16 editor positions.
export function originalOffset(input: string, offset: number) {
  let result = offset;
  encodeSource(input, (at, before, after) => {
    if (result > at) result -= Math.min(result - at, after - before);
  });
  return Math.min(result, input.length);
}
