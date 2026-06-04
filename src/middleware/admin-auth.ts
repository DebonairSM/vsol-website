import type { FastifyReply, FastifyRequest } from 'fastify';
import { config } from '../config/index.js';

function getBearerToken(header: string | undefined): string | undefined {
  if (!header) return undefined;

  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return undefined;

  return token;
}

export async function requireAdminToken(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const configuredToken = config.admin.apiToken;

  if (!configuredToken) {
    request.log.error('ADMIN_API_TOKEN is not configured');
    return reply.status(503).send({
      success: false,
      error: 'Admin access is not configured',
    });
  }

  const headerToken = request.headers['x-admin-api-token'];
  const requestToken =
    (Array.isArray(headerToken) ? headerToken[0] : headerToken) ??
    getBearerToken(request.headers.authorization);

  if (requestToken !== configuredToken) {
    return reply.status(401).send({
      success: false,
      error: 'Unauthorized',
    });
  }
}
