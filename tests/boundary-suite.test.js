import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { scanTokens } from "../src/mealy-lexer.js";

const t = (type, lexeme, start, end) => ({ type, lexeme, start, end });

const TEST_CASES = [
  // Category 1: Standard Integers, Decimals & Single-Character Operators (01-05)
  {
    id: "01",
    input: "0",
    expected: [t("INTEGER", "0", 1, 1), t("EOF", "", 2, 2)],
  },
  {
    id: "02",
    input: "42 + 3.14",
    expected: [
      t("INTEGER", "42", 1, 2),
      t("PLUS", "+", 4, 4),
      t("DECIMAL", "3.14", 6, 9),
      t("EOF", "", 10, 10),
    ],
  },
  {
    id: "03",
    input: "100 - 25 * 4 / 2 % 3",
    expected: [
      t("INTEGER", "100", 1, 3),
      t("MINUS", "-", 5, 5),
      t("INTEGER", "25", 7, 8),
      t("STAR", "*", 10, 10),
      t("INTEGER", "4", 12, 12),
      t("SLASH", "/", 14, 14),
      t("INTEGER", "2", 16, 16),
      t("MOD", "%", 18, 18),
      t("INTEGER", "3", 20, 20),
      t("EOF", "", 21, 21),
    ],
  },
  {
    id: "04",
    input: "0.0005 + 99.99",
    expected: [
      t("DECIMAL", "0.0005", 1, 6),
      t("PLUS", "+", 8, 8),
      t("DECIMAL", "99.99", 10, 14),
      t("EOF", "", 15, 15),
    ],
  },
  {
    id: "05",
    input: "(12 + 34) * (56 - 78)",
    expected: [
      t("LPAREN", "(", 1, 1),
      t("INTEGER", "12", 2, 3),
      t("PLUS", "+", 5, 5),
      t("INTEGER", "34", 7, 8),
      t("RPAREN", ")", 9, 9),
      t("STAR", "*", 11, 11),
      t("LPAREN", "(", 13, 13),
      t("INTEGER", "56", 14, 15),
      t("MINUS", "-", 17, 17),
      t("INTEGER", "78", 19, 20),
      t("RPAREN", ")", 21, 21),
      t("EOF", "", 22, 22),
    ],
  },

  // Category 2: Scientific Notation & Exponent Edge Cases (06-11)
  {
    id: "06",
    input: "1e5",
    expected: [t("SCI_NUMBER", "1e5", 1, 3), t("EOF", "", 4, 4)],
  },
  {
    id: "07",
    input: "2E10",
    expected: [t("SCI_NUMBER", "2E10", 1, 4), t("EOF", "", 5, 5)],
  },
  {
    id: "08",
    input: "1.25e-10",
    expected: [t("SCI_NUMBER", "1.25e-10", 1, 8), t("EOF", "", 9, 9)],
  },
  {
    id: "09",
    input: "6.022E+23",
    expected: [t("SCI_NUMBER", "6.022E+23", 1, 9), t("EOF", "", 10, 10)],
  },
  {
    id: "10",
    input: "3.5e0 + 4e-0",
    expected: [
      t("SCI_NUMBER", "3.5e0", 1, 5),
      t("PLUS", "+", 7, 7),
      t("SCI_NUMBER", "4e-0", 9, 12),
      t("EOF", "", 13, 13),
    ],
  },
  {
    id: "11",
    input: "1e2+3e4",
    expected: [
      t("SCI_NUMBER", "1e2", 1, 3),
      t("PLUS", "+", 4, 4),
      t("SCI_NUMBER", "3e4", 5, 7),
      t("EOF", "", 8, 8),
    ],
  },

  // Category 3: Maximal-Munch Lookahead Disambiguation (12-17)
  {
    id: "12",
    input: "2 ** 8 // 3",
    expected: [
      t("INTEGER", "2", 1, 1),
      t("POW", "**", 3, 4),
      t("INTEGER", "8", 6, 6),
      t("FLOOR_DIV", "//", 8, 9),
      t("INTEGER", "3", 11, 11),
      t("EOF", "", 12, 12),
    ],
  },
  {
    id: "13",
    input: "2***3",
    expected: [
      t("INTEGER", "2", 1, 1),
      t("POW", "**", 2, 3),
      t("STAR", "*", 4, 4),
      t("INTEGER", "3", 5, 5),
      t("EOF", "", 6, 6),
    ],
  },
  {
    id: "14",
    input: "10///4",
    expected: [
      t("INTEGER", "10", 1, 2),
      t("FLOOR_DIV", "//", 3, 4),
      t("SLASH", "/", 5, 5),
      t("INTEGER", "4", 6, 6),
      t("EOF", "", 7, 7),
    ],
  },
  {
    id: "15",
    input: "5*2**3/4//2",
    expected: [
      t("INTEGER", "5", 1, 1),
      t("STAR", "*", 2, 2),
      t("INTEGER", "2", 3, 3),
      t("POW", "**", 4, 5),
      t("INTEGER", "3", 6, 6),
      t("SLASH", "/", 7, 7),
      t("INTEGER", "4", 8, 8),
      t("FLOOR_DIV", "//", 9, 10),
      t("INTEGER", "2", 11, 11),
      t("EOF", "", 12, 12),
    ],
  },
  {
    id: "16",
    input: "**",
    expected: [t("POW", "**", 1, 2), t("EOF", "", 3, 3)],
  },
  {
    id: "17",
    input: "//",
    expected: [t("FLOOR_DIV", "//", 1, 2), t("EOF", "", 3, 3)],
  },

  // Category 4: Whitespace Handling, Empty Inputs & Lexical-Only Scope (18-22)
  { id: "18", input: "", expected: [t("EOF", "", 1, 1)] },
  { id: "19", input: "   \t\n  ", expected: [t("EOF", "", 8, 8)] },
  {
    id: "20",
    input: "  7   +   8  ",
    expected: [
      t("INTEGER", "7", 3, 3),
      t("PLUS", "+", 7, 7),
      t("INTEGER", "8", 11, 11),
      t("EOF", "", 14, 14),
    ],
  },
  {
    id: "21",
    input: "((4 + 2",
    expected: [
      t("LPAREN", "(", 1, 1),
      t("LPAREN", "(", 2, 2),
      t("INTEGER", "4", 3, 3),
      t("PLUS", "+", 5, 5),
      t("INTEGER", "2", 7, 7),
      t("EOF", "", 8, 8),
    ],
  },
  {
    id: "22",
    input: "8 / 0",
    expected: [
      t("INTEGER", "8", 1, 1),
      t("SLASH", "/", 3, 3),
      t("INTEGER", "0", 5, 5),
      t("EOF", "", 6, 6),
    ],
  },

  // Category 5: Malformed Literals & Panic-Mode Recovery (23-30)
  {
    id: "23",
    input: "12.",
    expected: [t("LEXICAL_ERROR", "12.", 1, 3), t("EOF", "", 4, 4)],
  },
  {
    id: "24",
    input: "12. + 5",
    expected: [
      t("LEXICAL_ERROR", "12.", 1, 3),
      t("PLUS", "+", 5, 5),
      t("INTEGER", "5", 7, 7),
      t("EOF", "", 8, 8),
    ],
  },
  {
    id: "25",
    input: ".5",
    expected: [t("LEXICAL_ERROR", ".5", 1, 2), t("EOF", "", 3, 3)],
  },
  {
    id: "26",
    input: "12.34.56 + 7",
    expected: [
      t("LEXICAL_ERROR", "12.34.56", 1, 8),
      t("PLUS", "+", 10, 10),
      t("INTEGER", "7", 12, 12),
      t("EOF", "", 13, 13),
    ],
  },
  {
    id: "27",
    input: "5.2e+ * 9",
    expected: [
      t("LEXICAL_ERROR", "5.2e+", 1, 5),
      t("STAR", "*", 7, 7),
      t("INTEGER", "9", 9, 9),
      t("EOF", "", 10, 10),
    ],
  },
  {
    id: "28",
    input: "4.2e- + 1",
    expected: [
      t("LEXICAL_ERROR", "4.2e-", 1, 5),
      t("PLUS", "+", 7, 7),
      t("INTEGER", "1", 9, 9),
      t("EOF", "", 10, 10),
    ],
  },
  {
    id: "29",
    input: "10 @ 4",
    expected: [
      t("INTEGER", "10", 1, 2),
      t("LEXICAL_ERROR", "@", 4, 4),
      t("INTEGER", "4", 6, 6),
      t("EOF", "", 7, 7),
    ],
  },
  {
    id: "30",
    input: "3.14.15 + 2e * (9 # 1)",
    expected: [
      t("LEXICAL_ERROR", "3.14.15", 1, 7),
      t("PLUS", "+", 9, 9),
      t("LEXICAL_ERROR", "2e", 11, 12),
      t("STAR", "*", 14, 14),
      t("LPAREN", "(", 16, 16),
      t("INTEGER", "9", 17, 17),
      t("LEXICAL_ERROR", "#", 19, 19),
      t("INTEGER", "1", 21, 21),
      t("RPAREN", ")", 22, 22),
      t("EOF", "", 23, 23),
    ],
  },
];

describe("Mealy Machine Lexical Analyzer — 30-Case Boundary Suite", () => {
  for (const tc of TEST_CASES) {
    it(`Case ${tc.id}: ${JSON.stringify(tc.input)}`, () => {
      assert.deepEqual(scanTokens(tc.input), tc.expected);
    });
  }
});
