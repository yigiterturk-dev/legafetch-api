import Fastify from "fastify";
import { loadConfig } from "./config.js";
const forwardedHeaders = ["content-type", "accept", "x-request-id", "x-api-key"];
function requestId(request) {
    const value = request.headers["x-request-id"];
    return typeof value === "string" && value.length > 0 ? value : request.id;
}
export function buildServer(config = loadConfig()) {
    const app = Fastify({
        bodyLimit: 12 * 1024 * 1024,
        logger: {
            level: config.NODE_ENV === "production" ? "info" : "debug",
        },
        requestIdHeader: "x-request-id",
    });
    // The Python API accepts PDF uploads as multipart/form-data. Buffering the
    // bounded body preserves the multipart boundary while keeping the gateway
    // independent from a multipart business-logic plugin.
    app.addContentTypeParser("multipart/form-data", { parseAs: "buffer" }, (_request, body, done) => {
        done(null, body);
    });
    app.addHook("onRequest", async (request, reply) => {
        reply.header("x-request-id", request.id);
    });
    app.get("/health", async () => ({ status: "ok", service: "legafetch-gateway" }));
    app.get("/ready", async (_request, reply) => {
        try {
            const response = await fetch(`${config.PYTHON_API_URL}/health`, {
                signal: AbortSignal.timeout(config.UPSTREAM_TIMEOUT_MS),
            });
            if (!response.ok) {
                reply.header("retry-after", "5");
                return reply.code(503).send({ status: "not_ready", dependency: "legafetch-api" });
            }
            return { status: "ready", dependency: "legafetch-api" };
        }
        catch (error) {
            app.log.warn({ err: error }, "upstream readiness check failed");
            reply.header("retry-after", "5");
            return reply.code(503).send({ status: "not_ready", dependency: "legafetch-api" });
        }
    });
    app.all("/api/*", async (request, reply) => {
        const id = requestId(request);
        const target = new URL(request.url, `${config.PYTHON_API_URL}/`);
        const headers = new Headers();
        for (const name of forwardedHeaders) {
            const value = request.headers[name];
            if (typeof value === "string")
                headers.set(name, value);
        }
        headers.set("x-request-id", id);
        if (!headers.has("x-api-key")) {
            return reply.code(401).send({ error: "missing_api_key", request_id: id });
        }
        // Fastify parses JSON before the handler, so serialize it again. Multipart
        // uploads arrive as bounded Buffers and retain their original boundary.
        const body = request.method === "GET" || request.method === "HEAD"
            ? undefined
            : Buffer.isBuffer(request.body)
                ? new Uint8Array(request.body)
                : request.body === undefined
                    ? undefined
                    : typeof request.body === "string"
                        ? request.body
                        : JSON.stringify(request.body);
        if (body && !headers.has("content-type"))
            headers.set("content-type", "application/json");
        try {
            const response = await fetch(target, {
                method: request.method,
                headers,
                body,
                // Node requires duplex when streaming a request body.
                ...(body ? { duplex: "half" } : {}),
                signal: AbortSignal.timeout(config.UPSTREAM_TIMEOUT_MS),
            });
            reply.code(response.status);
            response.headers.forEach((value, key) => reply.header(key, value));
            reply.header("x-request-id", id);
            return reply.send(Buffer.from(await response.arrayBuffer()));
        }
        catch (error) {
            app.log.error({ err: error, request_id: id, path: request.url }, "upstream request failed");
            reply.header("retry-after", "5");
            return reply.code(502).send({
                error: "upstream_unavailable",
                request_id: id,
            });
        }
    });
    return app;
}
if (process.env.NODE_ENV !== "test") {
    const config = loadConfig();
    const app = buildServer(config);
    const shutdown = async (signal) => {
        app.log.info({ signal }, "graceful shutdown started");
        await app.close();
        process.exit(0);
    };
    process.once("SIGTERM", () => { void shutdown("SIGTERM"); });
    process.once("SIGINT", () => { void shutdown("SIGINT"); });
    app.listen({ host: config.HOST, port: config.PORT }).catch((error) => {
        app.log.error(error, "gateway failed to start");
        process.exit(1);
    });
}
