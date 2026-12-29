const skills = ['./skills/**/*'];

// valem em toda resposta; a política de conteúdo só cuida de moldura, plugins e endereço base
const seguranca = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // para o mesmo cabeçalho vale a última regra que combina: os da página do design system ficam por último
  // página do design system servida ao vivo num endereço longo e aleatório (app/ds-<token>): fora de buscadores e de caches de terceiros
  async headers() {
    return [{ source: '/:path*', headers: seguranca }, { source: '/ds-:token', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }, { key: 'Cache-Control', value: 'private, no-store' }, { key: 'Referrer-Policy', value: 'no-referrer' }] }];
  },
  // os SKILL.md são lidos do disco em tempo de execução (status e envio das skills); a Vercel só os leva se forem incluídos aqui
  outputFileTracingIncludes: { '/admin': skills, '/admin/integracoes': skills, '/api/me/integrations/anthropic/**': skills, '/api/mcp': skills },
};
