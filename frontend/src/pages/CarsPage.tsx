import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import CarCard from '../components/CarCard';
import ConfirmDialog from '../components/ConfirmDialog';
import type { Car } from '../models/Car';
import { deleteCar, getCars } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';
import {
  useCarUiStore,
} from '../store/useCarUiStore';
import {
  useAuthStore,
} from '../store/useAuthStore';

export default function CarsPage() {
  // =========================================================
  // TANSTACK QUERY -- LISTA SAMOCHODÓW
  // =========================================================

  // QueryClient pozwala oznaczać dane w cache jako nieaktualne.
  const queryClient = useQueryClient();

  // TanStack Query przejmuje dane, stan ładowania, błąd i cache.
  // AbortSignal przekazany do queryFn anuluje niepotrzebne zapytanie.
  const {
    data,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: queryKeys.cars,
    queryFn: ({ signal }) => getCars(signal),
  });

  const cars = data ?? [];

  // Auto czekające na potwierdzenie usunięcia (okno ConfirmDialog).
  const [carToDelete, setCarToDelete] = useState<Car | null>(null);

  // =========================================================
  // ZUSTAND -- UŻYTKOWNIK I STAN INTERFEJSU
  // =========================================================

  const user =
    useAuthStore(
      (state) => state.user,
    );

  const searchTerm =
    useCarUiStore(
      (state) =>
        state.searchTerm,
    );

  const setSearchTerm =
    useCarUiStore(
      (state) =>
        state.setSearchTerm,
    );

  const showFavoritesOnly =
    useCarUiStore(
      (state) =>
        state.showFavoritesOnly,
    );

  const setShowFavoritesOnly =
    useCarUiStore(
      (state) =>
        state.setShowFavoritesOnly,
    );

  const favoriteCarIdsByUser =
    useCarUiStore(
      (state) =>
        state.favoriteCarIdsByUser,
    );

  const favoriteCarIds =
    user
      ? favoriteCarIdsByUser[user.id] ?? []
      : [];

  const removeCarFromFavorites =
    useCarUiStore(
      (state) =>
        state.removeCarFromFavorites,
    );

  const syncFavorites =
    useCarUiStore(
      (state) =>
        state.syncFavorites,
    );

  const userId = user?.id;

  // Auta usunięte w międzyczasie (np. przez administratora)
  // znikają z ulubionych zalogowanego użytkownika.
  // Synchronizujemy dopiero, gdy lista naprawdę przyszła z API.
  useEffect(() => {
    if (!data || !userId) {
      return;
    }

    syncFavorites(
      userId,
      data.map((car) => car.id),
    );
  }, [data, userId, syncFavorites]);

  // =========================================================
  // TANSTACK QUERY -- USUWANIE SAMOCHODU
  // =========================================================

  const deleteMutation = useMutation({
    mutationFn: deleteCar,

    onSuccess: (_data, deletedCarId) => {
      setCarToDelete(null);

      // Usunięte auto znika z ulubionych wszystkich użytkowników.
      removeCarFromFavorites(deletedCarId);

      // Lista w cache jest nieaktualna. Aktywne zapytanie
      // zostanie ponownie pobrane z API.
      queryClient.invalidateQueries({
        queryKey: queryKeys.cars,
      });
    },
  });

  // =========================================================
  // FILTROWANIE
  // =========================================================

  const normalizedSearch =
    searchTerm
      .trim()
      .toLowerCase();

  const visibleCars =
    cars.filter((car) => {
      const matchesSearch =
        car.brand
          .toLowerCase()
          .includes(normalizedSearch)
        ||
        car.model
          .toLowerCase()
          .includes(normalizedSearch);

      const matchesFavorite =
        !showFavoritesOnly
        ||
        favoriteCarIds.includes(
          car.id,
        );

      return (
        matchesSearch
        &&
        matchesFavorite
      );
    });

  function handleConfirmDelete() {
    if (carToDelete) {
      // Operacją zarządza useMutation; nie zmieniamy ręcznie tablicy aut.
      deleteMutation.mutate(carToDelete.id);
    }
  }

  function handleCancelDelete() {
    setCarToDelete(null);
    deleteMutation.reset();
  }

  return (
    <section>
      <div className="page-header">
        <h1>Samochody</h1>
        <Link to="/cars/new" className="button">
          Dodaj samochód
        </Link>
      </div>

      {isPending && <p className="message">Ładowanie samochodów...</p>}

      {isError && (
        <p className="message message-error">{error.message}</p>
      )}

      {!isPending && !isError && cars.length === 0 && (
        <p className="message">Brak samochodów na liście.</p>
      )}

      {!isPending && !isError && cars.length > 0 && (
        <>
          <div className="cars-toolbar">
            <input
              type="search"
              placeholder="Szukaj po marce lub modelu..."
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(
                  event.target.value,
                )
              }
            />

            <label className="favorite-filter">
              <input
                type="checkbox"
                checked={
                  showFavoritesOnly
                }
                onChange={(event) =>
                  setShowFavoritesOnly(
                    event.target.checked,
                  )
                }
              />

              Tylko ulubione
            </label>
          </div>

          <p className="form-hint">
            Wyświetlono: {visibleCars.length} z {cars.length}
          </p>

          {visibleCars.length === 0 && (
            <p className="message">
              Brak samochodów spełniających kryteria wyszukiwania.
            </p>
          )}

          <ul className="car-list">
            {visibleCars.map((car) => (
              <CarCard
                key={car.id}
                car={car}
                isDeleting={
                  deleteMutation.isPending
                  && deleteMutation.variables === car.id
                }
                onDelete={setCarToDelete}
              />
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={carToDelete !== null}
        title="Usunąć samochód?"
        isPending={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      >
        {carToDelete && (
          <p className="mb-0">
            Samochód <strong>{carToDelete.brand} {carToDelete.model}</strong> zostanie
            trwale usunięty razem ze zdjęciami i zniknie z ulubionych.
          </p>
        )}

        {deleteMutation.isError && (
          <p className="alert alert-danger mt-3 mb-0">{deleteMutation.error.message}</p>
        )}
      </ConfirmDialog>
    </section>
  );
}
