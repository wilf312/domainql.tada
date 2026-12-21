import { expectTypeOf, it } from 'vitest';
import type { NameTokenNode, VarTokenNode, DirectiveTokenNode, tokenize } from '../tokenizer';
it('infers exact CJK names', () => {
  expectTypeOf<tokenize<'受注２ $编号 @고객 𠮷 が か\u3099'>>().toEqualTypeOf<
    [
      NameTokenNode<'受注２'>,
      VarTokenNode<'编号'>,
      DirectiveTokenNode<'고객'>,
      NameTokenNode<'𠮷'>,
      NameTokenNode<'が'>,
      NameTokenNode<'か\u3099'>,
    ]
  >();
  expectTypeOf<tokenize<'1顧客'>>().toEqualTypeOf<[]>();
  expectTypeOf<tokenize<'２件'>>().toEqualTypeOf<[]>();
  expectTypeOf<tokenize<'😀'>>().toEqualTypeOf<[]>();
});

import { initGraphQLTada, type ResultOf, type VariablesOf } from '../api';
import type { simpleSchema } from './fixtures/simpleSchema';

it('infers response keys and variables from CJK fields', () => {
  type schema = Omit<simpleSchema, 'types'> & {
    types: Omit<simpleSchema['types'], 'Query'> & {
      Query: {
        kind: 'OBJECT';
        name: 'Query';
        fields: { 客户: { name: '客户'; type: { kind: 'SCALAR'; name: 'String'; ofType: null } } };
      };
    };
  };
  const graphql = initGraphQLTada<{ introspection: schema }>();
  const doc = graphql('query 注文($番号: String!) { 고객: 客户(id: $番号) }');
  expectTypeOf<ResultOf<typeof doc>>().toEqualTypeOf<{ 고객: string | null }>();
  expectTypeOf<VariablesOf<typeof doc>>().toEqualTypeOf<{ 番号: string }>();
});
