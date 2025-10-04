import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ProfilePage from '@/app/(dashboard)/profile/page';
import { getProfile, updateProfile } from '@/lib/api/user';

jest.mock('@/lib/api/user');

const mockGetProfile = getProfile as jest.MockedFunction<typeof getProfile>;
const mockUpdateProfile = updateProfile as jest.MockedFunction<typeof updateProfile>;

describe('ProfilePage', () => {
  const mockProfile = {
    id: 'user-id',
    email: 'test@example.com',
    name: 'Test User',
    tenant_id: 'tenant-id',
    company_name: 'Test Company',
    subscription_status: 'trial' as const,
    subscription_expires_at: null,
    language_preference: 'es' as const,
    created_at: new Date('2025-01-15'),
  };

  beforeEach(() => {
    mockGetProfile.mockResolvedValue(mockProfile);
    mockUpdateProfile.mockClear();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile data', async () => {
    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('test@example.com')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Test Company')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Test User')).toBeInTheDocument();
    });
  });

  it('displays read-only fields correctly', async () => {
    render(<ProfilePage />);

    await waitFor(() => {
      const emailInput = screen.getByDisplayValue('test@example.com');
      const companyInput = screen.getByDisplayValue('Test Company');

      expect(emailInput).toBeDisabled();
      expect(companyInput).toBeDisabled();
    });
  });

  it('displays formatted created_at date', async () => {
    render(<ProfilePage />);

    await waitFor(() => {
      // date-fns format PPP should output something like "January 15th, 2025"
      const dateInput = screen.getByLabelText(/account created/i) as HTMLInputElement;
      expect(dateInput).toBeInTheDocument();
      expect(dateInput).toBeDisabled();
      // Check that the value contains the year
      expect(dateInput.value).toContain('2025');
    });
  });

  it('name field is editable', async () => {
    render(<ProfilePage />);

    await waitFor(() => {
      const nameInput = screen.getByDisplayValue('Test User');
      expect(nameInput).not.toBeDisabled();
    });
  });

  it('updates profile name on submit', async () => {
    const updatedProfile = { ...mockProfile, name: 'New Name' };
    mockUpdateProfile.mockResolvedValue(updatedProfile);

    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test User')).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(/name/i);
    fireEvent.change(nameInput, { target: { value: 'New Name' } });

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(mockUpdateProfile).toHaveBeenCalledWith('New Name');
      expect(screen.getByText(/profile updated successfully/i)).toBeInTheDocument();
    });
  });

  it('shows loading state during update', async () => {
    const updatedProfile = { ...mockProfile, name: 'New Name' };
    mockUpdateProfile.mockResolvedValue(updatedProfile);

    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test User')).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(/name/i);
    fireEvent.change(nameInput, { target: { value: 'New Name' } });

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    fireEvent.click(saveButton);

    // Check for loading state
    expect(screen.getByText(/saving\.\.\./i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/save changes/i)).toBeInTheDocument();
    });
  });

  it('shows error message when update fails', async () => {
    mockUpdateProfile.mockRejectedValue(new Error('Update failed'));

    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test User')).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(/name/i);
    fireEvent.change(nameInput, { target: { value: 'New Name' } });

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText(/update failed/i)).toBeInTheDocument();
    });
  });

  it('shows error message when profile fails to load', async () => {
    mockGetProfile.mockRejectedValue(new Error('Failed to load profile'));

    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.getByText(/failed to load profile/i)).toBeInTheDocument();
    });
  });

  it('updates displayed profile data after successful update', async () => {
    const updatedProfile = { ...mockProfile, name: 'Updated Name' };
    mockUpdateProfile.mockResolvedValue(updatedProfile);

    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test User')).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(/name/i);
    fireEvent.change(nameInput, { target: { value: 'Updated Name' } });

    const saveButton = screen.getByRole('button', { name: /save changes/i });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Updated Name')).toBeInTheDocument();
    });
  });
});
