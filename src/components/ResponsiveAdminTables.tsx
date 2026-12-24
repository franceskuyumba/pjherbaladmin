'use client';

import { useEffect } from 'react';

export default function ResponsiveAdminTables() {
  useEffect(() => {
    const root = document.querySelector('main');
    if (!root) return;

    const enhance = () => {
      root.querySelectorAll('table').forEach((table) => {
        const headers = Array.from(table.querySelectorAll('thead th')).map((cell) =>
          (cell.textContent || '').trim()
        );
        if (!headers.length) return;

        table.classList.add('rt-cards');
        table.querySelectorAll('tbody tr').forEach((row) => {
          const cells = Array.from(row.children) as HTMLElement[];
          if (
            cells.length !== headers.length ||
            cells.some((cell) => cell.colSpan > 1 || cell.rowSpan > 1)
          ) return;

          cells.forEach((cell, index) => {
            if (cell.dataset.label !== headers[index]) {
              cell.dataset.label = headers[index];
            }
          });
        });
      });
    };

    enhance();
    let frame = 0;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(enhance);
    });
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
