import type { Schematic } from '../api/schematic.queries';
import { waveLevels, wavePoints } from '../model/wave';

const W = 36;
const H = 22;

/** Power-sequence timing view from the WaveDrom rendering (simple SVG, no extra dependency). */
export function TimingDiagram({ wavedrom }: { wavedrom: NonNullable<Schematic['wavedrom']> }) {
  const columns = Math.max(...wavedrom.signal.map((s) => s.wave.length));
  return (
    <figure aria-label={wavedrom.head.text} className="overflow-x-auto">
      <table className="text-xs">
        <tbody>
          {wavedrom.signal.map((s) => (
            <tr key={s.name}>
              <th scope="row" className="pr-3 text-left font-mono font-normal">
                {s.name}
              </th>
              <td>
                <svg width={columns * W} height={H} className="text-amber-600 dark:text-amber-400">
                  <polyline points={wavePoints(waveLevels(s.wave), W, H)} fill="none" stroke="currentColor" strokeWidth={2} />
                </svg>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
