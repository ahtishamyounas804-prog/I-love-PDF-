import React from 'react';

interface ToolIconProps {
  toolId: string;
  bg: string;
  accent: string;
  size?: number;
}

export const ToolIcon: React.FC<ToolIconProps> = ({
  toolId,
  bg,
  accent,
  size = 40,
}) => {
  const renderGlyph = () => {
    switch (toolId) {
      case 'merge-pdf':
        return (
          <g>
            <rect x="6" y="6" width="14" height="14" rx="2.5" fill={accent} />
            <rect x="16" y="16" width="14" height="14" rx="2.5" fill={bg} />
            <path d="M11 11L15 15M15 15V12M15 15H12" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M25 25L21 21M21 21V24M21 21H24" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      case 'split-pdf':
        return (
          <g>
            <rect x="6" y="6" width="14" height="14" rx="2.5" fill={accent} />
            <rect x="16" y="16" width="14" height="14" rx="2.5" fill={bg} />
            <path d="M15 15L10 10M10 10V13M10 10H13" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M21 21L26 26M26 26V23M26 26H23" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      case 'compress-pdf':
        return (
          <g>
            <rect x="7" y="7" width="10" height="10" rx="2" fill={bg} />
            <rect x="19" y="7" width="10" height="10" rx="2" fill={accent} />
            <rect x="7" y="19" width="10" height="10" rx="2" fill={accent} />
            <rect x="19" y="19" width="10" height="10" rx="2" fill={bg} />
            <path d="M10 10L14 14M26 10L22 14M10 26L14 22M26 26L22 22" stroke="#FFF" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        );
      case 'pdf-to-word':
      case 'word-to-pdf':
        return (
          <g>
            <rect x="6" y="6" width="13" height="13" rx="2" fill="#E8EEF9" />
            <rect x="13" y="12" width="17" height="18" rx="2.5" fill={bg} />
            <text x="21.5" y="25" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700" fontFamily="sans-serif">
              W
            </text>
            <path d="M10 10L14 14" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      case 'pdf-to-powerpoint':
      case 'powerpoint-to-pdf':
        return (
          <g>
            <rect x="6" y="6" width="13" height="13" rx="2" fill="#FBE8E0" />
            <rect x="13" y="12" width="17" height="18" rx="2.5" fill={bg} />
            <text x="21.5" y="25" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700" fontFamily="sans-serif">
              P
            </text>
            <path d="M10 10L14 14" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      case 'pdf-to-excel':
      case 'excel-to-pdf':
        return (
          <g>
            <rect x="6" y="6" width="13" height="13" rx="2" fill="#E2F4E6" />
            <rect x="13" y="12" width="17" height="18" rx="2.5" fill={bg} />
            <text x="21.5" y="25" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700" fontFamily="sans-serif">
              X
            </text>
            <path d="M10 10L14 14" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      case 'pdf-to-jpg':
      case 'jpg-to-pdf':
        return (
          <g>
            <rect x="6" y="6" width="16" height="12" rx="2" fill="#FBF2D4" />
            <text x="14" y="14.5" textAnchor="middle" fill={accent} fontSize="6.5" fontWeight="800" fontFamily="sans-serif">
              JPG
            </text>
            <rect x="13" y="14" width="17" height="16" rx="2.5" fill={bg} />
            <circle cx="19" cy="20" r="2" fill="#FFF" />
            <path d="M15.5 27L20 22L23 25L25 23L28 27H15.5Z" fill="#FFF" />
          </g>
        );
      case 'edit-pdf':
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            <rect x="11" y="12" width="9" height="11" rx="1" stroke="#FFF" strokeWidth="1.6" fill="none" />
            <path d="M15.5 14V20M13.5 14H17.5" stroke="#FFF" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M21 21L26 14L28 16L23 23L20.5 23.5L21 21Z" fill="#FFF" />
          </g>
        );
      case 'sign-pdf':
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            <path d="M12 24C14 19 16 19 17 22C18 24 20 20 22 22L25 22" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M21 11L25 15L19 21L15 21L15 17L21 11Z" fill="#FFF" />
          </g>
        );
      case 'watermark-pdf':
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            <circle cx="18" cy="14" r="3.5" fill="#FFF" />
            <path d="M12 25H24V22C24 20.5 21.5 19.5 18 19.5C14.5 19.5 12 20.5 12 22V25Z" fill="#FFF" />
          </g>
        );
      case 'rotate-pdf':
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            <path d="M23 15A6 6 0 1 0 22 22" stroke="#FFF" strokeWidth="2" strokeLinecap="round" fill="none" />
            <path d="M23 11V16H18" stroke="#FFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
        );
      case 'unlock-pdf':
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            <rect x="13" y="17" width="10" height="8" rx="1.5" fill="#FFF" />
            <path d="M15 17V14C15 12.2 16.3 11 18 11C19.3 11 20.4 11.7 20.8 13" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          </g>
        );
      case 'protect-pdf':
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            <rect x="13" y="17" width="10" height="8" rx="1.5" fill="#FFF" />
            <path d="M15 17V14.5C15 12.5 16.3 11.2 18 11.2C19.7 11.2 21 12.5 21 14.5V17" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          </g>
        );
      case 'page-numbers':
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            <text x="18" y="22.5" textAnchor="middle" fill="#FFF" fontSize="13" fontWeight="800" fontFamily="monospace">
              #1
            </text>
          </g>
        );
      case 'organize-pdf':
        return (
          <g>
            <rect x="7" y="7" width="9" height="10" rx="1.5" fill={bg} />
            <rect x="19" y="7" width="10" height="10" rx="1.5" fill={accent} />
            <rect x="7" y="19" width="10" height="10" rx="1.5" fill={accent} />
            <rect x="19" y="19" width="10" height="10" rx="1.5" fill={bg} />
          </g>
        );
      case 'crop-pdf':
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            <path d="M14 10V22H26M10 14H22V26" stroke="#FFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
        );
      case 'redact-pdf':
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            <rect x="11" y="12" width="14" height="3" rx="1" fill="#FFF" />
            <rect x="11" y="17" width="14" height="4" rx="1" fill="#1E1E24" />
            <rect x="11" y="23" width="10" height="2.5" rx="1" fill="#FFF" />
          </g>
        );
      case 'ai-summarizer':
      case 'translate-pdf':
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            {toolId === 'ai-summarizer' ? (
              <g fill="#FFF">
                <rect x="11" y="12" width="14" height="2.4" rx="1" />
                <rect x="11" y="17" width="11" height="2.4" rx="1" />
                <rect x="11" y="22" width="8" height="2.4" rx="1" />
              </g>
            ) : (
              <text x="18" y="22" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700" fontFamily="sans-serif">
                A⇄文
              </text>
            )}
          </g>
        );
      case 'pdf-to-markdown':
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            <text x="18" y="22" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="800" fontFamily="monospace">
              M↓
            </text>
          </g>
        );
      case 'create-workflow':
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            <circle cx="13" cy="13" r="2.2" fill="#FFF" />
            <circle cx="23" cy="18" r="2.2" fill="#FFF" />
            <circle cx="13" cy="23" r="2.2" fill="#FFF" />
            <path d="M15 14L21 17M21 19L15 22" stroke="#FFF" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        );
      default:
        return (
          <g>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={bg} />
            <path d="M13 12H19L23 16V24H13V12Z" stroke="#FFF" strokeWidth="1.8" strokeLinejoin="round" fill="none" />
            <path d="M19 12V16H23" stroke="#FFF" strokeWidth="1.6" strokeLinejoin="round" fill="none" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      {renderGlyph()}
    </svg>
  );
};
