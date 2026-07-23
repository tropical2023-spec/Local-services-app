import { scrub } from './scrub';

describe('scrub()', () => {
  it('redacts password and token fields regardless of nesting', () => {
    const input = {
      user: { password: 'hunter2', profile: { accessToken: 'abc.def.ghi' } },
    };
    const output = scrub(input) as any;
    expect(output.user.password).toBe('[REDACTED]');
    expect(output.user.profile.accessToken).toBe('[REDACTED]');
  });

  it('redacts regardless of key case variation', () => {
    const input = { Password: 'x', PHONE: '+15551234567', AccessToken: 'y', Email: 'a@b.com' };
    const output = scrub(input) as any;
    expect(output.Password).toBe('[REDACTED]');
    expect(output.PHONE).toBe('[REDACTED]');
    expect(output.AccessToken).toBe('[REDACTED]');
    expect(output.Email).toBe('[REDACTED]');
  });

  it('redacts phone and email fields, including common alternative key names', () => {
    const input = {
      phone: '+15551234567',
      email: 'someone@example.com',
      userEmail: 'someone2@example.com',
      contactPhone: '+15557654321',
    };
    const output = scrub(input) as any;
    expect(output.phone).toBe('[REDACTED]');
    expect(output.email).toBe('[REDACTED]');
    expect(output.userEmail).toBe('[REDACTED]');
    expect(output.contactPhone).toBe('[REDACTED]');
  });

  it('redacts raw coordinate fields, including nested coordinate-like objects', () => {
    const input = {
      lat: 47.9779,
      lng: -122.2021,
      coordinate: { lat: 1, lng: 2 },
      location: { latitude: 47.6, longitude: -122.3 },
    };
    const output = scrub(input) as any;
    expect(output.lat).toBe('[REDACTED]');
    expect(output.lng).toBe('[REDACTED]');
    expect(output.coordinate).toBe('[REDACTED]');
    expect(output.location.latitude).toBe('[REDACTED]');
    expect(output.location.longitude).toBe('[REDACTED]');
  });

  it('redacts message content fields, including alternative key names', () => {
    const input = {
      textBody: 'meet me at the corner',
      messageText: 'hello there',
      body: 'raw body content',
      content: 'raw content field',
      msg: 'short alias field',
    };
    const output = scrub(input) as any;
    expect(output.textBody).toBe('[REDACTED]');
    expect(output.messageText).toBe('[REDACTED]');
    expect(output.body).toBe('[REDACTED]');
    expect(output.content).toBe('[REDACTED]');
    expect(output.msg).toBe('[REDACTED]');
  });

  it('redacts search query text', () => {
    const input = { searchQuery: 'mobile car detailing near me', query: 'anything' };
    const output = scrub(input) as any;
    expect(output.searchQuery).toBe('[REDACTED]');
    expect(output.query).toBe('[REDACTED]');
  });

  it('redacts signed media URLs and generic signed query parameters', () => {
    const input = {
      signedUrl: 'https://cdn.example.com/x?sig=abc123&expires=999',
      mediaUrl: 'https://cdn.example.com/y?token=zzz',
    };
    const output = scrub(input) as any;
    expect(output.signedUrl).toBe('[REDACTED]');
    expect(output.mediaUrl).not.toContain('token=zzz');
  });

  it('redacts a signed URL query string embedded inside a plain string value', () => {
    const input = { logLine: 'Fetched https://cdn.example.com/img.jpg?sig=abc123&expires=999' };
    const output = scrub(input) as any;
    expect(output.logLine).not.toContain('sig=abc123');
  });

  it('redacts reporter identity and moderation evidence fields', () => {
    const input = {
      reporterId: 'user-123',
      evidence: { screenshot: 'base64...' },
      moderationReason: 'harassment pattern detected',
    };
    const output = scrub(input) as any;
    expect(output.reporterId).toBe('[REDACTED]');
    expect(output.evidence).toBe('[REDACTED]');
    expect(output.moderationReason).toBe('[REDACTED]');
  });

  it('drops request/response bodies and headers/cookies wholesale', () => {
    const input = {
      headers: { authorization: 'Bearer abc' },
      cookies: { session: 'xyz' },
      requestBody: { anything: 'at all' },
      responseBody: { anything: 'at all' },
    };
    const output = scrub(input) as any;
    expect(output.headers).toBe('[REDACTED]');
    expect(output.cookies).toBe('[REDACTED]');
    expect(output.requestBody).toBe('[REDACTED]');
    expect(output.responseBody).toBe('[REDACTED]');
  });

  it('redacts an authorization value embedded directly as a string, not just under a "headers" key', () => {
    const input = { debugNote: 'sent with Authorization: Bearer abc.def-ghi_123' };
    const output = scrub(input) as any;
    expect(output.debugNote).not.toContain('abc.def-ghi_123');
  });

  it('scrubs a bearer token embedded inside a plain string value', () => {
    const input = { logLine: 'Authenticated with Bearer abc.def-ghi_123' };
    const output = scrub(input) as any;
    expect(output.logLine).not.toContain('abc.def-ghi_123');
  });

  it('scrubs a lat,lng pair embedded inside a plain string value', () => {
    const input = { logLine: 'User searched near 47.9779,-122.2021' };
    const output = scrub(input) as any;
    expect(output.logLine).not.toContain('47.9779,-122.2021');
  });

  it('redacts sensitive fields nested inside arrays of objects', () => {
    const input = {
      messages: [
        { textBody: 'first message', from: 'a' },
        { textBody: 'second message', from: 'b' },
      ],
    };
    const output = scrub(input) as any;
    expect(output.messages[0].textBody).toBe('[REDACTED]');
    expect(output.messages[1].textBody).toBe('[REDACTED]');
    expect(output.messages[0].from).toBe('a'); // safe field untouched
  });

  it('leaves safe, non-sensitive fields untouched', () => {
    const input = { screenName: 'ChatsHome', httpStatus: 500, operation: 'send_message' };
    const output = scrub(input) as any;
    expect(output).toEqual(input);
  });

  it('handles circular references without throwing', () => {
    const input: any = { name: 'x' };
    input.self = input;
    expect(() => scrub(input)).not.toThrow();
  });

  it('handles null and undefined gracefully', () => {
    expect(scrub(null)).toBeNull();
    expect(scrub(undefined)).toBeUndefined();
  });

  it('does not mutate the original input object', () => {
    const input = {
      password: 'hunter2',
      nested: { email: 'a@b.com' },
      list: [{ token: 'xyz' }],
    };
    const snapshotBeforeCall = JSON.parse(JSON.stringify(input));

    const output = scrub(input);

    // The original object must be byte-for-byte unchanged...
    expect(input).toEqual(snapshotBeforeCall);
    // ...and the returned object must be a different reference, not the
    // same object mutated in place.
    expect(output).not.toBe(input);
    expect((output as any).nested).not.toBe(input.nested);
  });
});
