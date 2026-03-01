'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Box,
  Container,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import SearchIcon from '@mui/icons-material/Search';
import CollectionsIcon from '@mui/icons-material/Collections';
import BusinessIcon from '@mui/icons-material/Business';
import HomeIcon from '@mui/icons-material/Home';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';

const drawerWidth = 240;
const miniDrawerWidth = 64;

const navItems = [
  { text: 'Dashboard', href: '/', icon: <DashboardIcon /> },
  { text: 'Single Stock', href: '/single-stock', icon: <SearchIcon /> },
  { text: 'NSE Stocks', href: '/multi-stock', icon: <CollectionsIcon /> },
  { text: 'BSE Stocks', href: '/bse', icon: <BusinessIcon /> },
  { text: 'Watchlist', href: '/watchlist', icon: <PlaylistAddCheckIcon /> },
];

const sidebarItems = [
  { text: 'Home', href: '/', icon: <HomeIcon /> },
  { text: 'Analyze Stock', href: '/single-stock', icon: <SearchIcon /> },
  { text: 'Scan Stocks', href: '/multi-stock', icon: <CollectionsIcon /> },
  { text: 'BSE Stocks', href: '/bse', icon: <CollectionsIcon /> },
  { text: 'Watchlist', href: '/watchlist', icon: <PlaylistAddCheckIcon /> },
];

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const targets = [...new Set([...navItems, ...sidebarItems].map((item) => item.href))];
    targets.forEach((href) => router.prefetch(href));
  }, [router]);

  const handleDrawerToggle = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 900) {
      setMobileOpen((prev) => !prev);
    } else {
      setSidebarOpen((prev) => !prev);
    }
  };

  const drawer = (
    <Box sx={{ overflow: 'auto', bgcolor: '#1a1a2e', minHeight: '100vh', color: 'white' }}>
      <Toolbar />
      <List>
        {sidebarItems.map((item) => (
          <ListItem
            button
            key={item.text}
            component={Link}
            href={item.href}
            prefetch
            onMouseEnter={() => router.prefetch(item.href)}
            sx={{
              color: 'rgba(255, 255, 255, 0.8)',
              '&:hover': {
                bgcolor: 'rgba(255, 255, 255, 0.1)',
                color: 'white',
              },
              bgcolor: pathname === item.href ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
              borderLeft: pathname === item.href ? '3px solid #0dcaf0' : '3px solid transparent',
              justifyContent: sidebarOpen ? 'initial' : 'center',
              px: sidebarOpen ? 2 : 1,
            }}
          >
            <ListItemIcon sx={{ color: 'inherit', minWidth: sidebarOpen ? 40 : 0, mr: sidebarOpen ? 1.5 : 0, justifyContent: 'center' }}>
              {item.icon}
            </ListItemIcon>
            <ListItemText primary={item.text} sx={{ opacity: sidebarOpen ? 1 : 0, display: sidebarOpen ? 'block' : 'none' }} />
          </ListItem>
        ))}
        {/* <Divider sx={{ bgcolor: 'rgba(255, 255, 255, 0.2)', my: 1 }} />
        <ListItem
          button
          component="a"
          href="/docs"
          target="_blank"
          sx={{ color: 'rgba(255, 255, 255, 0.8)', '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)', color: 'white' } }}
        >
          <ListItemIcon sx={{ color: 'inherit', minWidth: 40 }}><MenuBookIcon /></ListItemIcon>
          <ListItemText primary="Documentation" />
        </ListItem>
        <ListItem
          button
          component="a"
          href="https://github.com"
          target="_blank"
          sx={{ color: 'rgba(255, 255, 255, 0.8)', '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)', color: 'white' } }}
        >
          <ListItemIcon sx={{ color: 'inherit', minWidth: 40 }}><GitHubIcon /></ListItemIcon>
          <ListItemText primary="GitHub" />
        </ListItem> */}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>

      {/* AppBar */}
      <AppBar
        position="fixed"
        sx={{
          bgcolor: '#111827',
          zIndex: (theme) => theme.zIndex.drawer + 1,
        }}
      >
        <Toolbar>
          <IconButton color="inherit" edge="start" onClick={handleDrawerToggle} sx={{ mr: 1 }}>
            <MenuIcon />
          </IconButton>

          <Typography
            variant="h6"
            component={Link}
            href="/"
            sx={{ flexGrow: 1, textDecoration: 'none', color: 'white', fontWeight: 700 }}
          >
            <TrendingUpIcon sx={{ mr: 1 }} />
            Stock Screener
          </Typography>

          {navItems.map((item) => (
            <Button
              key={item.text}
              component={Link}
              href={item.href}
              prefetch
              onMouseEnter={() => router.prefetch(item.href)}
              sx={{
                display: { xs: 'none', md: 'inline-flex' },
                color: 'white',
                mx: 1,
                bgcolor: pathname === item.href ? 'rgba(255,255,255,0.15)' : 'transparent',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' },
              }}
            >
              {item.text}
            </Button>
          ))}
        </Toolbar>
      </AppBar>

      {/* Desktop Sidebar */}
      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: 'none', md: 'block' },
          width: sidebarOpen ? drawerWidth : miniDrawerWidth,
          flexShrink: 0,
          transition: 'width 225ms cubic-bezier(0.4, 0.0, 0.6, 1) 0ms',
          [`& .MuiDrawer-paper`]: {
            width: sidebarOpen ? drawerWidth : miniDrawerWidth,
            boxSizing: 'border-box',
            bgcolor: '#0f172a',
            color: 'white',
            overflowX: 'hidden',
            transition: 'width 225ms cubic-bezier(0.4, 0.0, 0.6, 1) 0ms',
          },
        }}
      >
        <Toolbar />
        {drawer}
      </Drawer>

      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            bgcolor: '#0f172a',
            color: 'white',
          },
        }}
      >
        {drawer}
      </Drawer>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          pt: { xs: 2, md: 4 },
          px: { xs: 1, sm: 2, md: 4 },
          pb: { xs: 2, md: 4 },
          bgcolor: '#f3f4f6',
          minHeight: '100vh',
          transition: 'margin 225ms cubic-bezier(0.4, 0.0, 0.6, 1) 0ms',
        }}
      >
        <Toolbar />
        <Container maxWidth="xl" disableGutters>
          {children}
        </Container>
      </Box>
    </Box>
  );
}
