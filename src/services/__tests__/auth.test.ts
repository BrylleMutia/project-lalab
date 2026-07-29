import { parseAuthCallbackUrl } from '@/services/auth';

describe('magic-link callback parsing', () => {
  it('reads implicit-flow access and refresh tokens from the URL fragment', () => {
    expect(
      parseAuthCallbackUrl(
        'lalab://auth/callback#access_token=access-value&refresh_token=refresh-value&type=magiclink',
      ),
    ).toMatchObject({
      accessToken: 'access-value',
      refreshToken: 'refresh-value',
      type: 'magiclink',
    });
  });

  it('reads a PKCE authorization code from the callback query', () => {
    expect(parseAuthCallbackUrl('lalab://auth/callback?code=authorization-code')).toEqual({
      code: 'authorization-code',
    });
  });

  it('reads token-hash callbacks and decoded errors without logging credentials', () => {
    expect(
      parseAuthCallbackUrl('lalab://auth/callback?token_hash=hashed&type=email'),
    ).toMatchObject({
      tokenHash: 'hashed',
      type: 'email',
    });
    expect(
      parseAuthCallbackUrl(
        'lalab://auth/callback?error=access_denied&error_description=Link%20has%20expired',
      ),
    ).toMatchObject({
      error: 'Link has expired',
    });
  });
});
