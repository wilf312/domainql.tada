# domainql.tada

A fork of [gql.tada](https://github.com/0no-co/gql.tada) for
[DomainQL](https://github.com/wilf312/domainql-spec). Type-check Japanese,
Chinese and Korean identifiers and keep the original names in the query AST.

```sh
npm install domainql.tada typescript
```

Generate a declaration file from a local schema in a Node.js ES module.

```js
import { writeFile } from 'node:fs/promises';
import {loadFromSDL, minifyIntrospection, outputIntrospectionFile} from 'domainql.tada/internal';

const {introspection} = await loadFromSDL({file: 'schema.graphql'}).load();
await writeFile('schema.d.ts', outputIntrospectionFile(minifyIntrospection(introspection), {
  fileType: '.d.ts', shouldPreprocess: true
}));
```

For a schema with `type Query { 顧客(番号: String!): String! }`:

```ts
import { initGraphQLTada, type ResultOf, type VariablesOf } from 'domainql.tada';
import type { introspection } from './schema';

const graphql = initGraphQLTada<{introspection: introspection}>();
const document = graphql(`query 照会($番号: String!) { 顧客(番号: $番号) }`);
type Data = ResultOf<typeof document>;
type Variables = VariablesOf<typeof document>;
```

A DomainQL-capable server is required for execution. The Node.js schema loader
encodes names internally for GraphQL.js. Use its introspection result for
type generation. The upstream CLI and editor plugin are not included.
