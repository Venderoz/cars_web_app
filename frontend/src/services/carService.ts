import axios from 'axios';

import type {
  Car,
} from '../models/Car';

import type {
  CarFormValues,
} from '../models/CarFormValues';

import type {
  CarPhoto,
} from '../models/CarPhoto';

import type {
  Feature,
} from '../models/Feature';

import {
  apiClient,
} from '../api/apiClient';

interface ValidationErrorResponse {
  errors?: Record<string, string[]>;
}

function getValidationMessages(data: unknown): string {
  // Część endpointów (np. upload zdjęcia) zwraca błąd jako zwykły tekst.
  if (typeof data === 'string') {
    return data;
  }

  const errors = (data as ValidationErrorResponse | undefined)?.errors;

  if (!errors) {
    return '';
  }

  return Object.values(errors).flat().join(' ');
}

function createServiceError(
  error: unknown,
  message: string,
): Error {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const validationMessages = getValidationMessages(error.response.data);

      return new Error(
        `${message} Status HTTP: ${error.response.status}. ${validationMessages}`.trim(),
        {
          cause: error,
        },
      );
    }

    if (error.request) {
      return new Error(
        `${message} Brak odpowiedzi z serwera.`,
        {
          cause: error,
        },
      );
    }

    return new Error(
      `${message} ${error.message}`,
      {
        cause: error,
      },
    );
  }

  return new Error(
    message,
    {
      cause: error,
    },
  );
}

export async function getCars(
  signal?: AbortSignal,
): Promise<Car[]> {
  try {
    const response =
      await apiClient.get<Car[]>(
        '/cars',
        {
          signal,
        },
      );

    return response.data;
  }
  catch (error) {
    if (axios.isCancel(error)) {
      throw error;
    }

    throw createServiceError(
      error,
      'Nie udało się pobrać samochodów.',
    );
  }
}

export async function getCarById(
  id: string,
  signal?: AbortSignal,
): Promise<Car> {
  try {
    const response =
      await apiClient.get<Car>(
        `/cars/${id}`,
        {
          signal,
        },
      );

    return response.data;
  }
  catch (error) {
    if (axios.isCancel(error)) {
      throw error;
    }

    throw createServiceError(
      error,
      'Nie udało się pobrać samochodu.',
    );
  }
}

export async function createCar(
  values: CarFormValues,
): Promise<Car> {
  try {
    // featureIds nie są częścią danych auta wysyłanych do POST /cars.
    const { featureIds, ...carData } = values;

    // Najpierw tworzymy samochód, żeby poznać jego id...
    const response =
      await apiClient.post<Car>(
        '/cars',
        carData,
      );

    // ...a potem przypisujemy wyposażenie osobnym endpointem.
    await updateCarFeatures(
      response.data.id,
      featureIds,
    );

    // Zwracamy auto już z features i photos.
    return await getCarById(response.data.id);
  }
  catch (error) {
    throw createServiceError(
      error,
      'Nie udało się dodać samochodu.',
    );
  }
}

export async function updateCar(
  id: string,
  values: CarFormValues,
): Promise<void> {
  try {
    const { featureIds, ...carData } = values;

    // Podstawowe dane auta.
    await apiClient.put(
      `/cars/${id}`,
      carData,
    );

    // Relacja Car <-> Feature.
    await updateCarFeatures(
      id,
      featureIds,
    );
  }
  catch (error) {
    throw createServiceError(
      error,
      'Nie udało się zaktualizować samochodu.',
    );
  }
}

export async function deleteCar(
  id: string,
): Promise<void> {
  try {
    await apiClient.delete(
      `/cars/${id}`,
    );
  }
  catch (error) {
    throw createServiceError(
      error,
      'Nie udało się usunąć samochodu.',
    );
  }
}

export async function getFeatures(
  signal?: AbortSignal,
): Promise<Feature[]> {
  try {
    const response =
      await apiClient.get<Feature[]>(
        '/features',
        {
          signal,
        },
      );

    return response.data;
  }
  catch (error) {
    if (axios.isCancel(error)) {
      throw error;
    }

    throw createServiceError(
      error,
      'Nie udało się pobrać wyposażenia.',
    );
  }
}

export async function updateCarFeatures(
  carId: string,
  featureIds: string[],
): Promise<void> {
  try {
    await apiClient.put(
      `/cars/${carId}/features`,
      {
        featureIds,
      },
    );
  }
  catch (error) {
    throw createServiceError(
      error,
      'Nie udało się zaktualizować wyposażenia.',
    );
  }
}

export async function uploadCarPhoto(
  carId: string,
  file: File,
): Promise<CarPhoto> {
  try {
    const formData = new FormData();

    // Nazwa "file" musi odpowiadać parametrowi
    // backendu: IFormFile file.
    formData.append('file', file);

    const response =
      await apiClient.post<CarPhoto>(
        `/cars/${carId}/photos`,
        formData,
      );

    return response.data;
  }
  catch (error) {
    throw createServiceError(
      error,
      'Nie udało się wysłać zdjęcia.',
    );
  }
}

export async function deleteCarPhoto(
  carId: string,
  photoId: string,
): Promise<void> {
  try {
    await apiClient.delete(
      `/cars/${carId}/photos/${photoId}`,
    );
  }
  catch (error) {
    throw createServiceError(
      error,
      'Nie udało się usunąć zdjęcia.',
    );
  }
}

export async function setMainCarPhoto(
  carId: string,
  photoId: string,
): Promise<void> {
  try {
    await apiClient.put(
      `/cars/${carId}/photos/${photoId}/main`,
    );
  }
  catch (error) {
    throw createServiceError(
      error,
      'Nie udało się ustawić zdjęcia głównego.',
    );
  }
}
