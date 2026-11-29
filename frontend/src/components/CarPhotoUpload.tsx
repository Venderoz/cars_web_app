import { useRef, useState, type ChangeEvent, type SubmitEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { uploadCarPhoto } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';

interface Props {
  carId: string;
}

// Te same ograniczenia sprawdza backend; tutaj tylko szybciej
// informujemy użytkownika, zanim plik zostanie wysłany.
const maxFileSize = 5_000_000;
const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

export default function CarPhotoUpload({ carId }: Props) {
  const queryClient = useQueryClient();

  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  // Pozwala wyczyścić wybrany plik w input type="file" po wysłaniu.
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadMutation = useMutation({
    mutationFn: (selectedFile: File) => uploadCarPhoto(carId, selectedFile),

    onSuccess: () => {
      // Szczegóły auta mają nowe zdjęcie, a lista – być może nowe zdjęcie główne.
      queryClient.invalidateQueries({
        queryKey: queryKeys.car(carId),
      });

      queryClient.invalidateQueries({
        queryKey: queryKeys.cars,
      });

      setFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
  });

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0] ?? null;

    uploadMutation.reset();
    setFileError(null);

    if (selectedFile && !allowedTypes.includes(selectedFile.type)) {
      setFileError('Dozwolone są tylko pliki JPG, PNG i WebP.');
      setFile(null);
      return;
    }

    if (selectedFile && selectedFile.size > maxFileSize) {
      setFileError('Plik jest za duży. Maksymalny rozmiar to 5 MB.');
      setFile(null);
      return;
    }

    setFile(selectedFile);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!file) {
      return;
    }

    // FormData tworzy uploadCarPhoto w carService.
    uploadMutation.mutate(file);
  }

  return (
    <form className="card p-3 mt-4" onSubmit={handleSubmit}>
      <h2 className="h5">Dodaj zdjęcie</h2>

      <label htmlFor="car-photo" className="form-label">
        Plik JPG, PNG lub WebP (maks. 5 MB)
      </label>

      <input
        id="car-photo"
        ref={fileInputRef}
        className={fileError ? 'form-control is-invalid' : 'form-control'}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
      />

      {fileError && (
        <div className="invalid-feedback">{fileError}</div>
      )}

      <div className="mt-3">
        <button
          className="btn btn-primary"
          type="submit"
          disabled={!file || uploadMutation.isPending}
        >
          {uploadMutation.isPending ? 'Wysyłanie...' : 'Wyślij zdjęcie'}
        </button>
      </div>

      {uploadMutation.isError && (
        <p className="text-danger mt-2 mb-0">{uploadMutation.error.message}</p>
      )}

      {uploadMutation.isSuccess && (
        <p className="text-success mt-2 mb-0">Zdjęcie zostało dodane.</p>
      )}
    </form>
  );
}
