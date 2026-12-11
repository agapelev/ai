import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Env } from '../src/types';
import { checkRateLimit, validateRequest } from '../src/index';

// Мок окружения для тестов
function createMockEnv() {
  return {
    RATE_LIMIT_KV: {
      get: vi.fn(),
      put: vi.fn(),
    },
    AI: {},
    ASSETS: {
      fetch: vi.fn(),
    },
  } as unknown as Env & {
    RATE_LIMIT_KV: { get: ReturnType<typeof vi.fn>; put: ReturnType<typeof vi.fn> };
  };
}

describe('Rate Limiting', () => {
  let env: ReturnType<typeof createMockEnv>;

  beforeEach(() => {
    env = createMockEnv();
    env.RATE_LIMIT_KV.get.mockResolvedValue(null);
    env.RATE_LIMIT_KV.put.mockResolvedValue(undefined);
  });

  it('should allow first request', async () => {
    const result = await checkRateLimit(env, '192.168.1.1');

    expect(result.allowed).toBe(true);
    expect(env.RATE_LIMIT_KV.get).toHaveBeenCalledWith('rate_limit:192.168.1.1');
    expect(env.RATE_LIMIT_KV.put).toHaveBeenCalled();
  });

  it('should deny request when rate limit exceeded', async () => {
    const rateLimitData = JSON.stringify({
      count: 10,
      windowStart: Math.floor(Date.now() / 1000),
    });
    env.RATE_LIMIT_KV.get.mockResolvedValue(rateLimitData);

    const result = await checkRateLimit(env, '192.168.1.1');

    expect(result.allowed).toBe(false);
    expect(result.resetTime).toBeDefined();
  });

  it('should reset counter after window expires', async () => {
    const staleData = JSON.stringify({
      count: 10,
      windowStart: Math.floor(Date.now() / 1000) - 120,
    });
    env.RATE_LIMIT_KV.get.mockResolvedValue(staleData);

    const result = await checkRateLimit(env, '192.168.1.1');

    expect(result.allowed).toBe(true);
  });

  it('should allow request when KV is unavailable', async () => {
    const noKvEnv = { ...env, RATE_LIMIT_KV: undefined } as unknown as Env;
    const result = await checkRateLimit(noKvEnv, '192.168.1.1');

    expect(result.allowed).toBe(true);
  });
});

describe('Request Validation', () => {
  it('should validate valid request', () => {
    const result = validateRequest({
      messages: [
        { role: 'user', content: 'Привет' },
        { role: 'assistant', content: 'Здравствуй' },
      ],
    });

    expect(result.valid).toBe(true);
  });

  it('should reject request without messages', () => {
    const result = validateRequest({});

    expect(result.valid).toBe(false);
    expect(result.error).toBe('Отсутствуют сообщения или неверный формат');
  });

  it('should reject request with non-array messages', () => {
    const result = validateRequest({ messages: 'not-an-array' });

    expect(result.valid).toBe(false);
    expect(result.error).toBe('Отсутствуют сообщения или неверный формат');
  });

  it('should reject request with too many messages', () => {
    const messages = Array(51).fill({ role: 'user', content: 'test' });
    const result = validateRequest({ messages });

    expect(result.valid).toBe(false);
    expect(result.error).toBe('Слишком много сообщений в истории (максимум 50)');
  });

  it('should reject request with too long message', () => {
    const longContent = 'a'.repeat(10001);
    const result = validateRequest({
      messages: [{ role: 'user', content: longContent }],
    });

    expect(result.valid).toBe(false);
    expect(result.error).toBe('Слишком длинное сообщение (максимум 10000 символов)');
  });

  it('should reject non-string model', () => {
    const result = validateRequest({
      messages: [{ role: 'user', content: 'test' }],
      model: 123,
    });

    expect(result.valid).toBe(false);
    expect(result.error).toBe('Неверный формат модели');
  });
});
