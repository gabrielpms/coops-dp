const skills = ['./skills/**/*'];

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // página do design system servida ao vivo num endereço longo e aleatório (app/ds-<token>): fora de buscadores e de caches de terceiros
  async headers() {
    return [{ source: '/ds-:token', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }, { key: 'Cache-Control', value: 'private, no-store' }, { key: 'Referrer-Policy', value: 'no-referrer' }] }];
  },
  // os SKILL.md são lidos do disco em tempo de execução (status e envio das skills); a Vercel só os leva se forem incluídos aqui
  outputFileTracingIncludes: { '/admin': skills, '/admin/integracoes': skills, '/api/me/integrations/anthropic/**': skills, '/api/mcp': skills },
};
