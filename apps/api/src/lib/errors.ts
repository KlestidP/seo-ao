import type { FastifyReply } from 'fastify';

export function notFound(reply: FastifyReply, message: string) {
  return reply.status(404).send({ error: 'Not Found', message, statusCode: 404 });
}

export function badRequest(reply: FastifyReply, message: string) {
  return reply.status(400).send({ error: 'Bad Request', message, statusCode: 400 });
}
