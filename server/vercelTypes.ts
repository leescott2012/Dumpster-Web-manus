// Types for what Vercel's Node runtime adds to the request and response in api/.
// Local copy of the parts of `@vercel/node` we use: that package was only needed
// for these types and brought a long tail of vulnerable dependencies with it.
// Using another helper (cookies, redirect)? Add it here first.
import type { IncomingMessage, ServerResponse } from "node:http";

export type VercelRequest = IncomingMessage & {
  query: { [key: string]: string | string[] };
  body: any;
};

export type VercelResponse = ServerResponse & {
  send: (body: any) => VercelResponse;
  json: (jsonBody: any) => VercelResponse;
  status: (statusCode: number) => VercelResponse;
};
