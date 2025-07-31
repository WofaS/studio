import type { SVGProps } from 'react';

export function DiBuyLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <div className="flex items-center gap-2" {...props}>
        <svg
            role="img"
            aria-label="DiBuy Logo"
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-primary"
        >
            <path d="M7 2h10l4 8-8 8-8-8z"></path>
            <path d="M7 2L3 10l8 8 8-8-4-8"></path>
            <path d="M12 22L7 10"></path>
        </svg>
      <span className="font-headline font-bold text-2xl text-primary">DiBuy</span>
    </div>
  );
}