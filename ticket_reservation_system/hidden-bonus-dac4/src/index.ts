import { handleReservationRoute } from "./routes/reservations";

export default {
async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
const url = new URL(request.url);
try {
if (request.method === "GET" && url.pathname === "/api/health") {
return Response.json({ status: "ok" });
}
const response = await handleReservationRoute(request, url, env);
if (response) return response;
if (env.ASSETS) return env.ASSETS.fetch(request);
return Response.json({ error: "Not Found" }, { status: 404 });
} catch (error) {
console.error(error);
return Response.json({ error: "Internal Server Error" }, { status: 500 });
}
}
};