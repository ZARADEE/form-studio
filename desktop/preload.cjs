const { contextBridge, ipcRenderer } = require('electron');
const commands = new Set(['new-project', 'open-project', 'save-local', 'save-project', 'export-react', 'before-close']);
contextBridge.exposeInMainWorld('formDesktop', {
  info: () => ipcRenderer.invoke('desktop:info'),
  save: payload => ipcRenderer.invoke('desktop:save', payload),
  open: () => ipcRenderer.invoke('desktop:open'),
  mountSource: html => ipcRenderer.invoke('desktop:mount-source', html),
  releaseSource: url => ipcRenderer.invoke('desktop:release-source', url),
  closeReady: () => ipcRenderer.send('desktop:close-ready'),
  onCommand: callback => {
    const listener = (_event, command) => { if (commands.has(command)) callback(command); };
    ipcRenderer.on('desktop:command', listener);
    return () => ipcRenderer.removeListener('desktop:command', listener);
  },
});
