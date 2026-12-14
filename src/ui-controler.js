import { scanTokensWithTrace } from "./mealy-lexer.js";

const inputEl = document.getElementById("expr-input");
const tokenBodyEl = document.getElementById("token-table-body");
const traceBodyEl = document.getElementById("trace-table-body");
const summaryEl = document.getElementById("scan-summary");

function renderScan() {
  const raw = inputEl.value;
  const { tokens, trace } = scanTokensWithTrace(raw);

  const errorCount = tokens.filter((t) => t.type === "LEXICAL_ERROR").length;
  summaryEl.textContent = `Input Length (n): ${raw.length} chars | Emitted Tokens: ${tokens.length} | Lexical Errors Recovered: ${errorCount}`;

  tokenBodyEl.innerHTML = tokens
    .map(
      (tok, idx) => `
      <tr class="${tok.type === "LEXICAL_ERROR" ? "error-row" : ""}">
        <td>${idx + 1}</td>
        <td><code>${tok.type}</code></td>
        <td><code>${tok.lexeme === "" ? "ε (EOF)" : escapeHtml(tok.lexeme)}</code></td>
        <td>${tok.start}..${tok.end}</td>
      </tr>`,
    )
    .join("");

  traceBodyEl.innerHTML = trace
    .map(
      (step, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><code>${step.from}</code></td>
        <td><code>${escapeHtml(step.lexeme)}</code></td>
        <td><code>${step.to}</code></td>
        <td><code>${step.output}</code></td>
      </tr>`,
    )
    .join("");
}

function escapeHtml(str) {
  return str.replace(
    /[&<>"']/g,
    (m) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[m],
  );
}

document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    inputEl.value = btn.dataset.preset;
    renderScan();
  });
});

inputEl.addEventListener("input", renderScan);
renderScan();
