import assert from "node:assert/strict";
import test from "node:test";
import { buildServer } from "../src/server.js";

test("health endpoint is available without the AI dependency", async () => {
  const app = buildServer({
    NODE_ENV: "test",
    HOST: "127.0.0.1",
    PORT: 0,
    PYTHON_API_URL: "http://127.0.0.1:1",
    UPSTREAM_TIMEOUT_MS: 100,
  });
  const response = await app.inject({ method: "GET", url: "/health" });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: "ok", service: "legafetch-gateway" });
  await app.close();
});

test("readiness fails closed when the AI dependency is unavailable", async () => {
  const app = buildServer({
    NODE_ENV: "test",
    HOST: "127.0.0.1",
    PORT: 0,
    PYTHON_API_URL: "http://127.0.0.1:1",
    UPSTREAM_TIMEOUT_MS: 100,
  });
  const response = await app.inject({ method: "GET", url: "/ready" });
  assert.equal(response.statusCode, 503);
  assert.equal(response.json().status, "not_ready");
  await app.close();
});

test("forwards JSON and server-side authentication to the AI API", async () => {
  let receivedBody = "";
  let receivedApiKey = "";
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_input, init) => {
    receivedApiKey = new Headers(init?.headers).get("x-api-key") ?? "";
    receivedBody = await new Response(init?.body).text();
    return new Response(JSON.stringify({ answer: "ok" }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  const app = buildServer({
    NODE_ENV: "test",
    HOST: "127.0.0.1",
    PORT: 0,
    PYTHON_API_URL: "http://upstream.test",
    UPSTREAM_TIMEOUT_MS: 1_000,
  });
  const response = await app.inject({
    method: "POST",
    url: "/api/chat",
    headers: { "content-type": "application/json", "x-api-key": "client-value" },
    payload: { query: "contract termination" },
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { answer: "ok" });
  assert.equal(receivedApiKey, "client-value");
  assert.deepEqual(JSON.parse(receivedBody), { query: "contract termination" });
  await app.close();
  globalThis.fetch = originalFetch;
});

test("rejects unauthenticated API traffic before contacting the AI API", async () => {
  const app = buildServer({
    NODE_ENV: "test",
    HOST: "127.0.0.1",
    PORT: 0,
    PYTHON_API_URL: "http://upstream.test",
    UPSTREAM_TIMEOUT_MS: 100,
  });
  const response = await app.inject({ method: "POST", url: "/api/chat", payload: { query: "secret" } });
  assert.equal(response.statusCode, 401);
  assert.equal(response.json().error, "missing_api_key");
  await app.close();
});

test("forwards bounded multipart uploads without changing the body", async () => {
  let receivedBody = "";
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_input, init) => {
    receivedBody = await new Response(init?.body).text();
    return new Response("ok", { status: 200 });
  };

  const boundary = "legafetch-test-boundary";
  const payload = [
    `--${boundary}`,
    'Content-Disposition: form-data; name="file"; filename="test.txt"',
    "Content-Type: text/plain",
    "",
    "hello upload",
    `--${boundary}--`,
    "",
  ].join("\r\n");
  const app = buildServer({
    NODE_ENV: "test",
    HOST: "127.0.0.1",
    PORT: 0,
    PYTHON_API_URL: "http://upstream.test",
    UPSTREAM_TIMEOUT_MS: 1_000,
  });
  const response = await app.inject({
    method: "POST",
    url: "/api/analyze-contract",
    headers: {
      "content-type": `multipart/form-data; boundary=${boundary}`,
      "x-api-key": "client-value",
    },
    payload,
  });

  assert.equal(response.statusCode, 200);
  assert.equal(receivedBody, payload);
  await app.close();
  globalThis.fetch = originalFetch;
});

test("returns a bounded 502 when the AI API is unavailable", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("connection refused"); };
  const app = buildServer({
    NODE_ENV: "test",
    HOST: "127.0.0.1",
    PORT: 0,
    PYTHON_API_URL: "http://upstream.test",
    UPSTREAM_TIMEOUT_MS: 100,
  });
  const response = await app.inject({
    method: "POST",
    url: "/api/chat",
    headers: { "x-api-key": "client-value" },
    payload: { query: "failure path" },
  });

  assert.equal(response.statusCode, 502);
  assert.equal(response.headers["retry-after"], "5");
  assert.equal(response.json().error, "upstream_unavailable");
  assert.ok(response.json().request_id);
  await app.close();
  globalThis.fetch = originalFetch;
});
