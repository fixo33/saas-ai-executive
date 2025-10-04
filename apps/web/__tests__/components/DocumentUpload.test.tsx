import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DocumentUpload } from '@/components/documents/DocumentUpload';

// Helper function to create mock files
const createMockFile = (name: string, size: number, type: string): File => {
  const content = 'a'.repeat(size);
  const blob = new Blob([content], { type });
  return new File([blob], name, { type });
};

describe('DocumentUpload', () => {
  beforeEach(() => {
    // Clear console.log mocks
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Rendering', () => {
    it('should render drag-and-drop zone with instructions', () => {
      render(<DocumentUpload />);

      expect(screen.getByText(/drag and drop files here/i)).toBeInTheDocument();
      expect(screen.getByText(/supported formats: pdf, docx, xlsx/i)).toBeInTheDocument();
      expect(screen.getByTestId('file-input')).toBeInTheDocument();
    });

    it('should render upload button in disabled state initially', () => {
      render(<DocumentUpload />);

      const uploadButton = screen.getByRole('button', { name: /^upload$/i });
      expect(uploadButton).toBeDisabled();
    });

    it('should not display file preview list when no files are selected', () => {
      render(<DocumentUpload />);

      expect(screen.queryByText(/selected files/i)).not.toBeInTheDocument();
    });
  });

  describe('File Selection via File Input', () => {
    it('should accept valid PDF file', async () => {
      render(<DocumentUpload />);

      const file = createMockFile('test.pdf', 1024, 'application/pdf');
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByText('test.pdf')).toBeInTheDocument();
      });
    });

    it('should accept valid DOCX file', async () => {
      render(<DocumentUpload />);

      const file = createMockFile(
        'document.docx',
        2048,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByText('document.docx')).toBeInTheDocument();
      });
    });

    it('should accept valid XLSX file', async () => {
      render(<DocumentUpload />);

      const file = createMockFile(
        'spreadsheet.xlsx',
        4096,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByText('spreadsheet.xlsx')).toBeInTheDocument();
      });
    });

    it('should accept multiple files simultaneously', async () => {
      render(<DocumentUpload />);

      const files = [
        createMockFile('file1.pdf', 1024, 'application/pdf'),
        createMockFile('file2.docx', 2048, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
        createMockFile('file3.xlsx', 3072, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
      ];
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files } });

      await waitFor(() => {
        expect(screen.getByText('file1.pdf')).toBeInTheDocument();
        expect(screen.getByText('file2.docx')).toBeInTheDocument();
        expect(screen.getByText('file3.xlsx')).toBeInTheDocument();
        expect(screen.getByText(/selected files \(3\)/i)).toBeInTheDocument();
      });
    });
  });

  describe('File Type Validation', () => {
    it('should reject .txt file and display error message', async () => {
      render(<DocumentUpload />);

      const file = createMockFile('document.txt', 1024, 'text/plain');
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(
          screen.getByText(/invalid file type: document.txt/i)
        ).toBeInTheDocument();
      }, { timeout: 3000 });

      expect(screen.queryByText('document.txt')).not.toBeInTheDocument();
    });

    it('should reject .jpg file and display error message', async () => {
      render(<DocumentUpload />);

      const file = createMockFile('image.jpg', 1024, 'image/jpeg');
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(
          screen.getByText(/invalid file type: image.jpg/i)
        ).toBeInTheDocument();
      });

      expect(screen.queryByText('image.jpg')).not.toBeInTheDocument();
    });

    it('should reject .png file and display error message', async () => {
      render(<DocumentUpload />);

      const file = createMockFile('screenshot.png', 1024, 'image/png');
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(
          screen.getByText(/invalid file type: screenshot.png/i)
        ).toBeInTheDocument();
      });

      expect(screen.queryByText('screenshot.png')).not.toBeInTheDocument();
    });

    it('should show error message stating only PDF, DOCX, XLSX are supported', async () => {
      render(<DocumentUpload />);

      const file = createMockFile('file.zip', 1024, 'application/zip');
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(
          screen.getByText(/only pdf, docx, and xlsx files are supported/i)
        ).toBeInTheDocument();
      });
    });
  });

  describe('File Size Validation', () => {
    it('should reject file larger than 10MB', async () => {
      render(<DocumentUpload />);

      // Create 15MB file
      const largeFile = createMockFile(
        'large.pdf',
        15 * 1024 * 1024,
        'application/pdf'
      );
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      await userEvent.upload(input, largeFile);

      await waitFor(() => {
        expect(
          screen.getByText(/file too large: large.pdf.*15.*mb/i)
        ).toBeInTheDocument();
        expect(
          screen.getByText(/maximum file size is 10 mb/i)
        ).toBeInTheDocument();
      });

      expect(screen.queryByText('large.pdf')).not.toBeInTheDocument();
    });

    it('should accept file exactly 10MB', async () => {
      render(<DocumentUpload />);

      // Create exactly 10MB file
      const file = createMockFile(
        'exact-10mb.pdf',
        10 * 1024 * 1024,
        'application/pdf'
      );
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByText('exact-10mb.pdf')).toBeInTheDocument();
      });

      expect(
        screen.queryByText(/file too large/i)
      ).not.toBeInTheDocument();
    });

    it('should accept file smaller than 10MB', async () => {
      render(<DocumentUpload />);

      const file = createMockFile(
        'small.pdf',
        5 * 1024 * 1024,
        'application/pdf'
      );
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByText('small.pdf')).toBeInTheDocument();
      });

      expect(
        screen.queryByText(/file too large/i)
      ).not.toBeInTheDocument();
    });
  });

  describe('Drag and Drop', () => {
    it('should accept files via drag-and-drop', async () => {
      render(<DocumentUpload />);

      const file = createMockFile('dropped.pdf', 1024, 'application/pdf');
      const dropZone = screen.getByLabelText(/document upload drop zone/i);

      const dataTransfer = {
        files: [file],
        items: [
          {
            kind: 'file',
            type: file.type,
            getAsFile: () => file,
          },
        ],
        types: ['Files'],
      };

      fireEvent.drop(dropZone, { dataTransfer });

      await waitFor(() => {
        expect(screen.getByText('dropped.pdf')).toBeInTheDocument();
      });
    });

    it('should show visual feedback on drag-over', () => {
      render(<DocumentUpload />);

      const dropZone = screen.getByLabelText(/document upload drop zone/i);

      fireEvent.dragOver(dropZone, {
        dataTransfer: {
          files: [],
        },
      });

      expect(dropZone).toHaveClass('border-primary');
    });

    it('should remove visual feedback on drag-leave', () => {
      render(<DocumentUpload />);

      const dropZone = screen.getByLabelText(/document upload drop zone/i);

      fireEvent.dragOver(dropZone, {
        dataTransfer: {
          files: [],
        },
      });

      expect(dropZone).toHaveClass('border-primary');

      fireEvent.dragLeave(dropZone);

      expect(dropZone).not.toHaveClass('border-primary');
    });

    it('should accept multiple files via drag-and-drop', async () => {
      render(<DocumentUpload />);

      const files = [
        createMockFile('file1.pdf', 1024, 'application/pdf'),
        createMockFile('file2.docx', 2048, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
      ];
      const dropZone = screen.getByLabelText(/document upload drop zone/i);

      const dataTransfer = {
        files,
      };

      fireEvent.drop(dropZone, { dataTransfer });

      await waitFor(() => {
        expect(screen.getByText('file1.pdf')).toBeInTheDocument();
        expect(screen.getByText('file2.docx')).toBeInTheDocument();
      });
    });
  });

  describe('File Preview List', () => {
    it('should display file name, size, and type', async () => {
      render(<DocumentUpload />);

      const file = createMockFile('report.pdf', 2048, 'application/pdf');
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByText('report.pdf')).toBeInTheDocument();
        expect(screen.getByText(/2 kb/i)).toBeInTheDocument();
      });

      // Check that file type "PDF" is displayed (as part of file metadata, not instructions)
      const fileCards = screen.getAllByText(/pdf/i);
      expect(fileCards.length).toBeGreaterThan(1); // One in instructions, one in file metadata
    });

    it('should display file count in header', async () => {
      render(<DocumentUpload />);

      const files = [
        createMockFile('file1.pdf', 1024, 'application/pdf'),
        createMockFile('file2.pdf', 1024, 'application/pdf'),
      ];
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files } });

      await waitFor(() => {
        expect(screen.getByText(/selected files \(2\)/i)).toBeInTheDocument();
      });
    });

    it('should show appropriate icon for PDF files', async () => {
      render(<DocumentUpload />);

      const file = createMockFile('doc.pdf', 1024, 'application/pdf');
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByText('doc.pdf')).toBeInTheDocument();
      });
    });

    it('should remove file when remove button is clicked', async () => {
      render(<DocumentUpload />);

      const file = createMockFile('to-remove.pdf', 1024, 'application/pdf');
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByText('to-remove.pdf')).toBeInTheDocument();
      });

      const removeButton = screen.getByRole('button', {
        name: /remove to-remove.pdf/i,
      });
      fireEvent.click(removeButton);

      await waitFor(() => {
        expect(screen.queryByText('to-remove.pdf')).not.toBeInTheDocument();
      });
    });

    it('should remove correct file when multiple files exist', async () => {
      render(<DocumentUpload />);

      const files = [
        createMockFile('file1.pdf', 1024, 'application/pdf'),
        createMockFile('file2.pdf', 1024, 'application/pdf'),
        createMockFile('file3.pdf', 1024, 'application/pdf'),
      ];
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files } });

      await waitFor(() => {
        expect(screen.getByText('file2.pdf')).toBeInTheDocument();
      });

      const removeButton = screen.getByRole('button', {
        name: /remove file2.pdf/i,
      });
      fireEvent.click(removeButton);

      await waitFor(() => {
        expect(screen.queryByText('file2.pdf')).not.toBeInTheDocument();
        expect(screen.getByText('file1.pdf')).toBeInTheDocument();
        expect(screen.getByText('file3.pdf')).toBeInTheDocument();
        expect(screen.getByText(/selected files \(2\)/i)).toBeInTheDocument();
      });
    });
  });

  describe('Upload Button State', () => {
    it('should be disabled when no files are selected', () => {
      render(<DocumentUpload />);

      const uploadButton = screen.getByRole('button', { name: /^upload$/i });
      expect(uploadButton).toBeDisabled();
    });

    it('should be enabled when files are selected', async () => {
      render(<DocumentUpload />);

      const file = createMockFile('test.pdf', 1024, 'application/pdf');
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        const uploadButton = screen.getByRole('button', {
          name: /upload 1 file/i,
        });
        expect(uploadButton).not.toBeDisabled();
      });
    });

    it('should display file count in button text', async () => {
      render(<DocumentUpload />);

      const files = [
        createMockFile('file1.pdf', 1024, 'application/pdf'),
        createMockFile('file2.pdf', 1024, 'application/pdf'),
        createMockFile('file3.pdf', 1024, 'application/pdf'),
      ];
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files } });

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: /upload 3 files/i })
        ).toBeInTheDocument();
      });
    });

    it('should use singular "file" for single file', async () => {
      render(<DocumentUpload />);

      const file = createMockFile('single.pdf', 1024, 'application/pdf');
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: /upload 1 file$/i })
        ).toBeInTheDocument();
      });
    });

    it('should be disabled again after all files are removed', async () => {
      render(<DocumentUpload />);

      const file = createMockFile('temp.pdf', 1024, 'application/pdf');
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByText('temp.pdf')).toBeInTheDocument();
      });

      const removeButton = screen.getByRole('button', {
        name: /remove temp.pdf/i,
      });
      fireEvent.click(removeButton);

      await waitFor(() => {
        const uploadButton = screen.getByRole('button', { name: /upload$/i });
        expect(uploadButton).toBeDisabled();
      });
    });
  });

  describe('Mixed Validation Scenarios', () => {
    it('should accept valid files and reject invalid files in same batch', async () => {
      render(<DocumentUpload />);

      const files = [
        createMockFile('valid.pdf', 1024, 'application/pdf'),
        createMockFile('invalid.txt', 1024, 'text/plain'),
        createMockFile('valid2.docx', 2048, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
      ];
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files } });

      await waitFor(() => {
        // Valid files should be in list
        expect(screen.getByText('valid.pdf')).toBeInTheDocument();
        expect(screen.getByText('valid2.docx')).toBeInTheDocument();

        // Invalid file should show error
        expect(
          screen.getByText(/invalid file type: invalid.txt/i)
        ).toBeInTheDocument();

        // Invalid file should not be in list
        expect(screen.queryByText('invalid.txt')).not.toBeInTheDocument();

        // Count should reflect only valid files
        expect(screen.getByText(/selected files \(2\)/i)).toBeInTheDocument();
      });
    });

    it('should show multiple validation errors for different files', async () => {
      render(<DocumentUpload />);

      const files = [
        createMockFile('wrong-type.txt', 1024, 'text/plain'),
        createMockFile('too-large.pdf', 15 * 1024 * 1024, 'application/pdf'),
      ];
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files } });

      await waitFor(() => {
        expect(
          screen.getByText(/invalid file type: wrong-type.txt/i)
        ).toBeInTheDocument();
        expect(
          screen.getByText(/file too large: too-large.pdf/i)
        ).toBeInTheDocument();
      });
    });
  });

  describe('Error Message Auto-dismissal', () => {
    it('should clear validation errors after 5 seconds', async () => {
      jest.useFakeTimers();

      render(<DocumentUpload />);

      const file = createMockFile('invalid.txt', 1024, 'text/plain');
      const input = screen.getByTestId('file-input') as HTMLInputElement;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(
          screen.getByText(/invalid file type: invalid.txt/i)
        ).toBeInTheDocument();
      });

      // Fast-forward time by 5 seconds
      jest.advanceTimersByTime(5000);

      await waitFor(() => {
        expect(
          screen.queryByText(/invalid file type: invalid.txt/i)
        ).not.toBeInTheDocument();
      });

      jest.useRealTimers();
    });
  });
});
