import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import starlightThemeNext from 'starlight-theme-next';

const SITE = 'https://ngx-error-stack-docs.wanderlee.site';
const OG_IMAGE = `${SITE}/banner.png`;
const OG_ALT = 'ngx-error-stack — Zero-boilerplate, accessible validation errors for Angular Signal Forms';

// https://astro.build/config
export default defineConfig({
  site: SITE,
  integrations: [
    starlight({
      title: 'Ngx-error-stack',
      components: {
        Banner: './src/components/GlobalBanner.astro',
        SocialIcons: './src/components/SocialIcons.astro',
      },
      customCss: ['./src/styles/global.css'],
      head: [
        { tag: 'meta', attrs: { property: 'og:type', content: 'website' } },
        { tag: 'meta', attrs: { property: 'og:site_name', content: 'ngx-error-stack' } },
        { tag: 'meta', attrs: { property: 'og:image', content: OG_IMAGE } },
        { tag: 'meta', attrs: { property: 'og:image:type', content: 'image/png' } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '1344' } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '756' } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: OG_ALT } },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
        { tag: 'meta', attrs: { name: 'twitter:image', content: OG_IMAGE } },
        { tag: 'meta', attrs: { name: 'twitter:image:alt', content: OG_ALT } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#070b16' } },
      ],
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        es: {
          label: 'Español',
          lang: 'es',
        },
      },
      logo: {
        src: './src/assets/logo.webp',
      },
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/WanderleeDev/ngx-error-stack',
        },
      ],
      sidebar: [
        {
          label: 'Introduction',
          translations: { es: 'Introducción' },
          items: [
            {
              label: 'Quick Start',
              translations: { es: 'Inicio Rápido' },
              slug: 'guides/quick-start',
            },
            {
              label: 'Getting Started',
              translations: { es: 'Primeros Pasos' },
              slug: 'guides/getting-started',
            },
            {
              label: 'Configuration',
              translations: { es: 'Configuración' },
              slug: 'guides/configuration',
            },
          ],
        },
        {
          label: 'Guides',
          translations: { es: 'Guías' },
          items: [
            {
              label: 'Messages & i18n',
              translations: { es: 'Mensajes e i18n' },
              slug: 'guides/messages-i18n',
            },
            {
              label: 'Multi-error & Live Regions',
              translations: { es: 'Multi-error y live regions' },
              slug: 'guides/multi-error',
            },
            {
              label: 'Custom Error Component',
              translations: { es: 'Componente de error personalizado' },
              slug: 'guides/custom-error-component',
            },
            {
              label: 'Accessibility',
              translations: { es: 'Accesibilidad' },
              slug: 'guides/accessibility',
            },
            {
              label: 'Zod & Standard Schema',
              translations: { es: 'Zod y Standard Schema' },
              slug: 'guides/standard-schema',
            },
            {
              label: 'Error Summary',
              translations: { es: 'Resumen de errores' },
              slug: 'guides/error-summary',
            },
            {
              label: 'Testing',
              translations: { es: 'Pruebas' },
              slug: 'guides/testing',
            },
            {
              label: 'AI Agent Integration',
              translations: { es: 'Integración con agentes de IA' },
              slug: 'guides/agent-integration',
            },
          ],
        },
        {
          label: 'Reference',
          translations: { es: 'Referencia' },
          items: [
            {
              label: 'API Reference',
              translations: { es: 'Referencia API' },
              slug: 'reference/api',
            },
            {
              label: 'Common Errors',
              translations: { es: 'Errores comunes' },
              slug: 'reference/errors',
            },
          ],
        },
      ],
      plugins: [starlightThemeNext()],
    }),
  ],

  server: {
    allowedHosts: [
      'ngx-error-stack-docs-dev.wanderlee.site',
      'ngx-error-stack-docs.wanderlee.site',
    ],
  },

  vite: {
    plugins: [tailwindcss()],
  },
});
