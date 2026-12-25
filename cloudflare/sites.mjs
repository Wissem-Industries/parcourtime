/** Sites written by build.mjs. `dynamic`: addresses answered by a program, never by a file. */
export const SITES = {
  dynamic: new Set(),
  list: [
    {
      name: 'parcourtime',
      config: 'wrangler.jsonc',
      host: 'parcourtime.wissem.pro',
      pages: ['/'],
      files: ['/health'],
      notFound: { '': 'fr' },
      // Asked by compare.mjs on top of the pages and the files.
      compare: ['/unknown', '/unknown/page', '/agenda/1999-2000.ics', '/?campagne=2025-2026'],
    },
  ],
}
