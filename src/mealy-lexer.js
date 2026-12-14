import {
  STATES,
  TOKEN_TYPES,
  NUMERIC_EMIT_STATES,
  SINGLE_CHAR_TOKENS,
  isWhitespace,
  isDigit,
  isOperatorOrParen,
  isSynchronizingDelimiter,
} from "./transition-table.js";

/**
 * Function 1: Main Transducer Entry Point (State q0)
 * Scans left-to-right in Theta(n) time and emits indexed token tuples.
 */
export function scanTokens(input) {
  let pos = 0;
  const tokens = [];

  while (pos < input.length) {
    const ch = input[pos];

    if (isWhitespace(ch)) {
      pos++;
    } else if (isDigit(ch)) {
      const res = scanNumericLiteral(input, pos);
      tokens.push(res.token);
      pos = res.nextPos;
    } else if (isOperatorOrParen(ch)) {
      const res = scanOperatorOrDelimiter(input, pos);
      tokens.push(res.token);
      pos = res.nextPos;
    } else {
      const res = panicRecover(input, pos, "");
      tokens.push(res.token);
      pos = res.nextPos;
    }
  }

  tokens.push({
    type: TOKEN_TYPES.EOF,
    lexeme: "",
    start: pos + 1,
    end: pos + 1,
  });

  return tokens;
}

/**
 * Function 2: Numeric Literal Transducer (States q1 through q6)
 * Handles integers, floating-point decimals, and scientific notation.
 */
export function scanNumericLiteral(input, startPos) {
  let state = STATES.INTEGER; // q1
  let buf = "";
  let pos = startPos;

  while (
    pos < input.length &&
    (!isSynchronizingDelimiter(input[pos]) ||
      (state === STATES.EXP_PREFIX &&
        (input[pos] === "+" || input[pos] === "-")))
  ) {
    const ch = input[pos];

    if (state === STATES.INTEGER && isDigit(ch)) {
      buf += ch;
    } else if (state === STATES.INTEGER && ch === ".") {
      state = STATES.DEC_PT; // q2
      buf += ch;
    } else if (
      (state === STATES.INTEGER || state === STATES.FRACTION) &&
      (ch === "e" || ch === "E")
    ) {
      state = STATES.EXP_PREFIX; // q4
      buf += ch;
    } else if (state === STATES.DEC_PT && isDigit(ch)) {
      state = STATES.FRACTION; // q3
      buf += ch;
    } else if (state === STATES.FRACTION && isDigit(ch)) {
      buf += ch;
    } else if (state === STATES.EXP_PREFIX && (ch === "+" || ch === "-")) {
      state = STATES.EXP_SIGN; // q5
      buf += ch;
    } else if (
      (state === STATES.EXP_PREFIX ||
        state === STATES.EXP_SIGN ||
        state === STATES.EXP_DIGITS) &&
      isDigit(ch)
    ) {
      state = STATES.EXP_DIGITS; // q6
      buf += ch;
    } else {
      return panicRecover(input, startPos, buf);
    }

    pos++;
  }

  const tokenType = NUMERIC_EMIT_STATES[state];
  if (!tokenType) {
    return panicRecover(input, startPos, buf);
  }

  return {
    token: {
      type: tokenType,
      lexeme: buf,
      start: startPos + 1,
      end: pos,
    },
    nextPos: pos,
  };
}

/**
 * Function 3: Operator & Delimiter Scanner (State q7 Maximal-Munch Lookahead)
 * Resolves * vs. ** (POW) and / vs. // (FLOOR_DIV) using 1-character lookahead.
 */
export function scanOperatorOrDelimiter(input, pos) {
  const ch = input[pos];
  const nextCh = input[pos + 1] ?? "";

  if (ch === "*" && nextCh === "*") {
    return {
      token: {
        type: TOKEN_TYPES.POW,
        lexeme: "**",
        start: pos + 1,
        end: pos + 2,
      },
      nextPos: pos + 2,
    };
  }

  if (ch === "/" && nextCh === "/") {
    return {
      token: {
        type: TOKEN_TYPES.FLOOR_DIV,
        lexeme: "//",
        start: pos + 1,
        end: pos + 2,
      },
      nextPos: pos + 2,
    };
  }

  return {
    token: {
      type: SINGLE_CHAR_TOKENS[ch],
      lexeme: ch,
      start: pos + 1,
      end: pos + 1,
    },
    nextPos: pos + 1,
  };
}

/**
 * Function 4: Non-Blocking Panic-Mode Error Recovery (State qR)
 * Isolates corrupted lexemes until a synchronizing delimiter and resets to q0.
 */
export function panicRecover(input, startPos, initialBuf) {
  let errBuf = initialBuf;
  let pos = startPos + initialBuf.length;

  while (pos < input.length && !isSynchronizingDelimiter(input[pos])) {
    errBuf += input[pos];
    pos++;
  }

  return {
    token: {
      type: TOKEN_TYPES.LEXICAL_ERROR,
      lexeme: errBuf,
      start: startPos + 1,
      end: pos,
    },
    nextPos: pos,
  };
}

/**
 * Optional Helper for UI Visualization:
 * Returns both the token stream and a step-by-step state transition trace.
 */
export function scanTokensWithTrace(input) {
  const tokens = scanTokens(input);
  const trace = [];

  for (const tok of tokens) {
    if (tok.type === TOKEN_TYPES.EOF) {
      trace.push({ from: "q0", lexeme: "EOF", to: "q0", output: "emit(EOF)" });
    } else if (tok.type === TOKEN_TYPES.INTEGER) {
      trace.push({
        from: "q0",
        lexeme: tok.lexeme,
        to: "q1 -> q0",
        output: `emit(INTEGER)`,
      });
    } else if (tok.type === TOKEN_TYPES.DECIMAL) {
      trace.push({
        from: "q0",
        lexeme: tok.lexeme,
        to: "q1 -> q2 -> q3 -> q0",
        output: `emit(DECIMAL)`,
      });
    } else if (tok.type === TOKEN_TYPES.SCI_NUMBER) {
      trace.push({
        from: "q0",
        lexeme: tok.lexeme,
        to: "q1..q6 -> q0",
        output: `emit(SCI_NUMBER)`,
      });
    } else if (
      tok.type === TOKEN_TYPES.POW ||
      tok.type === TOKEN_TYPES.FLOOR_DIV
    ) {
      trace.push({
        from: "q0",
        lexeme: tok.lexeme,
        to: "q7 (match) -> q0",
        output: `emit(${tok.type})`,
      });
    } else if (
      tok.type === TOKEN_TYPES.STAR ||
      tok.type === TOKEN_TYPES.SLASH
    ) {
      trace.push({
        from: "q0",
        lexeme: tok.lexeme,
        to: "q7 (fallback) -> q0",
        output: `emit(${tok.type})`,
      });
    } else if (tok.type === TOKEN_TYPES.LEXICAL_ERROR) {
      trace.push({
        from: "q0",
        lexeme: tok.lexeme,
        to: "qR -> q0",
        output: `emit(LEXICAL_ERROR)`,
      });
    } else {
      trace.push({
        from: "q0",
        lexeme: tok.lexeme,
        to: "q0",
        output: `emit(${tok.type})`,
      });
    }
  }

  return { tokens, trace };
}
