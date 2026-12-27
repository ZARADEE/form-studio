type DesktopCommand = 'new-project' | 'open-project' | 'save-local' | 'save-project' | 'export-react' | 'before-close';
declare global {
  interface Window {
    formDesktop?: {
      info: () => Promise<{ version: string; platform: string }>;
      save: (payload: { name: string; data: Uint8Array }) => Promise<{ canceled: boolean; name?: string }>;
      open: () => Promise<{ name: string; data: Uint8Array } | null>;
      mountSource: (html: string) => Promise<string>;
      releaseSource: (url: string) => Promise<void>;
      closeReady: () => void;
      onCommand: (callback: (command: DesktopCommand) => void) => () => void;
    };
  }
}
export const isDesktop = () => !!window.formDesktop;
export async function openNativeProject() {
  const result = await window.formDesktop?.open();
  return result ? new File([new Uint8Array(result.data)], result.name) : null;
}
