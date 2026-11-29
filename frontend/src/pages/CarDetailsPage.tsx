import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { bodyTypeLabels, fuelTypeLabels } from '../models/Car';
import type { CarPhoto } from '../models/CarPhoto';
import { deleteCarPhoto, getCarById, setMainCarPhoto } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';
import { useAuthStore } from '../store/useAuthStore';
import FavoriteButton from '../components/FavoriteButton';
import CarPhotoUpload from '../components/CarPhotoUpload';
import ConfirmDialog from '../components/ConfirmDialog';
import PhotoGallery from '../components/PhotoGallery';

export default function CarDetailsPage() {
  // useParams() zwraca string | undefined; bez id zapytanie
  // nie zostanie wykonane (enabled poniżej).
  const { id } = useParams();
  const carId = id ?? '';

  const queryClient = useQueryClient();

  // Zdjęcie czekające na potwierdzenie usunięcia (okno ConfirmDialog).
  const [photoToDelete, setPhotoToDelete] = useState<CarPhoto | null>(null);

  // Przycisk usuwania zdjęcia widzi tylko administrator.
  // Właściwe zabezpieczenie nadal jest po stronie backendu.
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.roles.includes('Admin') ?? false;

  // =========================================================
  // TANSTACK QUERY -- SZCZEGÓŁY SAMOCHODU
  // =========================================================

  const {
    data: car,
    isPending,
    isError,
    error,
  } = useQuery({
    // Każde auto ma osobny wpis w cache: ['car', id].
    queryKey: queryKeys.car(carId),
    queryFn: ({ signal }) => getCarById(carId, signal),
    enabled: Boolean(id),
  });

  // =========================================================
  // TANSTACK QUERY -- USUWANIE ZDJĘCIA
  // =========================================================

  const deletePhotoMutation = useMutation({
    mutationFn: (photoId: string) => deleteCarPhoto(carId, photoId),

    onSuccess: () => {
      setPhotoToDelete(null);

      // Szczegóły (galeria) i lista (zdjęcie główne) są nieaktualne.
      queryClient.invalidateQueries({
        queryKey: queryKeys.car(carId),
      });

      queryClient.invalidateQueries({
        queryKey: queryKeys.cars,
      });
    },
  });

  // =========================================================
  // TANSTACK QUERY -- ZMIANA ZDJĘCIA GŁÓWNEGO
  // =========================================================

  const setMainPhotoMutation = useMutation({
    mutationFn: (photoId: string) => setMainCarPhoto(carId, photoId),

    onSuccess: () => {
      // Zmienia się flaga isMain w szczegółach i miniatura na liście aut.
      queryClient.invalidateQueries({
        queryKey: queryKeys.car(carId),
      });

      queryClient.invalidateQueries({
        queryKey: queryKeys.cars,
      });
    },
  });

  function handleConfirmDeletePhoto() {
    if (photoToDelete) {
      deletePhotoMutation.mutate(photoToDelete.id);
    }
  }

  if (!id) {
    return (
      <section>
        <h1>Błąd</h1>
        <p className="alert alert-danger">Brak identyfikatora samochodu.</p>
        <Link className="btn btn-secondary" to="/cars">Wróć do listy</Link>
      </section>
    );
  }

  if (isPending) {
    return <p className="message">Ładowanie samochodu...</p>;
  }

  if (isError) {
    return (
      <section>
        <Link to="/cars" className="back-link"><span className="back-link-arrow" aria-hidden="true">←</span> Wróć do listy</Link>
        <p className="alert alert-danger">{error.message}</p>
      </section>
    );
  }

  return (
    <section>
      <Link to="/cars" className="back-link"><span className="back-link-arrow" aria-hidden="true">←</span> Wróć do listy</Link>

      <div className="page-header">
        <h1>{car.brand} {car.model}</h1>
        <div className="car-item-actions">
          <FavoriteButton carId={car.id} />
          <Link to={`/cars/${car.id}/edit`} className="btn btn-primary">
            Edytuj
          </Link>
        </div>
      </div>

      {/* Galeria: duży podgląd ze strzałkami i miniatury. URL-e zdjęć pochodzą z backendu. */}
      <div className="mb-4">
        <PhotoGallery
          key={car.id}
          photos={car.photos}
          altText={`${car.brand} ${car.model}`}
          canDelete={isAdmin}
          isDeleting={deletePhotoMutation.isPending}
          onDelete={setPhotoToDelete}
          isSettingMain={setMainPhotoMutation.isPending}
          onSetMain={(photo) => setMainPhotoMutation.mutate(photo.id)}
        />

        {setMainPhotoMutation.isError && (
          <p className="alert alert-danger mt-3 mb-0">{setMainPhotoMutation.error.message}</p>
        )}
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card h-100">
            <div className="card-body">
              <h2 className="h5 mb-3">Dane samochodu</h2>

              <dl className="row mb-0 car-details-dl">
                <dt className="col-sm-5">Marka</dt>
                <dd className="col-sm-7">{car.brand}</dd>

                <dt className="col-sm-5">Model</dt>
                <dd className="col-sm-7">{car.model}</dd>

                <dt className="col-sm-5">Liczba drzwi</dt>
                <dd className="col-sm-7">{car.doorsNumber}</dd>

                <dt className="col-sm-5">Pojemność bagażnika</dt>
                <dd className="col-sm-7">{car.luggageCapacity} l</dd>

                <dt className="col-sm-5">Pojemność silnika</dt>
                <dd className="col-sm-7">{car.engineCapacity} cm³</dd>

                <dt className="col-sm-5">Rodzaj paliwa</dt>
                <dd className="col-sm-7">{fuelTypeLabels[car.fuelType] ?? 'Nieznany'}</dd>

                <dt className="col-sm-5">Data produkcji</dt>
                <dd className="col-sm-7">{new Date(car.productionDate).toLocaleDateString('pl-PL')}</dd>

                <dt className="col-sm-5">Średnie spalanie</dt>
                <dd className="col-sm-7">{car.averageFuelConsumption} l/100 km</dd>

                <dt className="col-sm-5">Typ nadwozia</dt>
                <dd className="col-sm-7 mb-0">{bodyTypeLabels[car.bodyType] ?? 'Nieznany'}</dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card h-100">
            <div className="card-body">
              <h2 className="h5 mb-3">Wyposażenie</h2>

              {car.features.length === 0 ? (
                <p className="mb-0">Brak przypisanego wyposażenia.</p>
              ) : (
                <div className="d-flex flex-wrap gap-2">
                  {car.features.map((feature) => (
                    <span className="badge text-bg-secondary" key={feature.id}>
                      {feature.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <CarPhotoUpload carId={car.id} />

      <ConfirmDialog
        open={photoToDelete !== null}
        title="Usunąć zdjęcie?"
        isPending={deletePhotoMutation.isPending}
        onConfirm={handleConfirmDeletePhoto}
        onCancel={() => {
          setPhotoToDelete(null);
          deletePhotoMutation.reset();
        }}
      >
        {photoToDelete && (
          <>
            <img className="confirm-dialog-photo rounded mb-3" src={photoToDelete.url} alt="" />
            <p className="mb-0">
              Zdjęcie zostanie trwale usunięte z serwera.
              {photoToDelete.isMain && ' To zdjęcie główne – jego miejsce zajmie najstarsze z pozostałych.'}
            </p>
          </>
        )}

        {deletePhotoMutation.isError && (
          <p className="alert alert-danger mt-3 mb-0">{deletePhotoMutation.error.message}</p>
        )}
      </ConfirmDialog>
    </section>
  );
}
