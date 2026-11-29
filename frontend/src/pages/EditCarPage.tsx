import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useForm } from 'react-hook-form';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import CarForm from '../components/CarForm';
import type { CarFormValues } from '../models/CarFormValues';
import { getCarById, getFeatures, updateCar } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';

export default function EditCarPage() {
  // useParams() zwraca string | undefined; zapytanie
  // i tak nie wystartuje bez id (enabled poniżej).
  const { id } = useParams();
  const carId = id ?? '';

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // =========================================================
  // REACT HOOK FORM
  // =========================================================

  const form = useForm<CarFormValues>({
    defaultValues: {
      brand: '',
      model: '',
      doorsNumber: 5,
      luggageCapacity: 0,
      engineCapacity: 0,
      fuelType: 0,
      productionDate: '',
      averageFuelConsumption: 0,
      bodyType: 0,
      featureIds: [],
    },
  });

  const { reset } = form;

  // =========================================================
  // TANSTACK QUERY -- SAMOCHÓD I WYPOSAŻENIE
  // =========================================================

  const {
    data: car,
    isPending: isCarPending,
    isError: isCarError,
    error: carError,
  } = useQuery({
    queryKey: queryKeys.car(carId),
    queryFn: ({ signal }) => getCarById(carId, signal),
    enabled: Boolean(id),
  });

  const {
    data: features = [],
    isPending: areFeaturesPending,
    error: featuresError,
  } = useQuery({
    queryKey: queryKeys.features,
    queryFn: ({ signal }) => getFeatures(signal),
  });

  // =========================================================
  // WYPEŁNIENIE FORMULARZA DANYMI Z API
  // =========================================================

  // Auto przychodzi asynchronicznie, a defaultValues są tylko
  // wartościami początkowymi, dlatego po pobraniu używamy reset().
  useEffect(() => {
    if (!car) {
      return;
    }

    reset({
      brand: car.brand,
      model: car.model,
      doorsNumber: car.doorsNumber,
      luggageCapacity: car.luggageCapacity,
      engineCapacity: car.engineCapacity,
      fuelType: car.fuelType,
      // input type="date" oczekuje formatu yyyy-MM-dd.
      productionDate: car.productionDate.substring(0, 10),
      averageFuelConsumption: car.averageFuelConsumption,
      bodyType: car.bodyType,
      // Backend zwraca obiekty { id, name }, formularz potrzebuje tylko id.
      featureIds: car.features.map((feature) => feature.id),
    });
  }, [car, reset]);

  // =========================================================
  // TANSTACK QUERY -- AKTUALIZACJA
  // =========================================================

  const updateMutation = useMutation({
    mutationFn: (values: CarFormValues) => updateCar(carId, values),

    onSuccess: () => {
      // Nieaktualne są zarówno lista, jak i szczegóły auta.
      queryClient.invalidateQueries({
        queryKey: queryKeys.cars,
      });

      queryClient.invalidateQueries({
        queryKey: queryKeys.car(carId),
      });

      navigate(`/cars/${carId}`);
    },
  });

  function onSubmit(values: CarFormValues) {
    updateMutation.mutate(values);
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

  return (
    <section>
      <Link className="back-link" to={`/cars/${carId}`}><span className="back-link-arrow" aria-hidden="true">←</span> Wróć do szczegółów</Link>
      <h1>Edytuj samochód</h1>

      {isCarPending && <p className="message">Ładowanie samochodu...</p>}

      {isCarError && (
        <p className="alert alert-danger">{carError.message}</p>
      )}

      {updateMutation.isError && (
        <p className="alert alert-danger">{updateMutation.error.message}</p>
      )}

      {car && (
        <CarForm
          form={form}
          features={features}
          areFeaturesPending={areFeaturesPending}
          featuresError={featuresError}
          submitLabel="Zapisz zmiany"
          isSubmitting={updateMutation.isPending}
          cancelTo={`/cars/${carId}`}
          onSubmit={onSubmit}
        />
      )}
    </section>
  );
}
