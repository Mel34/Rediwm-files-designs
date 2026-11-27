import React from 'react';
import { FileEntry, XdgKind } from '../types/files';

export const RediwmAppIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3 6.5C3 5.39543 3.89543 4.5 5 4.5H9.17157C9.70201 4.5 10.2107 4.71071 10.5858 5.08579L11.7071 6.20711C11.8946 6.39464 12.149 6.5 12.4142 6.5H19C20.1046 6.5 21 7.39543 21 8.5V17.5C21 18.6046 20.1046 19.5 19 19.5H5C3.89543 19.5 3 18.6046 3 17.5V6.5Z"
      fill="#C82829"
    />
    <path
      d="M3 9.5H21V17.5C21 18.6046 20.1046 19.5 19 19.5H5C3.89543 19.5 3 18.6046 3 17.5V9.5Z"
      fill="#E03E36"
    />
    <path
      d="M12 10.6L8.2 13.7H9.6V17.2H11.3V14.9H12.7V17.2H14.4V13.7H15.8L12 10.6Z"
      fill="#16181C"
    />
  </svg>
);

export const FolderTileIcon: React.FC<{
  xdgKind?: XdgKind;
  readOnly?: boolean;
  className?: string;
}> = ({ xdgKind, readOnly, className = 'w-11 h-10' }) => {
  return (
    <svg viewBox="0 0 48 42" fill="none" className={className} aria-hidden="true">
      {/* Back tab */}
      <path
        d="M4 8C4 5.79086 5.79086 4 8 4H17.2C18.3 4 19.35 4.45 20.1 5.25L22.1 7.4C22.48 7.8 23.01 8 23.56 8H40C42.2091 8 44 9.79086 44 12V34C44 36.2091 42.2091 38 40 38H8C5.79086 38 4 36.2091 4 34V8Z"
        fill="#1E2127"
        stroke="#323741"
        strokeWidth="1.2"
      />
      {/* Front folder flap */}
      <path
        d="M4 13C4 11.3431 5.34315 10 7 10H41C42.6569 10 44 11.3431 44 13V34C44 36.2091 42.2091 38 40 38H8C5.79086 38 4 36.2091 4 34V13Z"
        fill="#272B33"
        stroke="#3A404C"
        strokeWidth="1"
      />
      {/* Subtle top highlight */}
      <line x1="6" y1="10.8" x2="42" y2="10.8" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />

      {/* Inner amber emblem matching Image 2 */}
      {xdgKind === 'documents' ? (
        <g>
          <circle cx="24" cy="24" r="6.5" fill="#D9822B" fillOpacity="0.16" />
          <rect x="20.5" y="19" width="7" height="9.5" rx="1.2" fill="#D9822B" />
          <line x1="22" y1="22" x2="26" y2="22" stroke="#1E2127" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="22" y1="24.5" x2="25" y2="24.5" stroke="#1E2127" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      ) : xdgKind === 'downloads' ? (
        <g>
          <circle cx="24" cy="24" r="6.5" fill="#D9822B" />
          <path
            d="M24 20.5V26.5M24 26.5L21.5 24M24 26.5L26.5 24"
            stroke="#1B1E24"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ) : xdgKind === 'music' ? (
        <g>
          <circle cx="24" cy="24" r="6.5" fill="#D9822B" />
          <path
            d="M25.5 20V25.5C25.5 26.33 24.83 27 24 27C23.17 27 22.5 26.33 22.5 25.5C22.5 24.67 23.17 24 24 24C24.28 24 24.54 24.08 24.76 24.21V21.3L27 20.7V19.6L25.5 20Z"
            fill="#1B1E24"
          />
        </g>
      ) : xdgKind === 'pictures' ? (
        <g>
          <circle cx="24" cy="24" r="6.5" fill="#D9822B" />
          <path d="M20.2 26.8L22.8 23.2L24.8 25.5L26.1 24L27.8 26.8H20.2Z" fill="#1B1E24" />
          <circle cx="25.6" cy="21.8" r="1" fill="#1B1E24" />
        </g>
      ) : xdgKind === 'videos' ? (
        <g>
          <circle cx="24" cy="24" r="6.5" fill="#D9822B" />
          <path d="M22.5 21.3L27.2 24L22.5 26.7V21.3Z" fill="#1B1E24" />
        </g>
      ) : readOnly ? (
        <g>
          <rect x="20.5" y="22.5" width="7" height="5.5" rx="1.2" fill="#9CA3AF" />
          <path d="M22 22.5V21C22 19.9 22.9 19 24 19C25.1 19 26 19.9 26 21V22.5" stroke="#9CA3AF" strokeWidth="1.4" />
        </g>
      ) : (
        <rect x="18" y="25" width="12" height="2.4" rx="1.2" fill="#D9822B" />
      )}
    </svg>
  );
};

export const FileTileIcon: React.FC<{
  entry: FileEntry;
  className?: string;
}> = ({ entry, className = 'w-11 h-11' }) => {
  if (entry.kind === 'image') {
    return (
      <div
        className={`${className} rounded-md bg-[#232730] border border-[#3a404c] p-1 flex items-center justify-center overflow-hidden`}
      >
        <div className="w-full h-full bg-[#f4f5f7] rounded-[3px] p-1 flex flex-col justify-between shadow-inner">
          <div className="h-1 w-4 bg-neutral-700 rounded-full mx-auto" />
          <div className="space-y-0.5">
            <div className="h-[2px] w-full bg-neutral-400" />
            <div className="h-[2px] w-4/5 bg-neutral-400" />
            <div className="h-[2px] w-full bg-neutral-300" />
            <div className="h-[2px] w-3/4 bg-neutral-400" />
          </div>
          <div className="h-1 w-5 bg-neutral-800 rounded-full ml-auto" />
        </div>
      </div>
    );
  }

  return (
    <svg viewBox="0 0 44 46" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 5C8 3.34315 9.34315 2 11 2H26.5L36 11.5V41C36 42.6569 34.6569 44 33 44H11C9.34315 44 8 42.6569 8 41V5Z"
        fill="#232730"
        stroke="#383E49"
        strokeWidth="1.2"
      />
      <path d="M26.5 2V10C26.5 10.8284 27.1716 11.5 28 11.5H36L26.5 2Z" fill="#313641" />
      {entry.kind === 'archive' ? (
        <g>
          <circle cx="22" cy="26" r="7" fill="#D9822B" />
          <path
            d="M22 22.5V29M22 29L19.4 26.4M22 29L24.6 26.4"
            stroke="#1B1E24"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ) : (
        <g>
          <circle cx="22" cy="26" r="7" fill="#D9822B" />
          <path
            d="M19.3 24.3L17.4 26L19.3 27.7M24.7 24.3L26.6 26L24.7 27.7M22.7 23.6L21.3 28.4"
            stroke="#1B1E24"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
};

export const DeviceTileIcon: React.FC<{
  kind: 'os-root' | 'usb' | 'external-ssd';
  className?: string;
}> = ({ kind, className = 'w-11 h-10' }) => {
  return (
    <svg viewBox="0 0 48 42" fill="none" className={className} aria-hidden="true">
      <rect
        x="5"
        y="7"
        width="38"
        height="28"
        rx="5"
        fill="#21252C"
        stroke="#393F4B"
        strokeWidth="1.2"
      />
      <path d="M6 27H42V30C42 32.7614 39.7614 35 37 35H11C8.23858 35 6 32.7614 6 30V27Z" fill="#181B20" />
      <circle cx="36.5" cy="31" r="1.4" fill="#D9822B" />
      {kind === 'os-root' ? (
        <g>
          <rect x="12" y="13" width="24" height="9" rx="2" fill="#2A2F38" />
          <path d="M16.5 19.5L19.5 15.5M23 19.5H28.5" stroke="#D9822B" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      ) : kind === 'usb' ? (
        <g>
          <rect x="19" y="11" width="10" height="12" rx="1.8" fill="#D9822B" fillOpacity="0.16" stroke="#D9822B" strokeWidth="1.3" />
          <circle cx="24" cy="17" r="2" fill="#D9822B" />
        </g>
      ) : (
        <g>
          <rect x="13" y="13" width="22" height="9" rx="2.5" fill="#D9822B" fillOpacity="0.14" stroke="#D9822B" strokeWidth="1.3" />
          <line x1="17" y1="17.5" x2="26" y2="17.5" stroke="#D9822B" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};

export const SidebarFolderThemeIcon: React.FC<{
  xdgKind?: XdgKind;
  active?: boolean;
  className?: string;
}> = ({ xdgKind = 'generic', active = false, className = 'w-[18px] h-[16px]' }) => {
  const strokeCol = active ? '#D9822B' : '#454C59';
  const bodyFill = active ? '#2E2A24' : '#252932';
  const tabFill = active ? '#24201B' : '#1D2027';

  return (
    <svg viewBox="0 0 20 18" fill="none" className={className} aria-hidden="true">
      <path
        d="M2 3.5C2 2.67157 2.67157 2 3.5 2H7.6C8.08 2 8.53 2.23 8.81 2.62L9.65 3.78C9.84 4.04 10.14 4.2 10.46 4.2H16.5C17.3284 4.2 18 4.87157 18 5.7V14.5C18 15.3284 17.3284 16 16.5 16H3.5C2.67157 16 2 15.3284 2 14.5V3.5Z"
        fill={tabFill}
        stroke={strokeCol}
        strokeWidth="1.2"
      />
      <path
        d="M2 6C2 5.17157 2.67157 4.5 3.5 4.5H16.5C17.3284 4.5 18 5.17157 18 6V14.5C18 15.3284 17.3284 16 16.5 16H3.5C2.67157 16 2 15.3284 2 14.5V6Z"
        fill={bodyFill}
        stroke={strokeCol}
        strokeWidth="1.1"
      />

      {xdgKind === 'downloads' ? (
        <path
          d="M10 7.6V12.4M10 12.4L7.7 10.2M10 12.4L12.3 10.2"
          stroke="#E58E35"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : xdgKind === 'documents' ? (
        <g>
          <rect x="7.2" y="7.2" width="5.6" height="6.4" rx="1" fill="#E58E35" />
          <line x1="8.4" y1="9.3" x2="11.6" y2="9.3" stroke="#1E2128" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="8.4" y1="11.3" x2="10.8" y2="11.3" stroke="#1E2128" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      ) : xdgKind === 'music' ? (
        <path
          d="M11.6 7.5V12.1C11.6 12.82 11.02 13.4 10.3 13.4C9.58 13.4 9 12.82 9 12.1C9 11.38 9.58 10.8 10.3 10.8C10.55 10.8 10.78 10.87 10.98 11V8.3L13.1 7.8V6.9L11.6 7.5Z"
          fill="#E58E35"
        />
      ) : xdgKind === 'pictures' ? (
        <g>
          <path d="M6.4 13L8.8 9.7L10.7 11.9L11.9 10.5L13.6 13H6.4Z" fill="#E58E35" />
          <circle cx="12.2" cy="8.4" r="1" fill="#E58E35" />
        </g>
      ) : xdgKind === 'videos' ? (
        <path d="M8.3 7.6L13.1 10.3L8.3 13V7.6Z" fill="#E58E35" />
      ) : xdgKind === 'desktop' ? (
        <g>
          <rect x="6.5" y="7.6" width="7" height="4.5" rx="0.9" stroke="#E58E35" strokeWidth="1.3" />
          <line x1="8.5" y1="13.6" x2="11.5" y2="13.6" stroke="#E58E35" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      ) : xdgKind === 'projects' ? (
        <path
          d="M8.2 8.7L6.3 10.3L8.2 11.9M11.8 8.7L13.7 10.3L11.8 11.9M10.5 8.1L9.5 12.5"
          stroke="#E58E35"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <rect x="6.8" y="10.4" width="6.4" height="1.7" rx="0.85" fill="#E58E35" />
      )}
    </svg>
  );
};

export const SidebarHomeThemeIcon: React.FC<{ active?: boolean; className?: string }> = ({
  active = false,
  className = 'w-[18px] h-[18px]',
}) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M3 9.2L10 3.3L17 9.2V16C17 16.5523 16.5523 17 16 17H4C3.44772 17 3 16.5523 3 16V9.2Z"
      fill={active ? '#2F2923' : '#252932'}
      stroke={active ? '#E58E35' : '#4C5463'}
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <path
      d="M2.2 9.4L10 2.8L17.8 9.4"
      stroke="#E04E39"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect x="8.2" y="11.5" width="3.6" height="5.5" rx="0.8" fill="#E58E35" />
  </svg>
);

export const SidebarTrashThemeIcon: React.FC<{
  active?: boolean;
  hasItems?: boolean;
  className?: string;
}> = ({ active = false, hasItems = false, className = 'w-[18px] h-[18px]' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M4.5 5.5H15.5L14.7 16.1C14.64 16.61 14.21 17 13.7 17H6.3C5.79 17 5.36 16.61 5.3 16.1L4.5 5.5Z"
      fill={active ? '#2F2923' : '#252932'}
      stroke={active ? '#E58E35' : '#4C5463'}
      strokeWidth="1.3"
    />
    <path d="M3.5 5.2H16.5" stroke={hasItems || active ? '#E58E35' : '#6A7282'} strokeWidth="1.5" strokeLinecap="round" />
    <path d="M8 3.2H12" stroke={hasItems || active ? '#E58E35' : '#6A7282'} strokeWidth="1.5" strokeLinecap="round" />
    <line x1="8.2" y1="8.5" x2="8.5" y2="14" stroke="#E58E35" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="11.8" y1="8.5" x2="11.5" y2="14" stroke="#E58E35" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const SidebarRecentThemeIcon: React.FC<{ active?: boolean; className?: string }> = ({
  active = false,
  className = 'w-[18px] h-[18px]',
}) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle
      cx="10"
      cy="10"
      r="7"
      fill={active ? '#2F2923' : '#252932'}
      stroke={active ? '#E58E35' : '#4C5463'}
      strokeWidth="1.3"
    />
    <path
      d="M10 6.2V10.2L12.8 11.9"
      stroke="#E58E35"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);


