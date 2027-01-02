// The only code that runs on the server. It takes tool requests from the form in the footer and emails them.
// Everything else is the built site: Cloudflare serves those files itself, without running this (see wrangler.jsonc).
import { REQUEST_PATH } from "../src/lib/request";
import { handleRequest, type RequestEnv } from "../src/lib/request-server";

interface Env extends RequestEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

const worker = {
  fetch: (request: Request, env: Env) => (new URL(request.url).pathname === REQUEST_PATH ? handleRequest(request, env) : env.ASSETS.fetch(request)),
};
export default worker;
