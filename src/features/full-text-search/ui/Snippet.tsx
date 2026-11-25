import { splitSnippet } from '../model/snippet';

export function Snippet({ value }: { value: string }) {
  return (
    <span>
      {splitSnippet(value).map((part, i) =>
        part.match ? (
          <mark key={i} className="rounded bg-mark px-0.5 text-inherit">
            {part.text}
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </span>
  );
}
