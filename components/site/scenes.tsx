import type { Domain } from "@/lib/db/domain";
import { JOURNEY_KEY, SAMPLE_WORDS, alphabet, shiftWord, wordFacts } from "@/lib/journey";

export type SceneLabels = { word: string; letters: string; first: string; language: string; distinct: string; browser: string; server: string; ar: string; en: string };
type SceneProps = { word: string; labels: SceneLabels };

/** Seven drawings of the same word, one per unit world. viewBox 400×300; the final frame reads without motion. */
const fit = (text: string, width: number, max: number) => Math.min(max, width / ([...text].length * 0.66));

function Chip({ text, x, y, className, solid = false }: { text: string; x: number; y: number; className?: string; solid?: boolean }) {
  const size = fit(text, 128, 26);
  const w = Math.max(58, [...text].length * size * 0.66 + 26);
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={className}>
        <rect x={-w / 2} y={-21} width={w} height={42} rx={13} className={solid ? "fill-accent" : "fill-surface"} stroke="var(--accent)" strokeWidth={2} />
        <text textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight={800} className={solid ? "fill-paper" : "fill-ink"}>{text}</text>
      </g>
    </g>
  );
}

const Small = ({ x, y, children, className = "fill-pencil" }: { x: number; y: number; children: React.ReactNode; className?: string }) => (
  <text x={x} y={y} textAnchor="middle" fontSize={15} fontWeight={600} className={className}>{children}</text>
);

function Society({ word }: SceneProps) {
  const n = [[58, 232], [118, 92], [208, 206], [272, 74], [308, 222]] as const;
  const extra = [[0, 2], [1, 3], [2, 4]] as const;
  return (
    <>
      {extra.map(([a, b]) => <line key={`${a}${b}`} x1={n[a][0]} y1={n[a][1]} x2={n[b][0]} y2={n[b][1]} className="v2-wire" strokeWidth={2} />)}
      {n.slice(1).map(([x, y], i) => <line key={i} x1={n[i]![0]} y1={n[i]![1]} x2={x} y2={y} pathLength={1} className="v2-live jn-draw" strokeWidth={3} style={{ animationDelay: `${i * 0.38}s` }} />)}
      {n.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r={19} className="fill-surface" stroke="var(--accent)" strokeWidth={2} />
          <circle cy={-5} r={5} className="fill-accent" />
          <path d="M-10 10a10 9 0 0 1 20 0" className="fill-accent" />
        </g>
      ))}
      <g className="jn-hop"><Chip text={word} x={0} y={0} solid /></g>
    </>
  );
}

function Cipher({ word }: SceneProps) {
  const letters = [...alphabet(wordFacts(word).script)].slice(0, 14);
  const ring = (r: number, size: number) => letters.map((c, i) => (
    <text key={c} transform={`rotate(${(i * 360) / letters.length}) translate(0 ${-r})`} textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight={600} className="fill-ink">{c}</text>
  ));
  return (
    <>
      <g transform="translate(200 150)">
        <circle r={86} className="fill-surface" stroke="var(--accent)" strokeWidth={2} />
        {ring(72, 15)}
        <g className="jn-turn" style={{ ["--turn" as string]: `${(-JOURNEY_KEY * 360) / letters.length}deg` }}>
          <circle r={57} fill="color-mix(in srgb, var(--accent) 18%, var(--surface))" stroke="var(--accent)" strokeWidth={2} />
          {ring(43, 14)}
        </g>
        <path d="M-7 -98h14l-7 13z" className="fill-accent" />
        <circle r={25} className="fill-accent" />
        <text textAnchor="middle" dominantBaseline="central" fontSize={20} fontWeight={800} className="fill-paper">+{JOURNEY_KEY}</text>
      </g>
      <Chip text={word} x={200} y={27} />
      <Chip text={shiftWord(word, JOURNEY_KEY)} x={200} y={273} solid className="jn-late jn-pop" />
    </>
  );
}

function Protocol({ word, labels }: SceneProps) {
  return (
    <>
      <rect x={10} y={76} width={88} height={148} rx={14} className="fill-surface" stroke="var(--accent)" strokeWidth={2} />
      <path d="M10 104h88" stroke="var(--accent)" strokeWidth={2} />
      <circle cx={25} cy={90} r={4} className="fill-accent" /><circle cx={39} cy={90} r={4} className="fill-accent" opacity={0.5} />
      <path d="M26 128h56M26 148h40M26 168h50" className="v2-wire" strokeWidth={5} />
      {[76, 128, 180].map((y) => (
        <g key={y}><rect x={302} y={y} width={88} height={44} rx={10} className="fill-surface" stroke="var(--accent)" strokeWidth={2} /><circle cx={320} cy={y + 22} r={5} className="fill-accent" /><path d={`M338 ${y + 22}h36`} className="v2-wire" strokeWidth={5} /></g>
      ))}
      <Small x={54} y={252}>{labels.browser}</Small>
      <Small x={346} y={252}>{labels.server}</Small>
      <path d="M104 112H296M286 104l10 8-10 8" fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M296 192H104M114 184l-10 8 10 8" fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="jn-late jn-fade" />
      <Chip text={word} x={200} y={112} className="jn-go" />
      <Chip text="200 OK" x={200} y={192} solid className="jn-late jn-back" />
    </>
  );
}

function Swatch({ word }: SceneProps) {
  const size = fit(word, 330, 92);
  return (
    <>
      <g className="v2-wire" strokeWidth={1.5} strokeDasharray="3 6">
        {[80, 140, 200, 260, 320].map((x) => <path key={x} d={`M${x} 16V284`} />)}
        <path d="M20 66H380M20 176H380" />
      </g>
      <g transform="translate(200 122)">
        <text textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight={800} className="fill-accent jn-grow">{word}</text>
      </g>
      {["society", "cipher", "protocol", "swatch", "signal"].map((d, i) => (
        <g key={d} transform={`translate(${80 + i * 60} 236)`}>
          <rect x={-22} y={-22} width={44} height={44} rx={12} fill={`var(--d-${d})`} className="jn-pop" style={{ animationDelay: `${0.5 + i * 0.09}s` }} stroke={d === "swatch" ? "var(--ink)" : "none"} strokeWidth={3} />
        </g>
      ))}
    </>
  );
}

function Data({ word, labels }: SceneProps) {
  const cols = [76, 180, 270, 347];
  const rows = [...SAMPLE_WORDS.slice(0, 3), word];
  return (
    <>
      <rect x={12} y={28} width={376} height={244} rx={16} className="fill-surface" stroke="var(--ruling)" strokeWidth={2} />
      {[labels.word, labels.letters, labels.first, labels.language].map((h, i) => <text key={h} x={cols[i]} y={58} textAnchor="middle" fontSize={13} fontWeight={600} className="fill-pencil">{h}</text>)}
      {rows.map((w, r) => {
        const f = wordFacts(w);
        const mine = r === rows.length - 1;
        const cells = [w, String(f.letters), f.first, f.script === "ar" ? labels.ar : labels.en];
        return (
          <g key={r} className={mine ? "jn-row" : undefined}>
            {mine ? <rect x={18} y={218} width={364} height={46} rx={12} className="fill-accent" /> : <path d={`M12 ${76 + r * 48}H388`} stroke="var(--ruling)" strokeWidth={1.5} />}
            {cells.map((c, i) => <text key={i} x={cols[i]} y={76 + r * 48 + (mine ? 21 : 24)} textAnchor="middle" dominantBaseline="central" fontSize={i === 0 ? fit(c, 120, 19) : 17} fontWeight={mine ? 800 : 600} className={mine ? "fill-paper" : "fill-ink"}>{c}</text>)}
          </g>
        );
      })}
    </>
  );
}

function Scatter({ word, labels }: SceneProps) {
  const at = (w: string) => {
    const f = wordFacts(w);
    return [62 + f.letters * 25, 244 - f.distinct * 17] as const;
  };
  const [x, y] = at(word);
  return (
    <>
      <path d="M62 24V244H384" fill="none" stroke="var(--pencil)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Small x={222} y={276}>{labels.letters}</Small>
      <g transform="rotate(-90 34 134)"><Small x={34} y={138}>{labels.distinct}</Small></g>
      {SAMPLE_WORDS.map((w) => { const [cx, cy] = at(w); return <circle key={w} cx={cx} cy={cy} r={6} className="fill-pencil" opacity={0.55} />; })}
      <path d={`M${x} 244V${y}H62`} fill="none" stroke="var(--accent)" strokeWidth={2} strokeDasharray="4 5" className="jn-late jn-fade" />
      <g className="jn-drop">
        <circle cx={x} cy={y} r={11} className="fill-accent" />
        <text x={Math.min(300, Math.max(130, x))} y={y - 24} textAnchor="middle" fontSize={22} fontWeight={800} className="fill-ink">{word}</text>
      </g>
    </>
  );
}

function Neuron({ word, labels }: SceneProps) {
  const f = wordFacts(word);
  const hidden = [60, 120, 180, 240];
  const outputs = [{ y: 92, script: "ar", label: labels.ar }, { y: 208, script: "en", label: labels.en }] as const;
  return (
    <>
      {hidden.map((y, i) => <line key={y} x1={150} y1={150} x2={228} y2={y} pathLength={1} className="v2-live jn-draw" strokeWidth={2} style={{ animationDelay: `${i * 0.08}s` }} />)}
      {hidden.flatMap((y) => outputs.map((o) => <line key={`${y}${o.y}`} x1={228} y1={y} x2={330} y2={o.y} pathLength={1} className={o.script === f.script ? "v2-live jn-draw" : "v2-wire"} strokeWidth={2} style={{ animationDelay: "0.6s" }} />))}
      <Chip text={word} x={88} y={150} />
      {hidden.map((y, i) => <circle key={y} cx={228} cy={y} r={14} className="fill-surface jn-pop" stroke="var(--accent)" strokeWidth={2} style={{ animationDelay: `${0.35 + i * 0.08}s` }} />)}
      {outputs.map((o) => {
        const win = o.script === f.script;
        const share = win ? f.share : 1 - f.share;
        return (
          <g key={o.script}>
            <circle cx={330} cy={o.y} r={27} className="fill-surface" stroke="var(--accent)" strokeWidth={2} />
            {win && <circle cx={330} cy={o.y} r={27} className="fill-accent jn-late jn-pop" />}
            <text x={330} y={o.y} textAnchor="middle" dominantBaseline="central" fontSize={16} fontWeight={800} className={win ? "fill-paper" : "fill-ink"}>{Math.round(share * 100)}%</text>
            <Small x={330} y={o.y + 48} className="fill-ink">{o.label}</Small>
          </g>
        );
      })}
    </>
  );
}

function Programming({ word }: SceneProps) {
  return (
    <>
      <path d="M110 130v120h180V130" fill="none" stroke="var(--accent)" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      <g className="jn-drop"><Chip text={word} x={200} y={196} solid /></g>
    </>
  );
}

const SCENES: Record<Domain, (p: SceneProps) => React.ReactElement> = {
  society: Society, cipher: Cipher, protocol: Protocol, swatch: Swatch, data: Data, signal: Scatter, neuron: Neuron, programming: Programming,
};

export function Scene({ domain, description, ...props }: SceneProps & { domain: Domain; description: string }) {
  const Drawing = SCENES[domain];
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label={description} className="block h-auto w-full font-display">
      <Drawing {...props} />
    </svg>
  );
}
