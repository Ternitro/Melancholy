/**
 * 生成演示用的本地 SVG 资产：头像、站点图标、文章封面。
 * 运行：node scripts/gen-assets.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pub = path.join(root, 'public')
const write = (rel, content) => {
  const file = path.join(pub, rel)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}

const SERIF = `'SourceHanSerifCN-Regular','Source Han Serif SC','Noto Serif CJK SC','Songti SC','SimSun',serif`
const SANS = `Inter,ui-sans-serif,system-ui,'PingFang SC','Microsoft YaHei',sans-serif`
const MONO = `'Maple Mono',ui-monospace,Consolas,monospace`

/* ---------------- 头像 & 图标 ---------------- */

write(
  'avatar.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#c9bdd8"/>
      <stop offset=".55" stop-color="#8f7aa6"/>
      <stop offset="1" stop-color="#4a3b5c"/>
    </linearGradient>
    <radialGradient id="h" cx=".3" cy=".25" r=".8">
      <stop offset="0" stop-color="#fff" stop-opacity=".55"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="160" height="160" fill="url(#g)"/>
  <rect width="160" height="160" fill="url(#h)"/>
  <g stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round">
    <path d="M28 22 22 44"/><path d="M54 14 48 36"/><path d="M112 26 106 48"/><path d="M136 18 130 40"/><path d="M146 58 142 74"/>
  </g>
  <text x="80" y="112" text-anchor="middle" font-family="${SERIF}" font-size="86" fill="#fff" fill-opacity=".94">M</text>
</svg>
`,
)

write(
  'favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#665477"/>
  <text x="32" y="47" text-anchor="middle" font-family="${SERIF}" font-size="40" fill="#fff">M</text>
</svg>
`,
)

write('robots.txt', `User-agent: *\nAllow: /\n`)

/* ---------------- 文章封面 800×450 ---------------- */

const cover = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">${body}</svg>\n`

const covers = {
  'astro-solid': cover(`
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d1726"/><stop offset="1" stop-color="#1e2c47"/></linearGradient>
    <radialGradient id="glow" cx=".78" cy=".22" r=".6"><stop offset="0" stop-color="#e7a1b5" stop-opacity=".55"/><stop offset="1" stop-color="#e7a1b5" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="800" height="450" fill="url(#bg)"/>
  <rect width="800" height="450" fill="url(#glow)"/>
  <g fill="none" stroke="#e7a1b5" stroke-opacity=".55" stroke-width="1.5">
    <circle cx="590" cy="150" r="52"/><circle cx="590" cy="150" r="96" stroke-opacity=".35"/><circle cx="590" cy="150" r="142" stroke-opacity=".2"/><circle cx="590" cy="150" r="190" stroke-opacity=".12"/>
  </g>
  <circle cx="590" cy="150" r="26" fill="#e7a1b5"/>
  <circle cx="686" cy="150" r="7" fill="#fff"/><circle cx="498" cy="106" r="5" fill="#7fafd2"/>
  <g fill="#fff" fill-opacity=".5">
    <circle cx="70" cy="70" r="1.5"/><circle cx="130" cy="40" r="1"/><circle cx="240" cy="86" r="1.2"/><circle cx="420" cy="54" r="1.6"/><circle cx="730" cy="330" r="1.4"/><circle cx="700" cy="390" r="2"/><circle cx="60" cy="360" r="1.2"/>
  </g>
  <text x="88" y="86" font-family="${MONO}" font-size="15" letter-spacing="4" fill="#e7a1b5">ASTRO × SOLIDJS</text>
  <text x="88" y="158" font-family="${SERIF}" font-size="60" fill="#fff">岛屿与信号</text>
  <text x="88" y="204" font-family="${SANS}" font-size="17" fill="#fff" fill-opacity=".62">在静态页面里，安放恰到好处的交互</text>
  <path d="M88 236h64" stroke="#e7a1b5" stroke-width="2"/>
`),
  islands: cover(`
  <defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e3a3d"/><stop offset="1" stop-color="#155e5a"/></linearGradient></defs>
  <rect width="800" height="450" fill="url(#sea)"/>
  <g fill="none" stroke="#9fe3d3" stroke-opacity=".28" stroke-width="1.4">
    <path d="M-20 330c120-40 200 20 320 0s220-60 340-16 180 36 260 8"/>
    <path d="M-20 370c120-40 200 20 320 0s220-60 340-16 180 36 260 8"/>
    <path d="M-20 410c120-40 200 20 320 0s220-60 340-16 180 36 260 8"/>
  </g>
  <g fill="#9fe3d3">
    <ellipse cx="190" cy="250" rx="96" ry="34" fill-opacity=".22"/><ellipse cx="500" cy="222" rx="132" ry="46" fill-opacity=".18"/><ellipse cx="682" cy="268" rx="88" ry="22" fill-opacity=".25"/>
  </g>
  <circle cx="190" cy="250" r="7" fill="#e7a1b5"/><circle cx="500" cy="222" r="9" fill="#ffd98a"/><circle cx="682" cy="268" r="5" fill="#fff"/>
  <text x="88" y="116" font-family="${MONO}" font-size="15" letter-spacing="4" fill="#9fe3d3">ASTRO · ISLANDS</text>
  <text x="88" y="182" font-family="${SERIF}" font-size="58" fill="#f2fbf8">让页面该静的地方静下来</text>
`),
  colors: cover(`
  <defs>
    <linearGradient id="lb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6eef7"/><stop offset="1" stop-color="#e5d5ef"/></linearGradient>
    <radialGradient id="b1" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ad526c"/><stop offset="1" stop-color="#ad526c" stop-opacity="0"/></radialGradient>
    <radialGradient id="b2" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#476d89"/><stop offset="1" stop-color="#476d89" stop-opacity="0"/></radialGradient>
    <radialGradient id="b3" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d99a3f"/><stop offset="1" stop-color="#d99a3f" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="800" height="450" fill="url(#lb)"/>
  <circle cx="596" cy="160" r="190" fill="url(#b1)"/>
  <circle cx="690" cy="300" r="190" fill="url(#b2)"/>
  <circle cx="500" cy="330" r="170" fill="url(#b3)"/>
  <text x="88" y="84" font-family="${MONO}" font-size="15" letter-spacing="4" fill="#6b4a7a">CSS · COLOR-MIX</text>
  <text x="88" y="152" font-family="${SERIF}" font-size="56" fill="#241a2e">会呼吸的主题色</text>
  <text x="88" y="196" font-family="${SANS}" font-size="17" fill="#241a2e" fill-opacity=".62">一套变量，五种点缀，两种明暗</text>
`),
  search: cover(`
  <rect width="800" height="450" fill="#0f1420"/>
  <g fill="#1a2233"><rect x="88" y="300" width="420" height="12" rx="6"/><rect x="88" y="330" width="330" height="12" rx="6"/><rect x="88" y="360" width="380" height="12" rx="6"/></g>
  <rect x="88" y="330" width="118" height="12" rx="6" fill="#e7a1b5" fill-opacity=".8"/>
  <g transform="translate(560 170)" fill="none" stroke="#e7a1b5" stroke-width="10"><circle r="92"/><path d="m68 68 78 78" stroke-linecap="round"/></g>
  <circle cx="560" cy="170" r="122" fill="none" stroke="#e7a1b5" stroke-opacity=".2" stroke-width="1.5"/>
  <text x="88" y="76" font-family="${MONO}" font-size="15" letter-spacing="4" fill="#7fafd2">CLIENT-SIDE SEARCH</text>
  <text x="88" y="138" font-family="${SERIF}" font-size="46" fill="#fff">不依赖后端的搜索</text>
  <text x="88" y="182" font-family="${SANS}" font-size="17" fill="#fff" fill-opacity=".6">一份索引、一个弹层，⌘K 随时唤起</text>
`),
  markdown: cover(`
  <rect width="800" height="450" fill="#f5f1e8"/>
  <rect x="0" y="0" width="800" height="450" fill="none"/>
  <g stroke="#c9bfae" stroke-width="1" stroke-opacity=".7"><path d="M40 96h720M40 140h720M40 184h720M40 228h720M40 272h720M40 316h720M40 360h720"/></g>
  <path d="M112 40v380" stroke="#c05a5a" stroke-width="1.5" stroke-opacity=".55"/>
  <g fill="#3a342b" fill-opacity=".78">
    <rect x="140" y="103" width="300" height="14" rx="3"/><rect x="140" y="147" width="440" height="14" rx="3"/><rect x="140" y="191" width="230" height="14" rx="3"/>
    <rect x="140" y="245" width="380" height="14" rx="3" fill="#ad526c"/><rect x="140" y="289" width="330" height="14" rx="3"/><rect x="140" y="333" width="410" height="14" rx="3"/>
  </g>
  <text x="596" y="62" font-family="${MONO}" font-size="15" letter-spacing="3" fill="#8a7a63"># MARKDOWN → RSS</text>
  <text x="600" y="106" font-family="${SERIF}" font-size="36" fill="#3a342b">正文即数据</text>
`),
  deploy: cover(`
  <defs><linearGradient id="dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f2a24"/><stop offset="1" stop-color="#164238"/></linearGradient></defs>
  <rect width="800" height="450" fill="url(#dg)"/>
  <g transform="translate(470 80)">
    <rect width="280" height="290" rx="14" fill="#0b1f1b" stroke="#7fd298" stroke-opacity=".35"/>
    <circle cx="26" cy="24" r="5" fill="#e77"/><circle cx="44" cy="24" r="5" fill="#ec5"/><circle cx="62" cy="24" r="5" fill="#7fd298"/>
    <g font-family="${MONO}" font-size="15" fill="#9fe3c2">
      <text x="22" y="72">$ pnpm build</text><text x="22" y="102" fill="#fff" fill-opacity=".55">building islands…</text><text x="22" y="130" fill="#fff" fill-opacity=".55">generating rss…</text><text x="22" y="158" fill="#fff" fill-opacity=".55">indexing search…</text>
      <text x="22" y="200" fill="#7fd298">✓ 24 pages in 3.2s</text><text x="22" y="236" fill="#e9b877">▸ deploy ready</text>
    </g>
  </g>
  <text x="88" y="84" font-family="${MONO}" font-size="15" letter-spacing="4" fill="#7fd298">STATIC · DEPLOY</text>
  <text x="88" y="152" font-family="${SERIF}" font-size="56" fill="#fff">上线前的清单</text>
  <text x="88" y="198" font-family="${SANS}" font-size="17" fill="#fff" fill-opacity=".62">缓存、域名、RSS 与 404</text>
`),
  default: cover(`
  <defs><linearGradient id="db" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14161c"/><stop offset="1" stop-color="#2b2233"/></linearGradient></defs>
  <rect width="800" height="450" fill="url(#db)"/>
  <circle cx="620" cy="130" r="120" fill="#e7a1b5" fill-opacity=".25"/><circle cx="680" cy="210" r="70" fill="#ad526c" fill-opacity=".5"/>
  <text x="88" y="140" font-family="${SERIF}" font-size="60" fill="#fff">Melancholy</text>
  <text x="88" y="190" font-family="${SANS}" font-size="18" fill="#fff" fill-opacity=".6">一个安静的 Astro 博客主题</text>
`),
}

for (const [name, svg] of Object.entries(covers)) write(`covers/${name}.svg`, svg)

console.log('Assets generated:', fs.readdirSync(path.join(pub, 'covers')).length, 'covers')
