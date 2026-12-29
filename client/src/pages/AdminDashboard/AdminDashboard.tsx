import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, X, AlertCircle } from 'lucide-react';
import { adminService } from '../../features/admin/services/adminService';
import { Property, PropertyStatus } from '../../types/property.types';
import { PropertyTable } from '../../features/admin/components/PropertyTable/PropertyTable';
import { Button, Spinner, ConfirmDialog, StatCard, Pagination } from '../../components/ui';
import styles from './AdminDashboard.module.css';

export const AdminDashboard: React.FC = () => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<PropertyStatus | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [counts, setCounts] = useState({
    total: 0,
    active: 0,
    suspended: 0,
    reserved: 0,
    sold: 0
  });

  // Diálogo de Confirmación de Borrado
  const [propertyToDelete, setPropertyToDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const navigate = useNavigate();

  // Debounce de búsqueda para actualizar automáticamente al escribir o limpiar
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchTerm.trim();
      setDebouncedSearch((prev) => {
        if (prev !== trimmed) {
          setPage(1);
        }
        return trimmed;
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const loadProperties = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await adminService.getProperties(
        page,
        20,
        selectedStatus,
        debouncedSearch || undefined
      );
      setProperties(result.data);
      setMeta({
        total: result.meta.total,
        totalPages: result.meta.totalPages
      });
      if (result.meta.counts) {
        setCounts(result.meta.counts);
      }
    } catch (error: any) {
      console.error('Error cargando inventario:', error);
      setErrorMessage(
        error.response?.data?.message || 'No se pudo cargar el inventario. Intenta nuevamente.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, selectedStatus, debouncedSearch]);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (page !== 1) setPage(1);
    if (debouncedSearch !== trimmed) {
      setDebouncedSearch(trimmed);
    } else {
      loadProperties();
    }
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setPage(1);
  };

  const handleStatusChange = async (id: string, newStatus: PropertyStatus) => {
    setErrorMessage(null);
    try {
      // Optimistic update
      setProperties((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: newStatus } : p))
      );
      await adminService.updateStatus(id, newStatus);
      loadProperties();
    } catch (error: any) {
      console.error('Error al cambiar estado:', error);
      setErrorMessage(
        error.response?.data?.message || 'No se pudo actualizar el estado de la propiedad.'
      );
      loadProperties(); // Revertir si falló
    }
  };

  const handleOpenDelete = (id: string, title: string) => {
    setPropertyToDelete({ id, title });
  };

  const handleConfirmDelete = async () => {
    if (!propertyToDelete) return;
    setIsDeleting(true);
    setErrorMessage(null);
    try {
      await adminService.deleteProperty(propertyToDelete.id);
      setPropertyToDelete(null);
      loadProperties();
    } catch (error: any) {
      console.error('Error eliminando propiedad:', error);
      setErrorMessage(
        error.response?.data?.message || 'No se pudo eliminar la propiedad. Intenta nuevamente.'
      );
      setPropertyToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Cabecera con Botón de Acción Principal */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Inventario de Propiedades</h1>
          <p className={styles.subtitle}>
            Administra tus publicaciones, actualiza estados al instante y publica nuevos inmuebles.
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<Plus size={18} />}
          onClick={() => navigate('/admin/nueva')}
        >
          Publicar Inmueble
        </Button>
      </div>

      {/* Tarjetas de Métricas Rápidas */}
      <div className={styles.statsGrid}>
        <StatCard label="Total Catálogo" value={counts.total} />
        <StatCard label="Activos" value={counts.active} variant="active" />
        <StatCard label="Suspendidos" value={counts.suspended} variant="suspended" />
        <StatCard label="Reservados" value={counts.reserved} variant="reserved" />
        <StatCard label="Vendidos" value={counts.sold} variant="sold" />
      </div>

      {errorMessage && (
        <div className={styles.errorBanner} role="alert">
          <div className={styles.errorContent}>
            <AlertCircle size={18} />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            className={styles.errorClose}
            onClick={() => setErrorMessage(null)}
            aria-label="Cerrar aviso"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Barra de Filtros Rápidos */}
      <div className={styles.filterBar}>
        <form onSubmit={handleSearchSubmit} className={styles.searchForm}>
          <Search size={18} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Buscar por título, ciudad o dirección..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
          {searchTerm && (
            <button
              type="button"
              className={styles.clearSearchBtn}
              onClick={handleClearSearch}
              aria-label="Limpiar búsqueda"
            >
              <X size={15} />
            </button>
          )}
        </form>

        <div className={styles.selectWrapper}>
          <select
            className={styles.statusSelectFilter}
            value={selectedStatus || ''}
            onChange={(e) => {
              setSelectedStatus(e.target.value ? (e.target.value as PropertyStatus) : undefined);
              setPage(1);
            }}
            aria-label="Filtrar por estado"
          >
            <option value="">Todos los estados</option>
            <option value="ACTIVA">Activo</option>
            <option value="SUSPENDIDA">Suspendido</option>
            <option value="RESERVADA">Reservado</option>
            <option value="VENDIDA">Vendido</option>
          </select>
        </div>
      </div>

      {/* Grilla / Tabla */}
      {isLoading ? (
        <div className={styles.loadingContainer}>
          <Spinner size="lg" />
          <p>Cargando inventario inmobiliario...</p>
        </div>
      ) : (
        <PropertyTable
          properties={properties}
          onEdit={(property) => navigate(`/admin/editar/${property.id}`)}
          onDelete={handleOpenDelete}
          onStatusChange={handleStatusChange}
        />
      )}

      {/* Paginación */}
      <Pagination
        page={page}
        totalPages={meta.totalPages}
        onPageChange={setPage}
      />

      {/* Diálogo de Confirmación para Eliminación */}
      <ConfirmDialog
        open={propertyToDelete !== null}
        title="Confirmar eliminación de inmueble"
        message={
          <>
            ¿Estás seguro de que deseas eliminar permanentemente la propiedad:
            <strong> "{propertyToDelete?.title}"</strong>?
          </>
        }
        description="Esta acción eliminará la ficha técnica y todas sus fotografías de la base de datos y almacenamiento."
        confirmLabel="Sí, eliminar definitivamente"
        cancelLabel="Cancelar"
        variant="danger"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPropertyToDelete(null)}
      />
    </div>
  );
};
