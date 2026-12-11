import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import theme from './theme';
import { Outlet } from 'react-router-dom';
import { ToastProvider } from './components/ui';

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ToastProvider>
        <Outlet />
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
