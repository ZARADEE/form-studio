import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import './styles/app.css';
import './styles/gallery.css';
import './styles/controls.css';
import './core/renderer/renderer.css';

class AppBoundary extends Component<{ children: ReactNode }, { error: string }> {
  state = { error: '' };
  static getDerivedStateFromError(error: Error) { return { error: error.message }; }
  render() { return this.state.error ? <div className="app-crash"><h1>工作空间遇到了问题</h1><p>{this.state.error}</p><button onClick={() => location.reload()}>重新打开</button></div> : this.props.children; }
}

createRoot(document.getElementById('root')!).render(<AppBoundary><App /></AppBoundary>);
