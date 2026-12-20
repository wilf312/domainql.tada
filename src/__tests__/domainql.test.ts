import { expect, it } from 'vitest';
import { print } from '@0no-co/graphql.web';
import { graphql, parse } from '../api';

it('preserves aliases, variables, enum values, fragments and strings', () => {
  const doc = graphql(`query 受注($编号: ID!) {
   고객: 顧客(id: $编号, 状態: 発送済, text: "DQLx_0 顧客") { ...明細 }
 }
 fragment 明細 on 得意先 { 𠮷２ が か\u3099 }`);
  const text = print(doc);
  for (const value of [
    '受注',
    '$编号',
    '고객',
    '顧客',
    '発送済',
    '"DQLx_0 顧客"',
    '明細',
    '得意先',
    '𠮷２',
    'が',
    'か\u3099',
  ])
    expect(text).toContain(value);
});
it('keeps comments and block strings out of identifier scanning', () => {
  expect(print(parse('{ field(arg: """😀 顧客""") # 😀\n 名前 }'))).toContain('😀 顧客');
});
it.each(['２件', 'a\u200bb', '\u3099名', '😀', 'πόλη', '𳑺', '힤', 'f(x: 1顧客)', 'f(x: 1.0円)'])(
  'rejects %s',
  (value) => {
    expect(() => parse('{ ' + value + ' }')).toThrow();
  }
);
