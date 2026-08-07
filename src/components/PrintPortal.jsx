import { createPortal } from 'react-dom';

export default function PrintPortal({ children }) {
  const printRoot = document.getElementById('print-root');
  if (!printRoot) return null;
  return createPortal(children, printRoot);
}