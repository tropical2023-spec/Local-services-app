import { render, screen } from '@testing-library/react';
import PlaceholderHomePage from '../app/page';

it('renders the T1 placeholder route', () => {
  render(<PlaceholderHomePage />);
  expect(screen.getByText(/T1 scaffold/i)).toBeInTheDocument();
});
