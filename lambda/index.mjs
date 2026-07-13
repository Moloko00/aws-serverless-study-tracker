// Study Tracker API
//
// GET  /state  -> returns { data: <blob or null> } for the authenticated user
// PUT  /state  -> body is the full state blob, overwrites what's stored for the authenticated user
//
// The user's identity comes from event.requestContext.authorizer.jwt.claims.sub —
// API Gateway's built-in JWT authorizer already verified the Cognito token's
// signature before this Lambda ever runs, so we can trust that claim as-is.
//
// Zero external dependencies: @aws-sdk/client-dynamodb ships built-in with the
// Node.js 18.x/20.x Lambda runtime, so this file can be zipped and deployed as-is.

import { DynamoDBClient, GetItemCommand, PutItemCommand } from "@aws-sdk/client-dynamodb";

const client = new DynamoDBClient({});
const TABLE = process.env.TABLE_NAME;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Access-Control-Allow-Methods": "GET,PUT,OPTIONS",
  "Content-Type": "application/json",
};

function respond(statusCode, body) {
  return { statusCode, headers: CORS_HEADERS, body: JSON.stringify(body) };
}

export const handler = async (event) => {
  const method = event.requestContext?.http?.method;

  if (method === "OPTIONS") {
    return { statusCode: 200, headers: CORS_HEADERS, body: "" };
  }

  const userId = event.requestContext?.authorizer?.jwt?.claims?.sub;
  if (!userId) {
    return respond(401, { error: "Unauthorized" });
  }

  try {
    if (method === "GET") {
      const result = await client.send(
        new GetItemCommand({
          TableName: TABLE,
          Key: { userId: { S: userId } },
        })
      );
      const data = result.Item?.data?.S ? JSON.parse(result.Item.data.S) : null;
      return respond(200, { data });
    }

    if (method === "PUT") {
      const body = event.body ? JSON.parse(event.body) : {};
      await client.send(
        new PutItemCommand({
          TableName: TABLE,
          Item: {
            userId: { S: userId },
            data: { S: JSON.stringify(body) },
            updatedAt: { S: new Date().toISOString() },
          },
        })
      );
      return respond(200, { ok: true });
    }

    return respond(405, { error: "Method not allowed" });
  } catch (err) {
    console.error(err);
    return respond(500, { error: "Internal error" });
  }
};

// Cognito Pre Sign-up trigger: auto-confirms every new account so registration
// doesn't require an email verification code step. Trade-off: anyone can type
// any email address at sign-up time without proving they own it. Fine for a
// personal tool; revisit if this ever needs to be trustworthy multi-user.
export const preSignUpHandler = async (event) => {
  event.response.autoConfirmUser = true;
  event.response.autoVerifyEmail = true;
  return event;
};
