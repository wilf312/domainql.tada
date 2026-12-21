import type { IsStart, IsLater, IsPair } from './domainql.generated';
export const enum Token {
  Name,
  Var,
  Directive,
  Spread,
  Exclam,
  Equal,
  Colon,
  BraceOpen,
  BraceClose,
  ParenOpen,
  ParenClose,
  BracketOpen,
  BracketClose,
  BlockString,
  String,
  Integer,
  Float,
}

interface _match<Out extends string, In extends string> {
  out: Out;
  in: In;
}

type ignored = ' ' | '\n' | '\t' | '\r' | ',' | '\ufeff';

type digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';

// prettier-ignore
type letter =
  | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K' | 'L' | 'M'
  | 'N' | 'O' | 'P' | 'Q' | 'R' | 'S' | 'T' | 'U' | 'V' | 'W' | 'X' | 'Y' | 'Z'
  | 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j' | 'k' | 'l' | 'm'
  | 'n' | 'o' | 'p' | 'q' | 'r' | 's' | 't' | 'u' | 'v' | 'w' | 'x' | 'y' | 'z';

// PERF(@kitten): unions cause excessive instantiations
// Expanded literals are cheaper if an early case is more likely, and whitespaces then newlines are
type skipIgnored<In> = In extends `#${infer _}\n${infer In}`
  ? skipIgnored<In>
  : In extends `#${infer _}`
    ? ''
    : In extends ` ${infer In}`
      ? skipIgnored<In>
      : In extends `\n${infer In}`
        ? skipIgnored<In>
        : In extends `\t${infer In}`
          ? skipIgnored<In>
          : In extends `\r${infer In}`
            ? skipIgnored<In>
            : In extends `,${infer In}`
              ? skipIgnored<In>
              : In extends `\ufeff${infer In}`
                ? skipIgnored<In>
                : In;

type skipDigits<In> = In extends `${digit}${infer In}` ? skipDigits<In> : In;

type skipFloat<In> = In extends `${'.'}${infer In}`
  ? skipDigits<In> extends `${'e' | 'E'}${infer In}`
    ? skipDigits<In extends `${'+' | '-'}${infer In}` ? In : In>
    : skipDigits<In>
  : skipDigits<In> extends `${'e' | 'E'}${infer In}`
    ? skipDigits<In extends `${'+' | '-'}${infer In}` ? In : In>
    : void;

type skipBlockString<In> = In extends `${infer Hd}${'"""'}${infer In}`
  ? Hd extends `${string}${'\\'}`
    ? skipBlockString<In>
    : In
  : In;
// A quote is only escaped if it's preceded by an odd number of backslashes
type isEscapedQuote<Hd> = Hd extends `${infer Hd}${'\\\\'}`
  ? isEscapedQuote<Hd>
  : Hd extends `${string}${'\\'}`
    ? true
    : false;
type skipString<In> = In extends `${infer Hd}${'"'}${infer In}`
  ? Hd extends `${string}${'\\'}`
    ? isEscapedQuote<Hd> extends true
      ? skipString<In>
      : In
    : In
  : In;

type nameStart<C extends string> = C extends letter | '_' ? true : IsStart<C>;
type nameUnit<C extends string, Prev extends string> = Prev extends ''
  ? nameStart<C>
  : C extends digit
    ? true
    : IsLater<C> extends true
      ? true
      : nameStart<C>;

type takeNameLiteralRec<
  Prev extends string,
  In extends string,
> = In extends `${infer C}${infer Rest}`
  ? nameUnit<C, Prev> extends true
    ? takeNameLiteralRec<`${Prev}${C}`, Rest>
    : Rest extends `${infer Low}${infer Tail}`
      ? IsPair<C, Low> extends true
        ? takeNameLiteralRec<`${Prev}${C}${Low}`, Tail>
        : _match<Prev, In>
      : _match<Prev, In>
  : _match<Prev, In>;

type takeName<
  In extends string,
  Out extends TokenNode[],
  K extends Token.Name | Token.Var | Token.Directive,
> =
  takeNameLiteralRec<'', In> extends _match<infer Match, infer Tail>
    ? Match extends ''
      ? void
      : _state<
          Tail,
          [
            ...Out,
            K extends Token.Name
              ? NameTokenNode<Match>
              : K extends Token.Var
                ? VarTokenNode<Match>
                : DirectiveTokenNode<Match>,
          ]
        >
    : void;

type afterNumber<In extends string, Out extends TokenNode[]> =
  takeNameLiteralRec<'', In> extends _match<'', string> ? _state<In, Out> : void;

export interface VarTokenNode<Name extends string = string> {
  kind: Token.Var;
  name: Name;
}

export interface NameTokenNode<Name extends string = string> {
  kind: Token.Name;
  name: Name;
}

export interface DirectiveTokenNode<Name extends string = string> {
  kind: Token.Directive;
  name: Name;
}

export type TokenNode = Token | NameTokenNode | VarTokenNode | DirectiveTokenNode;

interface _state<In extends string, Out extends TokenNode[]> {
  out: Out;
  in: In;
}

interface _punctuator {
  '!': Token.Exclam;
  '=': Token.Equal;
  ':': Token.Colon;
  '{': Token.BraceOpen;
  '}': Token.BraceClose;
  '(': Token.ParenOpen;
  ')': Token.ParenClose;
  '[': Token.BracketOpen;
  ']': Token.BracketClose;
}

type tokenizeStep<State> =
  State extends _state<'', any>
    ? State
    : State extends _state<infer In, infer Out>
      ? In extends `#${string}`
        ? _state<skipIgnored<In>, Out>
        : In extends `${infer Char}${infer Rest}`
          ? Char extends ignored
            ? _state<skipIgnored<In>, Out>
            : Char extends keyof _punctuator
              ? _state<Rest, [...Out, _punctuator[Char]]>
              : Char extends '"'
                ? In extends `"""${infer In}`
                  ? _state<skipBlockString<In>, [...Out, Token.BlockString]>
                  : In extends `"${infer In}`
                    ? _state<skipString<In>, [...Out, Token.String]>
                    : void
                : Char extends '.'
                  ? In extends `...${infer In}`
                    ? _state<In, [...Out, Token.Spread]>
                    : void
                  : Char extends '$'
                    ? takeName<Rest, Out, Token.Var>
                    : Char extends '@'
                      ? takeName<Rest, Out, Token.Directive>
                      : Char extends '-' | digit
                        ? In extends `-${digit}${infer In}`
                          ? skipFloat<skipDigits<In>> extends `${infer In}`
                            ? afterNumber<In, [...Out, Token.Float]>
                            : afterNumber<skipDigits<In>, [...Out, Token.Integer]>
                          : In extends `${digit}${infer In}`
                            ? skipFloat<skipDigits<In>> extends `${infer In}`
                              ? afterNumber<In, [...Out, Token.Float]>
                              : afterNumber<skipDigits<In>, [...Out, Token.Integer]>
                            : void
                        : takeName<In, Out, Token.Name>
          : void
      : void;

type tokenizeStep4<State> = tokenizeStep<tokenizeStep<tokenizeStep<tokenizeStep<State>>>>;

type tokenizeRec<State> =
  State extends _state<'', any>
    ? State['out']
    : State extends _state<any, any>
      ? tokenizeRec<tokenizeStep4<State>>
      : [];

export type tokenize<In extends string> = tokenizeRec<_state<In, []>>;
