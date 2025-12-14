import React, { useState, useRef, useEffect } from 'react';
import { FiDownload, FiFileText, FiChevronDown } from 'react-icons/fi';

const ExportDropdown = ({ disabled, onExportPdf, onExportWord }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const handlePdf = () => {
    setOpen(false);
    onExportPdf && onExportPdf();
  };

  const handleWord = () => {
    setOpen(false);
    onExportWord && onExportWord();
  };

  return (
    <div ref={ref} style={{ display: 'inline-block' }}>
      <button
        className="item-history-download-button"
        onClick={() => setOpen(s => !s)}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Export options"
        style={{ display: 'flex', alignItems: 'center', gap: 8 }}
      >
        <FiDownload /> Export
        <FiChevronDown />
      </button>

      {open && (
        <div
          role="menu"
          style={{
            position: 'absolute',
            right: 0,
            marginTop: 6,
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: 6,
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            zIndex: 60,
            minWidth: 200,
            overflow: 'hidden'
          }}
        >
          <button onClick={handlePdf} role="menuitem" style={{ display: 'flex', gap: 8, padding: '8px 12px', width: '100%', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer' }}>
            <FiDownload /> Export PDF
          </button>
          <button onClick={handleWord} role="menuitem" style={{ display: 'flex', gap: 8, padding: '8px 12px', width: '100%', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer' }}>
            <FiFileText /> Export Word
          </button>
        </div>
      )}
    </div>
  );
};

export default ExportDropdown;
