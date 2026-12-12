import { MatPaginatorIntl } from '@angular/material/paginator';

export function paginadorEspanol(): MatPaginatorIntl {
  const intl = new MatPaginatorIntl();
  intl.itemsPerPageLabel = 'Productos por página';
  intl.nextPageLabel = 'Siguiente';
  intl.previousPageLabel = 'Anterior';
  intl.firstPageLabel = 'Primera página';
  intl.lastPageLabel = 'Última página';
  intl.getRangeLabel = (page, size, length) => {
    if (length === 0) return `0 de 0`;
    const inicio = page * size;
    return `${inicio + 1} – ${Math.min(inicio + size, length)} de ${length}`;
  };
  return intl;
}
