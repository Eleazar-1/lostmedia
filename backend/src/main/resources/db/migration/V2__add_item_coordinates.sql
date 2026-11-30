-- Coordenadas exactas (opcionales) del lugar donde se encontró el objeto.
ALTER TABLE found_items
    ADD COLUMN latitude  DOUBLE PRECISION,
    ADD COLUMN longitude DOUBLE PRECISION;
