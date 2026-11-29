import { Link, useParams } from 'react-router';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { bodyTypeLabels, fuelTypeLabels } from '../models/Car';
import { deleteCarPhoto, getCarById } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';
import { useAuthStore } from '../store/useAuthStore';
import FavoriteButton from '../components/FavoriteButton';
import CarPhotoUpload from '../components/CarPhotoUpload';

export default function CarDetailsPage() {
  // useParams() zwraca string | undefined; bez id zapytanie
  // nie zostanie wykonane (enabled poniżej).
  const { id } = useParams();
  const carId = id ?? '';

  const queryClient = useQueryClient();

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
      // Szczegóły (galeria) i lista (zdjęcie główne) są nieaktualne.
      queryClient.invalidateQueries({
        queryKey: queryKeys.car(carId),
      });

      queryClient.invalidateQueries({
        queryKey: queryKeys.cars,
      });
    },
  });

  function handleDeletePhoto(photoId: string) {
    const confirmed = window.confirm('Czy na pewno chcesz usunąć to zdjęcie?');

    if (!confirmed) {
      return;
    }

    deletePhotoMutation.mutate(photoId);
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

  // Zdjęcie oznaczone jako główne, a gdyby go nie było – pierwsze z listy.
  const mainPhoto = car.photos.find((photo) => photo.isMain) ?? car.photos[0];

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

      {deletePhotoMutation.isError && (
        <p className="alert alert-danger">{deletePhotoMutation.error.message}</p>
      )}

      {/* Główne zdjęcie albo placeholder. URL zdjęcia pochodzi z backendu. */}
      {mainPhoto ? (
        <img
          className="car-main-photo rounded shadow-sm mb-4"
          src={mainPhoto.url}
          alt={`${car.brand} ${car.model}`}
        />
      ) : (
        <div className="car-photo-placeholder rounded p-5 text-center mb-4">
          Brak zdjęcia
        </div>
      )}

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

      <div className="card mt-4">
        <div className="card-body">
          <h2 className="h5 mb-3">Galeria zdjęć</h2>

          {car.photos.length === 0 ? (
            <p className="mb-0">Brak zdjęć samochodu.</p>
          ) : (
            <div className="row g-3">
              {car.photos.map((photo) => (
                <div className="col-6 col-md-4 col-lg-3" key={photo.id}>
                  <div className="card h-100">
                    <a href={photo.url} target="_blank" rel="noreferrer">
                      <img
                        className="card-img-top car-gallery-photo"
                        src={photo.url}
                        alt={`Zdjęcie ${car.brand} ${car.model}`}
                      />
                    </a>

                    {(photo.isMain || isAdmin) && (
                      <div className="card-body p-2 d-flex flex-column gap-2">
                        {photo.isMain && (
                          <span className="badge text-bg-primary align-self-start">Główne</span>
                        )}

                        {isAdmin && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger w-100"
                            disabled={deletePhotoMutation.isPending}
                            onClick={() => handleDeletePhoto(photo.id)}
                          >
                            Usuń
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <CarPhotoUpload carId={car.id} />
    </section>
  );
}
