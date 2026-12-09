import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthApi } from '../auth.api';

const { invokeMock, setSessionMock } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
  setSessionMock: vi.fn(),
}));

vi.mock('../../../shared/infrastructure/supabase', () => ({
  supabase: {
    functions: {
      invoke: invokeMock,
    },
    auth: {
      setSession: setSessionMock,
    },
  },
}));

describe('AuthApi', () => {
  let api: AuthApi;

  beforeEach(() => {
    api = new AuthApi();
    invokeMock.mockReset();
    setSessionMock.mockReset();
    setSessionMock.mockResolvedValue({ data: {}, error: null });
  });

  it('extracts server error from FunctionsHttpError on admin login without logging offline', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    invokeMock.mockResolvedValue({
      data: null,
      error: {
        name: 'FunctionsHttpError',
        message: 'Edge Function returned a non-2xx status code',
        context: new Response(JSON.stringify({ error: 'Invalid credentials' }), { status: 401 }),
      },
    });

    await expect(api.loginAdminWithPassword('stacy', 'wrong')).rejects.toThrow(
      'Invalid credentials'
    );
    expect(warnSpy).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('formats retryAfterSeconds on 429 rate-limit responses', async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: {
        name: 'FunctionsHttpError',
        message: 'Edge Function returned a non-2xx status code',
        context: new Response(
          JSON.stringify({
            error: 'Too many failed attempts. Please wait before trying again.',
            retryAfterSeconds: 120,
          }),
          { status: 429 }
        ),
      },
    });

    await expect(api.loginAdminWithPassword('stacy', 'wrong')).rejects.toThrow(
      'Too many failed attempts. Please wait before trying again. (Try again in 2m.)'
    );
  });

  it('hydrates Supabase session and returns user on successful admin login', async () => {
    const user = { id: 'admin-1', username: 'stacy', displayName: 'Stacy', role: 'admin' };
    invokeMock.mockResolvedValue({
      data: {
        user,
        session: { access_token: 'tok-access', refresh_token: 'tok-refresh' },
      },
      error: null,
    });

    const res = await api.loginAdminWithPassword('Stacy', 'MonksDream9999!');
    expect(res).toEqual({ success: true, user });
    expect(invokeMock).toHaveBeenCalledWith('auth-gateway', {
      body: {
        action: 'admin-login',
        identifier: 'stacy',
        password: 'MonksDream9999!',
      },
    });
    expect(setSessionMock).toHaveBeenCalledWith({
      access_token: 'tok-access',
      refresh_token: 'tok-refresh',
    });
  });

  it('extracts FunctionsHttpError on staff login and manager override', async () => {
    invokeMock.mockResolvedValueOnce({
      data: null,
      error: {
        name: 'FunctionsHttpError',
        message: 'Edge Function returned a non-2xx status code',
        context: new Response(JSON.stringify({ error: 'Invalid username or PIN' }), {
          status: 401,
        }),
      },
    });
    await expect(api.loginWithCredentials('waiter1', '0000')).rejects.toThrow(
      'Invalid username or PIN'
    );

    invokeMock.mockResolvedValueOnce({
      data: null,
      error: {
        name: 'FunctionsHttpError',
        message: 'Edge Function returned a non-2xx status code',
        context: new Response(JSON.stringify({ error: 'Invalid Manager Override PIN' }), {
          status: 401,
        }),
      },
    });
    const overrideRes = await api.verifyManagerPin('0000', { staffUserId: 'staff-1' });
    expect(overrideRes).toEqual({ success: false, error: 'Invalid Manager Override PIN' });
  });

  it('falls back to network error when FunctionsFetchError occurs', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    invokeMock.mockResolvedValue({
      data: null,
      error: {
        name: 'FunctionsFetchError',
        message: 'Failed to send a request to the Edge Function',
      },
    });

    await expect(api.loginAdminWithPassword('stacy', 'MonksDream9999!')).rejects.toThrow(
      'Admin authentication failed. Please verify credentials and network connection.'
    );
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});
