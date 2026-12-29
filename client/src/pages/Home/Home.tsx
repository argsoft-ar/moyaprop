import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { propertyService } from '../../features/properties/services/propertyService';
import { Property, PropertyFilters as FilterType, OperationType, PropertyType } from '../../types/property.types';
import { PropertyFilters } from '../../features/properties/components/PropertyFilters/PropertyFilters';
import { PropertyGrid } from '../../features/properties/components/PropertyGrid/PropertyGrid';
import { Navbar } from '../../components/layout/Navbar/Navbar';
import { Footer } from '../../components/layout/Footer/Footer';
import { AboutSection } from '../../components/sections/AboutSection/AboutSection';
import { ValuesSection } from '../../components/sections/ValuesSection';
import { ContactSection } from '../../components/sections/ContactSection/ContactSection';
import { Pagination } from '../../components/ui';
import { brandConfig } from '../../config/brand.config';
import styles from './Home.module.css';

const buildFiltersFromParams = (params: URLSearchParams): FilterType => {
  const op = params.get('operationType');
  const type = params.get('propertyType');
  const city = params.get('city');
  const search = params.get('search');
  return {
    operationType: op === 'VENTA' || op === 'ALQUILER' ? (op as OperationType) : undefined,
    propertyType: type ? (type as PropertyType) : undefined,
    city: city || undefined,
    search: search || undefined,
    page: 1,
    limit: 12
  };
};

export const Home: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loadError, setLoadError] = useState<string | null>(null);

  // Estado inmediato para UI (inputs fluidos) y estado debounced para la API
  const [filters, setFilters] = useState<FilterType>(() => buildFiltersFromParams(searchParams));
  const [debouncedFilters, setDebouncedFilters] = useState<FilterType>(() => buildFiltersFromParams(searchParams));

  // Scroll suave hacia anclas (#propiedades, #nosotros, #contacto) al llegar desde otra ruta
  useEffect(() => {
    if (!location.hash) return;
    const targetId = location.hash.slice(1);
    const timer = setTimeout(() => {
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [location.hash]);

  // Debounce de 350ms para búsqueda textual y localidad
  useEffect(() => {
    const isTextChanged =
      filters.search !== debouncedFilters.search || filters.city !== debouncedFilters.city;

    if (!isTextChanged) {
      setDebouncedFilters(filters);
      return;
    }

    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
    }, 350);

    return () => clearTimeout(timer);
  }, [filters, debouncedFilters.search, debouncedFilters.city]);

  // Sincronizar filtros activos en la URL sin loops
  useEffect(() => {
    const nextParams: Record<string, string> = {};
    if (debouncedFilters.operationType) nextParams.operationType = debouncedFilters.operationType;
    if (debouncedFilters.propertyType) nextParams.propertyType = debouncedFilters.propertyType;
    if (debouncedFilters.city) nextParams.city = debouncedFilters.city;
    if (debouncedFilters.search) nextParams.search = debouncedFilters.search;

    const currentStr = searchParams.toString();
    const nextStr = new URLSearchParams(nextParams).toString();
    if (currentStr !== nextStr) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [
    debouncedFilters.operationType,
    debouncedFilters.propertyType,
    debouncedFilters.city,
    debouncedFilters.search,
    searchParams,
    setSearchParams
  ]);

  const loadProperties = useCallback(async (currentFilters: FilterType, signal?: AbortSignal) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await propertyService.getPublicProperties(currentFilters, signal);
      setProperties(result.data);
      setMeta({
        total: result.meta.total,
        page: result.meta.page,
        totalPages: result.meta.totalPages
      });
    } catch (error: any) {
      if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
        return;
      }
      console.error('Error cargando propiedades:', error);
      if (error.code === 'ERR_NETWORK' || !error.response) {
        setLoadError('El servidor en Render está iniciando (Cold Start). Aguarda unos segundos y presiona Reintentar.');
      } else {
        setLoadError('No se pudieron obtener las propiedades del servidor.');
      }
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadProperties(debouncedFilters, controller.signal);
    return () => controller.abort();
  }, [debouncedFilters, loadProperties]);

  const handleFilterChange = (newFilters: FilterType) => {
    setFilters(newFilters);
  };

  const handleResetFilters = () => {
    const reset: FilterType = { page: 1, limit: 12 };
    setFilters(reset);
    setDebouncedFilters(reset);
    setSearchParams({}, { replace: true });
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
    const catalogEl = document.getElementById('propiedades');
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className={styles.wrapper}>
      <Navbar />

      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroContainer}>
          <h1 className={styles.heroTitle}>
            {brandConfig.slogan}
          </h1>
          <p className={styles.heroSubtitle}>
            Explora las mejores oportunidades de compra y alquiler con asesoramiento honesto, personalizado y transparente.
          </p>
        </div>
      </section>

      {/* Catálogo y Buscador de Propiedades */}
      <main className={styles.mainSection} id="propiedades">
        <div className={styles.container}>
          <PropertyFilters
            filters={filters}
            onChange={handleFilterChange}
            onReset={handleResetFilters}
          />

          <div className={styles.catalogHeader}>
            <h2 className={styles.sectionTitle}>
              Catálogo de Propiedades
            </h2>
            <span className={styles.liveIndicator}>Actualizado en tiempo real</span>
          </div>

          <PropertyGrid
            properties={properties}
            isLoading={isLoading}
            error={loadError}
            onRetry={() => loadProperties(debouncedFilters)}
            onClearFilters={handleResetFilters}
          />

          {/* Paginación */}
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            align="center"
            onPageChange={handlePageChange}
          />
        </div>
      </main>

      {/* Sección: Nosotros */}
      <AboutSection />

      {/* Beneficios y Valores */}
      <ValuesSection />

      {/* Sección: Contacto */}
      <ContactSection />

      <Footer />
    </div>
  );
};
