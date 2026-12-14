/**
 * Formal 6-Tuple Mealy Machine Specification:
 * M = (Q, Sigma, Gamma, delta, lambda, q0)
 */
export const STATES = Object.freeze({
  START: "q0",
  INTEGER: "q1",
  DEC_PT: "q2",
  FRACTION: "q3",
  EXP_PREFIX: "q4",
  EXP_SIGN: "q5",
  EXP_DIGITS: "q6",
  OP_LOOKAHEAD: "q7",
  PANIC_RECOVERY: "qR",
});

export const TOKEN_TYPES = Object.freeze({
  INTEGER: "INTEGER",
  DECIMAL: "DECIMAL",
  SCI_NUMBER: "SCI_NUMBER",
  PLUS: "PLUS",
  MINUS: "MINUS",
  STAR: "STAR",
  POW: "POW",
  SLASH: "SLASH",
  FLOOR_DIV: "FLOOR_DIV",
  MOD: "MOD",
  LPAREN: "LPAREN",
  RPAREN: "RPAREN",
  LEXICAL_ERROR: "LEXICAL_ERROR",
  EOF: "EOF",
});

// Numeric boundary states capable of emitting valid numeric tokens upon delimiter/EOF
export const NUMERIC_EMIT_STATES = Object.freeze({
  q1: TOKEN_TYPES.INTEGER,
  q3: TOKEN_TYPES.DECIMAL,
  q6: TOKEN_TYPES.SCI_NUMBER,
});

// Single-character operator and grouping delimiter lookup map
export const SINGLE_CHAR_TOKENS = Object.freeze({
  "+": TOKEN_TYPES.PLUS,
  "-": TOKEN_TYPES.MINUS,
  "*": TOKEN_TYPES.STAR,
  "/": TOKEN_TYPES.SLASH,
  "%": TOKEN_TYPES.MOD,
  "(": TOKEN_TYPES.LPAREN,
  ")": TOKEN_TYPES.RPAREN,
});

// Character classification predicates (ASCII arithmetic alphabet Sigma)
export const isWhitespace = (ch) => /\s/.test(ch);
export const isDigit = (ch) => ch >= "0" && ch <= "9";
export const isOperatorOrParen = (ch) => Object.hasOwn(SINGLE_CHAR_TOKENS, ch);
export const isSynchronizingDelimiter = (ch) =>
  isWhitespace(ch) || isOperatorOrParen(ch);
