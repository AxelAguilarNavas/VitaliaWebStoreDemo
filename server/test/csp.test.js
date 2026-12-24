import { describe, it, expect } from 'vitest';
import { buildCspDirectives } from '../src/app.js';

describe('buildCspDirectives', () => {
  const panel = 'https://multichannel.goiangine.com';
  const d = buildCspDirectives({ baseUrl: panel, production: true });

  it('permite el origen del panel en script-src y connect-src', () => {
    for (const k of ['script-src', 'connect-src']) {
      expect(d[k]).toContain("'self'");
      expect(d[k]).toContain(panel);
    }
    expect(d['img-src']).toEqual(["'self'", 'data:', panel]);
    expect(d['media-src']).toEqual(["'self'", 'blob:', panel]);
  });

  it('no permite inline ni eval en script-src', () => {
    expect(d['script-src']).not.toContain("'unsafe-inline'");
    expect(d['script-src']).not.toContain("'unsafe-eval'");
  });

  it('deriva el origen de baseUrl (ignora ruta y barra final)', () => {
    const o = buildCspDirectives({ baseUrl: 'http://localhost:6001/api/', production: false });
    expect(o['script-src']).toContain('http://localhost:6001');
    expect(o['script-src']).not.toContain(panel);
    expect(o['media-src']).toEqual(["'self'", 'blob:', 'http://localhost:6001']);
    expect(o['upgrade-insecure-requests']).toBeNull();
  });
});
