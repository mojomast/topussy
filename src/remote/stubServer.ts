import type { RemoteMetricsPayload } from "./protocol";

export type StubMode = "online" | "offline";

export interface RemoteStubServer {
  baseUrl: string;
  setMode(mode: StubMode): void;
  setPayload(payload: RemoteMetricsPayload): void;
  stop(): Promise<void>;
}

interface RemoteStubServerOptions {
  port?: number;
  payload: RemoteMetricsPayload;
  mode?: StubMode;
}

export const startRemoteStubServer = (options: RemoteStubServerOptions): RemoteStubServer => {
  let mode: StubMode = options.mode ?? "online";
  let payload = options.payload;

  const server = Bun.serve({
    port: options.port ?? 0,
    routes: {
      "/api/topussy/v1/metrics": {
        GET: () => {
          if (mode === "offline") {
            return new Response(JSON.stringify({ error: "offline" }), { status: 503 });
          }
          return Response.json(payload);
        },
      },
    },
  });

  return {
    baseUrl: `http://127.0.0.1:${server.port}`,
    setMode: (nextMode) => {
      mode = nextMode;
    },
    setPayload: (nextPayload) => {
      payload = nextPayload;
    },
    stop: async () => {
      await server.stop();
    },
  };
};
