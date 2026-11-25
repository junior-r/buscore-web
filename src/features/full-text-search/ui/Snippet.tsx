import { splitSnippet } from '../model/snippet';

export function Snippet({ value }: { value: string }) {
  return (
    <span>
      {splitSnippet(value).map((part, i) =>
        part.match ? (
          <mark key={i} className="rounded bg-amber-200 px-0.5 text-inherit dark:bg-amber-800">
            {part.text}
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </span>
  );
}
