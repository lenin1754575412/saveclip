import { FormatSheet } from './FormatSheet';
import { PermissionGate } from './PermissionGate';

/** Renderiza la hoja de calidades y la pantalla de permiso del flujo de descarga. */
export function DownloadFlowModals({ sheet, gate }) {
  return (
    <>
      <FormatSheet {...sheet} />
      <PermissionGate {...gate} />
    </>
  );
}
