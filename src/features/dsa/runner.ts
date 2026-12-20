import type { DsaProblem } from "./problemBank";

export interface TestResult {
  label: string;
  passed: boolean;
  expected: unknown;
  actual?: unknown;
  error?: string;
}

export interface RunResult {
  passed: number;
  total: number;
  results: TestResult[];
  durationMs: number;
  error?: string;
}

export async function runJavaScriptSolution(code: string, problem: DsaProblem): Promise<RunResult> {
  if (typeof Worker === "undefined" || typeof URL.createObjectURL !== "function") {
    throw new Error("This browser does not support the isolated code runner. Try an up-to-date browser.");
  }
  if (code.trim().length < 12) throw new Error("Write a function before running the tests.");
  if (code.length > 50000) throw new Error("Keep your solution under 50,000 characters.");
  const workerSource = [
    "self.onmessage = function(event) {",
    "  const payload = event.data;",
    "  const code = payload.code;",
    "  const functionName = payload.functionName;",
    "  const cases = payload.cases;",
    "  try {",
    "    ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches'].forEach(function(name) {",
    "      try { Object.defineProperty(self, name, { value: undefined, configurable: false }); } catch (_) {}",
    "    });",
    "    const factory = new Function('\\\"use strict\\\";\\\\n' + code + '\\\\n; return ' + functionName + ';');",
    "    const candidate = factory();",
    "    if (typeof candidate !== 'function') throw new Error('Define the function named ' + functionName + ' using the provided starter signature.');",
    "    const normalise = function(value) {",
    "      if (Array.isArray(value)) return value.map(normalise);",
    "      if (value && typeof value === 'object') {",
    "        const sorted = {};",
    "        Object.keys(value).sort().forEach(function(key) { sorted[key] = normalise(value[key]); });",
    "        return sorted;",
    "      }",
    "      return value;",
    "    };",
    "    const equal = function(a, b) { return JSON.stringify(normalise(a)) === JSON.stringify(normalise(b)); };",
    "    const results = cases.map(function(test) {",
    "      try {",
    "        const args = JSON.parse(JSON.stringify(test.args));",
    "        const actual = candidate.apply(null, args);",
    "        if (actual && typeof actual.then === 'function') throw new Error('Async solutions are not supported in this phase.');",
    "        return { label: test.label, passed: equal(actual, test.expected), expected: test.expected, actual: actual };",
    "      } catch (error) {",
    "        return { label: test.label, passed: false, expected: test.expected, error: String(error && error.message ? error.message : error) };",
    "      }",
    "    });",
    "    self.postMessage({ results: results });",
    "  } catch (error) {",
    "    self.postMessage({ error: String(error && error.message ? error.message : error) });",
    "  }",
    "};"
  ].join("\n");

  const blobUrl = URL.createObjectURL(new Blob([workerSource], { type: "text/javascript" }));
  const startedAt = performance.now();
  return new Promise<RunResult>((resolve, reject) => {
    const worker = new Worker(blobUrl);
    let settled = false;
    const finish = (result: RunResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(blobUrl);
      resolve(result);
    };
    const timer = window.setTimeout(() => {
      finish({
        passed: 0,
        total: problem.testCases.length,
        results: [],
        durationMs: Math.round(performance.now() - startedAt),
        error: "Execution timed out after 1.5 seconds. Check for an infinite loop or an unusually slow solution."
      });
    }, 1500);
    worker.onerror = (event) => {
      finish({
        passed: 0,
        total: problem.testCases.length,
        results: [],
        durationMs: Math.round(performance.now() - startedAt),
        error: event.message || "The solution could not be executed."
      });
    };
    worker.onmessage = (event: MessageEvent<{ results?: TestResult[]; error?: string }>) => {
      if (event.data.error) {
        finish({
          passed: 0,
          total: problem.testCases.length,
          results: [],
          durationMs: Math.round(performance.now() - startedAt),
          error: event.data.error
        });
        return;
      }
      const results = event.data.results ?? [];
      finish({
        passed: results.filter((item) => item.passed).length,
        total: problem.testCases.length,
        results,
        durationMs: Math.round(performance.now() - startedAt)
      });
    };
    worker.postMessage({
      code,
      functionName: problem.functionName,
      cases: problem.testCases
    });
  });
}
