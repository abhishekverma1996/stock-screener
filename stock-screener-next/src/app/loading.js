import { Box, LinearProgress, Typography } from '@mui/material';

export default function Loading() {
  return (
    <Box sx={{ px: { xs: 1, sm: 2, md: 3 }, py: { xs: 2, md: 3 } }}>
      <LinearProgress />
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Loading page...
      </Typography>
    </Box>
  );
}
