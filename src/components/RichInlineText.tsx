import React from 'react';

interface RichInlineTextProps {
  text: string;
}

/** Safely renders **bold** and `code` markdown tokens without HTML injection. */
export const RichInlineText: React.FC<RichInlineTextProps> = ({ text }) => {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
          return (
            <strong key={idx} className="font-semibold">
              {tok.slice(2, -2)}
            </strong>
          );
        }
        if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
          return (
            <code
              key={idx}
              className="px-1 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono text-[11px]"
            >
              {tok.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={idx}>{tok}</React.Fragment>;
      })}
    </>
  );
};
