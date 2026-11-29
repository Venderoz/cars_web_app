import { useState } from 'react';
import { Link } from 'react-router';
import type { UseFormReturn } from 'react-hook-form';
import { bodyTypeLabels, fuelTypeLabels } from '../models/Car';
import type { CarFormValues } from '../models/CarFormValues';
import type { Feature } from '../models/Feature';

interface CarFormProps {
  // Formularz tworzą strony (useForm), a ten komponent
  // tylko rejestruje pola i pokazuje błędy walidacji.
  form: UseFormReturn<CarFormValues>;
  features: Feature[];
  areFeaturesPending: boolean;
  featuresError: Error | null;
  submitLabel: string;
  isSubmitting: boolean;
  cancelTo: string;
  onSubmit: (values: CarFormValues) => void;
}

function getToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export default function CarForm({
  form,
  features,
  areFeaturesPending,
  featuresError,
  submitLabel,
  isSubmitting,
  cancelTo,
  onSubmit,
}: CarFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const [today] = useState(getToday);

  // Klasa Bootstrapa is-invalid podświetla pole z błędem.
  function inputClass(hasError: boolean, base = 'form-control'): string {
    return hasError ? `${base} is-invalid` : base;
  }

  return (
    // noValidate: walidację wykonuje React Hook Form, nie przeglądarka.
    <form className="card p-4" noValidate onSubmit={handleSubmit(onSubmit)}>
      <div className="row g-3">
        <div className="col-md-6">
          <label htmlFor="brand" className="form-label">Marka</label>
          <input
            id="brand"
            className={inputClass(Boolean(errors.brand))}
            {...register('brand', {
              required: 'Marka jest wymagana',
              minLength: {
                value: 2,
                message: 'Marka musi mieć co najmniej 2 znaki',
              },
              maxLength: {
                value: 50,
                message: 'Marka może mieć maksymalnie 50 znaków',
              },
              setValueAs: (value: string) => value.trim(),
            })}
          />
          {errors.brand && (
            <div className="invalid-feedback">{errors.brand.message}</div>
          )}
        </div>

        <div className="col-md-6">
          <label htmlFor="model" className="form-label">Model</label>
          <input
            id="model"
            className={inputClass(Boolean(errors.model))}
            {...register('model', {
              required: 'Model jest wymagany',
              maxLength: {
                value: 50,
                message: 'Model może mieć maksymalnie 50 znaków',
              },
              setValueAs: (value: string) => value.trim(),
            })}
          />
          {errors.model && (
            <div className="invalid-feedback">{errors.model.message}</div>
          )}
        </div>

        <div className="col-md-6">
          <label htmlFor="doorsNumber" className="form-label">Liczba drzwi</label>
          <input
            id="doorsNumber"
            type="number"
            className={inputClass(Boolean(errors.doorsNumber))}
            {...register('doorsNumber', {
              // Bez valueAsNumber input zwróciłby tekst.
              valueAsNumber: true,
              required: 'Podaj liczbę drzwi',
              min: { value: 2, message: 'Minimum 2 drzwi' },
              max: { value: 5, message: 'Maksimum 5 drzwi' },
            })}
          />
          {errors.doorsNumber && (
            <div className="invalid-feedback">{errors.doorsNumber.message}</div>
          )}
        </div>

        <div className="col-md-6">
          <label htmlFor="luggageCapacity" className="form-label">Pojemność bagażnika [l]</label>
          <input
            id="luggageCapacity"
            type="number"
            className={inputClass(Boolean(errors.luggageCapacity))}
            {...register('luggageCapacity', {
              valueAsNumber: true,
              required: 'Podaj pojemność bagażnika',
              min: { value: 0, message: 'Wartość nie może być ujemna' },
            })}
          />
          {errors.luggageCapacity && (
            <div className="invalid-feedback">{errors.luggageCapacity.message}</div>
          )}
        </div>

        <div className="col-md-6">
          <label htmlFor="engineCapacity" className="form-label">Pojemność silnika [cm³]</label>
          <input
            id="engineCapacity"
            type="number"
            className={inputClass(Boolean(errors.engineCapacity))}
            {...register('engineCapacity', {
              valueAsNumber: true,
              required: 'Podaj pojemność silnika',
              min: { value: 1, message: 'Wartość musi być dodatnia' },
            })}
          />
          {errors.engineCapacity && (
            <div className="invalid-feedback">{errors.engineCapacity.message}</div>
          )}
        </div>

        <div className="col-md-6">
          <label htmlFor="averageFuelConsumption" className="form-label">Średnie spalanie [l/100 km]</label>
          <input
            id="averageFuelConsumption"
            type="number"
            step="0.1"
            className={inputClass(Boolean(errors.averageFuelConsumption))}
            {...register('averageFuelConsumption', {
              valueAsNumber: true,
              required: 'Podaj średnie spalanie',
              min: { value: 0.1, message: 'Wartość musi być dodatnia' },
            })}
          />
          {errors.averageFuelConsumption && (
            <div className="invalid-feedback">{errors.averageFuelConsumption.message}</div>
          )}
        </div>

        <div className="col-md-4">
          <label htmlFor="fuelType" className="form-label">Rodzaj paliwa</label>
          <select
            id="fuelType"
            className="form-select"
            {...register('fuelType', { valueAsNumber: true })}
          >
            {fuelTypeLabels.map((label, index) => (
              <option key={label} value={index}>{label}</option>
            ))}
          </select>
        </div>

        <div className="col-md-4">
          <label htmlFor="bodyType" className="form-label">Typ nadwozia</label>
          <select
            id="bodyType"
            className="form-select"
            {...register('bodyType', { valueAsNumber: true })}
          >
            {bodyTypeLabels.map((label, index) => (
              <option key={label} value={index}>{label}</option>
            ))}
          </select>
        </div>

        <div className="col-md-4">
          <label htmlFor="productionDate" className="form-label">Data produkcji</label>
          <input
            id="productionDate"
            type="date"
            max={today}
            className={inputClass(Boolean(errors.productionDate))}
            {...register('productionDate', {
              required: 'Podaj datę produkcji',
              validate: (value) =>
                value <= today || 'Data produkcji nie może być z przyszłości',
            })}
          />
          {errors.productionDate && (
            <div className="invalid-feedback">{errors.productionDate.message}</div>
          )}
        </div>

        <fieldset className="col-12">
          <legend className="form-label fs-6">Wyposażenie</legend>

          {areFeaturesPending && <p className="mb-0">Ładowanie wyposażenia...</p>}

          {featuresError && (
            <p className="text-danger mb-0">{featuresError.message}</p>
          )}

          {!areFeaturesPending && !featuresError && (
            <div className="row g-2">
              {features.map((feature) => (
                <div className="col-sm-6 col-lg-3" key={feature.id}>
                  <label className="form-check">
                    {/* Checkboxy o tej samej nazwie RHF zbiera do tablicy featureIds. */}
                    <input
                      className="form-check-input"
                      type="checkbox"
                      value={feature.id}
                      {...register('featureIds')}
                    />
                    <span className="form-check-label">{feature.name}</span>
                  </label>
                </div>
              ))}
            </div>
          )}
        </fieldset>
      </div>

      <div className="d-flex gap-2 mt-4">
        <button className="btn btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Zapisywanie...' : submitLabel}
        </button>
        <Link className="btn btn-secondary" to={cancelTo}>
          Anuluj
        </Link>
      </div>
    </form>
  );
}
