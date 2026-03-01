'use client';
import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1a1a2e',
      light: '#16213e',
      dark: '#0f3460',
    },
    secondary: {
      main: '#16213e',
    },
    success: {
      main: '#198754',
    },
    danger: {
      main: '#dc3545',
    },
    info: {
      main: '#0dcaf0',
    },
    warning: {
      main: '#ffc107',
    },
    background: {
      default: '#f8f9fa',
    },
  },
  typography: {
    fontFamily: "'Segoe UI', 'Roboto', 'Helvetica', 'Arial', sans-serif",
    h1: {
      fontWeight: 700,
    },
    h2: {
      fontWeight: 700,
    },
    h3: {
      fontWeight: 600,
    },
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 600,
        },
        contained: {
          background: 'linear-gradient(135deg, #0f3460, #16213e)',
          '&:hover': {
            background: 'linear-gradient(135deg, #16213e, #0f3460)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
          transition: 'all 0.3s ease',
          overflow: 'hidden',
          '&:hover': {
            boxShadow: '0 8px 15px rgba(0, 0, 0, 0.15)',
            transform: 'translateY(-3px)',
          },
        },
      },
    },
    MuiCardHeader: {
      styleOverrides: {
        root: {
          background: 'linear-gradient(135deg, #16213e, #0f3460)',
          color: 'white',
          padding: '15px 20px',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
            '& fieldset': {
              borderColor: '#e9ecef',
              borderWidth: 2,
            },
            '&:hover fieldset': {
              borderColor: '#0f3460',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#0f3460',
            },
          },
        },
      },
    },
  },
});

export default theme;
