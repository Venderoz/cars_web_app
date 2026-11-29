import { Link, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import CarForm from '../components/CarForm';
import type { CarFormValues } from '../models/CarFormValues';
import { createCar, getFeatures } from '../services/carService';
import { queryKeys } from '../queries/queryKeys';

export default function CreateCarPage() {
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
      luggageCapacity: 400,
      engineCapacity: 1600,
      fuelType: 0,
      productionDate: '',
      averageFuelConsumption: 6.5,
      bodyType: 0,
      featureIds: [],
    },
  });

  // =========================================================
  // TANSTACK QUERY -- WYPOSAŻENIE
  // =========================================================

  const {
    data: features = [],
    isPending: areFeaturesPending,
    error: featuresError,
  } = useQuery({
    queryKey: queryKeys.features,
    queryFn: ({ signal }) => getFeatures(signal),
  });

  // =========================================================
  // TANSTACK QUERY -- DODANIE SAMOCHODU
  // =========================================================

  const createMutation = useMutation({
    mutationFn: createCar,

    onSuccess: (createdCar) => {
      // Lista aut w cache jest już nieaktualna.
      queryClient.invalidateQueries({
        queryKey: queryKeys.cars,
      });

      navigate(`/cars/${createdCar.id}`);
    },
  });

  function onSubmit(values: CarFormValues) {
    createMutation.mutate(values);
  }

  return (
    <section>
      <Link className="back-link" to="/cars"><span className="back-link-arrow" aria-hidden="true">←</span> Wróć do listy</Link>
      <h1>Dodaj samochód</h1>

      {createMutation.isError && (
        <p className="alert alert-danger">{createMutation.error.message}</p>
      )}

      <CarForm
        form={form}
        features={features}
        areFeaturesPending={areFeaturesPending}
        featuresError={featuresError}
        submitLabel="Dodaj samochód"
        isSubmitting={createMutation.isPending}
        cancelTo="/cars"
        onSubmit={onSubmit}
      />
    </section>
  );
}
