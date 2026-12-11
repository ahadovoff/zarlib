/**
 * Qishki tun foni (faqat bezak, server komponent — JS yo'q):
 * osmon gradienti, shimol yog'dusi (aurora), miltillovchi yulduzlar va oy (qorong'i rejimda),
 * pastda qorli tog'lar, archa o'rmoni, derazasi yonib turgan uycha va chiroqli Yangi yil archasi.
 * Ranglar globals.css dagi .qish-fon o'zgaruvchilaridan olinadi (yorug'/qorong'i).
 */
export function QishFon() {
  return (
    <>
      {/* Oy sahifa bilan birga aylanadi (faqat tepada) — matn ustiga tushib qolmasligi uchun */}
      <div
        aria-hidden="true"
        className="qish-fon pointer-events-none absolute inset-x-0 top-0 -z-10 h-0"
      >
        <div className="qf-oy" />
      </div>
      <div
        aria-hidden="true"
        className="qish-fon pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="qf-osmon" />
        <div className="qf-aurora qf-aurora-1" />
        <div className="qf-aurora qf-aurora-2" />
        <div className="qf-yulduzlar qf-yulduzlar-1" />
        <div className="qf-yulduzlar qf-yulduzlar-2" />

        <svg
          className="qf-manzara"
          viewBox="0 0 1440 260"
          preserveAspectRatio="xMidYMax slice"
        >
          {/* Uzoq tog'lar */}
          <path
            className="qf-tog-1"
            d="M0 150L90 112L170 138L260 86L350 128L430 98L520 140L610 92L700 130L790 80L880 124L960 100L1050 136L1140 90L1230 126L1320 96L1440 134V260H0Z"
          />
          {/* Tog' cho'qqilaridagi qor */}
          <path
            className="qf-tog-qor"
            d="M245 95L260 86L276 96L268 100L260 95L252 101ZM598 100L610 92L624 101L615 104L609 99L603 104ZM776 89L790 80L805 90L797 93L790 88L783 94ZM1126 99L1140 90L1155 100L1147 103L1140 98L1133 104Z"
          />
          {/* O'rta tepaliklar */}
          <path
            className="qf-tog-2"
            d="M0 190C140 160 260 176 380 168C520 158 620 182 760 172C900 162 1010 150 1140 166C1260 180 1360 170 1440 160V260H0Z"
          />
          {/* Archa o'rmoni */}
          <g className="qf-ormon">
            {[
              [40, 186, 1],
              [78, 180, 0.8],
              [118, 184, 1.15],
              [300, 174, 0.9],
              [336, 170, 1.2],
              [372, 172, 0.85],
              [560, 176, 1],
              [598, 178, 0.75],
              [880, 168, 1.1],
              [918, 164, 0.8],
              [1180, 170, 1],
              [1214, 172, 1.25],
              [1250, 176, 0.85],
              [1390, 166, 1],
            ].map(([x, y, s], i) => (
              <path
                key={i}
                transform={`translate(${x} ${y}) scale(${s})`}
                d="M0 -46L-10 -26H-5L-15 -10H-8L-19 6H-2V14H2V6H19L8 -10H15L5 -26H10Z"
              />
            ))}
          </g>
          {/* Uycha: tutun, qorli tom va yonib turgan deraza */}
          <g transform="translate(520 168)">
            <path className="qf-uy" d="M-26 0V-24L0 -44L26 -24V0Z" />
            <path
              className="qf-uy-qor"
              d="M-31 -22L0 -48L31 -22L27 -19L0 -41L-27 -19Z"
            />
            <rect
              className="qf-deraza"
              x="-8"
              y="-20"
              width="11"
              height="10"
              rx="1.5"
            />
            <rect className="qf-uy" x="12" y="-46" width="6" height="12" />
            <circle className="qf-tutun" cx="16" cy="-54" r="4" />
            <circle className="qf-tutun qf-tutun-2" cx="20" cy="-64" r="5" />
          </g>
          {/* Oldingi qor qatlami */}
          <path
            className="qf-qor"
            d="M0 220C160 196 300 214 470 206C640 198 760 222 930 212C1090 202 1220 196 1440 210V260H0Z"
          />
          {/* Yangi yil archasi: chiroqlar va tilla yulduz */}
          <g transform="translate(905 214)">
            <path
              className="qf-archa"
              d="M0 -118L-22 -84H-12L-34 -54H-20L-46 -20H-4V0H4V-20H46L20 -54H34L12 -84H22Z"
            />
            <path
              className="qf-archa-qor"
              d="M0 -118L-22 -84H-12L-6 -92L0 -86L8 -94L12 -84H22ZM-34 -54H-20L-12 -60L-4 -54L6 -62L14 -54H20H34L20 -58L12 -66L0 -60L-14 -66ZM-46 -20H46L30 -26L16 -32L2 -24L-12 -32L-28 -26Z"
            />
            {[
              [-10, -92, "a"],
              [9, -88, "b"],
              [-18, -70, "c"],
              [2, -74, "d"],
              [17, -66, "a"],
              [-28, -44, "b"],
              [-10, -48, "d"],
              [10, -42, "c"],
              [28, -36, "a"],
              [-36, -26, "c"],
              [-16, -30, "a"],
              [18, -24, "b"],
              [38, -24, "d"],
            ].map(([x, y, r], i) => (
              <circle
                key={i}
                className={`qf-lampa qf-lampa-${r}`}
                cx={x}
                cy={y}
                r="2.6"
                style={{ animationDelay: `${(i % 5) * 0.37}s` }}
              />
            ))}
            <path
              className="qf-archa-yulduz"
              d="M0 -132L3.5 -123.5L12.5 -123L5.5 -117.5L8 -108.5L0 -113.5L-8 -108.5L-5.5 -117.5L-12.5 -123L-3.5 -123.5Z"
            />
            {/* Archa tagidagi sovg'alar */}
            <rect
              className="qf-sovga-1"
              x="-30"
              y="-10"
              width="16"
              height="12"
              rx="1.5"
            />
            <rect
              className="qf-sovga-2"
              x="14"
              y="-12"
              width="14"
              height="14"
              rx="1.5"
            />
            <path
              className="qf-lenta"
              d="M-22 -10V2M-30 -5H-14M21 -12V2M14 -6H28"
            />
          </g>
        </svg>
      </div>
    </>
  )
}
